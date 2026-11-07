import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeSnakeFrame, MAX_SNAKE_FRAME_BYTES, steeringIntent, activity} from '../../deployment/benchmark/snake-protocol.mjs';
const ids=Array.from({length:12},(_,i)=>String(i+1)),match='00000000-0000-4000-8000-000000000001';
const radius=Math.round(400*Math.sqrt(6)*1000)/1000;
function state(){return {status:'running',rules_version:'snake-configured-contact-rules-v1',elapsed_ms:0,duration_ms:300000,arena_radius:radius,natural_introduced:240,boost_enabled:true,sequences:Object.fromEntries(ids.map(i=>[i,0])),players:ids.map(i=>({user_id:Number(i),x:0,y:0,angle:0,score:0,body:[{x:0,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[]};}
const wire=s=>JSON.stringify(['1',null,'game:'+match,'state',s]);
test('actual configured twelve-player state is decoded within a complete 400KiB Phoenix frame',()=>{
 assert.equal(MAX_SNAKE_FRAME_BYTES,400*1024);assert.equal(decodeSnakeFrame(wire(state()),match,ids).state.status,'running');
 const large=state();large.food=Array.from({length:1800},(_,i)=>({id:i+1,x:0,y:0,value:1,kind:'collision'}));large.elapsed_ms=300000;large.natural_introduced=3840;
 const frame=wire(large);assert.ok(frame.length>65536);assert.ok(decodeSnakeFrame(frame,match,ids));
 const exact=frame+' '.repeat(MAX_SNAKE_FRAME_BYTES-new TextEncoder().encode(frame).byteLength);assert.ok(decodeSnakeFrame(exact,match,ids));assert.equal(decodeSnakeFrame(exact+' ',match,ids),null);
 for(const bad of [frame+' '.repeat(MAX_SNAKE_FRAME_BYTES), JSON.stringify([1,2,'game:'+match,'state',state()]),wire({...state(),rules_version:'snake-contact-rules-v1'}),wire({...state(),duration_ms:30000}),wire({...state(),players:state().players.slice(1)})])assert.equal(decodeSnakeFrame(bad,match,ids),null);
});
test('ACK frames require exact bounded envelope and response shapes',()=>{
 const reply=p=>JSON.stringify(['1','2','game:'+match,'phx_reply',p]);
 assert.equal(decodeSnakeFrame(reply({status:'ok',response:{seq:9}}),match,ids).reply.seq,9);
 assert.equal(decodeSnakeFrame(reply({status:'ok',response:{seq:NaN}}),match,ids),null);
 assert.equal(decodeSnakeFrame(reply({status:'oops',response:{}}),match,ids),null);
});
test('bounded steering offers typed food pursuit, prepaid boost and genuine boundary contact',()=>{
 const s=state();s.players[0].score=8;s.food=[{id:1,x:10,y:20,value:1,kind:'natural'}];
 assert.deepEqual(steeringIntent(s,1,0),{angle:Math.atan2(20,10),boost:false});
 s.elapsed_ms=45000;assert.equal(steeringIntent(s,1,0).boost,true);
 s.elapsed_ms=90000;s.players[0].x=100;assert.equal(steeringIntent(s,1,0).angle,0);
 const a=activity();a.observe(s,1);s.players[0].score=9;a.observe(s,1);s.players[0].boosting=true;s.players[0].score=8;a.observe(s,1);s.players[0].deaths=1;s.players[0].last_loss=5;s.players[0].last_drop=2;s.players[0].protected_ms=2000;a.observe(s,1);
 assert.equal(a.report().score_gain_observations,1);assert.ok(a.report().prepaid_boost_observations>0);assert.equal(a.report().boost_spend_observations,1);assert.equal(a.report().observed_boost_score_decrease,1);assert.equal(a.report().max_collision_drop,2);assert.equal(a.report().death_increments,1);assert.ok(a.report().protection_observations>0);
});

test('empty game replies qualify only a correlated expected leave lifecycle acknowledgement',()=>{
 const leave=(ref='44',response={})=>JSON.stringify(['1',ref,'game:'+match,'phx_reply',{status:'ok',response}]);
 assert.equal(decodeSnakeFrame(leave(),match,ids,'44')?.control_leave,true);
 assert.equal(decodeSnakeFrame(leave(),match,ids),null);
 assert.equal(decodeSnakeFrame(leave(),match,ids,'45'),null);
 assert.equal(decodeSnakeFrame(leave(null),match,ids,null),null);
 assert.equal(decodeSnakeFrame(leave('44',{unexpected:true}),match,ids,'44'),null);
});

test('current steering snapshots retain exact baseline duration and structural validation while contact remains readable',()=>{
 const current={...state(),rules_version:'snake-configured-steering-rules-v1'};
 assert.equal(decodeSnakeFrame(wire(current),match,ids)?.state.rules_version,current.rules_version);
 for(const bad of [{...current,rules_version:'unreviewed'}, {...current,duration_ms:30000}, {...current,players:current.players.slice(1)}])assert.equal(decodeSnakeFrame(wire(bad),match,ids),null);
});

test('contact and steering join replies retain optional safe correlation without weakening state or frame bounds',()=>{
 for(const rules_version of ['snake-configured-contact-rules-v1','snake-configured-steering-rules-v1']){
  const diagnostic={run_id:'abcdefghijklmnopqrstuvwx',socket_id:'ZYXWVUTSRQPONMLKJIHGFEDC'};
  const response={...state(),rules_version,diagnostic},join=JSON.stringify(['1','1','game:'+match,'phx_reply',{status:'ok',response}]);
  assert.deepEqual(decodeSnakeFrame(join,match,ids)?.state.diagnostic,diagnostic);
  assert.equal(decodeSnakeFrame(join+' '.repeat(MAX_SNAKE_FRAME_BYTES),match,ids),null);
  response.players.pop();assert.equal(decodeSnakeFrame(JSON.stringify(['1','1','game:'+match,'phx_reply',{status:'ok',response}]),match,ids),null);
 }
});

for (const selection of ['feedback-0.5.0','feedback-0.5.1','feedback-0.5.2']) test('explicit feedback measurement reader keeps original defaults and binds personalized packets to the actual actor',()=>{
 const current={...state(),rules_version:'snake-configured-feedback-rules-v1',
  impulso:{user_id:1,available:false,reason:'no_resource',credit_ms:0,boosting:false},
  encounter:{user_id:1,cause:null,retained_mass:0}};
 const policy={selection,ownId:'1'};
 assert.equal(decodeSnakeFrame(wire(current),match,ids),null);
 assert.equal(decodeSnakeFrame(wire(current),match,ids,null,policy)?.state.rules_version,current.rules_version);
 for(const invalid of [{...policy,selection:'latest'},{...policy,ownId:'2'},{...policy,ownId:'13'},
  {...policy,game_release:'0.6.0'},{}])
  assert.equal(decodeSnakeFrame(wire(current),match,ids,null,invalid),null);
 for(const invalid of [{...current,impulso:{...current.impulso,credit_ms:501}},
  {...current,encounter:{...current.encounter,user_id:2}},
  {...current,rules_version:'snake-configured-coiling-rules-v1'},
  {...current,duration_ms:30000}])assert.equal(decodeSnakeFrame(wire(invalid),match,ids,null,policy),null);
 const terminal={status:'pending_settlement',outcome:{version:1,rules_version:current.rules_version,
  elapsed_ms:300000,payout_version:'snake-adaptive-v1',players:ids.map(id=>({user_id:Number(id),score:0,rank:1}))}};
 assert.equal(decodeSnakeFrame(wire(terminal),match,ids,null,policy)?.state.status,'pending_settlement');
 assert.equal(decodeSnakeFrame(wire(terminal),match,ids),null);
});

test('rejected input replies expose only a fixed safe reason enum for original and selected profiles',()=>{
 for(const policy of [undefined,{selection:'feedback-0.5.0',ownId:'1'}]){
  for(const reason of ['finished','sequence','invalid_input','rate_limited','unauthorized','unavailable']){
   const raw=JSON.stringify(['1','2','game:'+match,'phx_reply',{status:'error',response:{reason,password:'must-never-survive'}}]);
   const decoded=decodeSnakeFrame(raw,match,ids,null,policy);
   assert.equal(decoded?.rejected_reason,reason);assert.equal(decoded.rejected,true);
   assert.equal(JSON.stringify(decoded).includes('must-never-survive'),false);
  }
  for(const reason of ['private-untrusted-secret','unmatched_topic','unmatched topic private','private unmatched topic',{password:'must-never-survive'},null,undefined]){
   const raw=JSON.stringify(['1','2','game:'+match,'phx_reply',{status:'error',response:{reason}}]);
   assert.equal(decodeSnakeFrame(raw,match,ids,null,policy)?.rejected_reason,'other');
  }
 }
});

test('ordinary closed-topic V2 error maps only its exact proved wire string to unmatched_topic',()=>{
 for(const policy of [undefined,{selection:'feedback-0.5.0',ownId:'1'},{selection:'feedback-0.5.1',ownId:'1'}]){
  // Same fixed envelope as SnakeFiniteCloseWireTest, with owned identifiers
  // replaced. A missing join ref is the production closed-topic reply shape.
  const raw=JSON.stringify([null,'5','game:'+match,'phx_reply',{status:'error',response:{reason:'unmatched topic'}}]);
  assert.deepEqual(decodeSnakeFrame(raw,match,ids,null,policy),{
   join:null,ref:'5',topic:'game:'+match,event:'phx_reply',rejected:true,rejected_reason:'unmatched_topic'});
  assert.equal(decodeSnakeFrame(raw,'foreign',ids,null,policy),null);
 }
});
