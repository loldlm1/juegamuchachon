import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountBolas} from './practice.ts'
class Root extends EventTarget {
  isConnected=true;dataset:Record<string,string>={};bolasCleanup?:()=>void
  textContent='';children:any[]=[]
  querySelector(){return new Root()}
  setAttribute(){}
  replaceChildren(...children:any[]){this.children=children}
}
test('Phoenix mounts the selected practice runtime once and disposes before navigation',async()=>{
  const old=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Root();let mounts=0,disposals=0,options:any
  const loader=async()=>({mountPractice:(host:any,opts:any)=>{assert.equal(host,root);options=opts;mounts++;return {ready:Promise.resolve(),dispose(){disposals++}}}})
  try{
    await mountBolas(root as any,loader as any);await mountBolas(root as any,loader as any)
    assert.equal(mounts,1);assert.match(options.assetBase,/\/games\/que-bolas\/0\.2\.0\/assets\/$/)
    window.dispatchEvent(new Event('phx:page-loading-start'))
    assert.equal(disposals,1);assert.equal(root.dataset.status,'disposed');assert.equal(root.bolasCleanup,undefined)
    window.dispatchEvent(new Event('pagehide'));assert.equal(disposals,1)
  }finally{(globalThis as any).window=old}
})
test('navigation before the runtime resolves cannot mount late content',async()=>{
  const old=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  let release:any,mounts=0;const root=new Root()
  try{
    const pending=mountBolas(root as any,()=>new Promise(r=>release=r))
    root.bolasCleanup!();release({mountPractice(){mounts++}});await pending
    assert.equal(mounts,0);assert.equal(root.dataset.status,'disposed')
    const detached=new Root();detached.isConnected=false
    await mountBolas(detached as any,async()=>({mountPractice(){mounts++}}) as any)
    assert.equal(mounts,0)
  }finally{(globalThis as any).window=old}
})
test('startup failure stays local and a later page mount can retry the selected loader',async()=>{
  const old=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Root();let disposed=0
  try{
    await mountBolas(root as any,async()=>{throw Error('unavailable')})
    assert.equal(root.dataset.status,'error');assert.match(root.textContent,/recarga/)
    assert.equal(root.bolasCleanup,undefined)
    await mountBolas(root as any,async()=>({mountPractice:()=>({ready:Promise.resolve(),dispose(){disposed++}})}) as any)
    root.bolasCleanup!();assert.equal(disposed,1)
  }finally{(globalThis as any).window=old}
})
