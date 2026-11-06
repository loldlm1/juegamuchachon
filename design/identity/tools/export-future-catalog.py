#!/usr/bin/env python3
"""Export current #93 static covers and editable titles. No downloads or generation.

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
font = instantiateVariableFont(TTFont(ROOT / 'fonts/Montserrat-wght.ttf', recalcTimestamp=False), {'wght': 850})
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
units = font['head'].unitsPerEm

for key, title, color, italic in [('corredera', 'Corredera', '#FFD629', True), ('pinta-la-zona', 'Pinta la Zona', '#50E8E0', False)]:
    for width, suffix, quality in [(1120, '', 86), (640, '-small', 84)]:
        subprocess.run(['convert', str(ROOT / f'masters/{key}-cover-master-v2.png'), '-resize', f'{width}x>', '-strip', '-define', 'webp:method=6', '-quality', str(quality), str(ROOT / f'exports/{key}-cover{suffix}.webp')], check=True)
    size, baseline, x = 76, 88, 24
    paths = []
    scale = size / units
    for index, char in enumerate(title):
        name = cmap[ord(char)]
        pen = SVGPathPen(glyphs); glyphs[name].draw(pen)
        paths.append(f'<path id="glyph-{index}-{ord(char)}" aria-label="{escape(char)}" transform="translate({x:.3f} {baseline}) scale({scale:.6f} {-scale:.6f})" d="{pen.getCommands()}"/>')
        x += font['hmtx'][name][0] * scale - .6
    width = int(x + 24)
    transform = 'translate(8 0) skewX(-4)' if italic else 'translate(0 0)'
    decoration = (f'<path id="amber-accent" d="M26 106L{width - 25} 101" fill="none" stroke="{color}" stroke-width="5" stroke-linecap="round"/><path id="coral-accent" d="M26 114L{width*.38:.1f} 112" fill="none" stroke="#FF8B72" stroke-width="3" stroke-linecap="round"/>') if italic else (f'<g id="color-plane-accent" fill="none" stroke-width="5" stroke-linecap="round"><path d="M26 106H{width*.43:.1f}" stroke="{color}"/><path d="M{width*.46:.1f} 106H{width*.65:.1f}" stroke="#FF8B72"/><path d="M{width*.68:.1f} 106H{width-26}" stroke="#FFD629"/></g>')
    start = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 124" role="img" aria-labelledby="title"><title id="title">{title}</title>'
    outlined = start + f'<g id="editable-letter-paths" transform="{transform}" fill="#F7F9FF" stroke="#10163F" stroke-width="4" stroke-linejoin="round" paint-order="stroke fill">' + ''.join(paths) + '</g>' + decoration + '</svg>\n'
    live = start + f'<g transform="{transform}" font-family="Montserrat" font-weight="850" font-size="{size}" font-kerning="none" letter-spacing="-.6" fill="#F7F9FF" stroke="#10163F" stroke-width="4" paint-order="stroke fill"><text id="editable-title" x="24" y="{baseline}">{title}</text></g>' + decoration + '</svg>\n'
    for suffix, content in [('outlined', outlined), ('text', live)]:
        target = ROOT / f'masters/{key}-title-{suffix}.svg'
        if args.refresh_titles or not target.exists(): target.write_text(content)
    shutil.copyfile(ROOT / f'masters/{key}-title-outlined.svg', ROOT / f'exports/{key}-title.svg')
    print(f'{title}: two cover sizes + preserved outlined title exported; live text source retained')
