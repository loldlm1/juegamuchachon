import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from './session.ts'
test('local round aims, accepts one shot, freezes input while presenting and discards late effects on restart',async()=>{
 let now=0,release=()=>{},destroyed=0,last:any
 const view={draw:()=>{},aim:()=>{},cancel:()=>release(),animate:()=>new Promise<void>(r=>{release=r}),destroy:()=>{destroyed++}}
 const session=createSession(view,{now:()=>now,seed:()=>7,change:s=>last=s})
 assert.equal(last.status,'idle');session.start();assert.equal(last.status,'playing')
 session.aim(-1.2);const action=session.fire();assert.equal(last.busy,true)
 await session.fire();session.start();release();await action
 assert.equal(last.busy,false);assert.equal(last.score,0)
 now=180001;session.tick();assert.equal(last.status,'ended');assert.equal(last.remainingMs,0)
 session.dispose();session.dispose();assert.equal(destroyed,1)
})
test('time and loss continue independently; view failure ends safely and disposal wins startup work',async()=>{
 let now=0,last:any
 const session=createSession({draw:()=>{},aim:()=>{},animate:async()=>{throw Error('draw')},destroy:()=>{}},{now:()=>now,seed:()=>7,change:s=>last=s})
 session.aim(NaN);session.start();await session.fire();assert.equal(last.status,'error')
 session.start();now=1;session.tick();assert.ok(last.remainingMs<180000)
 session.dispose();session.start();session.aim(-1);await session.fire();session.tick();assert.equal(last.status,'disposed')
})
