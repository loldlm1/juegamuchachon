// Static native artifact proofs only. No game route, game clock, audio or renderer instrumentation.
import {chromium} from '@playwright/test'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),output=process.argv[2]
if(!output||!output.startsWith('/'))throw Error('Select a private absolute output directory')
await mkdir(output,{recursive:true,mode:0o700})
const sources=new Map(),proofs=[],sha=value=>createHash('sha256').update(value).digest('hex')
async function source(name){const path=resolve(root,name),bytes=await readFile(path);sources.set(name,{path:relative(root,path),bytes:bytes.length,sha256:sha(bytes)});return bytes}
async function uri(name){return `data:image/svg+xml;base64,${(await source(name)).toString('base64')}`}
const keys=['yellow','green','red','blue','bomb','timer','super'],sizes=[100,33,28,22]
const css=`*{box-sizing:border-box}html,body{margin:0}body{font:14px Arial,sans-serif;color:#142a2a;background:#e6e6e6}h1{font-size:24px;margin:0 0 12px}h2{font-size:17px;margin:12px 0}p{margin:6px 0}.sheet{padding:20px}.row{display:grid;grid-template-columns:120px repeat(7,1fr);gap:4px;margin-bottom:4px;align-items:center}.cell{min-height:70px;display:grid;place-items:center;padding:6px}.cell img{display:block}.light{background:#FFFAEF;color:#273B35}.dark{background:#081D22;color:#EAF4ED}.checker{background:conic-gradient(#bdbdbd 25%,#fff 0 50%,#bdbdbd 0 75%,#fff 0) 0 0/16px 16px}.gray img{filter:grayscale(1)}.titles{display:grid;grid-template-columns:1fr 1fr;gap:14px}.titlecell{padding:18px;display:grid;justify-items:start;gap:8px}.titlecell svg{display:block;height:auto}.frames{display:flex;gap:16px}.frame{padding:10px}.frame img{display:block;width:448px;height:975px}`
let browser
try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1200,height:900},deviceScaleFactor:1})
 await page.route('**/*',route=>route.abort())
 async function capture(name,html,width=1200,height=900,transparent=false){
  await page.setViewportSize({width,height});await page.setContent(`<!doctype html><html lang="es"><meta charset="utf-8"><style>${css}</style>${html}</html>`)
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
  const bytes=await page.screenshot({path:resolve(output,name),fullPage:true,omitBackground:transparent})
  proofs.push({path:name,bytes:bytes.length,sha256:sha(bytes),viewport:{width,height},transparent})
 }
 for(const candidate of ['patio','umbral']){
  const urls=await Promise.all(keys.map(key=>uri(`exports/spec132/${candidate}-bolas-${key}.svg`)))
  let body=`<main class="sheet"><h1>${candidate} · identidades nativas · T04 propuesto</h1><p>Seis identidades propias y super funcional. Caja común 33×33; centro 0,0; radio visible 15,45.</p><div class="row"><b>Tamaño / superficie</b>${keys.map(k=>`<b>${k}</b>`).join('')}</div>`
  for(const size of sizes)for(const [surface,label] of [['light','Luz'],['dark','Oscuro'],['checker','Cuadrícula'],['light gray','Grises']])body+=`<div class="row"><b>${size}px · ${label}</b>${urls.map(url=>`<div class="cell ${surface}" style="height:${Math.max(70,size+16)}px"><img src="${url}" width="${size}" height="${size}" alt=""></div>`).join('')}</div>`
  await capture(`${candidate}-balls-sizes.png`,body+'</main>')
  for(const [i,key] of keys.entries())await capture(`${candidate}-${key}-alpha.png`,`<style>body{background:transparent}</style><img src="${urls[i]}" width="33" height="33" style="display:block">`,33,33,true)
  const frame=await uri(`exports/spec132/${candidate}-bolas-frame.svg`)
  await capture(`${candidate}-frame-alpha.png`,`<style>body{background:transparent}</style><img src="${frame}" width="448" height="975" style="display:block">`,448,975,true)
  await capture(`${candidate}-frame-surfaces.png`,`<main class="sheet"><h1>${candidate} · marco nativo completo</h1><p>448×975 · hueco transparente 428×955 en 10,10. Una unidad por píxel.</p><div class="frames">${['light','dark','checker'].map(s=>`<div class="frame ${s}"><img src="${frame}"></div>`).join('')}</div></main>`,1480,1050)
  const launcher=await uri(`masters/spec132/${candidate}-bolas-launcher-specimen.svg`)
  await capture(`${candidate}-launcher-anchors.png`,`<main class="sheet"><h1>${candidate} · lanzador y cola · anclajes</h1><p>Escala 1:1. Verde actual; roja siguiente 1 y azul siguiente 2. Guía real 62..190. 0°/−180° son pruebas fuera del límite de entrada.</p><div class="dark"><img src="${launcher}" width="2140" height="330" style="display:block"></div></main>`,2180,450)
  const fontName=candidate==='patio'?'fraunces':'archivo',font=await source(`fonts/spec132/${fontName}.woff2`),family=candidate==='patio'?'Fraunces':'Archivo'
  let titles=`<style>@font-face{font-family:${family};src:url(data:font/woff2;base64,${font.toString('base64')});font-weight:100 900;font-stretch:62% 125%}</style><main class="sheet"><h1>${candidate} · título exacto / fuentes locales</h1><p>Contornos y texto editable; acento separado. 150 / 210 / 280 CSSpx; original e inverso monocromo en superficies opuestas.</p><div class="titles">`
  for(const [kind,label] of [['outlined','Contornos'],['text','Texto editable']])for(const inverse of [false,true]){
   const suffix=inverse?(kind==='text'?'text-inverse':'inverse'):kind,raw=(await source(`masters/spec132/${candidate}-bolas-title-${suffix}.svg`)).toString()
   const surface=candidate==='patio'?(inverse?'dark':'light'):(inverse?'light':'dark')
   titles+=`<section class="titlecell ${surface}"><h2>${label} · ${inverse?'inverso':'original'}</h2>${[150,210,280].map(size=>raw.replace('<svg ',`<svg style="width:${size}px" `)).join('')}</section>`
  }
  await capture(`${candidate}-titles.png`,titles+'</div></main>',1000,620)
 }
 for(const name of ['standalone/bolas-model.ts','standalone/bolas-art.ts','tools/export-spec132-bolas.ts','tools/export-spec132-bolas.py','tools/prove-spec132-bolas.mjs'])await source(name)
 await writeFile(resolve(output,'native-proof-bindings.json'),JSON.stringify({kind:'static-native-artifact-proofs',gameJourney:false,listened:false,browser:browser.version(),deviceScaleFactor:1,sourceRoot:root,sources:[...sources.values()],proofs},null,2)+'\n',{mode:0o600})
 process.stdout.write(JSON.stringify({output,proofCount:proofs.length,sourceCount:sources.size,browser:browser.version()})+'\n')
}finally{await browser?.close()}
