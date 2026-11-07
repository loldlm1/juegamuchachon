import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPractice, advance, input, snapshot, validProfile, segmentDistance} from './practice_engine.ts'
import {parseRunning, parseTerminal} from './protocol.ts'
import {profile} from './coiling_test_profile.ts'

const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
function earned() {
 let call=0
 const s=createPractice(profile,()=>{const i=call++; return i<80?(i%2===0?((140+(i/2)/100)/397)**2:.5):.25})
 input(s,0,false);advance(s,50,false)
 assert.equal(s.players[0].score,40)
 return s
}
test('coiling contract admits only its exact saved profile and keeps private availability on both readers',()=>{
 assert.ok(validProfile(profile))
 for(const key of ['game_release','rules_version','camera','movement_version','turn_radius_base','turn_radius_length_divisor','turn_radius_arena_divisor','boost_quantum_ms'])assert.equal(validProfile({...profile,[key]:null}),false)
 const s=earned(),state=snapshot(s)
 assert.equal(state.impulso?.reason,'earned_mass')
 assert.ok(parseRunning(state,['1','2'],'1'))
 assert.equal(parseRunning({...state,impulso:undefined},['1','2'],'1'),null)
 assert.equal(parseRunning({...state,impulso:{...state.impulso,user_id:2}},['1','2'],'1'),null)
 assert.ok(parseTerminal({status:'settled',outcome:{version:1,rules_version:profile.rules_version,payout_version:'snake-adaptive-v1',elapsed_ms:300000,players:[{user_id:1,score:40,rank:1},{user_id:2,score:0,rank:2}]}},['1','2']))
})
for(const direction of [-1,1])test(`earned local body sustains ${direction} coils and approaches its older trail harmlessly`,()=>{
 const s=earned();let turns=0,near=1000
 for(let i=0;i<200;i++){
   const p=s.players[0],angle=p.angle
   input(s,wrap(angle+direction),false)
   s.players[1].target=wrap(s.players[1].angle+direction)
   advance(s,s.elapsed_ms+100,false)
   const delta=direction*wrap(p.angle-angle)
   assert.ok(delta>0);turns+=delta/(2*Math.PI)
   for(let j=40;j<p.body.length-1;j++)near=Math.min(near,segmentDistance(p,p.body[j],p.body[j+1]))
   assert.equal(p.deaths,0);assert.ok(p.score>=40)
 }
 assert.ok(turns>8);assert.ok(near<3);assert.ok(s.players[0].body.length>=47)
})
