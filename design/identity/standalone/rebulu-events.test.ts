import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newRound,act,SPECIAL} from '../../../assets/js/rebulu/engine.ts'
import {frameEvents,reviewRound} from './rebulu-events.ts'
test('stage events use actual clear stages and activated specials, never score differences or mere board presence',()=>{
  const round=newRound(7),result=act(round,{kind:'swap',from:{row:0,column:1},to:{row:1,column:1}})
  const events=result.frames.flatMap(frameEvents)
  assert.equal(events.filter(e=>e.type==='match').length,1)
  assert.equal(events.filter(e=>e.type==='match'||e.type==='cascade').length,3)
  assert.deepEqual(events.filter(e=>e.type==='cascade'),[{type:'cascade',depth:2},{type:'cascade',depth:3}])
  assert.ok(events.filter(e=>e.type==='fall').every(e=>e.count>0))
  assert.deepEqual(frameEvents({...result.frames[0],kind:'swap',grid:[[SPECIAL.blast]],popped:[]}),[])
  assert.deepEqual(frameEvents({...result.frames[0],kind:'clear',combo:0,popped:[]}),[])
  assert.deepEqual(frameEvents({...result.frames[0],kind:'fall',moves:[],spawned:[]}),[])
})
test('allowlisted representative fixtures resolve real chained powers and finite end, with fresh rounds on each call',()=>{
  const round=reviewRound('specials',7),copy=structuredClone(round)
  const result=act(round,{kind:'tap',at:{row:4,column:3}})
  assert.equal(result.accepted,true);assert.equal(round.score,51)
  assert.equal(result.frames.flatMap(frameEvents).filter(e=>e.type==='match'||e.type==='cascade').length,result.frames.filter(f=>f.kind==='clear'&&f.popped.length).length,'every actual clear, including combo0 power activation, gets one clear body')
  const kinds=result.frames.flatMap(frameEvents).filter(e=>e.type==='special').flatMap(e=>e.kind.split('+'))
  assert.ok(kinds.includes('blast'));assert.ok(kinds.includes('row'))
  assert.deepEqual(reviewRound('specials',7),copy)
  assert.equal(reviewRound('ending',7).remainingMs,1000)
  assert.deepEqual(reviewRound('not-allowlisted',7),newRound(7))
})
