import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as engine from '../src/bolas/engine.ts'
import {boardConfig as C} from '../src/bolas/boardConfig.ts'
import type {State} from '../src/bolas/engine.ts'

const clock = (elapsedMs:number):State => ({...engine.createState(7),elapsedMs,remainingMs:180000-elapsedMs})

test('minute phases select exact ordinary intervals without changing the board',()=>{
 for(const [ms,phase,rowMs]of [[59999,1,3000],[60000,2,2500],[60001,2,2500],[119999,2,2500],[120000,3,2000],[120001,3,2000]]){
  const before=clock(0),state=engine.advance(before,ms)
  assert.equal(state.phase,phase);assert.equal(engine.ordinaryRowMs(state.phase),rowMs)
  assert.deepEqual(state.balls,before.balls);assert.equal(state.score,0)
 }
})

test('a scheduled row keeps its duration across a phase and freeze',()=>{
 const before={...clock(59000),pressureStarted:true,rowElapsedMs:1000,rowDurationMs:3000,rowPhase:1,freezeMs:5000}
 const frozen=engine.advance(before,5000)
 assert.equal(frozen.phase,2);assert.equal(frozen.rowElapsedMs,1000);assert.equal(frozen.freezeMs,0)
 const next=engine.advance(frozen,2100)
 assert.equal(next.elapsedMs,66100);assert.equal(next.rowElapsedMs,100);assert.equal(next.rowDurationMs,2500)
 assert.equal(next.rowPhase,2)
})

test('deadline row equality cannot create a further row',()=>{
 const before={...clock(179999),pressureStarted:true,rowElapsedMs:1999,rowDurationMs:2000,rowPhase:3}
 const end=engine.advance(before,1)
 assert.equal(end.elapsedMs,180000);assert.equal(end.nextId,before.nextId)
 assert.equal(end.rowElapsedMs,2000);assert.equal(end.status,'finished')
 assert.deepEqual(engine.advance(end,1),end)
})

test('accepted flight captures its phase, completes against final board at a fixed cutoff and is single use',()=>{
 const before=clock(179999),accepted=engine.beginShot(before,-Math.PI/2)
 assert.ok(accepted.pendingShot);assert.equal(accepted.pendingShot.phase,3)
 assert.deepEqual(accepted.balls,before.balls);assert.equal(accepted.score,0)
 const end=engine.advance(accepted,1)
 assert.equal(engine.beginShot(end,-Math.PI/2),end)
 const result=engine.continueShot(end)
 assert.ok(result.action);assert.equal(result.action.phase,3);assert.equal(result.action.acceptedAt,179999)
 assert.equal(result.state.elapsedMs,180000);assert.equal(result.state.remainingMs,0)
 assert.equal(result.state.pendingShot,null);assert.equal(result.state.nextId,before.nextId+1)
 assert.deepEqual(engine.continueShot(result.state),{state:result.state,action:null})
})

test('old shot keeps phase while the next accepted shot uses the current minute',()=>{
 const first=engine.beginShot(clock(59999),-Math.PI/2)
 const current=engine.advance(first,1),done=engine.continueShot(current)
 assert.equal(done.action?.phase,1);assert.equal(done.state.phase,2)
 const next=engine.beginShot(done.state,-Math.PI/2)
 assert.equal(next.pendingShot?.phase,2)
 assert.equal(next.pendingShot?.ordinaryRowMs,2500)
})

test('attached early loss cancels an accepted flight and fixes score through the original deadline',()=>{
 const accepted=engine.beginShot(clock(1000),-Math.PI/2)
 accepted.balls[0].y=C.dangerY-C.radius+0.01
 const lost=engine.advance(accepted,0)
 assert.equal(lost.status,'lost');assert.equal(engine.continueShot(lost).action,null)
 const end=engine.advance(lost,180000)
 assert.equal(end.elapsedMs,180000);assert.equal(end.score,0)
 assert.equal(engine.continueShot(end).action,null)
})

test('pressure-caused early loss rejects the earlier pending shot even when the deadline later arrives',()=>{
 const before={...clock(179000),pressureStarted:true,rowElapsedMs:0,rowDurationMs:2000,score:150}
 before.balls=[{id:1,i:2,j:0,key:'green',...engine.position(before,2,0)},
  {id:2,i:2,j:24,key:'red',...engine.position(before,2,24)}]
 const accepted=engine.beginShot(before,-Math.PI/2)
 const lost=engine.advance(accepted,500)
 assert.equal(lost.status,'lost');assert.equal(lost.score,150)
 const atDeadline=engine.advance(lost,500),done=engine.continueShot(atDeadline)
 assert.equal(done.action,null);assert.equal(done.state.score,150);assert.equal(done.state.elapsedMs,180000)
})

test('source cannon consumes the current ball and generates its reserve at acceptance before intervening row draws',()=>{
 const before=clock(59999),accepted=engine.beginShot(before,-Math.PI/2)
 assert.deepEqual(accepted.queue.slice(0,2),before.queue.slice(1))
 assert.notEqual(accepted.seed,before.seed)
 const result=engine.continueShot(engine.advance(accepted,1))
 assert.deepEqual(result.state.queue,accepted.queue)
})
