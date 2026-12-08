#!/usr/bin/env python3
"""Create website and PWA PNG icons from the supplied raster crest. Requires Pillow."""
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'assets/stemma-castellana-utile.png'

def draw(size,maskable=False):
    crest=Image.open(SOURCE).convert('RGBA')
    canvas=Image.new('RGBA',(size,size),'#f8f5ed' if maskable else (0,0,0,0))
    # The maskable version fits fully inside the central safe circle.
    limit=round(size*(.56 if maskable else .94))
    crest.thumbnail((limit,limit),Image.Resampling.LANCZOS)
    canvas.alpha_composite(crest,((size-crest.width)//2,(size-crest.height)//2))
    return canvas

if __name__=='__main__':
    for filename,size,maskable in [('favicon.png',64,False),('icon-192.png',192,False),('icon-512.png',512,False),('icon-maskable.png',512,True)]:
        draw(size,maskable).save(ROOT/'assets'/filename,optimize=True)
        print('Generata',filename)
