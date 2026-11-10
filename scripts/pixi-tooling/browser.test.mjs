import {test, mock} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {once} from 'node:events';
import * as guard from './guard.mjs';

const fixture=process.argv[2]==='--fixture';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const url='http://127.0.0.1:4130/__pixi_tooling__/';

if(fixture){
 const scenario=process.argv[3],state=process.argv[4];
 const emit=(kind,detail={})=>process.send({kind,...detail},()=>{});
 let child,profile,connected=false,validations=0;
 const target={id:'owned',type:'page',url:'about:blank',webSocketDebuggerUrl:'ws://127.0.0.1:9418/devtools/page/owned'};
 const client={close:async()=>emit('close'),Page:{}};
 for(const name of ['enable','addScriptToEvaluateOnNewDocument','navigate'])client.Page[name]=async()=>{emit('page',{name});};
 mock.module('node:child_process',{exports:{spawn:(_executable,args)=>{
  profile=args.find(a=>a.startsWith('--user-data-dir=')).slice('--user-data-dir='.length);
  child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});
  child.on('exit',(code,signal)=>emit('child-exit',{code,signal,exitCode:child.exitCode,signalCode:child.signalCode}));
  emit('child',{pid:child.pid});return child;
 }}});
 mock.module('./guard.mjs',{exports:{...guard,state,reviewedSource:async()=>{},
  ownedProcess:async()=>({uid:process.getuid(),start:'123',args:[`--user-data-dir=${profile}`,'--remote-debugging-address=127.0.0.1','--remote-debugging-port=9418']}),
  ownedListener:async()=>{emit('ownership');return !(scenario==='foreign-before-connect'||(scenario==='foreign-at-connect'&&connected));},
  validateLease:async()=>{
   emit('validate',{attempt:++validations});
   if(scenario==='foreign-before-connect'||scenario==='foreign-at-connect')throw new Error('foreign listener');
   if(scenario==='readiness-timeout')throw new Error('not ready');
   if(scenario==='readiness-signal'){child.kill('SIGTERM');await sleep(10);throw new Error('not ready');}
   if(scenario==='readiness-pending'){setTimeout(()=>process.kill(process.pid,'SIGTERM'),10);await sleep(130);}
   return target;
  },
  bounded:(work,ms)=>guard.bounded(work,ms===10000?60:ms)
 }});
 mock.module(pathToFileURL(join(guard.source,'node_modules/chrome-remote-interface/index.js')).href,{exports:{default:async options=>{
  emit('connect',{target:options.target});connected=true;
  if(scenario==='connect-timeout')throw new Error('not listening');
  if(scenario==='connect-signal'){child.kill('SIGTERM');await sleep(10);throw new Error('connection refused');}
  if(scenario==='late-connect'||scenario==='cancel-connect'){
   if(scenario==='cancel-connect')setTimeout(()=>process.kill(process.pid,'SIGTERM'),10);
   await sleep(130);
  }
  return client;
 }}});
 globalThis.fetch=async request=>{
  if(request.endsWith('/json/version'))throw new Error('unoccupied');
  return {ok:true,json:async()=>[target]};
 };
 const {inspect}=await import('./browser.mjs');
 // The owned successful fixture stops itself only after the lease has been written.
 const ready=scenario==='owned'?setInterval(async()=>{
  if((await readdir(state)).includes('lease.json')){clearInterval(ready);process.kill(process.pid,'SIGTERM');}
 },10):undefined;
 try{await inspect(url,'/controlled/node-child');emit('settled');}
 catch(error){emit('settled',{error:error.message});}
 finally{clearInterval(ready);emit('state',{files:await readdir(state)});process.channel.unref();}
}else{
 async function run(scenario){
  const state=await mkdtemp(join(tmpdir(),'pixi-startup-'));
  const helper=spawn(process.execPath,['--experimental-test-module-mocks','--disable-warning=ExperimentalWarning',fileURLToPath(import.meta.url),'--fixture',scenario,state],{stdio:['ignore','pipe','pipe','ipc']});
  const events=[];let log='',forced=false;
  helper.on('message',event=>events.push(event));helper.stderr.on('data',data=>{log+=data;});
  const deadline=setTimeout(()=>{forced=true;helper.kill('SIGKILL');},2000);
  try{
   await once(helper,'exit');
   return {events,forced,log,code:helper.exitCode};
  }finally{
   clearTimeout(deadline);
   // Only our independently spawned fixture child may need cleanup after a RED hang.
   const child=events.find(event=>event.kind==='child');
   if(child&&!events.some(event=>event.kind==='child-exit')){try{process.kill(child.pid,'SIGKILL');}catch{}}
   await rm(state,{recursive:true,force:true});
  }
 }
 function cleaned(result){
  assert.equal(result.forced,false,`helper did not exit within its bound: ${JSON.stringify(result.events)} ${result.log}`);
  assert.equal(result.code,0,result.log);
  assert.deepEqual(result.events.find(event=>event.kind==='state')?.files,[]);
  const exit=result.events.find(event=>event.kind==='child-exit');assert.ok(exit);
  assert.equal(exit.exitCode,null);assert.equal(exit.signalCode,'SIGTERM');
 }
 for(const scenario of ['foreign-before-connect','foreign-at-connect'])test(`${scenario}: ownership rejection precedes every Page method`,async()=>{
  const result=await run(scenario);
  assert.deepEqual(result.events.filter(event=>event.kind==='page'),[],'foreign page received a Page command');
  if(scenario==='foreign-at-connect')assert.ok(result.events.some(event=>event.kind==='connect'));
  cleaned(result);
 });
 for(const scenario of ['connect-timeout','connect-signal','readiness-timeout','readiness-signal','readiness-pending'])test(`${scenario}: startup settles and stops polling after cleanup`,async()=>{
  const result=await run(scenario);cleaned(result);
  const end=result.events.findIndex(event=>event.kind==='settled');assert.ok(end>=0);
  assert.match(result.events[end].error,scenario.endsWith('timeout')?/timed out/:/cancelled/);
  assert.equal(result.events.slice(end+1).some(event=>['ownership','connect','validate','page'].includes(event.kind)),false);
 });
 for(const scenario of ['late-connect','cancel-connect'])test(`${scenario}: in-flight connection closes without later page access`,async()=>{
  const result=await run(scenario);cleaned(result);
  assert.deepEqual(result.events.filter(event=>event.kind==='page'),[]);
  assert.equal(result.events.filter(event=>event.kind==='close').length,1);
 });
 test('owned startup selects and rechecks the exact initial tab before Page access and cleans on signal',async()=>{
  const result=await run('owned');cleaned(result);
  assert.equal(result.events.find(event=>event.kind==='settled').error,undefined);
  const connect=result.events.findIndex(event=>event.kind==='connect');
  assert.equal(result.events[connect].target,'ws://127.0.0.1:9418/devtools/page/owned');
  const page=result.events.findIndex(event=>event.kind==='page');
  assert.ok(result.events.slice(0,connect).some(event=>event.kind==='ownership'));
  assert.ok(result.events.slice(connect+1,page).some(event=>event.kind==='ownership'));
  assert.deepEqual(result.events.filter(event=>event.kind==='page').map(event=>event.name),['enable','addScriptToEvaluateOnNewDocument','navigate']);
 });
}
