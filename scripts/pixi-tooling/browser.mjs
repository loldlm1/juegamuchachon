// Explicit development inspection only. Uses no saved login/profile or application secrets.
import {spawn} from 'node:child_process';
import {mkdir, mkdtemp, writeFile, rm, open} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {state,source,reviewedSource,privateDirectory,validateTarget,ownedProcess,validateLease,bounded} from './guard.mjs';

export async function inspect(url,executable) {
 validateTarget(url);
 if(!executable?.startsWith('/'))throw new Error('Supply the absolute path to your installed Chromium executable');
 await reviewedSource();
 await mkdir(state,{recursive:true,mode:0o700});await privateDirectory(state);
 const lock=await open(join(state,'inspection.lock'),'wx',0o600);
 let profile,browser,cdp,timer,cancelled=false,finish;
 const stopped=new Promise(resolve=>{finish=resolve;});
 const cancel=()=>{cancelled=true;browser?.kill('SIGTERM');finish();};
 process.once('SIGINT',cancel);process.once('SIGTERM',cancel);
 const check=()=>{if(cancelled)throw new Error('Owned Pixi inspection cancelled');};
 const cleanup=async()=>{
  process.removeListener('SIGINT',cancel);process.removeListener('SIGTERM',cancel);
  clearTimeout(timer);await cdp?.close().catch(()=>{});
  if(browser && browser.exitCode===null){browser.kill('SIGTERM');await bounded(once(browser,'exit'),2000).catch(()=>browser.kill('SIGKILL'));}
  if(profile)await rm(profile,{recursive:true,force:true});
  await rm(join(state,'lease.json'),{force:true});await lock.close();await rm(join(state,'inspection.lock'),{force:true});
 };
 try {
  // Refuse an occupied debug endpoint before spawning our own browser.
  const occupied=await fetch('http://127.0.0.1:9418/json/version',{signal:AbortSignal.timeout(300),redirect:'error'}).then(()=>true,()=>false);
  check();
  if(occupied)throw new Error('CDP 9418 is already occupied; leave the existing browser untouched');
  profile=await mkdtemp(join(state,'browser-'));
  check();
  browser=spawn(executable,['--headless','--no-sandbox','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check',
   '--remote-debugging-address=127.0.0.1','--remote-debugging-port=9418',`--user-data-dir=${profile}`,'about:blank'],
   {stdio:'ignore',env:{PATH:process.env.PATH,HOME:process.env.HOME}});
  // An executable failure must be observed without an unhandled child error.
  const spawned=once(browser,'spawn');await spawned;check();
  const {default:CDP}=await import(pathToFileURL(join(source,'node_modules/chrome-remote-interface/index.js')).href);
  await bounded((async()=>{
   for(;;){check();try{cdp=await CDP({host:'127.0.0.1',port:9418});break;}catch{if(browser.exitCode!==null)throw new Error('Owned browser exited');await new Promise(r=>setTimeout(r,100));}}
  })(),10000);
  check();await cdp.Page.enable();
  // Pixi v8's documented devtools hook is supplied only to this disposable page.
  await cdp.Page.addScriptToEvaluateOnNewDocument({source:'globalThis.__PIXI_APP_INIT__ = (app) => { globalThis.__PIXI_APP__ = app; };'});
  await cdp.Page.navigate({url});
  const info=await ownedProcess(browser.pid);
  const lease={pid:browser.pid,start:info.start,profile,url,port:9418,expires:Date.now()+600000};
  await bounded((async()=>{for(;;){try{await validateLease(lease);break;}catch{if(browser.exitCode!==null)throw new Error('Owned browser exited');await new Promise(r=>setTimeout(r,100));}}})(),10000);
  check();
  await writeFile(join(state,'lease.json'),JSON.stringify(lease),{mode:0o600,flag:'wx'});
  console.error('Owned Pixi inspection ready at 127.0.0.1:9418; expires in ten minutes. Ctrl-C closes its browser/profile.');
  timer=setTimeout(finish,600000);browser.once('exit',finish);
  await stopped;
 } finally {await cleanup();}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) inspect(process.argv[2],process.argv[3]).catch(e=>{console.error(e.message);process.exitCode=1;});
