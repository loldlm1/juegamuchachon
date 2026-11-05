import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPractice, advance, input, snapshot, validProfile} from './practice_engine.ts'
import {parseRunning, parseTerminal} from './protocol.ts'
import {profile as legacyProfile} from './practice_test_profile.ts'

const profile = {...legacyProfile,
  game_release: '0.2.0', rules_version: 'snake-configured-steering-rules-v1',
  camera: 'own-follow-520',
  movement_version: 'size-aware-radius-v1', turn_radius_base: 30,
  turn_radius_length_divisor: 8, turn_radius_arena_divisor: 4}

test('new steering practice profile is pinned while genuine saved contact profiles stay readable', () => {
  assert.ok(validProfile(profile))
  assert.ok(validProfile(legacyProfile))
  for (const key of ['camera','movement_version','turn_radius_base','turn_radius_length_divisor','turn_radius_arena_divisor']) {
    assert.equal(validProfile({...profile,[key]:null}),false)
  }
  assert.equal(validProfile({...profile,game_release:'0.1.0'}),false)
  assert.equal(validProfile({...legacyProfile,movement_version:'size-aware-radius-v1'}),false)
})

test('new configured steering running and exact terminal frames are accepted under the same bounds', () => {
  const s = createPractice(profile,()=>0.25)
  const view = snapshot(s)
  assert.ok(parseRunning(view,['1','2']))
  assert.equal(parseRunning({...view,duration_ms:29999},['1','2']),null)
  const outcome={version:1,rules_version:profile.rules_version,payout_version:'snake-adaptive-v1',elapsed_ms:300000,
    players:[1,2].map(user_id=>({user_id,score:0,rank:1}))}
  assert.ok(parseTerminal({status:'settled',outcome},['1','2']))
  assert.equal(parseTerminal({status:'settled',outcome:{...outcome,players:[{user_id:1,score:641,rank:1},{user_id:2,score:0,rank:2}]}},['1','2']),null)
})

function prepared(selected=profile,score=100) {
  const s=createPractice(selected,()=>0.25)
  s.elapsed_ms=Math.max(50000,Math.ceil((score-40)/2)*1000);s.tick=s.elapsed_ms/50
  s.natural_introduced=Math.min(score+40,40+Math.floor(s.elapsed_ms/1000)*2)
  Object.assign(s.players[0],{x:200,y:0,angle:0,target:0,score,body:[{x:200,y:0},{x:152,y:0}]})
  Object.assign(s.players[1],{x:-200,y:-200,angle:0,target:0,body:[{x:-200,y:-200},{x:-248,y:-200}]})
  s.food=Array.from({length:s.natural_introduced-score},(_,i)=>({id:i+1,x:-298+i*2,y:-100,kind:'natural' as const,value:1}))
  return s
}
function turn(s:ReturnType<typeof prepared>,boost=false) {
  const p=s.players[0],heading=p.angle+Math.PI/2
  input(s,Math.atan2(Math.sin(heading),Math.cos(heading)),boost)
  advance(s,(s.tick+1)*50,false)
}

test('saved fixed-radius lap repeats with a long snake without changing historical self-crossing', () => {
  const old=prepared(legacyProfile)
  for(let i=0;i<42;i++)turn(old)
  assert.ok(Math.hypot(old.players[0].x-200,old.players[0].y)<1)
  assert.equal(old.players[0].deaths,0)
})

test('new medium snake opens the same sustained turning input into a wider arc', () => {
  const current=prepared()
  for(let i=0;i<42;i++)turn(current)
  assert.ok(Math.hypot(current.players[0].x-200,current.players[0].y)>100)
  assert.equal(current.players[0].deaths,0)
  assert.equal(current.players[0].score,100)
})

test('practice small, medium, capped snakes and prepaid boost match the selected turning curve',()=>{
  for(const [score,radius] of [[0,30],[36,48],[100,80],[638,100]]) {
    const s=prepared(profile,score);turn(s)
    assert.ok(Math.abs(s.players[0].angle-4.5/radius)<1e-12)
  }
  const s=prepared();turn(s,true)
  assert.equal(s.players[0].score,99)
  assert.equal(s.players[0].boost_credit_ms,200)
  assert.ok(Math.abs(s.players[0].angle-7.5/79.5)<1e-12)
})

test('new practice retains late collision mass and suppresses boosted cost throughout protected return',()=>{
  const s=prepared(profile,101),p=s.players[0]
  Object.assign(p,{x:391,y:0,angle:0,target:0,body:[{x:391,y:0},{x:343,y:0}]})
  s.tick=4799;s.elapsed_ms=239950
  advance(s,240000,false)
  assert.deepEqual([p.score,p.deaths,p.last_loss,p.last_drop,p.protected_until_ms],[60,1,41,20,242000])
  assert.ok(s.food.some(f=>f.kind==='collision'&&f.value===20))
  const before=p.angle
  turn(s,true)
  assert.equal(p.score,60);assert.equal(p.boosting,false)
  assert.ok(Math.abs(Math.atan2(Math.sin(p.angle-before),Math.cos(p.angle-before))-4.5/60)<1e-12)
})
