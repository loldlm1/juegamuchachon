import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountBolas} from './practice.ts'
class Element extends EventTarget {
 textContent='';disabled=false;hidden=false;isConnected=true;open=false;dataset:Record<string,string>={};attrs:Record<string,string>={};bolasCleanup?:()=>void;nodes=new Map<string,Element>()
 setAttribute(k:string,v:string){this.attrs[k]=v} focus(){} querySelector(k:string){if(!this.nodes.has(k))this.nodes.set(k,new Element());return this.nodes.get(k)!}
}
test('late startup is disposed once and a failed scene leaves retry/exit',async()=>{
 const old=(globalThis as any).window;(globalThis as any).window=new EventTarget()
 try{
  let resolve:any,destroyed=0;const root=new Element()
  const pending=mountBolas(root as any,async()=>({createBoardView:()=>new Promise(r=>{resolve=r})}))
  await Promise.resolve();root.bolasCleanup!();resolve({destroy:()=>destroyed++});await pending
  assert.equal(destroyed,1);assert.equal(root.dataset.status,'disposed')
  await mountBolas(root as any,async()=>({createBoardView:async()=>{throw Error('no renderer')}}))
  assert.equal(root.dataset.status,'error');assert.equal(root.querySelector('#bolas-start').textContent,'Volver a intentar')
  root.querySelector('#bolas-exit').dispatchEvent(new Event('click'));assert.equal(root.dataset.status,'disposed')
 }finally{(globalThis as any).window=old}
})
test('DOM aim/fire, menu Escape, restart, finite clock and navigation cleanup',async()=>{
 const old=(globalThis as any).window,oldNow=performance.now.bind(performance);(globalThis as any).window=new EventTarget()
 let now=0,callbacks:any,mounts=0,destroyed=0;performance.now=()=>now
 const root=new Element(),view={draw:()=>{},aim:()=>{},animate:async()=>{},cancel:()=>{},destroy:()=>destroyed++}
 const loader=async()=>({createBoardView:async(_:any,c:any)=>{mounts++;callbacks=c;return view}})
 try{
  await mountBolas(root as any,loader);await mountBolas(root as any,loader);assert.equal(mounts,1)
  root.querySelector('#bolas-start').dispatchEvent(new Event('click'));assert.equal(root.dataset.status,'playing')
  for(const name of ['left','right','fire'])root.querySelector(`#bolas-${name}`).dispatchEvent(new Event('click'))
  now+=260;callbacks.tick();await Promise.resolve();assert.equal(root.dataset.busy,'false')
  const key=(k:string,repeat=false)=>{const e=new Event('keydown',{cancelable:true});Object.assign(e,{key:k,repeat});root.querySelector('#bolas-board').dispatchEvent(e)}
  key('ArrowLeft');key('ArrowRight');key('Enter');key(' ',true);now+=260;callbacks.tick();await Promise.resolve()
  callbacks.aim(-1.3);callbacks.fire();now+=260;callbacks.tick();await Promise.resolve()
  root.querySelector('#bolas-menu').open=true;root.querySelector('#bolas-menu').dispatchEvent(new Event('toggle'))
  const escape=new Event('keydown',{cancelable:true});Object.assign(escape,{key:'Escape'});root.querySelector('#bolas-menu').dispatchEvent(escape)
  assert.equal(root.querySelector('#bolas-menu').open,false)
  root.querySelector('#bolas-menu').open=true;root.querySelector('#bolas-resume').dispatchEvent(new Event('click'));assert.equal(root.querySelector('#bolas-menu').open,false)
  now=60000;callbacks.tick();assert.match(root.querySelector('#bolas-phase').textContent,/Etapa 2 de 3/)
  now=120000;callbacks.tick();assert.match(root.querySelector('#bolas-phase').textContent,/Etapa 3 de 3/)
  now=180001;callbacks.tick();assert.equal(root.querySelector('#bolas-time').textContent,'0:00')
  root.querySelector('#bolas-restart').dispatchEvent(new Event('click'));assert.equal(root.querySelector('#bolas-score').textContent,'0')
  ;(globalThis as any).window.dispatchEvent(new Event('phx:page-loading-start'));assert.equal(destroyed,1)
 }finally{(globalThis as any).window=old;performance.now=oldNow}
})
