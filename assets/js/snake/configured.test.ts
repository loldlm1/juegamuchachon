import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRunning, parseTerminal} from './protocol.ts'
import {remainingTime} from './state_helpers.ts'

for (const seconds of [30, 60, 300]) test(`saved configured ${seconds}s snapshot and deadline retain finite bounds`, () => {
  const ids=['1','2']; const duration_ms=seconds*1000
  const snapshot={status:'running',elapsed_ms:duration_ms,duration_ms,arena_radius:400,rules_version:'snake-configured-rules-v1',natural_introduced:40,sequences:{'1':0,'2':0},boost_enabled:true,players:[1,2].map(user_id=>({user_id,x:0,y:0,angle:0,score:0,boosting:false,body:[{x:0,y:0}]})),food:[]}
  assert.ok(parseRunning(snapshot,ids))
  assert.equal(parseRunning({...snapshot,duration_ms:29000},ids),null)
  assert.equal(parseRunning({...snapshot,elapsed_ms:duration_ms+1},ids),null)
  assert.equal(remainingTime(duration_ms-1000,duration_ms),'Tiempo restante: 1,0 s')
  const outcome={version:1,rules_version:'snake-configured-rules-v1',payout_version:'snake-adaptive-v1',elapsed_ms:duration_ms,players:[1,2].map(user_id=>({user_id,score:0,rank:1}))}
  assert.ok(parseTerminal({status:'settled',outcome},ids))
  assert.equal(parseTerminal({status:'settled',outcome:{...outcome,players:[{user_id:1,score:(20+seconds)*2+1,rank:1},{user_id:2,score:0,rank:2}]}},ids),null)
})

for (const seconds of [30,60,300]) test(`configured comeback ${seconds}s retains protected state and exact natural budget`,()=>{
 const duration_ms=seconds*1000, ids=['1','2'];
 const snapshot={status:'running',elapsed_ms:duration_ms,duration_ms,arena_radius:400,rules_version:'snake-configured-comeback-rules-v1',natural_introduced:40,sequences:{'1':0,'2':0},boost_enabled:true,players:[1,2].map(user_id=>({user_id,x:0,y:0,angle:0,score:0,boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0,body:[{x:0,y:0}]})),food:[]};
 assert.ok(parseRunning(snapshot,ids));
 assert.equal(parseRunning({...snapshot,players:snapshot.players.map(p=>({...p,protected_ms:2001}))},ids),null);
 const outcome={version:1,rules_version:'snake-configured-comeback-rules-v1',payout_version:'snake-adaptive-v1',elapsed_ms:duration_ms,players:[1,2].map(user_id=>({user_id,score:0,rank:1}))};
 assert.ok(parseTerminal({status:'settled',outcome},ids));
})

for (const seconds of [30,60,300]) test(`configured contact ${seconds}s retains protected state and exact natural budget`,()=>{
 const duration_ms=seconds*1000, ids=['1','2'];
 const snapshot={status:'running',elapsed_ms:duration_ms,duration_ms,arena_radius:400,rules_version:'snake-configured-contact-rules-v1',natural_introduced:40,sequences:{'1':0,'2':0},boost_enabled:true,players:[1,2].map(user_id=>({user_id,x:0,y:0,angle:0,score:0,boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0,body:[{x:0,y:0}]})),food:[]};
 assert.ok(parseRunning(snapshot,ids));
 assert.equal(parseRunning({...snapshot,players:snapshot.players.map(p=>({...p,protected_ms:2001}))},ids),null);
 const outcome={version:1,rules_version:'snake-configured-contact-rules-v1',payout_version:'snake-adaptive-v1',elapsed_ms:duration_ms,players:[1,2].map(user_id=>({user_id,score:0,rank:1}))};
 assert.ok(parseTerminal({status:'settled',outcome},ids));
})
