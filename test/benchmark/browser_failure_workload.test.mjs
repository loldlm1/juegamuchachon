import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {runSnakeBaseline} from '../../deployment/acceptance/snake-workload.mjs';

test('workload catch freezes original decision counters before finally closes contexts',async()=>{
 const previous=process.env.ACCEPTANCE_TARGET_WINDOW;process.env.ACCEPTANCE_TARGET_WINDOW='1';
 try{
  const page=new EventEmitter();page.goto=async()=>({serverAddr:async()=>({}),json:async()=>({environment:'deliberate_fixture_rejection'})});page.evaluate=async()=>undefined;
  let closed=false;const context={setDefaultTimeout(){},setDefaultNavigationTimeout(){},addInitScript:async()=>{},newPage:async()=>page,close:async()=>{page.emit('requestfailed',{});closed=true;}};
  const browser={version:async()=> 'fixture',contexts:()=>[],newContext:async()=>context};
  const manifest={schema:'jm-benchmark-actors-v1',run_id:'private-fixture',profile:{name:'snake12',rules:'snake-configured-steering-rules-v1'},actors:Array.from({length:12},()=>({})),rooms:['private-fixture']};
  const report=await runSnakeBaseline({browser,manifest,operator:async()=>{},beginCapture:async()=>{}});
  assert.equal(closed,true);assert.equal(report.ok,false);assert.equal(report.error,'staging_health_required');
  assert.equal(report.browser_errors.failed_requests,0);
  assert.equal(report.browser_failure_diagnostics.freeze_reason,'catch');
  assert.deepEqual(report.browser_errors,report.browser_failure_diagnostics.counts);
  assert.equal(page.listenerCount('requestfailed'),0);
 }finally{if(previous===undefined)delete process.env.ACCEPTANCE_TARGET_WINDOW;else process.env.ACCEPTANCE_TARGET_WINDOW=previous;}
});
