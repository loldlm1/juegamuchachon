import test from 'node:test';
import assert from 'node:assert/strict';
import {runSnakeAttachments} from '../../deployment/acceptance/snake-workload.mjs';
test('first attachment failure retains exact client/stage/private exception without masking the original error',async()=>{
 const original=new Error('private fixture failure'),captured=[];
 await assert.rejects(runSnakeAttachments(Array.from({length:12},(_,i)=>i),async(page,index,stage)=>{
  stage(index<2?'rendered_status':'wallet_navigation');
  if(index===3)throw original;
 },detail=>captured.push(detail)),error=>error===original);
 assert.equal(captured.length,1);assert.equal(captured[0].public.index,3);assert.equal(captured[0].public.stage,'wallet_navigation');
 assert.equal(captured[0].public.error_name,'Error');assert.equal(captured[0].private.message,original.message);
 assert.equal(Object.hasOwn(captured[0].public,'message'),false);
});
test('late attachment failures cannot overwrite the first cause and diagnostic storage failure preserves it',async()=>{
 const original=new Error('first'),later=new Error('later');let captured=0,resolve;
 const barrier=new Promise(r=>resolve=r);
 const operation=runSnakeAttachments([0,1],async(page,index,stage)=>{stage('start_native');if(index===0)throw original;await barrier;throw later;},()=>{captured++;throw new Error('storage failure');});
 await assert.rejects(operation,error=>error===original);resolve();await new Promise(r=>setTimeout(r,0));assert.equal(captured,1);
});
test('attachment failure freezes bounded diagnostics before private output and preserves its original rejection',async()=>{
 const original=new Error('synthetic assertion'),events=[],captured=[];
 const diagnostics={stage(index,value){events.push([index,value]);},async failure(){events.push('freeze');return {schema:'jm-snake-attach-diagnostics-v1',frozen:true};}};
 await assert.rejects(runSnakeAttachments([0],async(page,index,stage)=>{stage('rendered_status');throw original;},detail=>{events.push('write');captured.push(detail);},diagnostics),error=>error===original);
 assert.deepEqual(events,[[0,'start'],[0,'rendered_status'],'freeze','write']);
 assert.equal(captured[0].private.attachment_diagnostics.frozen,true);
 assert.equal(Object.hasOwn(captured[0].public,'attachment_diagnostics'),false);
});
test('slower diagnostic capture cannot replace the first failure with a later attachment rejection',async()=>{
 const first=new Error('first'),later=new Error('later');let release,recorded;
 const diagnostics={stage(){},failure:()=>new Promise(resolve=>{release=()=>resolve({frozen:true});})};
 const operation=runSnakeAttachments([0,1],async(page,index,stage)=>{stage(index?'start_native':'rendered_status');if(index)await new Promise(resolve=>setImmediate(resolve));throw index?later:first;},detail=>{recorded=detail;},diagnostics);
 await new Promise(resolve=>setImmediate(resolve));release();await assert.rejects(operation,error=>error===first);assert.equal(recorded.private.index,0);
});
test('unavailable diagnostics never mask the original failure or suppress private first-cause output',async()=>{
 const original=new Error('first');let recorded;
 await assert.rejects(runSnakeAttachments([0],async()=>{throw original;},detail=>{recorded=detail;},{stage(){},failure(){throw new Error('capture unavailable');}}),error=>error===original);
 assert.deepEqual(recorded.private.attachment_diagnostics,{unavailable:true});
});
