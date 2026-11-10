import {test, mock} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createServer} from 'node:http';
import * as guard from './guard.mjs';

const fixture=process.argv[2]==='--fixture';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const url='http://127.0.0.1:4130/__pixi_tooling__/';
const emit=(kind,detail={})=>process.send({kind,...detail},()=>{});

if(process.argv[2]==='--transport-server'){
 const port=Number(process.argv[3]),scenario=process.argv[4],foreign=process.argv[5]==='foreign';
 const target={id:'owned',type:'page',url:'about:blank',webSocketDebuggerUrl:'ws://127.0.0.1:9418/devtools/page/owned'};
 let response,body;
 const server=createServer((req,res)=>{
  if(foreign&&scenario==='http'){emit('foreign-protocol',{path:req.url});return;}
  const result=req.url==='/json/list'?[target]:{domains:[]};
  if(!foreign&&((scenario==='http'&&req.url==='/json/list')||(scenario==='ws'&&req.url==='/json/protocol'))){
   response=res;body=result;server.close();emit('handover');return;
  }
  res.end(JSON.stringify(result));
 });
 server.on('connection',socket=>{
  if(foreign){
   emit('foreign-socket');socket.once('end',()=>{emit('foreign-peer-end');socket.end();});
   socket.once('close',()=>emit('foreign-socket-close'));
  }
 });
 server.on('upgrade',(_req,socket)=>{emit(foreign?'foreign-upgrade':'owned-upgrade');socket.resume();socket.on('data',()=>emit('foreign-command'));});
 process.on('message',event=>{if(event.kind==='foreign-ready')response.end(JSON.stringify(body));});
 server.listen(port,'127.0.0.1',()=>emit(foreign?'foreign-listening':'owned-listening',{pid:process.pid}));
}else if(process.argv[2]==='--transport-helper'){
 const port=Number(process.argv[3]),scenario=process.argv[4],state=process.argv[5];let child;
 mock.module('node:child_process',{exports:{spawn:(_exec,args)=>{
  child=spawn(process.execPath,[fileURLToPath(import.meta.url),'--transport-server',String(port),scenario,'owned',...args],{stdio:['ignore','ignore','ignore','ipc']});
  emit('child',{pid:child.pid});child.on('message',event=>emit(event.kind,event));
  child.once('exit',()=>emit('child-exit',{exitCode:child.exitCode,signalCode:child.signalCode}));return child;
 }}});
 process.on('message',event=>{if(event.kind==='foreign-ready')child.send(event);});
 mock.module('./guard.mjs',{exports:{...guard,state,
  ownedListener:async pid=>{const owned=await guard.ownedListener(pid,port);emit('actual-listener-check',{pid,owned});return owned;},
  bounded:(work,ms)=>guard.bounded(work,ms===10000?4000:ms)
 }});
 mock.module('node:worker_threads',{exports:{Worker:class extends Worker{
  constructor(script,options){super(script,{...options,workerData:{...options.workerData,target:options.workerData.target.replace(':9418/',`:${port}/`)}});}
 }}});
 const fetch=globalThis.fetch;globalThis.fetch=(request,options)=>fetch(request.replace(':9418/',`:${port}/`),options);
 const {inspect}=await import('./browser.mjs');
 try{await inspect(url,'/controlled/node-child');emit('settled');}
 catch(error){emit('settled',{error:error.message});}
 finally{emit('state',{files:await readdir(state)});process.channel.unref();}
}else if(!isMainThread){
 const scenario=workerData.scenario;
 const emit=(kind,detail={})=>parentPort.postMessage({fixture:true,kind,...detail});
 const client={Page:{}};
 for(const name of ['enable','addScriptToEvaluateOnNewDocument','navigate'])client.Page[name]=async()=>emit('page',{name});
 mock.module(pathToFileURL(join(guard.source,'node_modules/chrome-remote-interface/index.js')).href,{exports:{default:async options=>{
  emit('connect',{target:options.target});
  if(scenario==='connect-timeout')throw new Error('not listening');
  if(scenario==='connect-signal'){process.kill(workerData.childPid,'SIGTERM');await sleep(10);throw new Error('connection refused');}
  if(scenario==='late-connect'||scenario==='cancel-connect'){
   if(scenario==='cancel-connect')setTimeout(()=>process.kill(process.pid,'SIGTERM'),10);
   await sleep(3500);
  }
  emit('client-created');return client;
 }}});
 await import('./browser-worker.mjs');
}else if(fixture){
 const scenario=process.argv[3],state=process.argv[4];
 let child,profile,connected=false,validations=0;
 const target={id:'owned',type:'page',url:'about:blank',webSocketDebuggerUrl:'ws://127.0.0.1:9418/devtools/page/owned'};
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
  bounded:(work,ms)=>guard.bounded(work,ms===10000?2500:ms)
 }});
 mock.module('node:worker_threads',{exports:{Worker:class extends Worker{
  constructor(_script,options){
   super(new URL(import.meta.url),{...options,workerData:{...options.workerData,scenario,childPid:child.pid}});
   this.on('exit',code=>emit('transport-exit',{code}));
  }
  emit(event,...args){
   if(event==='message'&&args[0]?.fixture){if(args[0].kind==='connect')connected=true;emit(args[0].kind,args[0]);return true;}
   return super.emit(event,...args);
  }
 }}});
 globalThis.fetch=async request=>{
  if(request.endsWith('/json/version'))throw new Error('unoccupied');
  return {ok:true,json:async()=>[target]};
 };
 const {inspect}=await import('./browser.mjs');
 try{await inspect(url,'/controlled/node-child');emit('settled');}
 catch(error){emit('settled',{error:error.message});}
 finally{emit('state',{files:await readdir(state)});process.channel.unref();}
}else{
 async function runTransport(scenario){
  const reservation=createServer();await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve));
  const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve));
  const state=await mkdtemp(join(tmpdir(),'pixi-transport-')),events=[];let foreign,forced=false,log='';
  const helper=spawn(process.execPath,['--experimental-test-module-mocks','--disable-warning=ExperimentalWarning',fileURLToPath(import.meta.url),'--transport-helper',String(port),scenario,state],{stdio:['ignore','ignore','pipe','ipc']});
  helper.stderr.on('data',data=>{log+=data;});
  helper.on('message',event=>{
   events.push(event);
   if(event.kind==='handover'){
    foreign=spawn(process.execPath,[fileURLToPath(import.meta.url),'--transport-server',String(port),scenario,'foreign'],{stdio:['ignore','ignore','ignore','ipc']});
    foreign.on('message',foreignEvent=>{
     events.push(foreignEvent);
     if(foreignEvent.kind==='foreign-listening')helper.send({kind:'foreign-ready'});
    });
   }
  });
  const deadline=setTimeout(()=>{forced=true;helper.kill('SIGKILL');},8000);
  try{
   await once(helper,'exit');await sleep(30);console.log(JSON.stringify({scenario,events}));
   assert.equal(forced,false,`helper retained its transport: ${JSON.stringify(events)} ${log}`);
   assert.equal(helper.exitCode,0,log);
   assert.ok(events.some(event=>event.kind==='actual-listener-check'&&event.owned===true));
   assert.match(events.find(event=>event.kind==='settled')?.error,/timed out/);
   assert.deepEqual(events.find(event=>event.kind==='state')?.files,[]);
   const child=events.find(event=>event.kind==='child-exit');assert.equal(child?.signalCode,'SIGTERM');
   assert.deepEqual(events.filter(event=>event.kind==='foreign-command'),[]);
   if(scenario==='owned'){assert.ok(events.some(event=>event.kind==='owned-upgrade'));return;}
   assert.ok(events.some(event=>event.kind===(scenario==='http'?'foreign-protocol':'foreign-upgrade')),`real pinned CRI did not reach the stalled foreign transport: ${JSON.stringify(events)}`);
   assert.equal(foreign.exitCode,null,'foreign fixture was terminated by the helper');process.kill(foreign.pid,0);
   assert.ok(events.some(event=>event.kind==='foreign-socket'));
   assert.equal(events.filter(event=>event.kind==='foreign-peer-end').length,events.filter(event=>event.kind==='foreign-socket').length,'foreign fixture did not observe client transport shutdown');
   assert.equal(events.filter(event=>event.kind==='foreign-socket-close').length,events.filter(event=>event.kind==='foreign-socket').length,'foreign transport socket survived cleanup');
  }finally{
   clearTimeout(deadline);
   if(helper.exitCode===null&&helper.signalCode===null){helper.kill('SIGKILL');await once(helper,'exit');}
   if(foreign&&foreign.exitCode===null&&foreign.signalCode===null){foreign.kill('SIGKILL');await once(foreign,'exit');}
   const child=events.find(event=>event.kind==='child');
   if(child&&!events.some(event=>event.kind==='child-exit')){try{process.kill(child.pid,'SIGKILL');}catch{}}
   await rm(state,{recursive:true,force:true});
  }
 }
 for(const scenario of ['owned','http','ws'])test(`${scenario}: real CRI transport closes naturally after owned-listener timeout/handover`,()=>runTransport(scenario));
 async function run(scenario){
  const state=await mkdtemp(join(tmpdir(),'pixi-startup-'));
  const helper=spawn(process.execPath,['--experimental-test-module-mocks','--disable-warning=ExperimentalWarning',fileURLToPath(import.meta.url),'--fixture',scenario,state],{stdio:['ignore','pipe','pipe','ipc']});
  const events=[];let log='',forced=false,readySignalled=false;
  helper.on('message',event=>events.push(event));helper.stderr.on('data',data=>{
   log+=data;
   if(scenario==='owned'&&!readySignalled&&log.includes('Owned Pixi inspection ready at')){readySignalled=true;helper.kill('SIGTERM');}
  });
  const deadline=setTimeout(()=>{forced=true;helper.kill('SIGKILL');},4500);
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
  if(scenario.startsWith('readiness-'))assert.ok(result.events.some(event=>event.kind==='validate'),'readiness phase was not exercised');
  assert.equal(result.events.slice(end+1).some(event=>['ownership','connect','validate','page'].includes(event.kind)),false);
 });
 for(const scenario of ['late-connect','cancel-connect'])test(`${scenario}: in-flight worker terminates without a late client or page access`,async()=>{
  const result=await run(scenario);cleaned(result);
  assert.deepEqual(result.events.filter(event=>event.kind==='page'),[]);
  assert.deepEqual(result.events.filter(event=>event.kind==='client-created'),[]);
  assert.ok(result.events.some(event=>event.kind==='connect'),'in-flight connection was not exercised');
  assert.equal(result.events.filter(event=>event.kind==='transport-exit').length,1);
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
