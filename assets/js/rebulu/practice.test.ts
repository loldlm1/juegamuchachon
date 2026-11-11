import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountRebulu} from './practice.ts'
class Element extends EventTarget {
  textContent='';disabled=false;hidden=false;isConnected=true;dataset:Record<string,string>={};attrs:Record<string,string>={}
  rebuluCleanup?:()=>void
  setAttribute(k:string,v:string){this.attrs[k]=v}
  focus(){}
  nodes=new Map<string,Element>()
  querySelector(key:string){if(!this.nodes.has(key))this.nodes.set(key,new Element());return this.nodes.get(key)!}
}

test('navigation during asynchronous Pixi startup destroys the late application exactly once',async()=>{
  const old=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  let resolve:(view:any)=>void=()=>{},destroyed=0
  const root=new Element()
  const pending=mountRebulu(root as any,async()=>({createBoardView:()=>new Promise(r=>{resolve=r})}))
  await Promise.resolve();root.rebuluCleanup!()
  resolve({destroy(){destroyed++}})
  await pending
  assert.equal(destroyed,1)
  assert.equal(root.dataset.status,'disposed')
  assert.equal(root.rebuluCleanup,undefined)
  ;(globalThis as any).window=old
})

test('a failed scene leaves retry and exit available',async()=>{
  const old=(globalThis as any).window;(globalThis as any).window=new EventTarget()
  const root=new Element()
  await mountRebulu(root as any,async()=>({createBoardView:async()=>{throw Error('renderer unavailable')}}))
  assert.equal(root.dataset.status,'error')
  assert.equal(root.querySelector('#rebulu-start').disabled,false)
  assert.equal(root.querySelector('#rebulu-start').textContent,'Volver a intentar')
  root.querySelector('#rebulu-exit').dispatchEvent(new Event('click'))
  assert.equal(root.dataset.status,'disposed')
  ;(globalThis as any).window=old
})

test('mounted DOM controls drive local play, keyboard, finite ending and restart, then detach',async()=>{
  const oldWindow=(globalThis as any).window, oldNow=performance.now.bind(performance),oldRandom=crypto.getRandomValues.bind(crypto)
  const events=new EventTarget();(globalThis as any).window=events
  let now=0,callbacks:any,mounts=0,destroyed=0
  performance.now=()=>now
  crypto.getRandomValues=((array:Uint32Array)=>{array[0]=7;return array}) as any
  const root=new Element(),view={draw:()=>{},select:()=>{},animate:async()=>{},destroy:()=>{destroyed++}}
  const loader=async()=>({createBoardView:async(_:any,c:any)=>{callbacks=c;mounts++;return view}})
  try {
    await mountRebulu(root as any,loader)
    await mountRebulu(root as any,loader)
    assert.equal(mounts,1)
    root.querySelector('#rebulu-start').dispatchEvent(new Event('click'))
    assert.equal(root.dataset.status,'playing')
    assert.equal(root.querySelector('#rebulu-phase').textContent,'1 de 3')
    now=60000;callbacks.tick();assert.equal(root.querySelector('#rebulu-phase').textContent,'2 de 3')
    now=120000;callbacks.tick();assert.equal(root.querySelector('#rebulu-phase').textContent,'3 de 3')
    const keyboard=(key:string,repeat=false)=>{const event=new Event('keydown',{cancelable:true});Object.assign(event,{key,repeat});root.querySelector('#rebulu-board').dispatchEvent(event)}
    keyboard('ArrowRight');keyboard('Enter');keyboard('Escape');keyboard('ArrowDown',true)
    assert.match(root.querySelector('#rebulu-cell').textContent,/columna 2/)
    const {newRound,legalSwap}=await import('./engine.ts');const state=newRound(7)
    outer:for(let row=0;row<9;row++)for(let column=0;column<7;column++)for(const to of [{row:row+1,column},{row,column:column+1}]){
      if(legalSwap(state.grid,{row,column},to)){callbacks.choose({row,column});callbacks.choose(to);break outer}
    }
    await Promise.resolve();assert.ok(Number(root.querySelector('#rebulu-score').textContent)>0)
    now=180001;callbacks.tick();assert.equal(root.dataset.status,'ended')
    assert.equal(root.querySelector('#rebulu-time').textContent,'0:00')
    root.querySelector('#rebulu-restart').dispatchEvent(new Event('click'))
    assert.equal(root.dataset.status,'playing');assert.equal(root.querySelector('#rebulu-score').textContent,'0')
    events.dispatchEvent(new Event('pagehide'))
    assert.equal(destroyed,1);assert.equal(root.dataset.status,'disposed')
    root.querySelector('#rebulu-start').dispatchEvent(new Event('click'))
    assert.equal(root.dataset.status,'disposed')
  }finally{(globalThis as any).window=oldWindow;performance.now=oldNow;crypto.getRandomValues=oldRandom}
})

test('restart remains available during a pending animation and discards its late completion',async()=>{
  const oldWindow=(globalThis as any).window,oldRandom=crypto.getRandomValues.bind(crypto)
  ;(globalThis as any).window=new EventTarget();crypto.getRandomValues=((a:Uint32Array)=>{a[0]=7;return a}) as any
  let callbacks:any,release=()=>{}
  const root=new Element(),view={draw:()=>{},select:()=>{},animate:()=>new Promise<void>(r=>{release=r}),cancel:()=>release(),destroy:()=>release()}
  try {
    await mountRebulu(root as any,async()=>({createBoardView:async(_:any,c:any)=>{callbacks=c;return view}}))
    root.querySelector('#rebulu-start').dispatchEvent(new Event('click'))
    const {newRound,legalSwap}=await import('./engine.ts'),grid=newRound(7).grid
    outer:for(let row=0;row<9;row++)for(let column=0;column<7;column++)for(const to of [{row:row+1,column},{row,column:column+1}]){
      if(legalSwap(grid,{row,column},to)){callbacks.choose({row,column});callbacks.choose(to);break outer}
    }
    assert.equal(root.dataset.busy,'true')
    assert.equal(root.querySelector('#rebulu-restart').disabled,false)
    root.querySelector('#rebulu-restart').dispatchEvent(new Event('click'))
    release();await Promise.resolve()
    assert.equal(root.dataset.busy,'false');assert.equal(root.dataset.status,'playing')
    assert.equal(root.querySelector('#rebulu-score').textContent,'0')
    root.rebuluCleanup!()
  }finally{(globalThis as any).window=oldWindow;crypto.getRandomValues=oldRandom}
})

test('a standalone fixture keeps its loader and deterministic seed when startup is retried',async()=>{
  const oldWindow=(globalThis as any).window,oldRandom=crypto.getRandomValues.bind(crypto)
  ;(globalThis as any).window=new EventTarget();crypto.getRandomValues=((a:Uint32Array)=>{a[0]=99;return a}) as any
  let attempts=0,drawn:any,destroyed=0
  const root=new Element(),view={draw:(state:any)=>{drawn=structuredClone(state)},select:()=>{},animate:async()=>{},destroy:()=>{destroyed++}}
  const loader=async()=>{attempts++;if(attempts===1)throw Error('fixture startup failure');return {createBoardView:async()=>view}}
  try {
    await mountRebulu(root as any,loader,{seed:()=>7})
    root.querySelector('#rebulu-start').dispatchEvent(new Event('click'))
    for(let i=0;i<8;i++)await Promise.resolve()
    assert.equal(attempts,2,'retry must use the selected local renderer, rather than the default application loader')
    const {newRound}=await import('./engine.ts')
    assert.deepEqual(drawn.grid,newRound(7).grid)
    root.querySelector('#rebulu-start').dispatchEvent(new Event('click'))
    assert.deepEqual(drawn.grid,newRound(7).grid)
    root.rebuluCleanup!();assert.equal(destroyed,1)
  }finally{root.rebuluCleanup?.();(globalThis as any).window=oldWindow;crypto.getRandomValues=oldRandom}
})
