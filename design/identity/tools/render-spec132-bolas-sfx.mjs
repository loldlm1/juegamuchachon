// Reproducible offline audition sequence from the exact runtime Web Audio graph.
// No audio provider, microphone, gameplay execution, game clock or game RNG.
import {build} from 'esbuild'
import {chromium} from '@playwright/test'
import {createServer} from 'node:http'
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),temp=await mkdtemp(resolve(tmpdir(),'jm-spec132-bolas-sfx-'))
let browser,server
try{
  await build({entryPoints:[resolve(root,'standalone/audio.ts')],outfile:resolve(temp,'audio.js'),bundle:true,format:'esm',target:'es2022',logLevel:'silent'})
  const bundle=await readFile(resolve(temp,'audio.js'))
  server=createServer((request,response)=>{if(request.url==='/audio.js'){response.writeHead(200,{'Content-Type':'text/javascript'});response.end(bundle)}else if(request.url==='/'){response.writeHead(200,{'Content-Type':'text/html'});response.end('<!doctype html><title>Owned offline SFX export</title>')}else{response.writeHead(404);response.end()}})
  await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`)
  const facts=[]
  for(const candidate of ['patio','umbral']){
    const samples=await page.evaluate(async(candidate)=>{
      const {cueRecipe,startNote}=await import('/audio.js'),context=new OfflineAudioContext(1,48000*8,48000)
      const events=[{type:'round-start'},{type:'shot'},{type:'placement'},{type:'match',count:3},{type:'drop',count:2},{type:'special',kind:'bomb'},{type:'special',kind:'super'},{type:'special',kind:'timer'},{type:'round-end'}]
      for(const [i,event] of events.entries())for(const note of cueRecipe(candidate,event,'que-bolas'))startNote(context,{...note,delay:note.delay+.25+i*.8},1,()=>{})
      const buffer=await context.startRendering();return Array.from(buffer.getChannelData(0))
    },candidate)
    const wav=Buffer.alloc(44+samples.length*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(48000,24);wav.writeUInt32LE(96000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples.length*2,40)
    let peak=0,power=0;for(const [i,value] of samples.entries()){peak=Math.max(peak,Math.abs(value));power+=value*value;wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value))*32767),44+i*2)}
    const path=resolve(root,`exports/spec132/${candidate}-bolas-sfx.wav`);await writeFile(path,wav);facts.push({candidate,path,sampleRate:48000,channels:1,durationSeconds:8,peak,rms:Math.sqrt(power/samples.length),finite:samples.every(Number.isFinite),listened:false})
  }
  process.stdout.write(JSON.stringify(facts,null,2)+'\n')
}finally{await browser?.close();await new Promise(r=>server?server.close(r):r());await rm(temp,{recursive:true,force:true})}
