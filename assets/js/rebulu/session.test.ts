import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from './session.ts'

test('presentation observes confirmed selection, swap acceptance, phase and one finite ending without driving rules',async()=>{
  let now=0
  const events:any[]=[]
  const session=createSession({draw:()=>{},select:()=>{},animate:async()=>{},destroy:()=>{}},
    {now:()=>now,seed:()=>7,change:()=>{},observe:(event:any)=>events.push(event)} as any)
  assert.deepEqual(events,[])
  session.start();session.move(0,1);session.cancel()
  await session.choose({row:0,column:0});await session.choose({row:0,column:1})
  assert.deepEqual(events.map(e=>e.type),['round-start','select','swap-rejected'])
  await session.choose({row:0,column:1});await session.choose({row:1,column:1})
  assert.equal(session.snapshot().score,24)
  assert.equal(events.filter(e=>e.type==='swap-accepted').length,1)
  now=60000;session.tick();session.tick()
  assert.deepEqual(events.filter(e=>e.type==='phase'),[{type:'phase',phase:2}])
  now=180000;session.tick();session.tick()
  assert.equal(events.filter(e=>e.type==='round-end').length,1)
  session.start();now=360000;session.tick()
  assert.equal(events.filter(e=>e.type==='round-start').length,2)
  assert.equal(events.filter(e=>e.type==='round-end').length,2)
  session.dispose();const count=events.length;session.start();session.tick()
  assert.equal(events.length,count)
})

test('local reviewer round factory is reused on restart and presentation failures cannot change mechanics',async()=>{
  const {newRound,SPECIAL}=await import('./engine.ts')
  let calls=0
  const session=createSession({draw:()=>{},select:()=>{},animate:async()=>{},destroy:()=>{}},
    {now:()=>0,seed:()=>7,change:()=>{},createRound:(seed:number)=>{calls++;const round=newRound(seed);round.grid[4][3]=SPECIAL.blast;return round},observe:()=>{throw Error('audio unavailable')}} as any)
  session.start();assert.equal(session.snapshot().grid[4][3],SPECIAL.blast)
  await session.choose({row:4,column:3});assert.ok(session.snapshot().score>0)
  session.start();assert.equal(session.snapshot().grid[4][3],SPECIAL.blast);assert.equal(calls,3)
  session.dispose()
})

test('deadline during animation closes input, then reveals the fixed ending; restart cancels it',async()=>{
  let now=0,current:any,release=()=>{},draws=0,cancelled=0
  const session=createSession({draw:()=>{draws++},select:()=>{},animate:()=>new Promise<void>(r=>{release=r}),
    cancel:()=>{cancelled++;release()},destroy:()=>release()},{now:()=>now,seed:()=>7,change:s=>{current=s}})
  session.start();now=59999;session.tick()
  // Upstream-seeded fixture: this exchange forms row1's horizontal three.
  await session.choose({row:0,column:1})
  const pending=session.choose({row:1,column:1})
  assert.equal(current.busy,true)
  assert.ok(current.score>0)
  now=120000;session.tick();assert.equal(current.phase,3)
  now=180000;session.tick()
  assert.equal(current.status,'ending');assert.match(current.message,/Terminando la jugada/)
  const points=current.score,rendered=draws
  await session.choose({row:0,column:1});assert.equal(current.score,points);assert.equal(draws,rendered)
  release();await pending
  assert.equal(current.status,'ended');assert.equal(current.busy,false);assert.equal(current.score,points)
  session.start();await session.choose({row:0,column:1})
  const old=session.choose({row:1,column:1});session.start();await old
  assert.equal(current.status,'playing');assert.equal(current.score,0);assert.equal(current.remainingMs,180000)
  assert.ok(cancelled>=3);session.dispose()
})

test('one finite session owns its clock, input, animation and restart; disposal is terminal', async () => {
  let now=0, destroyed=0, render=0, ticks:()=>void=()=>{}, time=0, score=0, status=''
  const view={draw:()=>{render++}, animate:async()=>{}, select:()=>{}, destroy:()=>{destroyed++}}
  const session=createSession(view,{now:()=>now,seed:()=>4,change:s=>{time=s.remainingMs;score=s.score;status=s.status}})
  assert.equal(status,'idle')
  session.start(); assert.equal(status,'playing'); assert.equal(time,180000)
  now=180001; session.tick(); assert.equal(status,'ended'); assert.equal(time,0)
  const oldRender=render
  await session.choose({row:0,column:0})
  assert.equal(render,oldRender)
  session.start(); assert.equal(time,180000); assert.equal(score,0)
  session.dispose(); assert.equal(destroyed,1)
  session.dispose();session.start();session.tick();await session.choose({row:0,column:0})
  assert.equal(destroyed,1); assert.equal(status,'disposed')
})

test('exit during a pending animation prevents the old scene rendering again', async () => {
  let release:()=>void=()=>{}, render=0
  const view={draw:()=>{render++},animate:()=>new Promise<void>(r=>{release=r}),select:()=>{},destroy:()=>release()}
  const session=createSession(view,{now:()=>0,seed:()=>7,change:()=>{}})
  session.start()
  // A legal action is found through the public local snapshot, never a competitive endpoint.
  const state=session.snapshot()
  const {legalSwap}=await import('./engine.ts')
  let from={row:0,column:0},to=from
  outer:for(let r=0;r<9;r++)for(let c=0;c<7;c++)for(const p of [{row:r+1,column:c},{row:r,column:c+1}]){
    if(legalSwap(state.grid,{row:r,column:c},p)){from={row:r,column:c};to=p;break outer}
  }
  await session.choose(from)
  const action=session.choose(to)
  session.dispose();const after=render;release();await action
  assert.equal(render,after)
})

test('keyboard cursor, cancellation, invalid move feedback and animation failure stay usable', async () => {
  let current:any,marks=0
  const view={draw:()=>{},animate:async()=>{throw Error('local renderer failed')},select:()=>{marks++},destroy:()=>{}}
  const session=createSession(view,{now:()=>0,seed:()=>7,change:s=>{current=s}})
  assert.equal(session.move(1,1),undefined)
  session.start()
  assert.deepEqual(session.move(-1,-1)?.cursor,{row:0,column:0})
  assert.deepEqual(session.move(99,99)?.cursor,{row:8,column:6})
  session.cancel();assert.ok(marks>0)
  await session.choose({row:-1,column:0})
  await session.choose({row:0,column:0});await session.choose({row:8,column:6})
  assert.match(current.message,/no forma/)
  const {legalSwap}=await import('./engine.ts'),state=session.snapshot()
  outer:for(let row=0;row<9;row++)for(let column=0;column<7;column++)for(const to of [{row:row+1,column},{row,column:column+1}]){
    const from={row,column}
    if(legalSwap(state.grid,from,to)){await session.choose(from);await session.choose(to);break outer}
  }
  assert.equal(current.status,'ended')
  assert.match(current.message,/No pudimos/)
  session.start();assert.equal(current.status,'playing')
  session.dispose();session.cancel()
})

test('an invalid adjacent swap visibly returns without changing score or board',async()=>{
  let seen:any[]=[]
  const session=createSession({draw:()=>{},select:()=>{},animate:async frames=>{seen=frames},destroy:()=>{}},{now:()=>0,seed:()=>7,change:()=>{}})
  session.start();const before=session.snapshot()
  const {legalSwap}=await import('./engine.ts')
  outer:for(let row=0;row<9;row++)for(let column=0;column<6;column++){
    const from={row,column},to={row,column:column+1}
    if(!legalSwap(before.grid,from,to)){await session.choose(from);await session.choose(to);break outer}
  }
  assert.equal(seen.length,2)
  assert.deepEqual(seen[1].grid,before.grid)
  assert.deepEqual(session.snapshot(),before)
})
