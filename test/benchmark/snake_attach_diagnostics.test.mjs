import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {performance} from 'node:perf_hooks';
import {attachPathClass,attachFailureClass,attachEnvelope,readAttachPredicates,createSnakeAttachDiagnostics} from '../../deployment/acceptance/snake-attach-diagnostics.mjs';

const origin='https://staging.example.test',secret='NEVER_EMIT_PRIVATE_TOKEN';
function mount({dataset={},absent=false,missing=[],script='/assets/js/app-'+ 'a'.repeat(32)+'.js',ready='complete'}={}){
 const root=absent?null:{dataset:{status:'connecting',matchId:secret,userId:'99',playerNames:JSON.stringify({'99':secret,'100':secret}),...dataset},gameCleanup(){},querySelector:id=>missing.includes(id)?null:{}};
 const document={querySelector:selector=>selector==='#authoritative-game'?root:{content:secret},scripts:[{src:script}],readyState:ready};
 const previousDocument=Object.getOwnPropertyDescriptor(globalThis,'document'),previousLocation=Object.getOwnPropertyDescriptor(globalThis,'location');
 globalThis.document=document;globalThis.location={href:origin+'/',origin};
 try{return readAttachPredicates();}finally{
  if(previousDocument)Object.defineProperty(globalThis,'document',previousDocument);else delete globalThis.document;
  if(previousLocation)Object.defineProperty(globalThis,'location',previousLocation);else delete globalThis.location;
 }
}
class Page extends EventEmitter{
 evaluations=0;
 async evaluate(fn){this.evaluations++;assert.equal(fn,readAttachPredicates);assert.equal(this.eventNames().length,0,'listeners freeze before DOM reads');return mount();}
}
class Socket extends EventEmitter{constructor(url){super();this.address=url;}url(){return this.address;}}
class CDP extends EventEmitter{
 commands=[];detaches=0;
 async send(command){this.commands.push(command);}
 async detach(){assert.equal(this.eventNames().length,0,'CDP listeners removed before session teardown');this.detaches++;}
}
class NetworkPage extends Page{
 session=new CDP();
 context(){return {newCDPSession:async()=>this.session};}
 async evaluate(fn){assert.equal(this.session.eventNames().length,0,'CDP freezes before failure DOM reads');return super.evaluate(fn);}
}
function request(url=origin+'/partidas/11111111-1111-1111-1111-111111111111?csrf='+secret,type='document',error='net::ERR_ABORTED'){
 return {url:()=>url,resourceType:()=>type,failure:()=>({errorText:error})};
}

test('URL classification uses expected host/effective port for HTTPS and WSS, with no dynamic URL output',()=>{
 for(const scheme of ['https','wss']){
  assert.equal(attachPathClass(scheme+'://staging.example.test:443/game/websocket?csrf='+secret+'#'+secret,origin),'game_socket');
  assert.equal(attachPathClass(scheme+'://staging.example.test:8443/game/websocket',origin),'other_origin');
 }
 assert.equal(attachPathClass('wss://staging.example.test:8443/game/websocket','https://staging.example.test:8443'),'game_socket');
 for(const [path,expected]of [['/live/websocket','live_socket'],['/health','health'],['/saldo','wallet'],['/users/log-in','login'],['/partidas/11111111-1111-1111-1111-111111111111','match'],['/salas/11111111-1111-1111-1111-111111111111','room'],['/assets/js/app-'+ 'a'.repeat(32)+'.js','app_script'],['/assets/css/app.css','app_style'],['/users/log-in/'+secret,'other_path'],['/assets/js/'+secret+'.js','other_path']])assert.equal(attachPathClass(origin+path+'?token='+secret,origin),expected);
 for(const url of ['https://foreign.test/'+secret,origin.replace('staging.','different.')+'/health'])assert.equal(attachPathClass(url,origin),'other_origin');
 for(const url of [null,{},'',secret,'https://'+secret+'@staging.example.test/health','http://staging.example.test/health',origin+'/'+secret.repeat(1000),origin+'/health\nAuthorization:'+secret])assert.equal(attachPathClass(url,origin),'invalid_url');
 assert.equal(attachPathClass(origin+'/health','malformed'),'invalid_url');
});

test('network errors and Phoenix envelopes retain only exact allowlisted classes',()=>{
 assert.equal(attachFailureClass('net::ERR_ABORTED'),'net::ERR_ABORTED');
 for(const error of ['net::ERR_FAILED Authorization: '+secret,secret,{},undefined])assert.equal(attachFailureClass(error),'other_network_error');
 const envelope=JSON.stringify([secret,secret,'game:'+secret,'phx_reply',{status:'error',response:{status:'running',reason:'unauthorized',csrf:secret},headers:{cookie:secret}}]);
 assert.deepEqual(attachEnvelope(envelope),{event:'phx_reply',status:'error',response_status:'running',reason:'unauthorized'});
 assert.deepEqual(attachEnvelope(JSON.stringify([0,0,secret,'phx_reply',{status:secret,response:{status:secret,reason:secret}}])),{event:'phx_reply'});
 for(const payload of [null,Buffer.from(envelope),'{',secret.repeat(4000),JSON.stringify({headers:secret}),JSON.stringify([1,2,3,'phx_join']),JSON.stringify([1,2,3,'state',{password:secret}])])assert.equal(attachEnvelope(payload),null);
});

test('DOM predicates export fixed booleans/enums/bounded counts without names, IDs, script URL or token data',()=>{
 const valid=mount();assert.equal(valid.root_present,true);assert.equal(valid.mounted,true);assert.equal(valid.names_count,2);assert.equal(valid.names_has_own,true);assert.equal(valid.names_valid,true);assert.equal(valid.app_script_present,true);assert.equal(JSON.stringify(valid).includes(secret),false);
 const missing=mount({absent:true,ready:secret,script:'https://foreign.test/'+secret});assert.equal(missing.root_present,false);assert.equal(missing.names_count,null);assert.equal(missing.ready_state,'other');assert.equal(missing.app_script_present,false);
 for(const raw of ['{','null','[]',secret.repeat(4000),'{}',JSON.stringify({other:secret}),JSON.stringify({'99':101,other:secret}),JSON.stringify(Object.fromEntries(Array.from({length:100},(_,i)=>[i,secret])))]){
  const predicates=mount({dataset:{playerNames:raw,status:secret},missing:['#game-canvas']});assert.equal(predicates.names_valid,false);assert.equal(predicates.status,'other');assert.equal(predicates.canvas_present,false);assert.equal(JSON.stringify(predicates).includes(secret),false);assert.ok(predicates.names_count===null||predicates.names_count<=13);
 }
 assert.equal(mount({script:'http://[invalid'}).app_script_present,false);
});

test('failure freezes a bounded renderer ring and all twelve stages before cleanup cancellations; teardown is idempotent',async()=>{
 const pages=Array.from({length:12},()=>new Page());let time=50;
 const diagnostics=createSnakeAttachDiagnostics(pages,{origin,now:()=>time++});
 assert.ok(pages[0].listenerCount('request')===1&&pages[1].listenerCount('request')===1);assert.equal(pages[2].eventNames().length,0);
 for(let index=0;index<12;index++)diagnostics.stage(index,index<2?'rendered_status':'start_native');
 diagnostics.stage(999,secret);diagnostics.stage(0,secret);
 const sockets=[];
 for(let i=0;i<6;i++){const socket=new Socket(origin.replace('https:','wss:')+'/game/websocket?csrf='+secret);sockets.push(socket);pages[0].emit('websocket',socket);}
 sockets[0].emit('socketerror',new Error('Authorization: '+secret));sockets[0].emit('close');
 sockets[1].emit('framesent',{payload:JSON.stringify([secret,secret,secret,'phx_join',{}])});
 sockets[1].emit('framereceived',{payload:JSON.stringify([secret,secret,secret,'phx_reply',{status:'ok',response:{status:'running',reason:secret}}])});
 sockets[1].emit('framereceived',{payload:secret});
 const req=request();pages[0].emit('request',req);pages[0].emit('response',{request:()=>req,status:()=>200});pages[0].emit('requestfinished',req);pages[0].emit('requestfailed',req);
 pages[0].emit('requestfailed',request(origin+'/users/log-in/'+secret,secret,'Cookie: '+secret));
 pages[0].emit('response',{request:()=>req,status:()=>secret});pages[0].emit('domcontentloaded');pages[0].emit('load');
 for(let i=0;i<1000;i++)pages[1].emit('request',request(origin+'/health?token='+secret));
 const evidence=await diagnostics.failure(1,'rendered_status');
 assert.equal(evidence.rendered_pages.length,2);assert.equal(evidence.stages.length,12);assert.equal(evidence.stages[0].stage,'rendered_status');assert.equal(evidence.stages[11].stage,'start_native');
 const [first,second]=evidence.rendered_pages;assert.equal(first.sockets_seen,6);assert.equal(first.sockets_ignored,2);assert.equal(second.events.length,64);assert.equal(second.events_seen,1000);assert.equal(second.events_dropped,936);
 assert.ok(first.events.some(e=>e.event==='socket_error'));assert.ok(first.events.some(e=>e.event==='socket_close'));assert.ok(first.events.some(e=>e.event==='phoenix'&&e.status==='ok'));assert.ok(first.events.some(e=>e.event==='request_failed'&&e.canceled));assert.ok(first.events.some(e=>e.event==='response'&&e.status===null));
 assert.equal(first.events.find(e=>e.event==='request').request,first.events.find(e=>e.event==='response').request);
 assert.ok(first.events.every(e=>Number.isInteger(e.at_ms)&&e.at_ms>=0));assert.equal(first.predicates.status,'connecting');assert.equal(JSON.stringify(evidence).includes(secret),false);
 const before=JSON.stringify(evidence);for(const page of pages)page.emit('requestfailed',request());for(const socket of sockets)socket.emit('close');diagnostics.stage(0,'start');diagnostics.detach();diagnostics.detach();
 assert.equal(JSON.stringify(await diagnostics.failure(0,'start')),before);assert.ok(pages.every(p=>p.eventNames().length===0));assert.ok(sockets.every(s=>s.eventNames().length===0));assert.equal(pages.reduce((n,p)=>n+p.evaluations,0),2);
});

test('detach on success removes all observer listeners without any DOM reads or extra contexts',()=>{
 const pages=[new Page(),new Page()],diagnostics=createSnakeAttachDiagnostics(pages,{origin});const live=new Socket('wss://staging.example.test/live/websocket');pages[0].emit('websocket',live);
 assert.equal(live.listenerCount('framereceived'),0);diagnostics.detach();diagnostics.detach();assert.ok([...pages,live].every(p=>p.eventNames().length===0));assert.equal(pages[0].evaluations,0);
});

test('closed and nonresponsive renderer DOM reads fail closed in a bounded failure snapshot',async()=>{
 const pages=[new Page(),new Page()];pages[0].evaluate=async()=>{throw new Error(secret);};pages[1].evaluate=()=>new Promise(()=>{});
 const evidence=await createSnakeAttachDiagnostics(pages,{origin}).failure(0,'unapproved');assert.equal(evidence.failure_stage,'start');assert.deepEqual(evidence.rendered_pages.map(p=>p.predicates),[{unavailable:true},{unavailable:true}]);assert.equal(JSON.stringify(evidence).includes(secret),false);
});

test('a concrete 10000-event observer sample stays bounded with no additional pages or sustained attachment listeners',async t=>{
 const pages=[new Page(),new Page()],diagnostics=createSnakeAttachDiagnostics(pages,{origin}),req=request(origin+'/health'),began=performance.now();
 for(let i=0;i<10000;i++)pages[i%2].emit('request',req);
 const elapsed=performance.now()-began,evidence=await diagnostics.failure(0,'rendered_status');
 assert.equal(evidence.rendered_pages.reduce((n,p)=>n+p.events.length,0),128);assert.equal(evidence.rendered_pages.reduce((n,p)=>n+p.events_dropped,0),9872);assert.ok(pages.every(p=>p.eventNames().length===0));t.diagnostic(JSON.stringify({events:10000,elapsed_ms:elapsed,retained:128,existing_pages:2,extra_pages:0,extra_contexts:0}));
});

test('all twelve attachment pages capture sanitized HTTP body/load and actual WebSocket handshake milestones',async()=>{
 const pages=Array.from({length:12},()=>new NetworkPage());let clock=0;
 const diagnostics=createSnakeAttachDiagnostics(pages,{origin,armed:false,now:()=>clock++});
 const setup=await diagnostics.prepare();assert.equal(setup.ready,12);assert.equal(setup.unavailable,0);
 assert.ok(setup.pages.every(p=>p.status==='ready'&&p.duration_ms>=0));
 assert.ok(pages.every(p=>p.session.commands.join(',')==='Network.enable'));
 // Preparation is before the live match. Admission traffic is neither kept nor
 // confused with the original attachment clock/readiness assertion.
 pages[2].session.emit('Network.requestWillBeSent',{requestId:secret,request:{url:origin+'/health?token='+secret},type:'Document',timestamp:1});
 diagnostics.start();
 for(const [index,page]of pages.entries()){
  const cdp=page.session,id=secret+index;
  cdp.emit('Network.requestWillBeSent',{requestId:id,request:{url:origin+'/health?token='+secret,headers:{cookie:secret},postData:secret},type:'Document',timestamp:2});
  cdp.emit('Network.responseReceived',{requestId:id,response:{status:200,protocol:'h2',headers:{'set-cookie':secret},url:secret},timestamp:2.01});
  cdp.emit('Network.loadingFinished',{requestId:id,encodedDataLength:123,timestamp:2.03});page.emit('domcontentloaded');page.emit('load');
  cdp.emit('Network.webSocketCreated',{requestId:'ws'+id,url:origin.replace('https:','wss:')+'/game/websocket?csrf='+secret});
  cdp.emit('Network.webSocketWillSendHandshakeRequest',{requestId:'ws'+id,timestamp:2.04,request:{headers:{cookie:secret}}});
  cdp.emit('Network.webSocketHandshakeResponseReceived',{requestId:'ws'+id,timestamp:2.05,response:{status:index===11?403:101,headers:{'set-cookie':secret},statusText:secret}});
  cdp.emit('Network.webSocketFrameReceived',{requestId:'ws'+id,response:{payloadData:secret}});
  cdp.emit('Network.webSocketFrameError',{requestId:'ws'+id,timestamp:2.06,errorMessage:secret});
  cdp.emit('Network.webSocketClosed',{requestId:'ws'+id,timestamp:2.07});
  diagnostics.stage(index,index<2?'rendered_status':'health_navigation');
 }
 const evidence=await diagnostics.failure(0,'rendered_status');
 assert.equal(evidence.network.pages.length,12);assert.equal(evidence.rendered_pages.length,2);
 for(const page of evidence.network.pages){
  assert.deepEqual(page.events.map(e=>e.event),['request','response','body_finished','domcontentloaded','load','socket_created','handshake_sent','handshake_response','socket_error','socket_closed']);
  assert.equal(page.events[0].request,1);assert.equal(page.events[1].request,1);assert.equal(page.events[2].request,1);
  assert.equal(page.events[0].path,'health');assert.equal(page.events[1].protocol,'h2');assert.equal(page.events[2].bytes,123);
  assert.equal(page.events[6].socket,1);assert.equal(page.events[7].socket,1);
  assert.equal(page.events[7].status,page.index===11?403:101);assert.equal(page.events[1].network_ms,2010);
 }
 assert.equal(JSON.stringify(evidence).includes(secret),false);
 assert.equal(evidence.network.cleanup.detached,12);assert.equal(evidence.network.cleanup.unavailable,0);
 assert.ok(pages.every(p=>p.eventNames().length===0&&p.session.eventNames().length===0&&p.session.detaches===1));
 const frozen=JSON.stringify(evidence);pages[0].session.emit('Network.loadingFailed',{requestId:secret,errorText:secret});
 assert.equal(JSON.stringify(await diagnostics.failure(1,'start')),frozen);await diagnostics.detach();
 assert.ok(pages.every(p=>p.session.detaches===1));
});

test('network request/socket maps, rings and output stay bounded under malformed and excessive CDP input',async()=>{
 const page=new NetworkPage(),diagnostics=createSnakeAttachDiagnostics([page],{origin});await diagnostics.prepare();
 const cdp=page.session;
 cdp.emit('Network.responseReceived',{requestId:'unknown',response:{status:200}});
 cdp.emit('Network.webSocketCreated',{requestId:'foreign',url:'wss://foreign.test/'+secret});
 cdp.emit('Network.requestWillBeSent',{requestId:secret.repeat(100),request:{url:origin+'/health'},type:'Document'});
 for(let i=0;i<10000;i++){
  cdp.emit('Network.requestWillBeSent',{requestId:String(i),request:{url:origin+'/health?token='+secret},type:i?secret:'Document',timestamp:i});
  cdp.emit('Network.responseReceived',{requestId:String(i),response:{status:secret,protocol:secret},timestamp:-1});
  cdp.emit('Network.loadingFailed',{requestId:String(i),errorText:secret,canceled:true,timestamp:NaN});
 }
 for(let i=0;i<8;i++)cdp.emit('Network.webSocketCreated',{requestId:'ws'+i,url:origin.replace('https:','wss:')+'/game/websocket?csrf='+secret});
 cdp.emit('Network.webSocketWillSendHandshakeRequest',{requestId:'untracked',timestamp:1});
 const evidence=await diagnostics.failure(0,'health_navigation'),row=evidence.network.pages[0];
 assert.equal(row.requests_tracked,64);assert.equal(row.requests_ignored,9937);assert.equal(row.sockets_tracked,4);assert.equal(row.sockets_ignored,4);
 assert.equal(row.events.length,64);assert.ok(row.events_dropped>0);assert.ok(row.events.every(e=>!Object.hasOwn(e,'network_ms')||Number.isFinite(e.network_ms)&&e.network_ms>=0));
 assert.ok(row.events.some(e=>e.event==='request_failed'&&e.failure==='other_network_error'&&e.canceled));
 assert.ok(JSON.stringify(evidence).length<262144);assert.equal(JSON.stringify(evidence).includes(secret),false);
});

test('CDP setup failure and nonresponsive late sessions are bounded, fixed-class and never block ordinary attachment',async()=>{
 const pages=Array.from({length:4},()=>new NetworkPage());let resolveLate;
 pages[0].context=()=>{throw new Error(secret);};pages[1].session.send=async()=>{throw new Error(secret);};
 pages[2].context=()=>({newCDPSession:()=>new Promise(resolve=>{resolveLate=resolve;})});
 pages[3].session.send=()=>new Promise(()=>{});
 const diagnostics=createSnakeAttachDiagnostics(pages,{origin,armed:false}),started=performance.now();
 const setup=await diagnostics.prepare();assert.ok(performance.now()-started<1500);assert.equal(setup.ready,0);assert.equal(setup.unavailable,4);
 assert.deepEqual(setup.pages.map(p=>p.status),Array(4).fill('unavailable'));assert.equal(JSON.stringify(setup).includes(secret),false);
 resolveLate(pages[2].session);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(pages[1].session.detaches,1);assert.equal(pages[2].session.detaches,1);assert.equal(pages[3].session.detaches,1);
 diagnostics.start();const evidence=await diagnostics.failure(0,'rendered_status');assert.equal(evidence.rendered_pages[0].predicates.status,'connecting');
 assert.ok(pages.every(p=>p.eventNames().length===0&&p.session.eventNames().length===0));
});

test('success synchronously removes listeners, bounds CDP teardown and reads no DOM',async()=>{
 const pages=[new NetworkPage(),new NetworkPage()],diagnostics=createSnakeAttachDiagnostics(pages,{origin});await diagnostics.prepare();
 pages[0].session.detach=async()=>{throw new Error(secret);};pages[1].session.detach=()=>new Promise(()=>{});
 const started=performance.now(),pending=diagnostics.detach();assert.ok(pages.every(p=>p.eventNames().length===0&&p.session.eventNames().length===0));
 const summary=await pending;assert.ok(performance.now()-started<1000);assert.equal(summary.unavailable,2);assert.equal(summary.detached,0);
 assert.ok(pages.every(p=>p.evaluations===0));assert.equal(JSON.stringify(summary).includes(secret),false);
});

test('Chromium failed-upgrade status is projected only from its exact fixed error grammar',async()=>{
 const page=new NetworkPage(),diagnostics=createSnakeAttachDiagnostics([page],{origin});await diagnostics.prepare();
 page.session.emit('Network.webSocketCreated',{requestId:'socket',url:origin.replace('https:','wss:')+'/game/websocket?token='+secret});
 for(const message of ['Error during WebSocket handshake: Unexpected response code: 403',
  'Error during WebSocket handshake: Unexpected response code: 503',
  'Error during WebSocket handshake: Unexpected response code: 403 Cookie: '+secret,
  'Error during WebSocket handshake: Unexpected response code: 999',secret,{},undefined]){
  page.session.emit('Network.webSocketFrameError',{requestId:'socket',errorMessage:message});
 }
 const evidence=await diagnostics.failure(0,'rendered_status'),errors=evidence.network.pages[0].events.filter(e=>e.event==='socket_error');
 assert.deepEqual(errors.slice(0,2).map(e=>[e.failure,e.status,e.status_source]),[['handshake_http_status',403,'chromium_handshake_error'],['handshake_http_status',503,'chromium_handshake_error']]);
 assert.ok(errors.slice(2).every(e=>e.failure==='websocket_transport_error'&&!Object.hasOwn(e,'status')));
 assert.equal(JSON.stringify(evidence).includes(secret),false);
});

test('a redirected request keeps its bounded alias and refreshes only its sanitized current path/type',async()=>{
 const page=new NetworkPage(),diagnostics=createSnakeAttachDiagnostics([page],{origin});await diagnostics.prepare();
 const room=origin+'/salas/11111111-1111-1111-1111-111111111111',id=secret;
 page.session.emit('Network.requestWillBeSent',{requestId:id,request:{url:room},type:'Document',timestamp:1});
 page.session.emit('Network.requestWillBeSent',{requestId:id,request:{url:origin+'/users/log-in?token='+secret},type:'Document',redirectResponse:{status:302,headers:{cookie:secret}},timestamp:1.1});
 page.session.emit('Network.responseReceived',{requestId:id,response:{status:200,protocol:'h2'},timestamp:1.2});
 const evidence=await diagnostics.failure(0,'health_navigation'),row=evidence.network.pages[0];
 assert.deepEqual(row.events.map(e=>e.path),['room','login','login']);assert.deepEqual(row.events.map(e=>e.request),[1,1,1]);
 assert.equal(row.requests_tracked,1);assert.equal(row.requests_ignored,0);assert.equal(JSON.stringify(evidence).includes(secret),false);
});
