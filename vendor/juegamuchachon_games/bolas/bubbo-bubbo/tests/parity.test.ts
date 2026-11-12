import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createState,advance,attach,beginShot,continueShot,logicalLineCount,ordinaryRowMs,position,shoot} from '../src/bolas/engine.ts'
import {boardConfig as C} from '../src/bolas/boardConfig.ts'
import type {State,BubbleKey} from '../src/bolas/engine.ts'
const bank=JSON.parse(readFileSync(new URL('./fixtures/bolas-rules.json',import.meta.url),'utf8'))
const fixture=(cells:[number,number,BubbleKey][],overrides:Partial<State>={}):State=>{
 const state={...createState(17),balls:[],topParity:0,pressureStarted:false,...overrides}
 state.balls=cells.map(([i,j,key],n)=>({id:n+1,i,j,key,...position(state,i,j)}));state.nextId=cells.length+1
 return state
}
const at=(ms:number):Partial<State>=>({elapsedMs:ms,remainingMs:Math.max(0,180000-ms)})
const cells=(items:any[])=>items.map(b=>[b.i,b.j,b.key]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))

test('independent bank pins geometry and immediately before/at/after all minute/deadline boundaries',()=>{
 assert.equal(createState(4).balls.length,bank.geometry.openingCount)
 for(const f of bank.boundaries){
  const state=advance(createState(7),f.elapsedMs)
  assert.equal(state.phase,f.phase);assert.equal(state.remainingMs,f.remainingMs)
  assert.equal(ordinaryRowMs(state.phase),f.ordinaryRowMs)
  assert.equal(!!beginShot(state,-Math.PI/2).pendingShot,f.accept)
 }
})

test('source sparse line count includes interior holes and trims only empty bottom lines',()=>{
 for(const f of bank.urgency){
  const count=f.lineCount??f.lineCountAfterTrim,phase=f.phase
  const rows=(f.logicalLineOccupancy??Array(count).fill(1)).flatMap((v:number,j:number)=>v?[[j%2?11:10,j,'green']]:[])
  const state=fixture(rows as any,{...at((phase===1?0:phase===2?60000:120000)+1),pressureStarted:true,rowElapsedMs:2999,rowDurationMs:3000})
  assert.equal(logicalLineCount(state),count,f.name)
  const next=advance(state,1)
  assert.equal(next.rowDurationMs,f.rowMs,f.name);assert.equal(next.rowPhase,phase)
 }
})

test('independent captured rows preserve duration across both minutes and choose following row at its real time',()=>{
 for(const f of bank.capturedRows.slice(0,2)){
  const state={...createState(7),...at(f.scheduledAtMs),pressureStarted:true,rowElapsedMs:0,rowPhase:f.capturedPhase,rowDurationMs:f.capturedRowMs}
  const next=advance(state,f.observeAtMs-f.scheduledAtMs)
  assert.equal(next.rowElapsedMs,f.expectedNextRowElapsedMs);assert.equal(next.rowDurationMs,f.expectedNextRowMs)
  assert.equal(next.rowPhase,f.expectedNextPhase)
 }
 const sparse=bank.capturedRows[2]
 const connected=Array.from({length:7},(_,j)=>[j%2?11:10,j,'green'])
 const started=attach(fixture(connected as any,{...at(sparse.scheduledAtMs)}),20,0,'blue').state
 assert.equal(started.rowDurationMs,150);assert.equal(logicalLineCount(started),8)
 assert.equal(advance(started,150).rowDurationMs,2500)
 const mid={...createState(7),...at(2000),pressureStarted:true,rowElapsedMs:1000,rowDurationMs:3000}
 mid.balls=mid.balls.filter(b=>b.j<7)
 assert.equal(advance(mid,1999).rowDurationMs,3000);assert.equal(advance(mid,2000).rowDurationMs,150)
 const frozen={...createState(7),...at(175000),pressureStarted:true,rowElapsedMs:1000,rowDurationMs:2000,freezeMs:5000}
 const end=advance(frozen,5000)
 assert.equal(end.rowElapsedMs,1000);assert.equal(end.nextId,frozen.nextId);assert.equal(end.remainingMs,0)
})

test('independent source logical group awards, continuity, powers and special exclusions',()=>{
 for(const f of bank.attachments){
  // Start pressure as already scheduled so fixture cells retain their source coordinates.
  const before=fixture(f.cells,{...f.precondition,pressureStarted:true,rowElapsedMs:3000})
  const {state,action}=attach(before,...f.shot as [number,number,BubbleKey])
  assert.ok(action,f.name)
  const e=f.expected
  for(const key of ['score','dropGroup','freezeMs'])assert.equal(state[key],e[key],`${f.name}:${key}`)
  assert.equal(action.scoreDelta,e.scoreDelta,f.name);assert.equal(action.matched.length,e.matchedCount,f.name)
  assert.equal(state.groupCounts[state.dropGroup]??0,e.groupCount,f.name)
  assert.deepEqual(action.powers,e.powers,f.name);assert.deepEqual(action.destroyed.map(b=>b.key),e.destroyedKeys,f.name)
  if(e.detachedCells)assert.deepEqual(cells(action.detached),cells(e.detachedCells.map(([i,j,key])=>({i,j,key}))),f.name)
  if(e.detachedCount!==undefined)assert.equal(action.detached.length,e.detachedCount)
  if(e.matchedIncludes)for(const key of e.matchedIncludes)assert.ok(action.matched.some(b=>b.key===key))
 }
})

test('independent per-created-ball generation gates preserve ordinary draw and all three special choices',()=>{
 for(const f of bank.generation.cases){
  // A completed empty scheduled row creates the first grid ball without consuming a shot/queue draw.
  const before=fixture([],{pressureStarted:true,rowElapsedMs:2999,rowDurationMs:3000,spawnCount:f.spawnCountBefore,seed:f.seed})
  const state=advance(before,1)
  assert.equal(state.balls[0].key,f.expectedFirstKey,f.name)
 }
})

test('strict attached danger excludes scored falls and projectile bodies; early all-run loss holds fixed score/deadline',()=>{
 for(const f of bank.danger){
  const state=fixture([[2,0,'green']]);state.score=150
  if(f.bodyState==='attached')state.balls[0].y=f.lowerEdgeY-C.radius
  else if(f.bodyState==='projectile')state.pendingShot=beginShot(state,-Math.PI/2).pendingShot
  else {
   const drop=bank.attachments[6],result=attach(fixture(drop.cells,{pressureStarted:true,rowElapsedMs:3000}),...drop.shot as [number,number,BubbleKey])
   assert.ok(result.action?.detached.length);result.action!.detached.forEach(b=>b.y=f.lowerEdgeY-C.radius)
   assert.equal(advance(result.state,0).status,'playing');assert.equal(advance(result.state,0).score,150)
  }
  assert.equal(advance(state,0).status==='lost',f.lost,f.name)
 }
 const f=bank.loss,before=fixture([[2,0,'green']],{...at(f.lostAtMs),score:f.earnedScore})
 before.balls[0].y=-100
 let state=advance(before,0);const id=state.nextId
 for(let n=0;n<f.observeAtMs.length;n++){
  state=advance(state,f.observeAtMs[n]-state.elapsedMs)
  assert.equal(state.score,f.expectedScore);assert.equal(state.remainingMs,f.expectedRemainingMs[n]);assert.equal(state.nextId,id)
  assert.equal(shoot(state,-Math.PI/2).action,null)
 }
})

test('predeadline continuation sees final board once, keeps captured phase, and has bounded failed flight fallback',()=>{
 for(const f of bank.capturedShots){
  const accepted=beginShot({...createState(7),...at(f.acceptedAtMs)},-Math.PI/2)
  const result=continueShot(advance(accepted,f.continuedAtMs-f.acceptedAtMs))
  assert.equal(result.action?.phase,f.capturedPhase)
  assert.equal(beginShot(result.state,-Math.PI/2).pendingShot?.phase,f.nextAcceptedPhase)
 }
 const accepted=beginShot({...createState(7),...at(179999)},-Math.PI/2)
 const end=advance(accepted,1);end.balls=[]
 const result=continueShot(end)
 assert.equal(result.action?.attached.j,0);assert.equal(result.state.elapsedMs,180000)
 assert.equal(result.state.nextId,end.nextId+1);assert.equal(result.state.remainingMs,0)
 assert.equal(continueShot(result.state).action,null)
 // A roof outside the finite flight range cannot create a slot, score or consume a queue item.
 const outside=fixture([],{...at(179999),pressureStarted:true,rowDurationMs:3000,rowElapsedMs:-1000000})
 const pending=beginShot(outside,-Math.PI/2),failed=continueShot(advance(pending,1))
 assert.equal(failed.action,null);assert.equal(failed.state.pendingShot,null)
 assert.deepEqual(failed.state.queue,pending.queue);assert.deepEqual(pending.queue.slice(0,2),outside.queue.slice(1));assert.equal(failed.state.score,0)
 // A malformed stored stagger has no valid nearest-three snap; visited/bounds terminate it.
 const noSlot=beginShot(fixture([[13,0,'green']]),-Math.PI/2),rejected=continueShot(noSlot)
 assert.equal(rejected.action,null);assert.equal(rejected.state.pendingShot,null)
 assert.deepEqual(rejected.state.queue,noSlot.queue);assert.equal(rejected.state.score,0)
})
