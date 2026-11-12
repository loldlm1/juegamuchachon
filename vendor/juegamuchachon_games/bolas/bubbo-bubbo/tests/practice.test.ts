import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountBolas} from '../src/bolas/practice.ts'
class Element extends EventTarget {
 textContent='';disabled=false;hidden=false;isConnected=true;open=false;dataset:Record<string,string>={};attrs:Record<string,string>={};bolasCleanup?:()=>void;nodes=new Map<string,Element>()
 setAttribute(k:string,v:string){this.attrs[k]=v} getAttribute(k:string){return this.attrs[k]} focus(){} querySelector(k:string){if(!this.nodes.has(k))this.nodes.set(k,new Element());return this.nodes.get(k)!}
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
  ;(globalThis as any).window.dispatchEvent(new Event('pagehide'));assert.equal(destroyed,1)
 }finally{(globalThis as any).window=old;performance.now=oldNow}
})


test('exit aborts startup and retry preserves its explicit selected release',async()=>{
 const old=(globalThis as any).window;(globalThis as any).window=new EventTarget()
 const root=new Element();let signal:AbortSignal|undefined,release=()=>{},destroyed=0,attempts=0,base=''
 const loader=async()=>({createBoardView:async(_:unknown,__:unknown,options:any)=>{
  signal=options?.signal;base=options?.assetBase;attempts++
  if(attempts===1)throw Error('temporary renderer failure')
  await new Promise<void>(r=>release=r)
  return {draw:()=>{},aim:()=>{},animate:async()=>{},destroy:()=>destroyed++}
 }})
 try{
  await mountBolas(root as any,loader as any,{assetBase:'/releases/bolas/0.2.0/assets/'} as any)
  root.querySelector('#bolas-start').dispatchEvent(new Event('click'))
  await new Promise(r=>setImmediate(r))
  assert.equal(attempts,2)
  assert.equal(base,'/releases/bolas/0.2.0/assets/')
  assert.equal(root.querySelector('#bolas-start').disabled,true,'retry is disabled while its new startup is pending')
  assert.equal(root.dataset.status,'loading')
  root.bolasCleanup!()
  assert.equal(signal?.aborted,true,'startup receives an owned abort signal')
  release();await new Promise(r=>setImmediate(r))
  assert.equal(destroyed,1)
  assert.equal(root.dataset.status,'disposed')
 }finally{release();(globalThis as any).window=old}
})
