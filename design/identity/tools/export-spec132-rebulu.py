#!/usr/bin/env python3
"""Local title/font outlines and full-frame WebP derivatives; never generates or changes originals.
uv run --no-project --with fonttools==4.68.0 --with brotli==1.2.1 --with pillow==13.0.0 python design/identity/tools/export-spec132-rebulu.py
"""
from pathlib import Path
from xml.sax.saxutils import escape
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
for candidate,label,font_file,axes,ink,accent in [
    ('patio','Rebulú','fraunces/Fraunces[SOFT,WONK,opsz,wght].ttf',{'wght':800,'SOFT':80,'WONK':1,'opsz':72},'#273B35','#A63D2B'),
    ('umbral','REBULÚ','archivo/Archivo[wdth,wght].ttf',{'wght':800,'wdth':75},'#EAF4ED','#FF8062'),
]:
    font=instantiateVariableFont(TTFont(ROOT/'fonts/spec132'/font_file,recalcTimestamp=False),axes)
    glyphs,cmap=font.getGlyphSet(),font.getBestCmap();scale=72/font['head'].unitsPerEm
    x=8;baseline=86;paths=[];live=[];original='';accent_path='';gap=0;lowest=baseline
    for i,char in enumerate(label):
        base='u' if char=='ú' else 'U' if char=='Ú' else char
        name=cmap[ord(base)];pen=SVGPathPen(glyphs);glyphs[name].draw(pen)
        # The neighbouring u/l pair alone takes the small approved step.
        y=baseline+(1 if candidate=='patio' and i==3 else -1 if candidate=='patio' and i==4 else 0)
        glyph_bounds=BoundsPen(glyphs);glyphs[name].draw(glyph_bounds);lowest=max(lowest,y-glyph_bounds.bounds[1]*scale)
        transform=f'translate({x:.4f} {y}) scale({scale:.8f} {-scale:.8f})'
        paths.append(f'<path id="glyph-{i}" transform="{transform}" d="{pen.getCommands()}"/>')
        settings=','.join(f'"{key}" {value}' for key,value in axes.items());family='Fraunces' if candidate=='patio' else 'Archivo'
        live.append(f'<text id="live-glyph-{i}" x="{x:.4f}" y="{y}" font-size="72" font-family="{family}" font-weight="800" font-kerning="none" style="font-variation-settings:{escape(settings,{chr(34):"&quot;"})}">{base}</text>')
        if char in ('ú','Ú'):
            original_pen=SVGPathPen(glyphs);glyphs[cmap[ord(char)]].draw(original_pen)
            original=f'<path id="original-accented-source-glyph" transform="{transform}" d="{original_pen.getCommands()}"/>'
            bounds=BoundsPen(glyphs);glyphs[name].draw(bounds);accent_bounds=BoundsPen(glyphs);glyphs[cmap[ord(char)]].draw(accent_bounds)
            left,bottom,right,top=bounds.bounds;mid=(left+right)/2;units=font['head'].unitsPerEm;low=top+units*.04;high=accent_bounds.bounds[3];w=units*.13
            d=f'M{mid-w*.45} {low} L{mid+w*.3} {high} L{mid+w*.85} {high} L{mid+w*.05} {low} Z'
            accent_path=f'<path id="separate-acute" transform="{transform}" d="{d}" fill="{accent}"/>'
        if i==2:gap=x+glyphs[name].width*scale
        x+=glyphs[name].width*scale
    width=x+8;height=104
    rule_y=lowest+3+.6
    rule=f'<path id="aperture-rule" d="M8 {rule_y:.4f}H{gap-3:.4f} M{gap+3:.4f} {rule_y:.4f}H{x:.4f}" fill="none" stroke="#59D8C4" stroke-width="1.2"/>' if candidate=='umbral' else ''
    start=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:.4f} {height}" role="img"><title>{label} · {candidate} · título nativo</title><defs>{original}</defs>'
    outline=start+f'<desc>Outlined glyph paths; exact original accent retained in defs; separate editable acute. Source font and axes remain in the sibling live-text source.</desc><g fill="{ink}">'+''.join(paths)+'</g>'+accent_path+rule+'</svg>\n'
    text=start+f'<desc>Live per-glyph text; requires the retained local variable font; separate editable acute and baseline positions.</desc><g fill="{ink}">'+''.join(live)+'</g>'+accent_path+rule+'</svg>\n'
    (ROOT/f'masters/spec132/{candidate}-rebulu-title-outlined.svg').write_text(outline)
    (ROOT/f'masters/spec132/{candidate}-rebulu-title-text.svg').write_text(text)
    (ROOT/f'exports/spec132/{candidate}-rebulu-title.svg').write_text(outline)
    opposite='#F5EDDA' if candidate=='patio' else '#081D22'
    (ROOT/f'masters/spec132/{candidate}-rebulu-title-inverse.svg').write_text(outline.replace(ink,opposite).replace(accent,opposite).replace('#59D8C4',opposite))
    master=ROOT/f'masters/spec132/{candidate}-rebulu-master-v1.png'
    if master.exists():
        with Image.open(master) as source:
            for suffix,size,quality in [('',(1200,800),88),('-small',(768,512),86)]:
                source.resize(size,Image.Resampling.LANCZOS).save(ROOT/f'exports/spec132/{candidate}-rebulu-cover{suffix}.webp',quality=quality,method=6)
