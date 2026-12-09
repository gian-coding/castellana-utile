#!/usr/bin/env python3
"""Copy only public static assets into a deployable folder; no dependencies."""
from pathlib import Path
import argparse
import shutil
import json
import os
import re

ROOT=Path(__file__).resolve().parents[1]
FILES=('index.html','styles.css','app.js','core.js','extras.js','local-map.js','quiz-core.js','services-core.js','extras.css','admin.html','admin.js','sw.js','manifest.webmanifest','.nojekyll')

ANALYTICS_MARKER='<!-- Cloudflare Web Analytics: inserted by the publication build -->'

def analytics_markup(token):
    if not token:
        return ANALYTICS_MARKER
    if not re.fullmatch(r'[a-fA-F0-9]{32}',token):
        raise ValueError('CLOUDFLARE_WEB_ANALYTICS_TOKEN deve essere un identificativo di sito di 32 caratteri esadecimali.')
    config=json.dumps({'token':token},separators=(',',':'))
    return f'''<!-- Cloudflare Web Analytics -->
  <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{config}'></script>
  <!-- End Cloudflare Web Analytics -->'''

def build(destination,analytics_token=None):
    token=os.environ.get('CLOUDFLARE_WEB_ANALYTICS_TOKEN','') if analytics_token is None else analytics_token
    markup=analytics_markup(token)
    destination=Path(destination).resolve()
    if destination==ROOT or ROOT in destination.parents and destination.name!='_site':
        raise ValueError('Usa _site nel progetto o una directory esterna dedicata.')
    destination.mkdir(parents=True,exist_ok=True)
    for name in FILES: shutil.copyfile(ROOT/name,destination/name)
    index=destination/'index.html'
    source=index.read_text(encoding='utf-8')
    if source.count(ANALYTICS_MARKER)!=1:
        raise ValueError('Il segnaposto delle statistiche deve essere presente una sola volta in index.html.')
    index.write_text(source.replace(ANALYTICS_MARKER,markup),encoding='utf-8')
    for folder in ('assets','data'):
        target=destination/folder
        target.mkdir(exist_ok=True)
        allowed={'.svg','.png'} if folder=='assets' else {'.json'}
        for file in (ROOT/folder).iterdir():
            if file.is_file() and not file.name.startswith('.') and file.suffix in allowed:
                shutil.copyfile(file,target/file.name)
    print('Sito statico pronto:',destination)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination',nargs='?',type=Path,default=ROOT/'_site')
    build(parser.parse_args().destination)
