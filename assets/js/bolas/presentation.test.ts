import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from './session.ts'
import {createState,position} from './engine.ts'
test('observed fire follows acceptance once and the round ends once at the original deadline',async()=>{
 let now=0;const events:unknown[]=[],view={draw(){},aim(){},cancel(){},destroy(){},async animate(){}}
 const session=createSession(view,{now:()=>now,seed:()=>17,change(){},observe:(e:unknown)=>events.push(e)})
 session.start();assert.deepEqual(events,[{type:'round-start'}])
 const shot=session.fire();void session.fire()
 assert.deepEqual(events,[{type:'round-start'},{type:'shot'}])
 now=3000;session.tick();await shot
 assert.equal(events.filter((e:any)=>e.type==='round-end').length,0)
 now=180000;session.tick();assert.equal(events.filter((e:any)=>e.type==='round-end').length,1)
 session.start();assert.equal(events.filter((e:any)=>e.type==='round-start').length,2)
 session.dispose();now+=100;session.tick();assert.equal(events.length,4)
})
test('actual early loss emits end once and later deadline does not repeat it; effects failure is isolated',()=>{
 let now=0,ends=0
 const session=createSession({draw(){},aim(){},async animate(){},destroy(){}},{now:()=>now,seed:()=>17,change(){},observe(e){if(e.type==='round-end')ends++;throw Error('optional sound failed')},createState(seed){
  const s=createState(seed);s.balls=[{id:1,i:12,j:24,key:'yellow',...position(s,12,24)}];return s
 }})
 session.start();session.tick();assert.equal(ends,1);now=180000;session.tick();assert.equal(ends,1);session.dispose()
})
test('restart and disposal invalidate late action observation and fixture factory is local/defaulted',async()=>{
 let now=0,release=()=>{},factoryCalls=0;const events:unknown[]=[]
 const session=createSession({draw(){},aim(){},cancel(){},destroy(){},animate:()=>new Promise<void>(r=>release=r)},
  {now:()=>now,seed:()=>7,change(){},observe:(e:unknown)=>events.push(e),createState(seed:number){factoryCalls++;return createState(seed)}})
 session.start();const firing=session.fire();now=260;session.tick();session.start();release();await firing;await Promise.resolve()
 assert.deepEqual(events,[{type:'round-start'},{type:'shot'},{type:'round-start'}]);assert.equal(factoryCalls,3)
 now=180000;session.tick();assert.equal(events.filter((e:any)=>e.type==='round-end').length,0)
 now=180260;session.tick();assert.equal(events.filter((e:any)=>e.type==='round-end').length,1)
 session.dispose();await session.fire();assert.equal(events.length,4)
})
