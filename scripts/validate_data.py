#!/usr/bin/env python3
"""Validate the public data contract with Python's standard library."""
from datetime import date
from pathlib import Path
from urllib.parse import urlparse
import argparse
import json
import re

ROOT=Path(__file__).resolve().parents[1]

def valid_date(value):
    if not isinstance(value,str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}',value): return False
    try: return date.fromisoformat(value).isoformat()==value
    except ValueError: return False

def valid_url(value):
    if not isinstance(value,str): return False
    if re.fullmatch(r'tel:\+?[0-9]{3,16}',value): return True
    try:
        parsed=urlparse(value)
        return parsed.scheme=='https' and bool(parsed.hostname) and not parsed.username and not parsed.password
    except ValueError: return False

def validate(data):
    errors=[]
    if not isinstance(data,dict): return ['Il documento deve essere un oggetto JSON.']
    if data.get('version')!=1: errors.append('version deve essere 1.')
    if not valid_date(data.get('checkedAt')): errors.append('checkedAt non valido.')
    sources={item.get('id') for item in data.get('sources',[]) if isinstance(item,dict) and isinstance(item.get('id'),str)} if isinstance(data.get('sources'),list) else set()
    for collection in ('sources','services','places','events','businesses','news') + (('eventSources',) if 'eventSources' in data else ()):
        items=data.get(collection)
        if not isinstance(items,list):
            errors.append(f'{collection} deve essere un elenco.')
            continue
        ids=set()
        for index,item in enumerate(items):
            at=f'{collection}[{index}]'
            if not isinstance(item,dict):
                errors.append(f'{at}: voce non valida.')
                continue
            identifier=item.get('id')
            if not isinstance(identifier,str) or not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,79}',identifier): errors.append(f'{at}: id non valido.')
            elif identifier in ids: errors.append(f'{at}: id duplicato.')
            else: ids.add(identifier)
            key='name' if collection=='sources' else 'title'
            if not isinstance(item.get(key),str) or not item[key].strip() or len(item[key])>300: errors.append(f'{at}: {key} obbligatorio, massimo 300 caratteri.')
            if not valid_url(item.get('url')): errors.append(f'{at}: URL non valido.')
            if collection=='sources' and not str(item.get('url','')).startswith('https:'): errors.append(f'{at}: fonte non HTTPS.')
            if collection!='sources' and item.get('sourceId') not in sources: errors.append(f'{at}: sourceId sconosciuto.')
            if not valid_date(item.get('checkedAt')): errors.append(f'{at}: checkedAt non valido.')
            if 'tags' in item and (not isinstance(item['tags'],list) or any(not isinstance(tag,str) for tag in item['tags'])): errors.append(f'{at}: tags non validi.')
            if collection in ('events','news') and not valid_date(item.get('date')): errors.append(f'{at}: data non valida.')
            if collection in ('events','businesses') and not isinstance(item.get('approved'),bool): errors.append(f'{at}: approved deve essere booleano.')
            if collection=='eventSources':
                if not str(item.get('url','')).startswith('https:'): errors.append(f'{at}: il collegamento richiede HTTPS.')
                if 'facebookUrl' in item and (not valid_url(item['facebookUrl']) or not str(item['facebookUrl']).startswith('https:')): errors.append(f'{at}: facebookUrl richiede HTTPS.')
            if collection=='events':
                if item.get('endDate') and (not valid_date(item['endDate']) or not valid_date(item.get('date')) or item['endDate']<item['date']): errors.append(f'{at}: endDate non valido.')
                if item.get('time') and not re.fullmatch(r'([01]\d|2[0-3]):[0-5]\d',str(item['time'])): errors.append(f'{at}: time non valido.')
            if collection=='places' and item.get('art') not in ('grotte','centro','paese'): errors.append(f'{at}: art non valido.')
    if 'updates' in data and not isinstance(data['updates'],dict): errors.append('updates deve essere un oggetto.')
    return errors

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file',nargs='?',type=Path,default=ROOT/'data/site.json')
    args=parser.parse_args()
    try: errors=validate(json.loads(args.file.read_text(encoding='utf-8')))
    except (ValueError,OSError) as error: errors=[str(error)]
    if errors:
        print('\n'.join(errors))
        return 1
    print('Archivio valido:',args.file)
    return 0

if __name__=='__main__': raise SystemExit(main())
