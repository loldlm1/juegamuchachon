import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as rules from '../src/rebulu/engine.ts'

const p=(row:number,column:number)=>({row,column})
const latin=()=>Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>(r+c)%4+1))
const state=(grid:number[][])=>({...rules.newRound(17),grid})

test('minute boundaries select four/five/six future refill types without replacing earned state',()=>{
  const round=rules.newRound(7),grid=round.grid
  round.score=31;round.grid[4][3]=rules.SPECIAL.colour
  for(const [elapsed,phase,count] of [[59999,1,4],[1,2,5],[59999,2,5],[1,3,6],[59999,3,6],[1,3,6]]){
    rules.advance(round,elapsed)
    assert.equal(round.phase,phase)
    assert.deepEqual(round.ordinaryTypes,Array.from({length:count},(_,i)=>i+1))
    assert.equal(round.grid,grid);assert.equal(round.score,31);assert.equal(round.grid[4][3],rules.SPECIAL.colour)
  }
  assert.equal(round.remainingMs,0);assert.equal(round.status,'ended')
  const delayed=rules.newRound(7);rules.advance(delayed,120001)
  assert.equal(delayed.phase,3);assert.equal(delayed.remainingMs,59999)
})

test('source siblings all score and disappear before any queued power fires',()=>{
  const grid=latin();grid[4]=[8,8,8,1,2,3,4]
  const round=state(grid),result=rules.resolveMatchStage(round,1)
  assert.equal(round.score,19,'bonus4 + three ordinary pops + four special-caused pops')
  assert.equal(result.length,7);assert.deepEqual(round.grid[4],[0,0,0,0,0,0,0])
})

test('source row batch removes sibling ordinary cell before colour chooses its target',()=>{
  // Isolated source-stage 3x3, deliberately not a playable 9x7 opening.
  const round=state([[10,1,8],[1,1,2],[2,3,4]])
  const popped=rules.popBatch(round,[p(0,2)])
  assert.equal(round.score,13)
  assert.deepEqual(round.grid,[[0,0,0],[1,1,0],[0,3,4]])
  assert.equal(popped.length,5)
})

test('accepted action retains its phase across later clock advancement and deadline',()=>{
  const round=rules.newRound(7);round.grid[4][3]=8;rules.advance(round,59999)
  const pending=rules.beginAction(round,{kind:'tap',at:p(4,3)})!
  assert.equal(pending.phase,1)
  rules.advance(round,120001)
  assert.equal(round.status,'ended')
  while(!pending.done)rules.continueAction(round,pending)
  assert.ok(pending.frames.filter(f=>f.kind==='fall').every(f=>f.ordinaryTypes.length===4))
  assert.ok(round.score>0);const frozen=structuredClone(round)
  assert.equal(rules.act(round,{kind:'tap',at:p(4,3)}).accepted,false)
  rules.continueAction(round,pending);assert.deepEqual(round,frozen)
})

test('deadboard has finite deterministic recovery, while every present special is usable',()=>{
  const round=state(latin());round.score=47;rules.advance(round,60000)
  assert.equal(rules.hasLegalAction(round.grid),false)
  const recovered=rules.recoverBoard(round,{random:()=>1-Number.EPSILON})
  assert.deepEqual(recovered,{kind:'fallback',attempts:32})
  assert.equal(round.score,47);assert.equal(round.phase,2);assert.equal(round.remainingMs,120000)
  assert.deepEqual(rules.findMatches(round.grid),[]);assert.equal(rules.hasLegalAction(round.grid),true)
  const specialOnly=state(Array.from({length:9},()=>Array(7).fill(10)))
  assert.equal(rules.hasLegalAction(specialOnly.grid),true)
  assert.deepEqual(rules.recoverBoard(specialOnly),{kind:'none',attempts:0})
})
