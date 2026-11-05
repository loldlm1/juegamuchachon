import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:https';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from '@playwright/test';
import {createSnakeAttachDiagnostics} from '../../deployment/acceptance/snake-attach-diagnostics.mjs';

test('real local Chromium separates HTTP headers/body/load and WSS101/rejection on existing renderer/native pages',async t=>{
 const directory=mkdtempSync(join(tmpdir(),'jm-spec61-cdp-')),secret='SYNTHETIC_PRIVATE_VALUE';
 const key=join(directory,'key.pem'),cert=join(directory,'cert.pem'),sockets=new Set();let browser,server;
 try{
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-subj','/CN=localhost','-days','1','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],{stdio:'ignore'});
  server=createServer({key:readFileSync(key),cert:readFileSync(cert)},(request,response)=>{
   response.writeHead(200,{'content-type':'text/html','set-cookie':'fixture='+secret,'cache-control':'no-store'});response.flushHeaders();
   setTimeout(()=>response.end('<!doctype html><p>Owned local HTTP fixture</p>'),40);
  });
  server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
  server.on('upgrade',(request,socket)=>{
   const url=new URL(request.url,'https://localhost');
   if(url.searchParams.get('reject')==='1'){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');return;}
   const accept=createHash('sha1').update(request.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
   socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
   socket.on('data',()=>socket.end());
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='https://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,args:['--no-proxy-server']});
  // The certificate exception is scoped solely to this owned loopback fixture.
  const context=await browser.newContext({baseURL:origin,ignoreHTTPSErrors:true});
  const pages=await Promise.all(Array.from({length:3},()=>context.newPage()));
  const diagnostics=createSnakeAttachDiagnostics(pages,{origin,armed:false}),setup=await diagnostics.prepare();
  assert.equal(setup.ready,3);diagnostics.start();
  await Promise.all(pages.map(async(page,index)=>{
   diagnostics.stage(index,index<2?'rendered_navigation':'health_navigation');await page.goto('/health?token='+secret);
   const result=await page.evaluate(({reject,secret})=>new Promise((resolve,rejectFixture)=>{
    const url=new URL('/game/websocket',location.href);url.protocol='wss:';url.searchParams.set('_csrf_token',secret);if(reject)url.searchParams.set('reject','1');
    const socket=new WebSocket(url);let opened=false;
    const timeout=setTimeout(()=>{socket.close();rejectFixture(new Error('local_socket_fixture_timeout'));},5000);
    socket.onopen=()=>{opened=true;socket.close();};socket.onerror=()=>{};
    socket.onclose=()=>{clearTimeout(timeout);resolve({opened});};
   }),{reject:index===1,secret});
   assert.equal(result.opened,index!==1);
  }));
  const evidence=await diagnostics.failure(1,'rendered_status');
  assert.equal(evidence.network.pages.length,3);assert.equal(evidence.rendered_pages.length,2);
  for(const row of evidence.network.pages){
   const headers=row.events.find(e=>e.event==='response'&&e.path==='health');
   const body=row.events.find(e=>e.event==='body_finished'&&e.path==='health');
   assert.equal(headers.status,200);assert.equal(headers.protocol,'http/1.1');assert.equal(body.request,headers.request);assert.ok(body.network_ms>=headers.network_ms);
   assert.ok(row.events.some(e=>e.event==='load'));assert.ok(row.events.some(e=>e.event==='handshake_sent'&&e.path==='game_socket'));
   if(row.index!==1)assert.ok(row.events.some(e=>e.event==='handshake_response'&&e.status===101));
   else assert.ok(row.events.some(e=>e.event==='socket_error'&&e.status===403&&e.failure==='handshake_http_status'&&e.status_source==='chromium_handshake_error'));
  }
  assert.equal(evidence.network.cleanup.detached,3);assert.equal(evidence.network.cleanup.unavailable,0);
  assert.equal(JSON.stringify(evidence).includes(secret),false);assert.ok(JSON.stringify(evidence).length<262144);
  const frozen=JSON.stringify(evidence);await pages[0].goto('/health?token='+secret);
  assert.equal(JSON.stringify(await diagnostics.failure(0,'start')),frozen);
  t.diagnostic(JSON.stringify({scope:'owned loopback HTTPS; no application/database',pages:3,cdp_setup_ms:setup.preparation_ms,
   cleanup_ms:evidence.network.cleanup.duration_ms,handshake_statuses:evidence.network.pages.map(row=>row.events.filter(e=>e.event==='handshake_response').map(e=>e.status)),events_dropped:evidence.network.pages.reduce((sum,row)=>sum+row.events_dropped,0)}));
 }finally{
  await browser?.close();for(const socket of sockets)socket.destroy();
  if(server?.listening)await new Promise(resolve=>server.close(resolve));
  rmSync(directory,{recursive:true,force:true});
 }
});
