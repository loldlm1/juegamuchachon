#!/usr/bin/env python3
"""Deterministic T02 native/font/raster exports; no downloads or image generation.

uv run --no-project --with fonttools==4.68.0 --with brotli==1.2.1 --with pillow==13.0.0 python design/identity/tools/export-spec132-candidates.py
Original TTF/PNG masters are never modified. SVG master edits are preserved by default.
"""
from pathlib import Path
import argparse
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--fonts-only', action='store_true')
parser.add_argument('--refresh-marks', action='store_true')
args = parser.parse_args()
FONT_ROOT = ROOT / 'fonts/spec132'
FONT_SOURCES = {
    'fraunces': ('fraunces/Fraunces[SOFT,WONK,opsz,wght].ttf', None),
    'patio-ui': ('sourcesans3/SourceSans3[wght].ttf', 'Patio UI'),
    'archivo': ('archivo/Archivo[wdth,wght].ttf', None),
}
UNICODES = list(range(0x0000, 0x0250)) + list(range(0x1E00, 0x1F00)) + list(range(0x2000, 0x2070)) + [0x20AC, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2197, 0x2212, 0x00D7, 0x00F7, 0x2264, 0x2265]
for output, (source, rename) in FONT_SOURCES.items():
    font = TTFont(FONT_ROOT / source, recalcTimestamp=False)
    if rename:
        # Source Sans 3 declares reserved font name 'Source'. Rename the modified subset.
        for record in font['name'].names:
            if record.nameID in (1, 3, 4, 6, 16, 18, 21, 25):
                text = record.toUnicode().replace('Source Sans 3', rename).replace('SourceSans3', 'PatioUI')
                record.string = text.encode(record.getEncoding())
    options = subset.Options()
    options.flavor = 'woff2'
    options.name_IDs = ['*']
    options.name_legacy = True
    options.name_languages = ['*']
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=UNICODES)
    subsetter.subset(font)
    font.flavor = 'woff2'
    font.save(FONT_ROOT / f'{output}.woff2')
    print(f'{output}: local WOFF2 subset exported')
if args.fonts_only:
    raise SystemExit(0)

from math import ceil
from shutil import copyfile
from xml.sax.saxutils import escape
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image

MASTERS = ROOT / 'masters/spec132'
EXPORTS = ROOT / 'exports/spec132'
MASTERS.mkdir(parents=True, exist_ok=True)
EXPORTS.mkdir(parents=True, exist_ok=True)

def preserve(path, content):
    if args.refresh_marks or not path.exists():
        path.write_text(content + '\n')

def svg_start(width, height, title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title"><title id="title">{escape(title)}</title>'

for key, label, font_path, axes, ink, accent in [
    ('patio', 'Juegamuchachón', FONT_SOURCES['fraunces'][0], {'wght':800,'SOFT':80,'WONK':1,'opsz':72}, '#273B35', '#A63D2B'),
    ('umbral', 'JUEGAMUCHACHÓN', FONT_SOURCES['archivo'][0], {'wght':800,'wdth':75}, '#EAF4ED', '#FF8062'),
]:
    font = instantiateVariableFont(TTFont(FONT_ROOT / font_path, recalcTimestamp=False), axes)
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    units, size, baseline, x = font['head'].unitsPerEm, 88, 108, 8
    scale = size / units
    paths, live, originals = [], [], []
    for index, char in enumerate(label):
        original_name = cmap[ord(char)]
        base_char = 'o' if char == 'ó' else 'O' if char == 'Ó' else char
        name = cmap[ord(base_char)]
        pen = SVGPathPen(glyphs); glyphs[name].draw(pen)
        transform = f'translate({x:.3f} {baseline}) scale({scale:.6f} {-scale:.6f})'
        paths.append(f'<path id="glyph-{index}-{ord(char)}" transform="{transform}" d="{pen.getCommands()}"/>')
        family = 'Fraunces' if key == 'patio' else 'Archivo'
        settings = ';'.join(f'"{axis}" {value}' for axis,value in axes.items())
        # Live glyphs use the exact pinned variable axes; deliberate accent is a native layer.
        live.append(f'<text id="live-glyph-{index}" x="{x:.3f}" y="{baseline}" font-family="{family}" font-size="{size}" font-weight="800" font-kerning="none" style="font-variation-settings:{escape(settings.replace(";", ","), {chr(34): "&quot;"})}">{escape(base_char)}</text>')
        if char in ('ó','Ó'):
            original = SVGPathPen(glyphs); glyphs[original_name].draw(original)
            originals.append(f'<path id="original-accented-source-glyph" transform="{transform}" d="{original.getCommands()}"/>')
            bounds = BoundsPen(glyphs);glyphs[name].draw(bounds)
            original_bounds = BoundsPen(glyphs);glyphs[original_name].draw(original_bounds)
            left, bottom, right, top = bounds.bounds
            accent_bottom = top + units * .04
            accent_top = original_bounds.bounds[3]
            middle = (left+right)/2 + units*.055
            width = units*.16
            if key == 'patio':
                # A detached rising lozenge; the original accented glyph remains in defs.
                d=f'M{middle-width*.48:.2f} {accent_bottom:.2f} Q{middle-width*.4:.2f} {accent_bottom+units*.04:.2f} {middle+width*.24:.2f} {accent_top:.2f} L{middle+width*.65:.2f} {accent_top-units*.01:.2f} Q{middle+width*.4:.2f} {accent_top-units*.065:.2f} {middle-width*.15:.2f} {accent_bottom-units*.01:.2f} Z'
            else:
                d=f'M{middle-width*.5:.2f} {accent_bottom:.2f} L{middle+width*.2:.2f} {accent_top:.2f} H{middle+width*.7:.2f} L{middle:.2f} {accent_bottom:.2f} Z'
            accent_path=f'<path id="editable-acute-accent" data-accent="true" fill="{accent}" transform="{transform}" d="{d}"/>'
            paths.append(accent_path);live.append(accent_path)
        # Optical spacing after the initial J; no global skew or raster tracing.
        tracking = -1.2 if key == 'patio' else -.65
        if index == 0: tracking -= .7
        x += font['hmtx'][original_name][0] * scale + tracking
    width = ceil(x+8)
    start = svg_start(width, 130, 'Juegamuchachón')
    note=f'<metadata>Spec132 T02 proposal; axes {escape(str(axes))}; source fonts retained unchanged; original accented glyph retained before native accent replacement. Glyph paths are editable outlines, not live text.</metadata>'
    outlined=start+note+'<defs>'+''.join(originals)+'</defs>'+f'<g id="editable-wordmark" fill="{ink}">'+''.join(paths)+'</g></svg>'
    live_note=note.replace('Glyph paths are editable outlines, not live text.', 'Visible letters remain editable live text requiring the pinned local fonts; the acute accent is separate native geometry.')
    live_source=start+live_note+'<defs>'+''.join(originals)+'</defs>'+f'<g id="live-wordmark" fill="{ink}">'+''.join(live)+'</g></svg>'
    preserve(MASTERS/f'{key}-wordmark-outlined.svg',outlined)
    preserve(MASTERS/f'{key}-wordmark-text.svg',live_source)
    copyfile(MASTERS/f'{key}-wordmark-outlined.svg',EXPORTS/f'{key}-wordmark.svg')
    inverse=(MASTERS/f'{key}-wordmark-outlined.svg').read_text().replace(ink, '#F5EDDA' if key=='patio' else '#EAF4ED').replace(accent, '#F5EDDA' if key=='patio' else '#EAF4ED')
    (EXPORTS/f'{key}-wordmark-inverse.svg').write_text(inverse)
    if key == 'patio':
        symbol='<path id="carved-j-outline" fill="#273B35" transform="translate(3 0)" d="M18 5H45A7 7 0 0 1 52 12V36C52 51 43 61 28 61C14 61 5 52 5 39A7 7 0 0 1 19 39C19 44 22 47 28 47C34 47 38 43 38 36V19H18A7 7 0 0 1 18 5Z"/>'
    else:
        symbol='<path id="j-aperture-compound-outline" fill="#EAF4ED" fill-rule="evenodd" d="M8 8H56V36C56 50 47 58 33 58H12V44H32C39 44 42 41 42 34V22H8ZM22 8H31L23 22H14Z"/>'
    preserve(MASTERS/f'{key}-compact-mark.svg',svg_start(64,64,'Símbolo de Juegamuchachón')+symbol+'</svg>')
    for suffix in ['compact-mark','favicon']:
        copyfile(MASTERS/f'{key}-compact-mark.svg',EXPORTS/f'{key}-{suffix}.svg')
    print(f'{key}: live/outlined wordmark, mono inverse, expanded native symbol/favicon')

# Native editable action sketches, deliberately distinct from later full game families.
def rect(x,y,w,h,fill,rx=0,stroke='none',sw=1):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def path(d,stroke,sw=4,fill='none',extra=''):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'
def circle(x,y,r,fill,stroke='none',sw=1):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def stamp(x,y,index,color,scale=1):
    shapes=[f'M{x} {y-12*scale}l{12*scale} {12*scale}l{-12*scale} {12*scale}l{-12*scale} {-12*scale}Z',f'M{x-10*scale} {y-10*scale}h{20*scale}M{x-10*scale} {y}h{20*scale}M{x-10*scale} {y+10*scale}h{20*scale}',f'M{x-10*scale} {y-10*scale}l{20*scale} {20*scale}M{x+10*scale} {y-10*scale}l{-20*scale} {20*scale}']
    return path(shapes[index%3],color,3*scale)
for key in ['patio','umbral']:
    patio=key=='patio'
    background,ink,cream,mint,coral,blue=('#E9DCC2','#273B35','#FFFAEF','#197C75','#A63D2B','#1D6E83') if patio else ('#081D22','#081D22','#EAF4ED','#59D8C4','#FF8062','#7696FF')
    # The complete apparatus is inside the frame; no implied full board/rules clone.
    rebulu=rect(0,0,600,400,background)
    if patio:
        rebulu+=path('M30 344L558 328L578 352L40 375Z','#B39C73',1,'#B39C73')+rect(55,31,490,318,ink,18)
    else:
        rebulu+=path('M0 0H105L52 400H0Z','#183B41',1,'#183B41')+path('M468 0H600V400H548Z','#102E34',1,'#102E34')+rect(55,31,490,318,'#102E34',2,'#64857F',2)
    for row in range(3):
        for col in range(6):
            x,y=76+col*75,53+row*88
            if row==1 and col in (2,3,4):
                rebulu+=rect(x,y,58,64,'#102E34' if not patio else '#162A25',3,mint,2)
                rebulu+=path(f'M{x+10} {y+53}L{x+46} {y+9}',mint,3)
                continue
            color=[cream,mint,coral,blue][(row+col)%4]
            if not patio:rebulu+=path(f'M{x} {y+62}L{x+8} {y+70}H{x+62}V{y+7}L{x+54} {y}Z','#64857F',1,'#183B41')
            rebulu+=rect(x,y,58,64,color,10 if patio else 2)
            rebulu+=stamp(x+29,y+31,(row+col)%3,ink if color!=coral or not patio else cream)
    # Offset adjacent pieces exchange, a just-cleared band and one dropping tile.
    rebulu+=rect(211,252,58,64,blue,10 if patio else 2)+stamp(240,283,0,cream)
    rebulu+=rect(300,266,58,64,coral,10 if patio else 2)+stamp(329,297,2,cream if patio else ink)
    rebulu+=path('M229 244H334M229 244L239 234M229 244L239 254M334 244L324 234M334 244L324 254',cream if not patio else coral,5)
    rebulu+=path('M105 163C212 178 325 164 470 174',mint,11 if patio else 5)
    rebulu+=rect(302,116,58,58,mint,9 if patio else 2)+stamp(331,145,0,cream if patio else ink)
    rebulu+=path('M331 95V108M325 101L331 108L337 101',cream if not patio else ink,3)
    title='Rebulú: intercambio, combinación y cascada'
    preserve(MASTERS/f'{key}-rebulu-vignette.svg',svg_start(600,400,title)+'<g id="editable-action-sketch">'+rebulu+'</g></svg>')
    bolas=rect(0,0,600,400,background)
    if patio:
        bolas+=rect(0,260,600,140,'#D8C5A2')+path('M0 270H600','#1D6E83',6)+rect(72,28,456,20,'#71523B',5)
    else:
        bolas+=path('M0 0H600L510 51H40Z','#64857F',1,'#183B41')+path('M35 40H58V400H15Z','#183B41',1,'#183B41')+path('M540 40H564L590 400H554Z','#183B41',1,'#183B41')
    balls=[(224,88,blue,1),(288,88,mint,0),(352,88,coral,2),(416,88,cream,1),(192,145,cream,0),(256,145,coral,2),(320,145,mint,0),(384,145,mint,0),(224,202,blue,1),(288,202,cream,2)]
    for x,y,color,index in balls:
        bolas+=circle(x+3,y+6,30,'#183B41' if not patio else '#B39C73')+circle(x,y,29,color,cream if patio else '#64857F',2)+stamp(x,y,index,ink if color!=coral or not patio else cream,.8)
        if patio:bolas+=path(f'M{x-19} {y-7}Q{x-20} {y-18} {x-9} {y-20}',cream,3)
    bolas+=path('M300 325L340 222',coral if not patio else ink,3,extra='stroke-dasharray="4 11"')
    bolas+=circle(326,256,24,mint,cream,2)+stamp(326,256,0,ink,.8)
    bolas+=circle(168,259,22,blue,cream,2)+stamp(168,259,1,cream,.7)+circle(210,282,21,coral,cream,2)+stamp(210,282,2,cream if patio else ink,.7)
    bolas+=path('M166 292V313M160 307L166 313L172 307M212 310V331M206 325L212 331L218 325',ink if patio else mint,3)
    if patio:
        bolas+=path('M267 344Q267 319 300 319Q333 319 333 344L345 365H255Z','#71523B',4,'#A97842')+circle(300,346,17,'#D8AD62',ink,3)
    else:
        bolas+=path('M265 344L280 321H318L337 345L348 367H254Z','#A7C0BB',4,'#183B41')+circle(300,344,14,'#64857F',cream,2)
        bolas+=path('M344 174L352 187L366 180M363 163L378 157M365 199L378 211',mint,4)
    title='¡Qué Bolas!: apunta, dispara y conecta un grupo'
    preserve(MASTERS/f'{key}-bolas-vignette.svg',svg_start(600,400,title)+'<g id="editable-action-sketch">'+bolas+'</g></svg>')
    for game in ['rebulu','bolas']:
        copyfile(MASTERS/f'{key}-{game}-vignette.svg',EXPORTS/f'{key}-{game}-vignette.svg')
    print(f'{key}: editable swap/cascade and aim/fire/match sketches exported')

# Full-frame, ratio-preserving derivatives; transparency stays real and unthresholded.
for key in ['patio','umbral']:
    for kind,sizes in [('host',[(640,'',88),(256,'-small',88)]),('culebreo',[(1200,'',88),(768,'-small',86)])]:
        source=MASTERS/f'{key}-{kind}-master-v1.png'
        if not source.exists():
            print(f'{source.name}: original not yet supplied; no substitute exported')
            continue
        image=Image.open(source)
        for width,suffix,quality in sizes:
            height=round(image.height*width/image.width)
            name='host' if kind=='host' else 'culebreo-cover'
            target=EXPORTS/f'{key}-{name}{suffix}.webp'
            image.resize((width,height),Image.Resampling.LANCZOS).save(target,format='WEBP',quality=quality,method=6,exact=True)
        print(f'{key}-{kind}: original registration/alpha preserved; two full-frame WebP sizes')
