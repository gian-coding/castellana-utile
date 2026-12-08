#!/usr/bin/env python3
"""Copy only public static assets into a deployable folder; no dependencies."""
from pathlib import Path
import argparse
import shutil

ROOT=Path(__file__).resolve().parents[1]
FILES=('index.html','styles.css','app.js','core.js','extras.js','local-map.js','quiz-core.js','services-core.js','extras.css','admin.html','admin.js','sw.js','manifest.webmanifest','.nojekyll')

def build(destination):
    destination=Path(destination).resolve()
    if destination==ROOT or ROOT in destination.parents and destination.name!='_site':
        raise ValueError('Usa _site nel progetto o una directory esterna dedicata.')
    destination.mkdir(parents=True,exist_ok=True)
    for name in FILES: shutil.copyfile(ROOT/name,destination/name)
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
