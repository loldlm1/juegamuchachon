import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRunning, parseTerminal} from './protocol.ts'
import {worldPoint} from './render.ts'

test('all actual adaptive rosters validate their own area and supply-derived geometry bounds', () => {
  for (let n=2;n<=12;n++) {
    const ids=Array.from({length:n},(_,i)=>String(i+1))
    const radius=Math.round(400*Math.sqrt(n/2)*1000)/1000
    const players=ids.map(id=>({user_id:Number(id),x:0,y:0,angle:0,score:0,body:[{x:0,y:0}]}))
    const state={status:'running',elapsed_ms:300000,duration_ms:300000,arena_radius:radius,
      rules_version:'snake-adaptive-boost-rules-v1',natural_introduced:320*n,
      sequences:Object.fromEntries(ids.map(id=>[id,0])),players,food:[]}
    assert.ok(parseRunning(state,ids))
    assert.equal(parseRunning({...state,arena_radius:radius+1},ids),null)
    assert.equal(parseRunning({...state,natural_introduced:320*n+1},ids),null)
    assert.equal(parseRunning({...state,players:players.map(p=>({...p,score:320*n}))},ids),null)
    assert.equal(parseRunning({...state,food:[{id:320*n+1,x:0,y:0,value:1}]},ids),null)
    const outcome={version:1,rules_version:'snake-adaptive-boost-rules-v1',payout_version:'snake-adaptive-v1',elapsed_ms:300000,players:players.map(p=>({user_id:p.user_id,score:0,rank:1}))}
    assert.ok(parseTerminal({status:'settled',outcome},ids))
  }
})

test('follow camera maps pointer and drawing coordinates in the same bounded viewport',()=>{
  const canvas={getBoundingClientRect:()=>({left:10,top:20,width:440,height:440})} as HTMLCanvasElement
  const center={x:900,y:-800}
  assert.deepEqual(worldPoint(canvas,230,240,center),center)
  assert.deepEqual(worldPoint(canvas,450,240,center),{x:1340,y:-800})
  assert.deepEqual(worldPoint(canvas,230,20,center),{x:900,y:-1240})
})
