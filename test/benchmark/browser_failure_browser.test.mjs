import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:https';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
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
