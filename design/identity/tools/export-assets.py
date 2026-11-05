#!/usr/bin/env python3
"""Reproduce display exports from retained masters; no generation or downloads.

Requires existing Python fonttools/brotli and ImageMagick convert on PATH.
Run from any working directory: python3 design/identity/tools/export-assets.py
"""
from pathlib import Path
import json
import subprocess
import sys
from xml.sax.saxutils import escape

from fontTools import subset
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
EXPORTS = ROOT / "exports"
REFRESH_VECTORS = "--refresh-vectors" in sys.argv
EXPORTS.mkdir(exist_ok=True)


def convert(source, target, width, quality=86):
    subprocess.run(["convert", str(ROOT / source), "-resize", f"{width}x>",
                    "-strip", "-define", "webp:method=6", "-quality", str(quality),
                    str(EXPORTS / target)], check=True)


convert("masters/mascot-master-v2.png", "mascot.webp", 640, 88)
convert("masters/mascot-master-v2.png", "mascot-small.webp", 160, 88)
convert("masters/culebreo-cover-master-v1.png", "culebreo-cover.webp", 1120, 86)
convert("masters/culebreo-cover-master-v1.png", "culebreo-cover-small.webp", 640, 84)

font = TTFont(ROOT / "fonts/Montserrat-wght.ttf", recalcTimestamp=False)
options = subset.Options()
options.flavor = "woff2"
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=list(range(0x0000, 0x0250)) + list(range(0x1E00, 0x1F00))
                   + list(range(0x2000, 0x2070)) + [0x20AC, 0x2122])
subsetter.subset(font)
font.flavor = "woff2"
font.save(ROOT / "fonts/montserrat.woff2")

bold = instantiateVariableFont(TTFont(ROOT / "fonts/Montserrat-wght.ttf", recalcTimestamp=False), {"wght": 900})
glyphs = bold.getGlyphSet()
cmap = bold.getBestCmap()
units = bold["head"].unitsPerEm


def glyph_paths(text, size, start_x, baseline, color, prefix):
    """Keep one editable SVG path per glyph; no raster embedding or font fetch."""
    parts = []
    x = start_x
    scale = size / units
    for index, character in enumerate(text):
        name = cmap[ord(character)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(pen)
        parts.append(f'<path id="{prefix}-glyph-{index}-{ord(character)}" aria-label="{escape(character)}" '
                     f'transform="translate({x:.3f} {baseline}) scale({scale:.6f} {-scale:.6f})" '
                     f'fill="{color}" d="{pen.getCommands()}"/>')
        x += bold["hmtx"][name][0] * scale
    return "\n".join(parts), x


first, end = glyph_paths("Juega", 70, 25, 88, "#F7F9FF", "juega")
second, end = glyph_paths("muchachón", 70, end, 88, "#FFD629", "muchachon")
width = int(end + 25)
wordmark = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 117" role="img" aria-labelledby="title desc">
<title id="title">Juegamuchachón</title><desc id="desc">Editable outlined Montserrat Black 900 wordmark, white Juega and yellow muchachón, with yellow and red underline.</desc>
<g id="editable-glyph-outlines" transform="translate(12 0) skewX(-8)" stroke="#0C1039" stroke-width="5" stroke-linejoin="round" paint-order="stroke fill">
{first}\n{second}
</g>
<path id="yellow-swoosh" d="M{width * .36:.1f} 105 Q{width * .65:.1f} 86 {width - 28} 100" fill="none" stroke="#FFD629" stroke-width="7" stroke-linecap="round"/>
<path id="red-swoosh" d="M{width * .72:.1f} 108 Q{width * .86:.1f} 104 {width - 27} 109" fill="none" stroke="#FF4966" stroke-width="5" stroke-linecap="round"/>
</svg>'''
wordmark_source = ROOT / "masters/wordmark-outlined.svg"
text_source = ROOT / "masters/wordmark-text.svg"
if REFRESH_VECTORS or not wordmark_source.exists():
    wordmark_source.write_text(wordmark + "\n")
(EXPORTS / "wordmark.svg").write_bytes(wordmark_source.read_bytes())
if REFRESH_VECTORS or not text_source.exists():
    text_source.write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 117">
<title>Juegamuchachón — live editable text source; install the bundled Montserrat font before editing</title>
<g transform="translate(12 0) skewX(-8)" font-family="Montserrat" font-weight="900" font-size="70" stroke="#0C1039" stroke-width="5" paint-order="stroke fill">
<text x="25" y="88" fill="#F7F9FF">Juega<tspan fill="#FFD629">muchachón</tspan></text></g>
<path d="M{width * .36:.1f} 105 Q{width * .65:.1f} 86 {width - 28} 100" fill="none" stroke="#FFD629" stroke-width="7" stroke-linecap="round"/>
<path d="M{width * .72:.1f} 108 Q{width * .86:.1f} 104 {width - 27} 109" fill="none" stroke="#FF4966" stroke-width="5" stroke-linecap="round"/>
</svg>\n''')

j_path, _ = glyph_paths("J", 48, 17, 52, "#FFD629", "compact")
mark = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-labelledby="title desc">
<title id="title">Juegamuchachón</title><desc id="desc">Compact J monogram with yellow and red flag ribbons on blue, an abstract companion to the illustrated mascot.</desc>
<rect id="navy-outline" x="1" y="1" width="62" height="62" rx="18" fill="#10163F"/>
<rect id="blue-face" x="4" y="4" width="56" height="56" rx="15" fill="#145AFF"/>
<path id="yellow-ribbon" d="M9 17 Q26 3 50 8 L55 14 Q29 9 9 24Z" fill="#FFD629"/>
<path id="red-ribbon" d="M9 24 Q30 11 55 14 L57 20 Q30 16 9 30Z" fill="#FF4966"/>
<g id="letter-j">{j_path}</g>
<path id="spark" d="M48 31V43M42 37H54" fill="none" stroke="#F7F9FF" stroke-width="4" stroke-linecap="round"/>
</svg>'''
compact_source = ROOT / "masters/compact-mark.svg"
if REFRESH_VECTORS or not compact_source.exists():
    compact_source.write_text(mark + "\n")
(EXPORTS / "compact-mark.svg").write_bytes(compact_source.read_bytes())
(EXPORTS / "favicon.svg").write_bytes(compact_source.read_bytes())
print(json.dumps({"result": "display exports and editable marks rebuilt", "root": str(ROOT)}, indent=2))
