#!/usr/bin/env python3
"""Export #72 covers and editable titles. No downloads, generation or accepted-asset edits.

Uses retained Montserrat, existing FontTools and ImageMagick. Default exports preserve
manual SVG master edits. --refresh-titles deliberately rebuilds both vector sources.
"""
from pathlib import Path
import argparse
import shutil
import subprocess
from xml.sax.saxutils import escape
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--refresh-titles', action='store_true')
args = parser.parse_args()
font = instantiateVariableFont(TTFont(ROOT / 'fonts/Montserrat-wght.ttf', recalcTimestamp=False), {'wght': 900})
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
units = font['head'].unitsPerEm

for key, title, color, italic in [('corredera', 'Corredera', '#FFD629', True), ('pinta-la-zona', 'Pinta la Zona', '#50E8E0', False)]:
    for width, suffix, quality in [(1120, '', 86), (640, '-small', 84)]:
        subprocess.run(['convert', str(ROOT / f'masters/{key}-cover-master-v1.png'), '-resize', f'{width}x>', '-strip', '-define', 'webp:method=6', '-quality', str(quality), str(ROOT / f'exports/{key}-cover{suffix}.webp')], check=True)
    size, baseline, x = 80, 92, 28
    paths = []
    scale = size / units
    for index, char in enumerate(title):
        name = cmap[ord(char)]
        pen = SVGPathPen(glyphs); glyphs[name].draw(pen)
        paths.append(f'<path id="glyph-{index}-{ord(char)}" aria-label="{escape(char)}" transform="translate({x:.3f} {baseline}) scale({scale:.6f} {-scale:.6f})" d="{pen.getCommands()}"/>')
        x += font['hmtx'][name][0] * scale
    width = int(x + 28)
    transform = 'translate(15 0) skewX(-8)' if italic else 'translate(0 0)'
    decoration = (f'<path id="momentum-underline" d="M30 112L{width - 22} 103" fill="none" stroke="{color}" stroke-width="6" stroke-linecap="round"/>') if italic else (f'<path id="color-region-underline" d="M29 111H{width*.45:.1f}L{width*.5:.1f} 103H{width-29}" fill="none" stroke="{color}" stroke-width="6" stroke-linejoin="round"/>')
    start = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 132" role="img" aria-labelledby="title"><title id="title">{title}</title>'
    outlined = start + f'<g id="editable-letter-paths" transform="{transform}" fill="#F7F9FF" stroke="#10163F" stroke-width="5" stroke-linejoin="round" paint-order="stroke fill">' + ''.join(paths) + '</g>' + decoration + '</svg>\n'
    live = start + f'<g transform="{transform}" font-family="Montserrat" font-weight="900" font-size="{size}" fill="#F7F9FF" stroke="#10163F" stroke-width="5" paint-order="stroke fill"><text id="editable-title" x="28" y="{baseline}">{title}</text></g>' + decoration + '</svg>\n'
    for suffix, content in [('outlined', outlined), ('text', live)]:
        target = ROOT / f'masters/{key}-title-{suffix}.svg'
        if args.refresh_titles or not target.exists(): target.write_text(content)
    shutil.copyfile(ROOT / f'masters/{key}-title-outlined.svg', ROOT / f'exports/{key}-title.svg')
    print(f'{title}: two cover sizes + preserved outlined title exported; live text source retained')
