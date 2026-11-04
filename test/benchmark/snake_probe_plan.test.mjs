import test from 'node:test';
import assert from 'node:assert/strict';
import {createControlResponseProbe} from '../../deployment/benchmark/snake-probe-plan.mjs';
const state=(ready=false,samples=0)=>({status:'running',intent:{angle:.4,boost:true},response_probe:{eligible:true,ready,samples}});
test('false-baseline preparation holds its ordinary heading while the accepted draw catches up',()=>{
 const p=createControlResponseProbe();
 assert.deepEqual(p.intent(state(false),0),{angle:.4,boost:false});
 assert.deepEqual(p.intent({...state(false),intent:{angle:2,boost:true}},200),{angle:.4,boost:false});
 assert.deepEqual(p.intent({...state(true),intent:{angle:2,boost:true}},400),{angle:.4,boost:true});
});
test('ordinary boost probe waits for accepted false Canvas baseline, holds steering, releases and retries finitely',()=>{
 const p=createControlResponseProbe();
 assert.deepEqual(p.intent(state(false),0),{angle:.4,boost:false});
 assert.deepEqual(p.intent(state(true),200),{angle:.4,boost:true});
 assert.deepEqual(p.intent({...state(false),intent:{angle:2,boost:false}},500),{angle:.4,boost:true});
 assert.equal(p.intent(state(false),4200).boost,false);
 assert.equal(p.intent(state(true),4500).boost,false);
 assert.equal(p.intent(state(true),5200).boost,true);
 assert.equal(p.report().attempts,2);
 for(let n=2;n<12;n++){p.intent(state(false),n*6000);p.intent(state(true),n*6000+1000);}
 assert.equal(p.report().attempts,8);assert.equal(p.intent(state(true),100000).boost,false);
});
test('qualified response returns ordinary pursuit and a stopped game cannot start a probe',()=>{
 const p=createControlResponseProbe();assert.deepEqual(p.intent(state(true,1),0),state().intent);
 assert.equal(p.report().attempts,0);assert.equal(p.intent({...state(true),status:'settled'},0).boost,true);assert.equal(p.report().attempts,0);
});
test('unready preparation expires and cannot consume unbounded windows or start without earned mass',()=>{
 const p=createControlResponseProbe();
 p.intent({...state(),response_probe:{eligible:false,ready:false,samples:0}},0);assert.equal(p.preparing(),false);
 for(let n=0;n<20;n++){
  p.intent(state(false),n*3000);
  if(n<16)assert.equal(p.preparing(),true);
  p.intent({...state(false),intent:{angle:2,boost:false}},n*3000+1500);assert.equal(p.preparing(),false);
 }
 assert.equal(p.report().preparations,16);assert.equal(p.report().attempts,0);
});
