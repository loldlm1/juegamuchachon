import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createPractice,advance,input,snapshot} from './practice_engine.ts'

test('0.2.0 practice matches seventy saved authoritative frames including medium and capped turning',()=>{
  const data=JSON.parse(readFileSync(new URL('../../../test/support/snake_steering_practice_parity.json',import.meta.url),'utf8'))
  assert.equal(data.profile.game_release,'0.2.0')
  assert.equal(data.cases.length,7)
  for(const scenario of data.cases) {
    const s=createPractice(data.profile)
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
      actual.food.sort((a:any,b:any)=>a.id-b.id);normalized.food.sort((a:any,b:any)=>a.id-b.id)
      assert.deepEqual(actual,normalized,`${scenario.name} frame ${i}`)
    }
  }
})
