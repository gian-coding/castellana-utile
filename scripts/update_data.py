#!/usr/bin/env python3
"""Refresh public municipal RSS without dependencies, secrets or paid APIs.

Only news publication dates are imported. Event RSS entries are editorial
suggestions: a publication date is never treated as an event date.
On each source failure, retain the previous valid records and success date.
"""
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from urllib.error import URLError
from zoneinfo import ZoneInfo
import argparse
import json
import os
import ssl
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
FEEDS={
    'news':'https://www.comune.castellanagrotte.ba.it/it/news/feed',
    'events':'https://www.comune.castellanagrotte.ba.it/it/eventi/feed',
}
MAX_BYTES=2_000_000

class TextOnly(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts=[]
        self.hidden=0
    def handle_starttag(self,tag,attrs):
        if tag in ('script','style'): self.hidden+=1
        if tag in ('p','br','div','li'): self.parts.append(' ')
    def handle_endtag(self,tag):
        if tag in ('script','style') and self.hidden: self.hidden-=1
        if tag in ('p','div','li'): self.parts.append(' ')
    def handle_data(self,value):
        if not self.hidden: self.parts.append(value)

def plain(value,limit=700):
    parser=TextOnly()
    parser.feed(value or '')
    return ' '.join(''.join(parser.parts).split())[:limit]

def safe_https(value):
    try:
        parsed=urlparse(value)
        return parsed.scheme=='https' and bool(parsed.hostname) and not parsed.username and not parsed.password
    except (TypeError,ValueError):
        return False

def publication_date(value):
    if not value: return None
    try:
        parsed=parsedate_to_datetime(value)
    except (ValueError,TypeError,OverflowError):
        try: parsed=datetime.fromisoformat(value.replace('Z','+00:00'))
        except (ValueError,TypeError): return None
    if parsed.tzinfo is None: parsed=parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(ZoneInfo('Europe/Rome')).date().isoformat()

def child_text(node,names):
    for child in node:
        if child.tag.split('}')[-1] in names:
            return ''.join(child.itertext()).strip()
    return ''

def parse_feed(payload):
    if len(payload)>MAX_BYTES: raise ValueError('Feed oltre il limite di 2 MB.')
    if b'<!DOCTYPE' in payload.upper() or b'<!ENTITY' in payload.upper():
        raise ValueError('Il feed contiene dichiarazioni XML non ammesse.')
    root=ET.fromstring(payload)
    if root.tag.split('}')[-1] not in ('rss','feed','RDF'):
        raise ValueError('La fonte non ha restituito un feed RSS/Atom.')
    result=[]
    for node in root.iter():
        if node.tag.split('}')[-1] not in ('item','entry'): continue
        title=plain(child_text(node,{'title'}),300)
        link=child_text(node,{'link'})
        if not link:
            for child in node:
                if child.tag.split('}')[-1]=='link' and child.attrib.get('rel','alternate')=='alternate':
                    link=child.attrib.get('href','')
                    break
        if not title or not safe_https(link): continue
        result.append({'id':'rss-'+sha256(link.encode()).hexdigest()[:18],
            'title':title,'description':plain(child_text(node,{'description','summary','content','encoded'})),
            'url':link,'published':publication_date(child_text(node,{'pubDate','published','updated','date'}))})
    return result

def fetch_feed(url):
    request=Request(url,headers={'User-Agent':'CastellanaUtile/1.0 (public RSS reader)','Accept':'application/rss+xml, application/atom+xml, application/xml, text/xml'})
    try:
        with urlopen(request,timeout=20) as response:
            if not safe_https(response.geturl()): raise ValueError('Reindirizzamento verso un URL non HTTPS.')
            payload=response.read(MAX_BYTES+1)
    except URLError as error:
        if not isinstance(error.reason,ssl.SSLCertVerificationError): raise
        # Some macOS Python distributions lack a CA bundle. curl uses the system
        # trust store; certificate validation stays enabled. --disable prevents
        # loading a personal .curlrc. There is no shell and no secret input.
        try:
            result=subprocess.run(['curl','--disable','--fail','--silent','--show-error',
                '--location','--proto','=https','--proto-redir','=https','--max-redirs','3',
                '--max-time','20','--max-filesize',str(MAX_BYTES),'--url',url],
                check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=25)
            payload=result.stdout
        except (FileNotFoundError,subprocess.CalledProcessError,subprocess.TimeoutExpired) as fallback_error:
            raise ValueError('Certificati HTTPS non disponibili in Python e recupero tramite curl non riuscito. Ultimi dati conservati.') from fallback_error
    return parse_feed(payload)

def refresh(data,fetcher=fetch_feed,now=None):
    now=now or datetime.now(timezone.utc)
    today=now.astimezone(ZoneInfo('Europe/Rome')).date().isoformat()
    stamp=now.isoformat(timespec='seconds')
    data.setdefault('updates',{})
    failures=[]
    for kind,url in FEEDS.items():
        previous=data['updates'].get(kind,{})
        status={**previous,'lastAttempt':stamp,'feedUrl':url}
        try:
            entries=fetcher(url)
            if kind=='news':
                valid=[entry for entry in entries if entry['published']]
                if not valid:
                    raise ValueError('Nessuna notizia con data valida: conservati gli avvisi precedenti.')
                imported=[{'id':item['id'],'title':item['title'],'description':item['description'],
                    'url':item['url'],'date':item['published'],'sourceId':'comune',
                    'checkedAt':today,'category':'Dal Comune','tags':[]} for item in valid[:15]]
                # Preserve editorial articles and deduplicate them by URL.
                urls={item['url'] for item in imported}
                editorial=[item for item in data.get('news',[]) if not item['id'].startswith('rss-') and item['url'] not in urls]
                data['news']=sorted(imported+editorial,key=lambda item:item['date'],reverse=True)[:25]
                status.update(status='ok',lastSuccess=today,message=f'{len(imported)} avvisi recuperati dal feed ufficiale.')
            else:
                suggestions=[{'id':item['id'],'title':item['title'],'description':item['description'],
                    'url':item['url'],'published':item['published'],'sourceId':'comune','checkedAt':today,
                    'approved':False} for item in entries[:30]]
                # Keep prior suggestions when an otherwise valid feed is empty.
                if suggestions: data['eventSuggestions']=suggestions
                status.update(status='ok' if suggestions else 'empty',lastSuccess=today,
                    message=f'{len(suggestions)} collegamenti evento da verificare. Le date evento non sono dedotte da quelle di pubblicazione.')
        except Exception as error:
            # No response bodies or credentials are logged. Only public-source errors.
            status.update(status='error',message=str(error)[:300])
            failures.append(kind)
        data['updates'][kind]=status
    return failures

def atomic_save(path,data):
    path=Path(path)
    with tempfile.NamedTemporaryFile('w',encoding='utf-8',dir=path.parent,prefix='.site-',suffix='.json',delete=False) as file:
        temporary=Path(file.name)
        json.dump(data,file,ensure_ascii=False,indent=2)
        file.write('\n')
    try: os.replace(temporary,path)
    finally: temporary.unlink(missing_ok=True)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,default=ROOT/'data/site.json')
    args=parser.parse_args()
    # Read only the explicitly selected public content file. No environment files.
    data=json.loads(args.output.read_text(encoding='utf-8'))
    failures=refresh(data)
    from validate_data import validate
    errors=validate(data)
    if errors:
        print('Aggiornamento non salvato: documento non valido.\n'+'\n'.join(errors),file=sys.stderr)
        return 2
    atomic_save(args.output,data)
    for kind in FEEDS:
        result=data['updates'][kind]
        print(f'{kind}: {result["status"]} — {result["message"]}')
    print('Archivio salvato:',args.output.resolve())
    return 1 if failures else 0

if __name__=='__main__': raise SystemExit(main())
