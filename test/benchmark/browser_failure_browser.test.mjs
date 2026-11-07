import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:https';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
import {chromium} from '@playwright/test';
import {createBrowserFailureDiagnostics} from '../../deployment/acceptance/browser-failure-diagnostics.mjs';

for(const responseStatus of [200,202])test(`real local Chromium classifies HTTP${responseStatus} cancellation and freezes before cleanup`,{timeout:30000},async t=>{
 const directory=mkdtempSync(join(tmpdir(),'jm-spec62-browser-')),secret='PRIVATE_FIXTURE_SENTINEL',sockets=new Set();let browser,server;
 try{
  const key=join(directory,'key.pem'),cert=join(directory,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-subj','/CN=localhost','-days','1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
  server=createServer({key:readFileSync(key),cert:readFileSync(cert)},(request,response)=>{
   if(request.url.startsWith('/juegos/incidencias')){
    response.writeHead(responseStatus,{'content-type':'application/json','set-cookie':'fixture='+secret});response.flushHeaders();if(responseStatus===200)response.write('{"pending":');
   }else response.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><p>Owned local fixture</p>');
  });
  server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='https://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--no-proxy-server']});
  const context=await browser.newContext({baseURL:origin,ignoreHTTPSErrors:true}),page=await context.newPage();page.setDefaultTimeout(5000);
  const observer=createBrowserFailureDiagnostics({origin});observer.observe(page,0);await page.goto('/health');
  async function start(){return page.evaluate(async secret=>{
   window.__ownedAbort=new AbortController();
   const response=await fetch('/juegos/incidencias?private='+secret,{method:'POST',body:secret,headers:{'x-private':secret},signal:window.__ownedAbort.signal});
   return response.status;
  },secret);}
  observer.stage(0,'active_game');assert.equal(await start(),responseStatus);
  const failed=page.waitForEvent('requestfailed',request=>new URL(request.url()).pathname==='/juegos/incidencias');
  observer.stage(0,'result_navigation');await page.evaluate(()=>window.__ownedAbort.abort());await failed;
  // Leave a second real response body outstanding; closing this owned context
  // is deliberately outside the frozen observer's measured interval.
  assert.equal(await start(),responseStatus);const snapshot=observer.freeze('gate');
  assert.equal(snapshot.counts.failed_requests,1);
  assert.equal(snapshot.expected_cancellations,responseStatus===202?1:0);assert.equal(snapshot.unexpected_counts.failed_requests,responseStatus===202?0:1);
  const event=snapshot.pages[0].events.find(event=>event.event==='request_failed');
  assert.equal(event.path,'incident_report');assert.equal(event.method,'POST');assert.equal(event.resource,'fetch');
  assert.equal(event.failure,'net::ERR_ABORTED');assert.equal(event.canceled,true);
  assert.equal(event.status,responseStatus);assert.equal(event.status_source,'prior_playwright_response');assert.equal(event.body_finished,false);
  assert.equal(event.classification,responseStatus===202?'expected_optional_incident_response_canceled':'unexpected');
  assert.equal(event.request_phase,'active_game');assert.equal(event.phase,'result_navigation');
  const encoded=JSON.stringify(snapshot);assert.equal(encoded.includes(secret),false);assert.equal(encoded.includes(origin),false);
  assert.equal(page.listenerCount('requestfailed'),0);await context.close();assert.equal(JSON.stringify(observer.freeze('catch')),encoded);
  t.diagnostic(JSON.stringify({scope:'owned loopback HTTPS; no application/database/target',raw_canceled_http:1,status:responseStatus,expected_cancellations:snapshot.expected_cancellations,unexpected_failed_requests:snapshot.unexpected_counts.failed_requests,failure:'net::ERR_ABORTED',freeze_before_context_close:true,events_dropped:snapshot.events_dropped,serialized_bytes:Buffer.byteLength(encoded)}));
 }finally{
  await browser?.close();for(const socket of sockets)socket.destroy();
  if(server?.listening)await new Promise(resolve=>server.close(resolve));rmSync(directory,{recursive:true,force:true});
 }
});

test('actual game reporter lets its issued report finish across dispose and navigation', {timeout:10000}, async t=>{
 const directory=mkdtempSync(join(tmpdir(),'jm-incident-navigation-')),sockets=new Set();let browser,server;
 const source=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/game_diagnostics.ts',import.meta.url),'utf8'));
 let received,completed,posts=0,headersSent=false,responseFinished=false;
 const requestReceived=new Promise(resolve=>{received=resolve}),responseCompleted=new Promise(resolve=>{completed=resolve});
 try{
  const key=join(directory,'key.pem'),cert=join(directory,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-subj','/CN=localhost','-days','1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
  server=createServer({key:readFileSync(key),cert:readFileSync(cert)},(request,response)=>{
   if(request.url==='/reporter.js')response.writeHead(200,{'content-type':'text/javascript'}).end(source);
   else if(request.url==='/juegos/incidencias'){
    posts++;let body='';request.on('data',chunk=>{body+=chunk});request.on('end',()=>{
     received({method:request.method,csrf:request.headers['x-csrf-token'],body:JSON.parse(body)});
     response.on('finish',()=>{responseFinished=true});
     setTimeout(()=>{headersSent=true;response.writeHead(202,{'content-type':'application/json'}).end('{}');completed()},250);
    });
   }else response.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><meta name="csrf-token" content="FIXTURE_CSRF_ONLY"><main data-diagnostic-context="FIXTURE_CONTEXT_ONLY">Owned navigation</main>');
  });
  server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='https://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--no-proxy-server']});
  const context=await browser.newContext({baseURL:origin,ignoreHTTPSErrors:true}),page=await context.newPage();page.setDefaultTimeout(2000);
  const observer=createBrowserFailureDiagnostics({origin});observer.observe(page,0);await page.goto('/health');
  observer.stage(0,'active_game');
  await page.evaluate(async()=>{
   const {createGameDiagnostics}=await import('/reporter.js');
   window.__reporter=createGameDiagnostics(document.querySelector('main'),{id:()=> 'abcdefghijklmnopqrstuvwx'});
   window.__reporter.observe('mount');window.__reporter.observe('first_draw');
  });
  const request=await requestReceived;
  assert.deepEqual(request,{method:'POST',csrf:'FIXTURE_CSRF_ONLY',body:{context:'FIXTURE_CONTEXT_ONLY',phase:'mount',connection_id:'abcdefghijklmnopqrstuvwx',duration_ms:request.body.duration_ms}});
  assert.equal(headersSent,false,'dispose occurs before the delayed 202 headers');
  observer.stage(0,'result_navigation');
  await page.evaluate(()=>{window.__reporter.dispose();window.__reporter.dispose();window.__reporter.observe('render_failed');window.__reporter.localRun();window.__reporter.joinParams()});
  await page.goto('/next');assert.equal(await page.locator('main').textContent(),'Owned navigation');
  await responseCompleted;
  // A later same-origin roundtrip lets already-emitted browser failures reach
  // the observer before its measured interval freezes; cleanup is unobserved.
  await page.evaluate(()=>fetch('/health').then(response=>response.text()));
  const snapshot=observer.freeze('gate');
  t.diagnostic(JSON.stringify({browser:browser.version(),scope:'actual reporter; owned loopback HTTPS; delayed 202 headers 250ms; no application/database/target',posts,response_finished:responseFinished,raw:snapshot.counts,unexpected:snapshot.unexpected_counts,events:snapshot.pages[0].events}));
  assert.equal(posts,1,'queued and later observations stay closed after dispose');
  assert.equal(snapshot.counts.failed_requests,0,'the already-issued report must not be canceled');
  assert.equal(responseFinished,true,'the loopback server finishes the already-issued 202 response');
  assert.deepEqual(snapshot.unexpected_counts,{page_errors:0,console_errors:0,failed_requests:0,http_errors:0});
  await context.close();
 }finally{
  await browser?.close();for(const socket of sockets)socket.destroy();
  if(server?.listening)await new Promise(resolve=>server.close(resolve));rmSync(directory,{recursive:true,force:true});
 }
});

test('actual reporter releases accepted response bodies before draining eight observations', {timeout:10000}, async t=>{
 const directory=mkdtempSync(join(tmpdir(),'jm-incident-bodies-')),sockets=new Set();let browser,server,guard;
 const source=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/game_diagnostics.ts',import.meta.url),'utf8'));
 const phases=['mount','missing_mount','join_start','reply_received','valid_state','first_draw','invalid_state','render_failed'],received=[];
 let allReceived,allReleased,released=0;const complete=new Promise(resolve=>{allReceived=resolve}),bodiesReleased=new Promise(resolve=>{allReleased=resolve});
 try{
  const key=join(directory,'key.pem'),cert=join(directory,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-subj','/CN=localhost','-days','1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
  server=createServer({key:readFileSync(key),cert:readFileSync(cert)},(request,response)=>{
   if(request.url==='/reporter.js')response.writeHead(200,{'content-type':'text/javascript'}).end(source);
   else if(request.url==='/juegos/incidencias'){
    let body='';request.on('data',chunk=>{body+=chunk});request.on('end',()=>{
     received.push(JSON.parse(body).phase);response.on('close',()=>{released++;if(released===phases.length)allReleased()});
     response.writeHead(202,{'content-type':'application/json'});response.flushHeaders();
     if(received.length===phases.length)allReceived();
     // Deliberately keep every accepted body open. The reporter owns release.
    });
   }else response.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><meta name="csrf-token" content="FIXTURE_CSRF_ONLY"><main data-diagnostic-context="FIXTURE_CONTEXT_ONLY">Owned body holdout</main>');
  });
  server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='https://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--no-proxy-server']});
  const context=await browser.newContext({baseURL:origin,ignoreHTTPSErrors:true}),page=await context.newPage();page.setDefaultTimeout(3000);
  const observer=createBrowserFailureDiagnostics({origin});observer.observe(page,0);await page.goto('/health');observer.stage(0,'active_game');
  await page.evaluate(async phases=>{
   const {createGameDiagnostics}=await import('/reporter.js');window.__reporter=createGameDiagnostics(document.querySelector('main'),{id:()=> 'abcdefghijklmnopqrstuvwx'});
   for(const phase of phases)window.__reporter.observe(phase);
  },phases);
  await Promise.race([Promise.all([complete,bodiesReleased]),new Promise(resolve=>{guard=setTimeout(resolve,2500)})]);
  if(received.length===phases.length)await page.evaluate(()=>fetch('/health').then(response=>response.text()));
  const snapshot=observer.freeze('gate');
  t.diagnostic(JSON.stringify({browser:browser.version(),scope:'actual reporter; owned HTTPS; eight accepted202 headers with unfinished bodies',received:received.length,released,expected_cancellations:snapshot.expected_cancellations,raw:snapshot.counts,unexpected:snapshot.unexpected_counts,events:snapshot.pages[0].events}));
  assert.deepEqual(received,phases,'every queued observation must progress despite unfinished accepted bodies');
  assert.equal(released,phases.length,'the browser must release every accepted response stream');
  assert.equal(snapshot.unexpected_counts.failed_requests,0,'no later report may hit a headerless deadline');
  assert.deepEqual(snapshot.unexpected_counts,{page_errors:0,console_errors:0,failed_requests:0,http_errors:0});
  await page.evaluate(()=>window.__reporter.dispose());await context.close();
 }finally{
  clearTimeout(guard);await browser?.close();for(const socket of sockets)socket.destroy();
  if(server?.listening)await new Promise(resolve=>server.close(resolve));rmSync(directory,{recursive:true,force:true});
 }
});
