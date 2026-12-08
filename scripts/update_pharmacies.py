#!/usr/bin/env python3
"""Read seven dated PagineGialle listings; retain the last complete snapshot on failure."""
from datetime import date, datetime, timedelta
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse, urljoin
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo
import argparse
import json
import re
import ssl
import subprocess
import tempfile
import time

ROOT=Path(__file__).resolve().parents[1]
BASE='https://www.paginegialle.it'
MAX_BYTES=2_000_000
# Match known local listings by canonical path, not by fuzzy pharmacy names.
LISTINGS={
 '/castellana-grotte-ba/farmacie/pugliese-rosa_2':'pugliese',
 '/castellana-grotte-ba/farmacia-lerario-e-pastore-s-r-l':'della-villa',
 '/castellana-grotte-ba/farmacie/farmacia-di-via-matteotti_9465461':'via-matteotti',
 '/castellana-grotte-ba/farmacie/farmacia-lilla-maria-elisa':'lilla',
 '/castellana-grotte-ba/farmacie/farmacia-madonna-della-vetrana_21537219':'madonna-della-vetrana',
 '/castellana-grotte-ba/farmacie/farmacia-dott-giuseppe-miccolis':'miccolis',
}
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}

def search_url(day):
    return f'{BASE}/farmacie-turno/castellana_grotte_(ba)/{day:%d-%m-%Y}/DAYTIME'

class ListingsParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth=0
        self.card=None
        self.cards=[]
        self.selected=None
        self.allowed_dates=set()
        self.mode=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        classes=a.get('class','').split()
        if a.get('id')=='selected-date': self.selected=a.get('data-val')
        if a.get('id')=='selected-turn': self.mode=a.get('data-val')
        if a.get('data-target')=='#daySelect #selected-date': self.allowed_dates.add(a.get('data-val'))
        if 'search-itm' in classes:
            if self.card is not None: raise ValueError('Schede annidate inattese.')
            self.card={'depth':self.depth,'parts':[],'url':None,'timeline':None,'extra':None,'name':None,'addressParts':[],'addressDepth':None}
        if self.card is not None:
            if 'search-itm__adr' in classes:self.card['addressDepth']=self.depth
            if 'open-now' in classes:
                self.card['timeline']=a.get('data-time')
                self.card['extra']=a.get('data-timeextra','')
                title=a.get('title','')
                self.card['name']=title.removeprefix('Tutti gli orari di ').strip()
            if 'search-itm__vrt-hour-link' in classes: self.card['url']=a.get('href')
        if tag not in VOID: self.depth+=1
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID: self.handle_endtag(tag)
    def handle_endtag(self,tag):
        if tag in VOID:return
        self.depth-=1
        if self.card is not None and self.depth==self.card['addressDepth']:self.card['addressDepth']=None
        if self.card is not None and self.depth==self.card['depth']:
            self.cards.append(self.card)
            self.card=None
    def handle_data(self,value):
        if self.card is not None:
            self.card['parts'].append(value)
            if self.card['addressDepth'] is not None:self.card['addressParts'].append(value)


def parse_listing(payload,day):
    if len(payload)>MAX_BYTES: raise ValueError('Pagina oltre il limite di 2 MB.')
    parser=ListingsParser()
    parser.feed(payload.decode('utf-8') if isinstance(payload,bytes) else payload)
    expected=day.strftime('%d-%m-%Y')
    if parser.selected!=expected or expected not in parser.allowed_dates or parser.mode!='DAYTIME':
        raise ValueError('Data o filtro della pagina diversi da quelli richiesti, oppure data fuori dai giorni consultabili.')
    # PagineGialle uses Sunday=1, Monday=2, ..., Saturday=7 in this dated timeline.
    day_key=str((day.weekday()+1)%7+1)
    entries=[]
    seen=set()
    for card in parser.cards:
        parsed=urlparse(urljoin(BASE,card['url'] or ''))
        if parsed.scheme!='https' or parsed.hostname!='www.paginegialle.it':continue
        identifier=LISTINGS.get(parsed.path.rstrip('/'))
        if not identifier:continue
        text=' '.join(' '.join(card['addressParts']).split())
        if not re.search(r'70013\s+Castellana\s+Grotte\s*\(BA\)',text,re.I):
            raise ValueError('Una scheda locale non ha indirizzo coerente.')
        if identifier in seen:raise ValueError('Scheda locale duplicata.')
        seen.add(identifier)
        if not card['name'] or not card['timeline']:raise ValueError('Nome o orari mancanti in una scheda locale.')
        if card['extra']:raise ValueError('Orari straordinari in formato da verificare: conservata la copia precedente.')
        timeline=json.loads(card['timeline'])
        if not isinstance(timeline,dict):raise ValueError('Schema orari non riconosciuto.')
        intervals=timeline.get(day_key)
        # A missing day is not evidence that a pharmacy is closed.
        if intervals is None or intervals==[]:continue
        if not isinstance(intervals,list) or any(not isinstance(x,str) for x in intervals):raise ValueError('Fasce orarie non valide.')
        display=[]
        for interval in intervals:
            match=re.fullmatch(r'([0-2]\d:[0-5]\d)\s*-\s*([0-2]\d:[0-5]\d)',interval.strip())
            if not match:raise ValueError('Fascia oraria non riconosciuta.')
            start,end=match.groups()
            if start>='24:00' or end>'24:00' or start>=end:raise ValueError('Fascia oraria fuori intervallo.')
            # The public page renders its 23:59 end-of-day marker as 24:00.
            display.append(start+'–'+('24:00' if end=='23:59' else end))
        entries.append({'pharmacyId':identifier,'nameAsPublished':card['name'],'addressAsPublished':text.split(' - 70013')[0].strip(),'hoursAsPublished':' e '.join(display),
                        'intervalsAsProvided':intervals,'listingUrl':parsed._replace(fragment='azienda-orari',query='').geturl()})
    if not entries:raise ValueError('Nessuna farmacia locale con orario: risultato non importato.')
    return {'date':day.isoformat(),'sourceUrl':search_url(day),'entries':entries}


def fetch_page(url):
    request=Request(url,headers={'User-Agent':'CastellanaUtile/1.0 (dated pharmacy hours reader)','Accept':'text/html'})
    try:
        with urlopen(request,timeout=20) as response:
            if response.headers.get_content_type()!='text/html':raise ValueError('Risposta non HTML.')
            result=response.read(MAX_BYTES+1)
    except Exception as error:
        # On macOS the system curl may use a different, valid CA store.
        if not isinstance(getattr(error,'reason',None),ssl.SSLCertVerificationError):raise
        with tempfile.TemporaryDirectory(prefix='castellana-pg-') as tmp:
            target=Path(tmp)/'page.html'
            subprocess.run(['curl','-q','--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https',
                            '--max-time','20','--max-filesize',str(MAX_BYTES),'--output',str(target),url],check=True,capture_output=True)
            result=target.read_bytes()
    if len(result)>MAX_BYTES:raise ValueError('Pagina oltre il limite di 2 MB.')
    return result


def refresh(data,fetcher=fetch_page,start=None,checked_at=None,pause=0,force=False):
    today=datetime.now(ZoneInfo('Europe/Rome')).date()
    start=start or today
    checked_at=checked_at or today.isoformat()
    previous=data['pharmacies'].get('pagineGialle',{})
    days=[start+timedelta(days=i) for i in range(7)]
    if not force and data['pharmacies'].get('pagineGialleUpdate',{}).get('status')=='ok' and previous.get('checkedAt')==checked_at and {d['date'] for d in previous.get('days',[])}=={d.isoformat() for d in days}:
        return True
    status={'lastAttempt':checked_at,'status':'error'}
    try:
        listing_days=[]
        for index,day in enumerate(days):
            if index and pause:time.sleep(pause)
            listing=parse_listing(fetcher(search_url(day)),day)
            listing['checkedAt']=checked_at
            listing_days.append(listing)
        known={r['id'] for r in data['pharmacies']['records']}
        found={e['pharmacyId'] for d in listing_days for e in d['entries']}
        if found!=known:raise ValueError('Il periodo non copre tutte le sei farmacie note. Verificare eventuali cambi di scheda.')
        data['pharmacies']['pagineGialle']={
            'name':'PagineGialle','sourceType':'private-secondary-source','checkedAt':checked_at,
            'windowStart':days[0].isoformat(),'windowEnd':days[-1].isoformat(),'days':listing_days,
            'note':'Ricerche giornaliere con filtro Turno diurno; solo le sei schede note di Castellana Grotte. Gli orari possono comprendere servizio di turno. Assenza dai risultati non equivale a chiusura. Nessuna ricorrenza oltre le date consultate.'}
        status={'lastAttempt':checked_at,'status':'ok','lastSuccess':checked_at}
    except Exception as error:
        if previous.get('checkedAt'):status['lastSuccess']=previous['checkedAt']
        status['message']=str(error)[:250]
    data['pharmacies']['pagineGialleUpdate']=status
    return status['status']=='ok'


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--start',type=date.fromisoformat,help='Prima data AAAA-MM-GG; predefinita oggi in Italia.')
    parser.add_argument('--file',type=Path,default=ROOT/'data/services.json')
    parser.add_argument('--force',action='store_true',help='Ripeti anche una verifica già completata oggi.')
    args=parser.parse_args()
    data=json.loads(args.file.read_text())
    ok=refresh(data,start=args.start,pause=.5,force=args.force)
    target=args.file.with_suffix('.tmp')
    target.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    target.replace(args.file)
    status=data['pharmacies'].get('pagineGialleUpdate',{})
    print('PagineGialle:', 'sette giorni aggiornati' if ok else 'aggiornamento non riuscito; conservati i dati precedenti')
    if not ok:print(status.get('message','Fonte non disponibile.'))
    return 0 if ok else 1

if __name__=='__main__':raise SystemExit(main())
