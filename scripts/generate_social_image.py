#!/usr/bin/env python3
"""Compose the social preview from existing site artwork. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
PAPER, BLUE, INK, CLAY = '#f8f5ed', '#203e9c', '#1c2942', '#b9533c'


def font(size, serif=False, italic=False):
    mac = 'Georgia Italic.ttf' if italic else 'Georgia.ttf' if serif else 'Arial.ttf'
    linux = 'DejaVuSerif-Italic.ttf' if italic else 'DejaVuSerif.ttf' if serif else 'DejaVuSans.ttf'
    folder = 'dejavu'
    for path in (Path('/System/Library/Fonts/Supplemental') / mac,
                 Path('/usr/share/fonts/truetype') / folder / linux):
        if path.is_file():
            return ImageFont.truetype(str(path), size)
    raise SystemExit('Servono Georgia/Arial (macOS) o DejaVu (Linux) per generare la copertina.')


def main():
    canvas = Image.new('RGB', (1200, 630), PAPER)
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((0, 0, 1199, 7), fill=BLUE)
    draw.line((56, 211, 618, 211), fill=INK, width=2)
    draw.line((56, 555, 1144, 555), fill='#bdc5d1', width=2)
    crest = Image.open(ROOT / 'assets/stemma-castellana-utile.png').convert('RGBA')
    crest.thumbnail((100, 124), Image.Resampling.LANCZOS)
    canvas.paste(crest, (56, 55), crest)
    draw.text((180, 65), 'castellana', font=font(53, serif=True), fill=BLUE)
    draw.text((180, 120), 'utile.', font=font(53, serif=True, italic=True), fill=BLUE)
    draw.text((56, 247), 'Ci si vede', font=font(63, serif=True), fill=BLUE)
    draw.text((56, 318), 'in paese.', font=font(63, serif=True, italic=True), fill=BLUE)
    draw.line((56, 399, 337, 399), fill=CLAY, width=4)
    draw.text((56, 427), 'Servizi, raccolta, eventi.', font=font(25), fill=INK)
    draw.text((56, 466), 'E il paese, per gioco.', font=font(25), fill=INK)
    artwork = Image.open(ROOT / 'assets/grave-illustrata.png').convert('RGB')
    artwork = ImageOps.fit(artwork, (468, 460), method=Image.Resampling.LANCZOS, centering=(.56, .35))
    canvas.paste(artwork, (676, 56))
    draw.rectangle((676, 56, 1143, 515), outline='#9caa9a', width=1)
    draw.text((676, 526), 'LA GRAVE · CASTELLANA GROTTE', font=font(14), fill=INK)
    draw.text((56, 579), 'gian-coding.github.io/castellana-utile', font=font(20), fill=BLUE)
    draw.text((866, 579), 'GRATUITO · SENZA ACCOUNT', font=font(16), fill=INK)
    destination = ROOT / 'assets/anteprima-social-v1.png'
    canvas.save(destination, optimize=True)
    print('Generata', destination)


if __name__ == '__main__':
    main()
