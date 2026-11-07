import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createPractice,advance,input,snapshot} from './practice_engine.ts'

for (const release of ['0.5.0','0.5.1','0.5.2']) test(`${release} practice matches exact resources, raw turns to 1e-12 and geometry to one wire quantum`,t=>{
  let maximumRawDifference=0,maximumWireDifference=0
  const data=JSON.parse(readFileSync(new URL('../../../test/support/snake_feedback_practice_parity.json',import.meta.url),'utf8'))
  assert.equal(data.profile.game_release,'0.5.0')
  assert.equal(data.cases.length,7)
  for(const scenario of data.cases) {
    const s=createPractice({...data.profile,game_release:release})
    s.tick=scenario.tick;s.elapsed_ms=scenario.tick*50;s.food=scenario.food
    for(const [id,patch] of Object.entries(scenario.patches))Object.assign(s.players[Number(id)-1],patch)
    for(const command of scenario.inputs) {
      if(command.id===1)input(s,command.angle,command.boost)
      else Object.assign(s.players[command.id-1],{target:command.angle,boost:command.boost,boost_until_ms:s.elapsed_ms+300})
    }
    for(const [i,expected] of scenario.frames.entries()) {
      advance(s,(scenario.tick+i+1)*50,false)
      const actual=JSON.parse(JSON.stringify(snapshot(s)));delete actual.status;delete actual.sequences
      const normalized=JSON.parse(JSON.stringify(expected))
      normalized.food=normalized.food.map((id:number)=>scenario.food_items[id])
      const rawAngles=normalized.raw_angles;delete normalized.raw_angles
      for(const [id,angle] of Object.entries(rawAngles)){const d=Math.abs(s.players[Number(id)-1].angle-Number(angle));maximumRawDifference=Math.max(maximumRawDifference,d);assert.ok(d<=1e-12,`${scenario.name} raw turn ${i}`)}
      // Independent VM trigonometry can place an exact 0.0005 midpoint on either side.
      // Bound only displayed geometry by one existing 3-decimal wire quantum; all policy stays exact.
      for(const [j,p] of actual.players.entries()){
        const e=normalized.players[j]
        for(const key of ['x','y','angle']){maximumWireDifference=Math.max(maximumWireDifference,Math.abs(p[key]-e[key]));assert.ok(Math.abs(p[key]-e[key])<=.001+1e-12,`${scenario.name} ${key} frame ${i}`);p[key]=e[key]}
        assert.equal(p.body.length,e.body.length)
        for(const [k,b] of p.body.entries())for(const key of ['x','y']){maximumWireDifference=Math.max(maximumWireDifference,Math.abs(b[key]-e.body[k][key]));assert.ok(Math.abs(b[key]-e.body[k][key])<=.001+1e-12,`${scenario.name} body ${key} frame ${i}`);b[key]=e.body[k][key]}
      }
      actual.food.sort((a:any,b:any)=>a.id-b.id);normalized.food.sort((a:any,b:any)=>a.id-b.id)
      assert.deepEqual(actual,normalized,`${scenario.name} frame ${i}`)
    }
  }
  t.diagnostic(`Maximum raw angle difference ${maximumRawDifference}; maximum 3-decimal geometry difference ${maximumWireDifference}`)
})
