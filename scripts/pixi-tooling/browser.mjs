// Explicit development inspection only. Uses no saved login/profile or application secrets.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir, mkdtemp, writeFile, rm, open} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {Worker} from 'node:worker_threads';
import {setTimeout as delay} from 'node:timers/promises';
import {state,source,reviewedSource,privateDirectory,validateTarget,ownedProcess,ownedListener,validateLease,bounded} from './guard.mjs';

export async function inspect(url,executable) {
 validateTarget(url);
 if(!executable?.startsWith('/'))throw new Error('Supply the absolute path to your installed Chromium executable');
 await reviewedSource();
 await mkdir(state,{recursive:true,mode:0o700});await privateDirectory(state);
 const lock=await open(join(state,'inspection.lock'),'wx',0o600);
 let profile,browser,transport,timer,finish;
 const controller=new AbortController(),{signal}=controller;
 const stopped=new Promise(resolve=>{finish=resolve;});
 const cancel=()=>{controller.abort(new Error('Owned Pixi inspection cancelled'));finish();};
 process.once('SIGINT',cancel);process.once('SIGTERM',cancel);
 const alive=()=>browser?.pid&&browser.exitCode===null&&browser.signalCode===null;
 const check=()=>{signal.throwIfAborted();if(browser&&!alive())throw new Error('Owned browser exited');};
 const phase=async(work)=>{
  let onAbort;
  try{
   check();
   const interrupted=new Promise((_,reject)=>{onAbort=()=>reject(signal.reason);signal.addEventListener('abort',onAbort,{once:true});});
   return await bounded(Promise.race([work(),interrupted]),10000);
  }catch(error){controller.abort(error);throw error;}
  finally{signal.removeEventListener('abort',onAbort);}
 };
 const poll=async(work)=>{
  for(;;){check();try{const value=await work();check();return value;}catch{check();await delay(100,undefined,{signal});}}
 };
 const stopTransport=async()=>{
  if(transport)await transport.terminate();
 };
 const cleanup=async()=>{
  controller.abort(new Error('Owned Pixi inspection closed'));clearTimeout(timer);
  // Native termination cancels every transport, including CRI's pre-client HTTP/WS setup.
  await stopTransport();
  if(alive()){
   const exited=once(browser,'exit');browser.kill('SIGTERM');
   await bounded(exited,2000).catch(async()=>{browser.kill('SIGKILL');await bounded(exited,2000).catch(()=>{});});
  }
  process.removeListener('SIGINT',cancel);process.removeListener('SIGTERM',cancel);
  if(profile)await rm(profile,{recursive:true,force:true});
  await rm(join(state,'lease.json'),{force:true});await lock.close();await rm(join(state,'inspection.lock'),{force:true});
 };
 try {
  // Refuse an occupied debug endpoint before spawning our own browser.
  const occupied=await fetch('http://127.0.0.1:9418/json/version',{signal:AbortSignal.any([signal,AbortSignal.timeout(300)]),redirect:'error'}).then(()=>true,()=>false);
  check();
  if(occupied)throw new Error('CDP 9418 is already occupied; leave the existing browser untouched');
  profile=await mkdtemp(join(state,'browser-'));
  check();
  browser=spawn(executable,['--headless','--no-sandbox','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check',
   '--remote-debugging-address=127.0.0.1','--remote-debugging-port=9418',`--user-data-dir=${profile}`,'about:blank'],
   {stdio:'ignore',env:{PATH:process.env.PATH,HOME:process.env.HOME}});
  browser.once('exit',cancel);
  // An executable failure must be observed without an unhandled child error.
  await once(browser,'spawn');check();
  const info=await ownedProcess(browser.pid);check();
  const lease={pid:browser.pid,start:info.start,profile,url,port:9418,expires:Date.now()+600000};
  const initialTarget=async()=>{
   check();await privateDirectory(profile);
   const current=await ownedProcess(browser.pid);check();
   assert.equal(current.uid,process.getuid());assert.equal(current.start,lease.start,'browser PID was reused');
   for(const flag of [`--user-data-dir=${profile}`,'--remote-debugging-address=127.0.0.1','--remote-debugging-port=9418']){
    assert.equal(current.args.filter(arg=>arg.startsWith(flag.split('=')[0]+'=')).length,1);assert.ok(current.args.includes(flag));
   }
   assert.ok(await ownedListener(browser.pid,9418),'debugging listener is not owned by this browser');check();
   const response=await fetch('http://127.0.0.1:9418/json/list',{signal:AbortSignal.any([signal,AbortSignal.timeout(1000)]),redirect:'error'});
   assert.ok(response.ok);const pages=(await response.json()).filter(target=>target.type==='page');check();
   assert.equal(pages.length,1,'exactly one initial owned page is required');const target=pages[0];
   assert.equal(target.url,'about:blank');assert.ok(target.id);
   const ws=new URL(target.webSocketDebuggerUrl);assert.equal(ws.protocol,'ws:');assert.equal(ws.host,'127.0.0.1:9418');
   return target;
  };
  await phase(async()=>{
   const target=await poll(initialTarget);
   await poll(async()=>{
    const env={PATH:process.env.PATH,HOME:process.env.HOME};
    if(process.env.NODE_V8_COVERAGE)env.NODE_V8_COVERAGE=process.env.NODE_V8_COVERAGE;
    transport=new Worker(new URL('./browser-worker.mjs',import.meta.url),{workerData:{source,target:target.webSocketDebuggerUrl,url},env});
    // events.once observes attempt errors; retain a listener during cancellation teardown.
    transport.on('error',()=>{});
    try{assert.equal((await once(transport,'message',{signal}))[0],'connected');}
    catch(error){await stopTransport();throw error;}
   });
   transport.once('error',cancel);transport.once('exit',cancel);
   const current=await initialTarget();check();
   assert.equal(current.id,target.id);assert.equal(current.webSocketDebuggerUrl,target.webSocketDebuggerUrl);
   const navigated=once(transport,'message',{signal});transport.postMessage('navigate');
   assert.equal((await navigated)[0],'navigated');check();
  });
  await phase(()=>poll(()=>validateLease(lease)));
  check();await writeFile(join(state,'lease.json'),JSON.stringify(lease),{mode:0o600,flag:'wx'});check();
  console.error('Owned Pixi inspection ready at 127.0.0.1:9418; expires in ten minutes. Ctrl-C closes its browser/profile.');
  timer=setTimeout(finish,600000);
  await stopped;
 } finally {await cleanup();}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) inspect(process.argv[2],process.argv[3]).catch(e=>{console.error(e.message);process.exitCode=1;});
