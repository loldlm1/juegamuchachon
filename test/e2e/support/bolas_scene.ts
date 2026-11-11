import type {Page} from '@playwright/test'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {expect} from './private'

// Disposable ESM entry imports the actual renderer/engine; no fixture globals ship.
export async function inspectBolasScene(page:Page,capturePath?:string){
 const root=resolve('.'),dir=mkdtempSync(join(tmpdir(),'bolas-scene-')),entry=join(dir,'fixture.ts'),bundle=join(dir,'fixture.js')
 writeFileSync(join(dir,'coverage_sanity.ts'),`export function exercised(flag:boolean) {
  function uncalled() {
    return 'INNER MUST STAY UNCOVERED'
  }
  if(flag) {
    return uncalled()
  }
  return 'outer ran'
}
`)
 writeFileSync(entry,`import {createBoardView} from ${JSON.stringify(join(root,'assets/js/bolas/scene.ts'))}
import {createState,attach} from ${JSON.stringify(join(root,'assets/js/bolas/engine.ts'))}
import {boardConfig} from ${JSON.stringify(join(root,'assets/js/bolas/boardConfig.ts'))}
import {exercised} from './coverage_sanity.ts'
Object.assign(window,{bolasFixture:{createBoardView,createState,attach,boardConfig,sanity:exercised(false)}})
`)
 execFileSync(join(root,'_build/esbuild-linux-x64'),[entry,'--bundle','--target=es2022','--format=esm','--sourcemap=inline',`--outfile=${bundle}`],{stdio:'pipe'})
 const source=readFileSync(bundle,'utf8')
 await page.route('**/__bolas_fixture.js',route=>route.fulfill({contentType:'application/javascript',body:source}))
 await page.evaluate(()=>{const url='/__bolas_fixture.js';return import(url)})
 if(capturePath){
  await page.evaluate(async()=>{
   const f=(window as any).bolasFixture,root=document.getElementById('bolas-practice') as any;root.bolasCleanup?.()
   const view=await f.createBoardView(document.getElementById('bolas-board')!,{aim:()=>{},fire:()=>{},tick:()=>{}})
   const state=f.createState(7),keys=['yellow','green','red','blue','bomb','super','timer']
   state.balls=keys.map((key,i)=>({id:i+1,i:i*2,j:0,key,x:-195+i*55,y:-925}))
   view.draw(state);view.aim(-1.2);(window as any).__glyphView=view
   const app=(window as any).__bolasApps.at(-1);app.stop();app.render()
  })
  await page.screenshot({path:capturePath,fullPage:true})
  await page.evaluate(()=>(window as any).__glyphView.destroy())
  rmSync(dir,{recursive:true,force:true});return
 }
 const result=await page.evaluate(async()=>{
  const f=(window as any).bolasFixture,root=document.getElementById('bolas-practice') as HTMLElement
  ;(root as any).bolasCleanup?.()
  const host=document.getElementById('bolas-board')!,view=await f.createBoardView(host,{aim:()=>{},fire:()=>{},tick:()=>{}})
  const state=f.createState(7),keys=['yellow','green','red','blue','bomb','super','timer']
  state.balls=keys.map((key,i)=>({id:i+1,i:i*2,j:0,key,x:-195+i*55,y:-925}))
  view.draw(state);view.aim(-1.2)
  const app=(window as any).__bolasApps.at(-1),field=app.stage.getChildByLabel('bolas-field',true)
  const stamps=field.children.map((p:any)=>p.children.length),count=field.children.length
  const newBall={id:88,i:8,j:1,key:'red',x:0,y:-880}
  const action={key:'red',path:[{x:0,y:-70},{x:20,y:-600},newBall],attached:newBall,matched:[state.balls[0],newBall],detached:[state.balls[1]],destroyed:[state.balls[4]],powers:['bomb'],scoreDelta:60,group:1}
  await view.animate(action,state)
  const old=view.animate(action,state);view.cancel();view.draw(state);await old
  const pending=view.animate(action,state);view.destroy();view.destroy();await pending
  const disposed=!app.stage&&!app.renderer&&!app.ticker
  const append=host.append;host.append=()=>{throw Error('owned host rejected canvas')}
  let failed=false
  try{await f.createBoardView(host,{aim:()=>{},fire:()=>{},tick:()=>{}})}catch(e){failed=(e as Error).message==='owned host rejected canvas'}finally{host.append=append}
  return {count,stamps,disposed,failed,canvases:host.querySelectorAll('canvas').length,sanity:f.sanity}
 })
 expect(result).toEqual({count:7,stamps:[2,2,2,2,2,2,2],disposed:true,failed:true,canvases:0,sanity:'outer ran'})
 // The bundle is held in the raw V8 capture; temporary local bytes are also archived.
 if(process.env.REBULU_COVERAGE_DIR)writeFileSync(join(process.env.REBULU_COVERAGE_DIR,'fixture-served.js'),source,{mode:0o600})
 rmSync(dir,{recursive:true,force:true})
}
