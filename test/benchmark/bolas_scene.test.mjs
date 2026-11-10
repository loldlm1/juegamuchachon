import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {createServer} from 'node:http'
import {execFileSync} from 'node:child_process'
import {chromium} from '@playwright/test'

// Actual unchanged scene and engine in one local ESM browser, no Phoenix/DB.
test('reduced motion preserves bounded shot availability and cancellation', {timeout:90000},async()=>{
 const root=resolve('.'),dir=await mkdtemp(join(tmpdir(),'bolas-cadence-')),entry=join(dir,'fixture.ts'),bundle=join(dir,'fixture.js')
 await writeFile(join(dir,'coverage_sanity.ts'),`export function exercised(flag:boolean) {
 function uncalled() {
  return 'INNER MUST STAY UNCOVERED'
 }
 if(flag) {
  return uncalled()
 }
 return 'outer ran'
}
`)
 await writeFile(entry,`import {createBoardView} from ${JSON.stringify(join(root,'assets/js/bolas/scene.ts'))}
import {createState,shoot} from ${JSON.stringify(join(root,'assets/js/bolas/engine.ts'))}
import {exercised} from './coverage_sanity.ts'
Object.assign(window,{fixture:{createBoardView,createState,shoot,sanity:exercised(false)}})
`)
 execFileSync(join(root,'_build/esbuild-linux-x64'),[entry,'--bundle','--target=es2022','--format=esm','--sourcemap=inline',`--outfile=${bundle}`],{stdio:'pipe'})
 const source=await readFile(bundle,'utf8'),css=await readFile(join(root,'design/identity/tokens.css'),'utf8')
 const server=createServer((req,res)=>{if(req.url==='/fixture.js'){res.setHeader('Content-Type','application/javascript');res.end(source)}else{res.setHeader('Content-Type','text/html');res.end(`<style>${css}#board{width:428px;height:955px}</style><div id="board" tabindex="0"></div><script type="module" src="/fixture.js"></script>`)}})
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const browser=await chromium.launch({headless:true}),context=await browser.newContext(),page=await context.newPage()
 try{
  await page.coverage.startJSCoverage({resetOnNavigation:false});await page.goto(`http://127.0.0.1:${server.address().port}`);await page.waitForFunction(()=>window.fixture)
  const times={}
  for(const mode of ['no-preference','reduce']){
   await page.emulateMedia({reducedMotion:mode})
   times[mode]=await page.evaluate(async()=>{
    const f=window.fixture,view=await f.createBoardView(document.getElementById('board'),{aim:()=>{},fire:()=>{},tick:()=>{}}),before=f.createState(7)
    before.balls=[];const action=f.shoot(before,-Math.PI/2).action
    if(!action)throw Error('Expected bounded source roof shot')
    view.draw(before);const started=performance.now();await view.animate(action,before);const elapsed=performance.now()-started
    const pending=view.animate(action,before);view.cancel();await pending;view.destroy();view.destroy()
    return {elapsed,canvases:document.querySelectorAll('canvas').length,sanity:f.sanity}
   })
  }
  assert.ok(times['no-preference'].elapsed>=600,'normal shot stages retain their bounded input envelope')
  assert.ok(times.reduce.elapsed>=600,'reduced visuals must not expose an earlier next shot')
  assert.equal(times.reduce.canvases,0);assert.equal(times['no-preference'].canvases,0)
  const entries=(await page.coverage.stopJSCoverage()).filter(e=>e.url.endsWith('/fixture.js'))
  assert.equal(entries.length,1);assert.equal(entries[0].source,source)
  if(process.env.BOLAS_CADENCE_DIR){
   const out=process.env.BOLAS_CADENCE_DIR;await mkdir(out,{recursive:true,mode:0o700})
   await writeFile(join(out,'fixture-served.js'),source,{mode:0o600});await writeFile(join(out,'bolas-native.json'),JSON.stringify({kind:'actual native ESM reduced-motion input envelope',entries}),{mode:0o600});await writeFile(join(out,'timings.json'),JSON.stringify({browser:browser.version(),times},null,2),{mode:0o600})
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true})}
})
