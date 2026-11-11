// Deterministic native exports. The shared model also draws the actual Pixi pieces/launcher.
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
import {ballShapes,launcherShapes,shapesSvg,customKeys} from '../standalone/bolas-model.ts'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const svg=(box:string,body:string,title:string,source='standalone/bolas-model.ts')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img"><title>${title}</title><metadata>Spec132 T04 proposal; pending T06; original native geometry from ${source}; no raster tracing.</metadata>${body}</svg>\n`
for(const candidate of ['patio','umbral'] as const){
 const save=(name:string,content:string,runtime=true)=>{if(process.argv.includes('--frames-only')&&name!=='frame')return;writeFileSync(resolve(root,`masters/spec132/${candidate}-bolas-${name}.svg`),content);if(runtime)writeFileSync(resolve(root,`exports/spec132/${candidate}-bolas-${name}.svg`),content)}
 const keys=[...customKeys,'super'] as const
 for(const key of keys)save(key,svg('-16.5 -16.5 33 33',`<g id="centred-${key}">${shapesSvg(ballShapes(candidate,key))}</g>`,key==='super'?'Limpiafila · dibujo funcional':`Bola ${key}`))
 save('balls',svg('0 0 330 100',keys.map((key,i)=>`<g id="${key}" transform="translate(${24+i*46} 26)">${shapesSvg(ballShapes(candidate,key))}</g><text x="${24+i*46}" y="65" text-anchor="middle" font-size="10">${key}</text>`).join(''),'Seis identidades propias y limpiafila funcional'),false)
 const p=candidate==='patio',rail=p?'#9D7950':'#38565B',edge=p?'#F1DFB3':'#B4C9C3',dark=p?'#4E4533':'#102B30'
 save('frame',svg('0 0 448 975',`<path fill="${rail}" fill-rule="evenodd" d="M0 0H448V975H0ZM10 10V965H438V10Z"/><path fill="${edge}" fill-rule="evenodd" d="M7 7H441V968H7ZM10 10V965H438V10Z"/><path fill="${dark}" d="M0 970H448V975H0Z"/>`,'Marco transparente: hueco 428 por 955 en 10,10','tools/export-spec132-bolas.ts under docs/work/spec132/t04-direction.md'))
 const launcher=launcherShapes(candidate)
 save('launcher',svg('-50 -60 100 100',`<g id="stationary" data-pivot="0,0">${shapesSvg(launcher.base)}</g><g id="rotating" data-pivot="0,0">${shapesSvg(launcher.barrel)}</g>`,'Lanzador con pivote 0,0'))
 save('launcher-specimen',svg('0 0 2140 330',[0,-45,-90,-135,-180].map((angle,i)=>{
  const radians=angle*Math.PI/180,guide=[]
  for(let d=62;d<190;d+=18)guide.push(`<path d="M${Math.cos(radians)*d} ${Math.sin(radians)*d}L${Math.cos(radians)*(d+8)} ${Math.sin(radians)*(d+8)}" fill="none" stroke="${p?'#FFFAEF':'#59D8C4'}" stroke-width="1.5"/>`)
  return `<g transform="translate(${214+i*428} 245)">${guide.join('')}${shapesSvg(launcher.base)}<g transform="rotate(${angle})">${shapesSvg(launcher.barrel)}</g>${shapesSvg(ballShapes(candidate,'green'))}<g transform="translate(-135 10)">${shapesSvg(ballShapes(candidate,'red'))}</g><g transform="translate(-89 10)">${shapesSvg(ballShapes(candidate,'blue'))}</g></g><text x="${214+i*428}" y="308" text-anchor="middle" font-size="14" fill="${p?'#FFFAEF':'#D8E8DC'}">${angle}° · actual y dos siguientes</text>`
 }).join(''),'Anclajes del lanzador y cola revelada; extremos 0 y -180 son muestras fuera del límite real'),false)
}
