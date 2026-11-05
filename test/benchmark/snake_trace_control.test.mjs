// Synthetic helper contract fixtures only. These are never actual-image receipts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {activateSnakeTrace,collectSnakeTrace,runSnakeTraceProof,traceControlCode,parseTraceControlOutput} from '../../deployment/acceptance/snake-trace-control.mjs';
const matchId='00000000-0000-4000-8000-000000000001',revision='d'.repeat(40);
const queued={sequence:3,run_id:matchId,status:'queued'};
const applied={schema:'game-trace-control-v1',sequence:3,result:'applied',run_id:matchId,active_until_ms:10200,observed_at_ms:200};
const traces={schema:'local-snake-trace-v1',match_id:matchId,run_id:matchId,revision,game_release:'0.2.0',rules_version:'snake-configured-steering-rules-v1',snapshot_queued:2,observed_first_ms:210,observed_last_ms:260};
const proof=result=>({no_start_before:true,no_start_after:true,distribution_none:true,uid:10002,control_private:true,revision,began_at_ms:100,result});
const options=evaluate=>({matchId,revision,selectedRevision:revision,enabled:true,evaluate,pause:async()=>{}});

test('synthetic queued request waits for the matching applied sequence before a typed postgame readback',async()=>{
 const calls=[],statuses=[{...applied,sequence:2,result:'ready',run_id:null},{...applied,result:'processing',run_id:null},applied];
 const evaluate=async(action,context)=>{calls.push(action);assert.equal(context.matchId,matchId);return proof(action==='request'?queued:action==='status'?statuses.shift():traces);};
 const activation=await activateSnakeTrace(options(evaluate));
 assert.deepEqual(calls,['request','status','status','status']);assert.equal(activation.sequence,3);
 const report=await collectSnakeTrace({activation,evaluate});assert.equal(report.snapshot_queued,2);assert.equal(report.status,'applied');assert.equal(report.observation_only,true);assert.equal(report.no_start_verified,true);
 assert.deepEqual(calls,['request','status','status','status','read']);
});

test('synthetic wrong selection, old7a, malformed UUID or revision never invokes eval',async()=>{
 for(const change of [{enabled:false},{revision:'7a9642fd0caa9e2b5b0253f0f916e2641621b55a',selectedRevision:'7a9642fd0caa9e2b5b0253f0f916e2641621b55a'},{selectedRevision:'e'.repeat(40)},{matchId:'unsafe\"()'},{revision:'unknown'}]){
  let calls=0;await assert.rejects(()=>activateSnakeTrace({...options(async()=>{calls++;return proof(queued);}),...change}),/trace_control_context/);assert.equal(calls,0);
 }
});

test('synthetic queued-only, wrong run or sequence and rejected controls cannot become activation proof',async()=>{
 for(const status of [{...applied,result:'processing'}, {...applied,sequence:4}, {...applied,run_id:'00000000-0000-4000-8000-000000000002'}, {...applied,result:'expired'}, {...applied,result:'active'}, {...applied,boot_id:'must-not-leave-private-control'}]){
  await assert.rejects(()=>activateSnakeTrace(options(async action=>proof(action==='request'?queued:status))),/trace_control_(not_applied|status)/);
 }
});

test('synthetic helper process, distribution, UID and permissions mismatches fail before status polling',async()=>{
 for(const change of [{no_start_before:false},{no_start_after:false},{distribution_none:false},{uid:0},{control_private:false},{revision:'e'.repeat(40)}]){
  const calls=[];await assert.rejects(()=>activateSnakeTrace(options(async action=>{calls.push(action);return {...proof(queued),...change};})),/trace_control_no_start/);assert.deepEqual(calls,['request']);
 }
});

test('synthetic readback requires two actual typed current-match snapshots within the requested window',async()=>{
 const activation=await activateSnakeTrace(options(async action=>proof(action==='request'?queued:applied)));
 for(const change of [{snapshot_queued:0},{snapshot_queued:3},{run_id:'other'},{revision:'e'.repeat(40)},{game_release:'0.1.0'},{rules_version:'snake-configured-contact-rules-v1'},{observed_first_ms:99},{observed_last_ms:10201}]){
  await assert.rejects(()=>collectSnakeTrace({activation,evaluate:async()=>proof({...traces,...change})}),/trace_control_observations/);
 }
});

test('generated fixed eval programs reject interpolation and parser refuses excess or nonce-bearing envelopes',()=>{
 for(const action of ['request','status','read'])assert.ok(traceControlCode(action,{matchId,revision}).length>0);
 assert.throws(()=>traceControlCode('unknown',{matchId,revision}),/trace_control_context/);
 assert.throws(()=>traceControlCode('request',{matchId:'x; System.halt()',revision}),/trace_control_context/);
 assert.deepEqual(parseTraceControlOutput('noise\nLOCAL_TRACE:'+JSON.stringify(proof(queued))+'\n'),proof(queued));
 for(const raw of ['', 'LOCAL_TRACE:{}\nLOCAL_TRACE:{}', 'x'.repeat(8193),'LOCAL_TRACE:not-json'])assert.throws(()=>parseTraceControlOutput(raw),/trace_control_output/);
});

test('synthetic new-match hook applies while running and reads only after settlement; legacy gets no hook',async()=>{
 const calls=[],evaluate=async action=>{calls.push(action);return proof(action==='request'?queued:action==='status'?applied:traces);};
 const result=await runSnakeTraceProof({...options(evaluate),play:async onRunning=>{calls.push('running_seq1');await onRunning(matchId);calls.push('settled');return '/partidas/'+matchId;}});
 assert.deepEqual(calls,['running_seq1','request','status','settled','read']);assert.equal(result.trace.snapshot_queued,2);
 let evaluated=false;const legacy=await runSnakeTraceProof({enabled:false,play:async onRunning=>{assert.equal(onRunning,undefined);return '/legacy';},evaluate:async()=>{evaluated=true;}});
 assert.deepEqual(legacy,{path:'/legacy'});assert.equal(evaluated,false);
});

test('synthetic missing or repeated running hooks and mismatched saved-match paths fail without a readback proof',async()=>{
 for(const kind of ['missing','repeated','wrong_path']){
  const calls=[],evaluate=async action=>{calls.push(action);return proof(action==='request'?queued:applied);};
  await assert.rejects(()=>runSnakeTraceProof({...options(evaluate),play:async onRunning=>{if(kind!=='missing')await onRunning(matchId);if(kind==='repeated')await onRunning(matchId);return '/partidas/'+(kind==='wrong_path'?'other':matchId);}}),/trace_control_order/);
  assert.equal(calls.includes('read'),false);
 }
});

test('synthetic application polling stops at its unchanged bounded helper deadline',async()=>{
 const calls=[];let clock=0;
 await assert.rejects(()=>activateSnakeTrace({...options(async action=>{calls.push(action);return proof(queued);}),now:()=>clock++===0?0:8001}),/trace_control_not_applied/);
 assert.deepEqual(calls,['request']);
});
