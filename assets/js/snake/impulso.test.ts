import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPractice, advance, input, snapshot, validProfile} from './practice_engine.ts'
import {parseRunning} from './protocol.ts'
import {profile as old} from './practice_test_profile.ts'
const profile = {...old, game_release: '0.3.0', rules_version: 'snake-configured-impulso-rules-v1', boost_quantum_ms: 500,
  camera: 'own-follow-520', movement_version: 'size-aware-radius-v1', turn_radius_base: 30, turn_radius_length_divisor: 8, turn_radius_arena_divisor: 4}
test('candidate practice earns food then prepays one whole point for ten accelerated ticks, keeping unused credit and private bot state', () => {
  assert.equal(validProfile(profile), true)
  const s = createPractice(profile)
  s.food = [{id: 1, x: -140, y: 0, value: 1, kind: 'natural'}]
  input(s, 0, true); advance(s, 50, false)
  assert.equal(s.players[0].score, 1)
  assert.equal(snapshot(s).impulso?.reason, 'earned_mass')
  input(s, 0, true); advance(s, 100, false)
  assert.equal(s.players[0].score, 0)
  assert.deepEqual(snapshot(s).impulso, {user_id: 1, available: true, reason: 'prepaid', credit_ms: 450, boosting: true})
  input(s, 0, false); advance(s, 150, false)
  assert.equal(snapshot(s).impulso?.credit_ms, 450)
  for (let t = 200; t <= 600; t += 50) {input(s, 0, true); advance(s, t, false); assert.equal(s.players[0].boosting, true)}
  advance(s, 650, false)
  assert.equal(s.players[0].boosting, false)
  assert.equal(snapshot(s).impulso?.reason, 'no_resource')
  assert.equal(s.food.length, 0)
  const wire = snapshot(s)
  assert.ok(parseRunning(wire, ['1', '2'], '1'))
  assert.equal(parseRunning(wire, ['1', '2'], '2'), null)
  for (const p of wire.players) assert.equal('boost_credit_ms' in p, false)
  assert.equal(parseRunning({...wire, boost_credit_ms: {'1': 0, '2': 450}}, ['1', '2'], '1'), null)
  assert.equal(parseRunning({...wire, players: wire.players.map(p => ({...p, boost_credit_ms: 0}))}, ['1', '2'], '1'), null)
  assert.equal(parseRunning({...wire, impulso: {...wire.impulso, credit_ms: 501}}, ['1', '2'], '1'), null)
  assert.equal(parseRunning({...wire, impulso: {...wire.impulso, reason: 'prepaid', available: true}}, ['1', '2'], '1'), null)
})
test('protected local state suppresses availability and preserves credit; mutable historical quantum is rejected', () => {
  assert.equal(validProfile({...profile, boost_quantum_ms: 250}), false)
  const s = createPractice(profile)
  s.players[0].boost_credit_ms = 450
  s.players[0].protected_until_ms = 1000
  input(s, 0, true); advance(s, 50, false)
  assert.deepEqual(snapshot(s).impulso, {user_id: 1, available: false, reason: 'protected', credit_ms: 450, boosting: false})
  assert.ok(parseRunning(snapshot(s), ['1', '2'], '1'))
  input(s, 0, false); advance(s, 1000, false)
  assert.equal(snapshot(s).impulso?.reason, 'prepaid')
})

test('0.3.0 practice matches seventy saved authoritative frames including medium and capped turning',()=>{
  const data=JSON.parse(readFileSync(new URL('../../../test/support/snake_impulso_practice_parity.json',import.meta.url),'utf8'))
  assert.equal(data.profile.game_release,'0.3.0')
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
