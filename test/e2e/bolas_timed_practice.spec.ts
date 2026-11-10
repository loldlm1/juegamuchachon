import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'
import {startSourceCoverage} from './support/source-coverage'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'

const capturedPages=new WeakSet()
async function capture(page:any){
 const evidence=process.env.REBULU_COVERAGE_DIR
 if(!evidence||capturedPages.has(page))return
 const entries=(await page.coverage.stopJSCoverage()).filter(e=>/\/(?:assets\/js\/app|__bolas_timed)\.js$/.test(new URL(e.url).pathname))
 writeFileSync(join(evidence,'bolas-native.json'),JSON.stringify({kind:'actual Phoenix DOM and controlled actual Pixi/session/practice ESM',entries}),{mode:0o600})
 capturedPages.add(page)
 expect(entries.some(e=>e.url.endsWith('/__bolas_timed.js')&&typeof e.source==='string'&&e.source.length>0)).toBe(true)
 expect(entries.some(e=>e.url.endsWith('/assets/js/app.js')&&typeof e.source==='string'&&e.source.length>0)).toBe(true)
}
test.afterEach(async({page})=>capture(page))

test('short actual Pixi finite practice keeps captured clocks, freeze/loss/ending and restart/exit',async({page})=>{
 test.setTimeout(120000)
 const errors:string[]=[],traffic:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/\/game(?:\?|\/)|\/salas\/.*\/(entrar|salir)|\/practica\/que-bolas\/(completar|result)/.test(r.url()))traffic.push(r.url())})
 await registerAndConfirm(page,'bolastimed')
 await page.addInitScript(()=>{(window as any).__bolasApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__bolasApps.push(app)})
 await startSourceCoverage(page);await page.goto('/practica/que-bolas')
 const evidence=process.env.REBULU_COVERAGE_DIR
 if(evidence){
  mkdirSync(evidence,{recursive:true,mode:0o700})
  for(const [url,name]of [['/assets/js/app.js','app-served.js'],['/assets/css/app.css','app-served.css']]){
   const response=await page.request.get(url);expect(response.ok()).toBe(true);writeFileSync(join(evidence,name),await response.body(),{mode:0o600})
  }
 }
 const root=page.locator('#bolas-practice'),board=page.locator('#bolas-board')
 await expect(page.locator('#bolas-start')).toBeEnabled()
 // One disposable ESM wraps actual modules and real served DOM. Controlled fixture state never ships.
 const dir=mkdtempSync(join(tmpdir(),'bolas-timed-')),entry=join(dir,'fixture.ts'),bundle=join(dir,'fixture.js'),base=resolve('.')
 writeFileSync(join(dir,'coverage_sanity.ts'),`export function exercised(flag:boolean) {
 function uncalled() {
  return 'INNER MUST STAY UNCOVERED'
 }
 if(flag) {
  return uncalled()
 }
 return 'outer ran'
}`)
 writeFileSync(entry,`import {mountBolas} from ${JSON.stringify(join(base,'assets/js/bolas/practice.ts'))}
import {createBoardView} from ${JSON.stringify(join(base,'assets/js/bolas/scene.ts'))}
import {createState,attach,position} from ${JSON.stringify(join(base,'assets/js/bolas/engine.ts'))}
import {exercised} from './coverage_sanity.ts'
const root=document.getElementById('bolas-practice') as any;root.bolasCleanup()
let now=0,callbacks:any,app:any,state:any,next:any,lastBefore:any,actions:any[]=[]
performance.now=()=>now
await mountBolas(root,async()=>({createBoardView:async(host:any,c:any)=>{
 callbacks=c;const view=await createBoardView(host,c);app=(window as any).__bolasApps.at(-1);app.stop()
 return {...view,draw(s:any){if(next){Object.assign(s,next);next=null}state=s;view.draw(s)},animate(a:any,b:any){lastBefore=b;actions.push(a);return view.animate(a,b)}}
}}))
function fixture(cells:any[],extra:any={}){const s={...createState(17),balls:[],topParity:0,pressureStarted:false,...extra};s.balls=cells.map(([i,j,key],n)=>({id:n+1,i,j,key,...position(s,i,j)}));s.nextId=cells.length+1;return s}
Object.assign(window,{bolasTimed:{sanity:exercised(false),set(s:any){next=s},get state(){return state},get lastBefore(){return lastBefore},get actions(){return actions},fixture,attach,createState,step(ms:number){now+=ms;callbacks.tick();app.ticker.update(now);app.render()},render(){app.render()},runtime(){const gl=app.renderer.gl,debug=gl.getExtension('WEBGL_debug_renderer_info');return {type:app.renderer.type,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}}}})
`)
 execFileSync(join(base,'_build/esbuild-linux-x64'),[entry,'--bundle','--target=es2022','--format=esm','--sourcemap=inline',`--outfile=${bundle}`],{stdio:'pipe'})
 const source=readFileSync(bundle,'utf8')
 if(evidence)writeFileSync(join(evidence,'fixture-served.js'),source,{mode:0o600})
 await page.route('**/__bolas_timed.js',route=>route.fulfill({contentType:'application/javascript',body:source}))
 await page.evaluate(()=>import('/__bolas_timed.js'))
 await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
 await board.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
 await expect(root).toHaveAttribute('data-busy','true')
 await page.evaluate(()=>{const f=(window as any).bolasTimed;f.step(260)})
 for(const ms of [260,90,100,220])await page.evaluate(async ms=>{(window as any).bolasTimed.step(ms);await Promise.resolve()},ms)
 await expect(root).toHaveAttribute('data-busy','false')
 await page.evaluate(()=>{const f=(window as any).bolasTimed;f.set({...f.createState(7),elapsedMs:59999,remainingMs:120001})})
 await page.getByRole('button',{name:'Volver a practicar',exact:true}).click()
 await page.evaluate(()=>(window as any).bolasTimed.step(1));await expect(page.locator('#bolas-phase')).toContainText('Etapa 2 de 3')
 await page.evaluate(()=>(window as any).bolasTimed.step(60000));await expect(page.locator('#bolas-phase')).toContainText('Etapa 3 de 3')
 // Real timer attachment, then the real session clock: pressure alone pauses across the minute.
 await page.evaluate(()=>{const f=(window as any).bolasTimed,s=f.fixture([[2,0,'timer'],[10,0,'green']],{elapsedMs:59000,remainingMs:121000,pressureStarted:true,rowElapsedMs:1000});f.set(f.attach(s,3,1,'red').state)})
 await page.getByRole('button',{name:'Volver a practicar',exact:true}).click()
 await expect(page.locator('#bolas-freeze')).toContainText('Descenso congelado')
 await page.evaluate(()=>(window as any).bolasTimed.step(5000));await expect(page.locator('#bolas-phase')).toContainText('Etapa 2 de 3')
 expect(await page.evaluate(()=>(window as any).bolasTimed.state.rowElapsedMs)).toBe(1000)
 await expect(page.locator('#bolas-time')).toHaveText('1:56')
 await page.evaluate(()=>{const f=(window as any).bolasTimed,s=f.fixture([[2,0,'green']],{score:150});s.balls[0].y=-160;f.set(s)})
 await page.getByRole('button',{name:'Volver a practicar',exact:true}).click();await page.evaluate(()=>(window as any).bolasTimed.step(0))
 await expect(root).toHaveAttribute('data-status','lost');await expect(page.locator('#bolas-status')).toContainText('Tu puntuación está fijada')
 await expect(page.locator('#bolas-danger')).toBeVisible();await expect(page.locator('#bolas-fire')).toBeDisabled()
 await page.evaluate(()=>(window as any).bolasTimed.step(120000));await expect(page.locator('#bolas-score')).toHaveText('150')
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.evaluate(()=>{const f=(window as any).bolasTimed;f.set({...f.createState(7),elapsedMs:179999,remainingMs:1})})
 await page.getByRole('button',{name:'Volver a practicar',exact:true}).click();await page.getByRole('button',{name:'Disparar',exact:true}).click()
 await page.evaluate(()=>(window as any).bolasTimed.step(1))
 await expect(page.locator('#bolas-time')).toHaveText('0:00');await expect(root).toHaveAttribute('data-status','ending')
 const final=await page.evaluate(()=>{const f=(window as any).bolasTimed;return {score:Number(document.getElementById('bolas-score')!.textContent),phase:f.actions.at(-1).phase,elapsed:f.lastBefore.elapsedMs}})
 expect(final.phase).toBe(3);expect(final.elapsed).toBe(180000)
 for(const ms of [260,90,100,220])await page.evaluate(async ms=>{(window as any).bolasTimed.step(ms);await Promise.resolve()},ms)
 await expect(root).toHaveAttribute('data-status','ended');await expect(page.locator('#bolas-score')).toHaveText(String(final.score))
 expect(await page.evaluate(()=>(window as any).bolasTimed.state.pendingShot)).toBe(null)
 await page.getByRole('button',{name:'Volver a practicar',exact:true}).click();await expect(page.locator('#bolas-time')).toHaveText('3:00')
 if(evidence){
  mkdirSync(evidence,{recursive:true,mode:0o700});writeFileSync(join(evidence,'fixture-served.js'),source,{mode:0o600})
  for(const [url,name]of [['/assets/js/app.js','app-served.js'],['/assets/css/app.css','app-served.css']]){
   const response=await page.request.get(url);expect(response.ok()).toBe(true);writeFileSync(join(evidence,name),await response.body(),{mode:0o600})
  }
  writeFileSync(join(evidence,'runtime.json'),JSON.stringify({browser:page.context().browser()?.version(),viewport:page.viewportSize(),runtime:await page.evaluate(()=>(window as any).bolasTimed.runtime()),final}),{mode:0o600})
  await page.evaluate(()=>(window as any).bolasTimed.render());await page.screenshot({path:join(evidence,'timed-state.png'),fullPage:true})
 }
 await capture(page)
 await page.getByRole('link',{name:'Salir de práctica',exact:true}).click();await expect(page).toHaveURL(/\/$/)
 expect(errors).toEqual([]);expect(traffic).toEqual([]);rmSync(dir,{recursive:true,force:true})
})
