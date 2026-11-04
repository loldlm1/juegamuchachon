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
