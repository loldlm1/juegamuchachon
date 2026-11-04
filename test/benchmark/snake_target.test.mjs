import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerUITargetArguments,prepareOwnerUIBaseline} from '../../deployment/acceptance/snake-target.mjs';
const runId='00000000-0000-0000-0000-000000000001',artifact={source_revision:'a'.repeat(40)};
function client(options={}){
 const calls=[],ownership={schema:'jm-benchmark-actors-v1',run_id:runId,rooms:[]};
 return {calls,ownership,
  operator:async(command,id)=>{assert.equal(id,runId);calls.push(command);if(command==='metrics')return {metrics:{run_id:runId,revision:artifact.source_revision,active:true,matches:[],...options.metrics}};if(options.fail===command)throw new Error(command+'_denied');return {ok:true};},
  manifest:async(id,scope,cohort)=>{assert.deepEqual([id,scope,cohort],[runId,'source','snake12']);calls.push('manifest');return ownership;},
 };
}
test('target entry requires explicit ordinary owner UI setup without owner credential files',()=>{
 assert.deepEqual(ownerUITargetArguments(['--owner-ui','artifact.json',runId,'output.json','key']),{artifactPath:'artifact.json',runId,output:'output.json',identityFile:'key'});
 assert.equal(ownerUITargetArguments(['--owner-ui','artifact.json',runId,'output.json']).identityFile,undefined);
 for(const args of [['artifact.json','access.json','owner.json',runId,'output.json'],['--owner-ui','artifact.json','bad','out'],['--owner-ui','artifact.json',runId,'out','key','extra']])assert.throws(()=>ownerUITargetArguments(args),/ordinary_owner_ui_setup_required/);
});
test('stale or nonfresh artifact-bound collector denies before any fixture preparation',async()=>{
 for(const metrics of [{revision:'b'.repeat(40)},{run_id:'wrong'},{active:false},{matches:[{}]}]){
  const c=client({metrics});await assert.rejects(()=>prepareOwnerUIBaseline({client:c,artifact,runId}),/fresh_identified_collector_required/);assert.deepEqual(c.calls,['metrics']);
 }
});
test('ordinary preconfigured policy uses fixed preparation and retains ownership before room opening',async()=>{
 const c=client(),saved=[];assert.equal(await prepareOwnerUIBaseline({client:c,artifact,runId,onOwnership:m=>saved.push(m)}),c.ownership);
 assert.deepEqual(c.calls,['metrics','snake_prepare','manifest','snake_open','manifest']);assert.deepEqual(saved,[c.ownership,c.ownership]);
});
test('existing platform policy denial stops the target path before opening a room',async()=>{
 const c=client({fail:'snake_prepare'});await assert.rejects(()=>prepareOwnerUIBaseline({client:c,artifact,runId}),/snake_prepare_denied/);assert.deepEqual(c.calls,['metrics','snake_prepare']);
});
test('failed ordinary room opening keeps exact prepared ownership for finite recovery',async()=>{
 const c=client({fail:'snake_open'}),saved=[];await assert.rejects(()=>prepareOwnerUIBaseline({client:c,artifact,runId,onOwnership:m=>saved.push(m)}),/snake_open_denied/);
 assert.deepEqual(c.calls,['metrics','snake_prepare','manifest','snake_open']);assert.deepEqual(saved,[c.ownership]);
});
