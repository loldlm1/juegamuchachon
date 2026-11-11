// Native proof exports use the exact runtime geometry model and canonical role values.
// Node24's built-in TypeScript stripping; no application dependency or image generation.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
import {pieceShapes,shapesSvg,customTypes} from '../standalone/rebulu-model.ts'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),css=readFileSync(resolve(root,'tokens.css'),'utf8')
const start=(w,h,title)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img"><title>${title}</title>`
for(const candidate of ['patio','umbral']){
  const section=css.split(`[data-presentation="${candidate}"] {`)[1].split('}')[0],p=Object.fromEntries([...section.matchAll(/--rebulu-([\w-]+):\s*(#[a-f\d]+)/gi)].map(m=>[m[1],m[2]]))
  const out=resolve(root,'exports/spec132'),masters=resolve(root,'masters/spec132');mkdirSync(out,{recursive:true});mkdirSync(masters,{recursive:true})
  const symbols=customTypes.map(type=>`<symbol id="piece-${type}" viewBox="0 0 50 50"><g transform="translate(25 25)">${shapesSvg(pieceShapes(candidate,type,p))}</g></symbol>`).join('')
  let proof=start(840,750,`${candidate} · Rebulú · piezas representativas y registro`)+`<defs>${symbols}<pattern id="check" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#ddd"/><path d="M0 0h7v7H0zM7 7h7v7H7z" fill="#fff"/></pattern><filter id="grey"><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="840" height="750" fill="${p.field}"/>`
  let y=10
  for(const size of [100,50,35,28]){proof+=`<text x="10" y="${y+18}" fill="${p.light}" font-family="sans-serif" font-size="14">${size}px</text>`;customTypes.forEach((type,i)=>{proof+=`<use href="#piece-${type}" x="${90+i*120}" y="${y}" width="${size}" height="${size}"/>`});y+=size+26}
  for(const [index,bg] of [p.well,'#fff','#081D22','url(#check)'].entries())customTypes.forEach((type,i)=>{const x=90+i*120,row=430+index*52;proof+=`<rect x="${x}" y="${row}" width="45" height="45" fill="${bg}"/><use href="#piece-${type}" x="${x+5}" y="${row+5}" width="35" height="35" ${index===0?'filter="url(#grey)"':''}/>`})
  const octagon=Array.from({length:8},(_,i)=>`${Math.cos(Math.PI/8+i*Math.PI/4)*21},${Math.sin(Math.PI/8+i*Math.PI/4)*21}`).join(' ')
  const remainder=[
    '<path d="M0-22L22 18H-22Z" fill="#B9C5E5"/><path d="M-8 5L0-4L8 5" fill="none" stroke="#10132D" stroke-width="3"/>',
    '<path d="M-9-20H9V-9H20V9H9V20H-9V9H-20V-9H-9Z" fill="#6077A6"/><path d="M-5-5H5V5H-5Z" fill="#F7F9FF"/>',
    `<polygon points="${octagon}" fill="#10132D"/><path d="M0-12V12M-5-7L0-12L5-7M-5 7L0 12L5 7" fill="none" stroke="#F7F9FF" stroke-width="2.5"/>`,
    `<polygon points="${octagon}" fill="#10132D"/><g fill="none" stroke="#F7F9FF" stroke-width="2"><circle r="7"/></g><g fill="#F7F9FF"><circle cy="-13" r="2"/><circle cx="13" r="2"/><circle cy="13" r="2"/><circle cx="-13" r="2"/></g>`]
  remainder.forEach((drawing,i)=>{proof+=`<g id="functional-remainder-${[5,6,9,10][i]}" transform="translate(${115+i*160} 684)"><rect x="-25" y="-25" width="50" height="50" fill="${p.well}"/>${drawing}</g>`})
  proof+='<text x="10" y="740" fill="'+p.light+'" font-family="sans-serif" font-size="12">Resto funcional: 5 triángulo · 6 cruz · 9 columna · 10 color. No son piezas finales de esta propuesta.</text></svg>'
  writeFileSync(resolve(masters,`${candidate}-rebulu-pieces.svg`),proof+'\n');writeFileSync(resolve(out,`${candidate}-rebulu-pieces.svg`),proof+'\n')
  for(const type of customTypes)writeFileSync(resolve(out,`${candidate}-rebulu-piece-${type}.svg`),start(50,50,`Rebulú ${candidate} · tipo ${type} · ancla 25,25`)+`<g transform="translate(25 25)">${shapesSvg(pieceShapes(candidate,type,p))}</g></svg>\n`)
  let frame=start(374,474,`Rebulú ${candidate} · marco · hueco transparente350×450 en12,12`)
  // Four physical rails leave an actual transparent hole, independent of SVG fill-rule support.
  frame+=`<g fill="${p.rail}"><path d="M0 0H374V12H0Z M0 462H374V474H0Z M0 12H12V462H0Z M362 12H374V462H362Z"/></g>`
  if(candidate==='patio')frame+=`<path d="M5 5H369V469H5Z" fill="none" stroke="${p.cut}" stroke-width="2"/><path d="M12 462H374V474H0" fill="none" stroke="${p.side}" stroke-width="3"/><path d="M25 6H84 M111 7H151 M4 38V71 M367 342V391 M217 467H292 M6 7L11 13" fill="none" stroke="${p.side}" stroke-opacity=".35" stroke-width="1.5"/>`
  else frame+=`<path d="M2 472V2H372 M12 468H362" fill="none" stroke="${p.cut}" stroke-width="1.2"/><path d="M3 1V20H9V1 M365 1V20H371V1" fill="none" stroke="${p.dark}" stroke-width="2"/>`
  frame+='</svg>\n';writeFileSync(resolve(masters,`${candidate}-rebulu-frame.svg`),frame);writeFileSync(resolve(out,`${candidate}-rebulu-frame.svg`),frame)
}
