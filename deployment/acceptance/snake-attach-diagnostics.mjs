// Attachment-only observation on existing pages. No raw URLs,
// headers, bodies, error text, identifiers or frame payloads enter the record.
import {performance} from 'node:perf_hooks';

export const attachmentStages=new Set(['start','rendered_navigation','rendered_status','canvas_scroll','touch_scroll','touch_cdp','wallet_navigation','csrf_read','health_navigation','start_native']);
const statuses=new Set(['connecting','running','denied','pending_settlement','settled','interrupted','refunded']);
const resourceTypes=new Set(['document','stylesheet','script','image','font','xhr','fetch','websocket','other']);
const networkErrors=new Set(['net::ERR_ABORTED','net::ERR_FAILED','net::ERR_CONNECTION_CLOSED','net::ERR_CONNECTION_RESET','net::ERR_CONNECTION_REFUSED','net::ERR_NAME_NOT_RESOLVED','net::ERR_TIMED_OUT','net::ERR_NETWORK_CHANGED','net::ERR_INTERNET_DISCONNECTED','net::ERR_CERT_AUTHORITY_INVALID','net::ERR_CERT_DATE_INVALID','net::ERR_CERT_COMMON_NAME_INVALID','net::ERR_HTTP_RESPONSE_CODE_FAILURE']);
const frameEvents=new Set(['phx_join','phx_reply','phx_leave','phx_close','phx_error']);
const reasons=new Set(['unauthorized','forbidden','not_joined','unmatched_topic','invalid_csrf_token','stale','timeout']);

export function attachPathClass(raw,expectedOrigin){
 if(typeof raw!=='string'||raw.length>4096||/[\x00-\x20\x7f]/.test(raw))return 'invalid_url';
 try{
  const url=new URL(raw),expected=new URL(expectedOrigin);
  if(!['https:','wss:'].includes(url.protocol)||url.username||url.password)return 'invalid_url';
  // HTTPS and WSS share a host/port boundary; their origin schemes differ.
  if(url.hostname!==expected.hostname||(url.port||'443')!==(expected.port||'443'))return 'other_origin';
  const path=url.pathname;
  if(path==='/game/websocket')return 'game_socket';
  if(path==='/live/websocket')return 'live_socket';
  if(path==='/health')return 'health';
  if(path==='/saldo')return 'wallet';
  if(path==='/users/log-in')return 'login';
  if(/^\/partidas\/[a-f0-9-]{36}$/.test(path))return 'match';
  if(/^\/salas\/[a-f0-9-]{36}$/.test(path))return 'room';
  if(/^\/assets\/js\/app(?:-[a-f0-9]{32,64})?\.js$/.test(path))return 'app_script';
  if(/^\/assets\/css\/app(?:-[a-f0-9]{32,64})?\.css$/.test(path))return 'app_style';
  return 'other_path';
 }catch{return 'invalid_url';}
}

export function attachFailureClass(raw){return networkErrors.has(raw)?raw:'other_network_error';}

// Only Phoenix lifecycle envelopes are inspected; state/input frames are
// discarded, and no topic, reference or dynamic reason is retained.
export function attachEnvelope(payload){
 if(typeof payload!=='string'||payload.length>32768)return null;
 try{
  const frame=JSON.parse(payload);if(!Array.isArray(frame)||frame.length!==5||!frameEvents.has(frame[3]))return null;
  const result={event:frame[3]},body=frame[4];
  if(['ok','error','timeout'].includes(body?.status))result.status=body.status;
  if(statuses.has(body?.response?.status))result.response_status=body.response.status;
  if(reasons.has(body?.response?.reason))result.reason=body.response.reason;
  return result;
 }catch{return null;}
}

// Runs inside the existing page only on failure. Values leave the page only
// as fixed enums, counts and booleans; player names/IDs/CSRF never leave it.
export function readAttachPredicates(){
 const root=document.querySelector('#authoritative-game'),present=id=>Boolean(root?.querySelector(id));
 const allowed=['connecting','running','denied','pending_settlement','settled','interrupted','refunded'];
 const result={root_present:Boolean(root),status:allowed.includes(root?.dataset.status)?root.dataset.status:'other',mounted:typeof root?.gameCleanup==='function',csrf_present:Boolean(document.querySelector('meta[name="csrf-token"]')?.content),match_present:Boolean(root?.dataset.matchId),user_present:Boolean(root?.dataset.userId),canvas_present:present('#game-canvas'),status_present:present('#game-status'),time_present:present('#game-time'),state_present:present('#game-state'),roster_present:present('#game-roster'),controls_present:present('#snake-joystick'),names_valid:false,names_count:null,names_has_own:false,app_script_present:false,ready_state:['loading','interactive','complete'].includes(document.readyState)?document.readyState:'other'};
 const raw=root?.dataset.playerNames;
 if(typeof raw==='string'&&raw.length<=32768){try{const names=JSON.parse(raw);if(names&&typeof names==='object'&&!Array.isArray(names)){const keys=Object.keys(names);result.names_count=Math.min(keys.length,13);result.names_valid=keys.length>=2&&keys.length<=12&&Object.values(names).every(value=>typeof value==='string'&&value.length<=100);result.names_has_own=Object.hasOwn(names,root.dataset.userId);}}catch{}}
 // Only a fixed path predicate leaves the page, never script URLs.
 for(let index=0;index<Math.min(document.scripts.length,32);index++){
  try{const url=new URL(document.scripts[index].src,location.href);if(url.origin===location.origin&&/^\/assets\/js\/app(?:-[a-f0-9]{32,64})?\.js$/.test(url.pathname))result.app_script_present=true;}catch{}
 }
 return result;
}

function boundedPredicates(page){
 let timer;
 return Promise.race([page.evaluate(readAttachPredicates),new Promise(resolve=>{timer=setTimeout(()=>resolve({unavailable:true}),750);})]).catch(()=>({unavailable:true})).finally(()=>clearTimeout(timer));
}

// CDP setup/teardown may fail independently of the workload. Late completions
// still retire their owned session; no diagnostic wait can remain unbounded.
async function bounded(task,milliseconds){
 let timer;
 return Promise.race([Promise.resolve().then(task).then(()=>true,()=>false),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),milliseconds);})]).finally(()=>clearTimeout(timer));
}

export function createSnakeAttachDiagnostics(pages,{origin,now=()=>performance.now(),armed=true}={}){
 let began=now();const limit=64,socketLimit=4,requestLimit=64,setupLimit=750,cleanupLimit=250,disposers=[],stages=pages.slice(0,12).map((_,index)=>({index,stage:'start',at_ms:0}));
 const rendered=[],network=pages.slice(0,12).map((page,index)=>({page,row:{index,status:'not_prepared',duration_ms:0,events:[],events_seen:0,events_dropped:0,requests_tracked:0,requests_ignored:0,sockets_tracked:0,sockets_ignored:0},disposers:[],session:null,retired:false}));
 let detached=false,failureSnapshot,preparation,preparationMs=0,cleanup;
 const at=()=>Math.max(0,Math.round(now()-began));
 const listen=(emitter,name,listener,owned=disposers)=>{
  const safe=value=>{if(!detached&&armed){try{listener(value);}catch{/* Observation never controls workload. */}}};
  emitter.on(name,safe);owned.push(()=>emitter.off(name,safe));
 };
 const dispose=owned=>{for(const remove of owned){try{remove();}catch{/* Keep removing the remaining listeners. */}}owned.length=0;};
 const retire=control=>{
  control.retired=true;dispose(control.disposers);
  if(control.session&&!control.cleanup)control.cleanup=bounded(()=>control.session.detach(),cleanupLimit);
  return control.cleanup||Promise.resolve(null);
 };
 const setupSummary=()=>({setup_limit_ms:setupLimit,preparation_ms:preparationMs,ready:network.filter(c=>c.row.status==='ready').length,unavailable:network.filter(c=>c.row.status!=='ready').length,pages:network.map(c=>({index:c.row.index,status:c.row.status,duration_ms:c.row.duration_ms}))});
 const stamp=value=>Number.isFinite(value)&&value>=0&&value*1000<=Number.MAX_SAFE_INTEGER?{network_ms:Math.round(value*1000)}:{};
 const status=value=>Number.isInteger(value)&&value>=100&&value<=599?value:null;
 const handshakeError=value=>{
  // Chromium omits HandshakeResponseReceived for a rejected upgrade. Retain
  // only its exact HTTP-status grammar, with provenance distinct from101.
  const match=typeof value==='string'&&value.length<=100?/^Error during WebSocket handshake: Unexpected response code: ([1-5][0-9]{2})$/.exec(value):null;
  return match?{failure:'handshake_http_status',status:Number(match[1]),status_source:'chromium_handshake_error'}:{failure:'websocket_transport_error'};
 };
 const validID=value=>typeof value==='string'&&value.length>0&&value.length<=256;
 function observeNetwork(control){
  const {page,row,session}=control,requests=new Map(),sockets=new Map();
  const add=event=>{if(detached||!armed||control.retired)return;row.events_seen++;if(row.events.length===limit){row.events.shift();row.events_dropped++;}row.events.push({at_ms:at(),...event});};
  const on=(name,listener)=>listen(session,name,listener,control.disposers);
  on('Network.requestWillBeSent',value=>{
   if(!validID(value.requestId)){row.requests_ignored++;return;}
   const previous=requests.get(value.requestId);
   if(!previous&&requests.size===requestLimit){row.requests_ignored++;return;}
   const type=typeof value.type==='string'?value.type.toLowerCase():'other';
   // Chromium reuses requestId across redirects. Keep the alias, but classify
   // the current URL/type so a login redirect cannot masquerade as health200.
   requests.set(value.requestId,{request:previous?.request||++row.requests_tracked,path:attachPathClass(value.request?.url,origin),type:resourceTypes.has(type)?type:'other'});
   add({event:'request',...requests.get(value.requestId),...stamp(value.timestamp)});
  });
  on('Network.responseReceived',value=>{
   const request=requests.get(value.requestId);if(!request)return;
   add({event:'response',...request,status:status(value.response?.status),protocol:['h2','http/1.1','h3'].includes(value.response?.protocol)?value.response.protocol:'other',...stamp(value.timestamp)});
  });
  on('Network.loadingFinished',value=>{
   const request=requests.get(value.requestId);if(!request)return;
   add({event:'body_finished',...request,...(Number.isSafeInteger(value.encodedDataLength)&&value.encodedDataLength>=0?{bytes:value.encodedDataLength}:{}),...stamp(value.timestamp)});
  });
  on('Network.loadingFailed',value=>{
   const request=requests.get(value.requestId);if(request)add({event:'request_failed',...request,failure:attachFailureClass(value.errorText),canceled:value.canceled===true,...stamp(value.timestamp)});
  });
  on('Network.webSocketCreated',value=>{
   const path=attachPathClass(value.url,origin);if(!['game_socket','live_socket'].includes(path))return;
   if(!validID(value.requestId)||sockets.size===socketLimit){row.sockets_ignored++;return;}
   if(sockets.has(value.requestId))return;
   const socket={socket:++row.sockets_tracked,path};sockets.set(value.requestId,socket);add({event:'socket_created',...socket});
  });
  for(const [name,event]of [['Network.webSocketWillSendHandshakeRequest','handshake_sent'],['Network.webSocketHandshakeResponseReceived','handshake_response'],['Network.webSocketFrameError','socket_error'],['Network.webSocketClosed','socket_closed']]){
   on(name,value=>{const socket=sockets.get(value.requestId);if(socket)add({event,...socket,...stamp(value.timestamp),...(event==='handshake_response'?{status:status(value.response?.status)}:{}),...(event==='socket_error'?handshakeError(value.errorMessage):{})});});
  }
  for(const event of ['domcontentloaded','load'])listen(page,event,()=>add({event}),control.disposers);
 }
 function prepare(){
  if(preparation)return preparation;
  const started=now();
  preparation=Promise.all(network.map(async control=>{
   const pageStarted=now();
   if(!detached){
    const ready=await bounded(async()=>{
     control.session=await control.page.context().newCDPSession(control.page);
     if(control.retired||detached){void retire(control);return;}
     observeNetwork(control);await control.session.send('Network.enable');
     if(control.retired||detached){void retire(control);return;}
     control.row.status='ready';
    },setupLimit);
    if(!ready||control.row.status!=='ready'){control.row.status='unavailable';void retire(control);}
   }else control.row.status='unavailable';
   control.row.duration_ms=Math.max(0,Math.round(now()-pageStarted));
  })).then(()=>{preparationMs=Math.max(0,Math.round(now()-started));return setupSummary();});
  return preparation;
 }
 for(const [index,page]of pages.slice(0,2).entries()){
  const row={index,events:[],events_seen:0,events_dropped:0,sockets_seen:0,sockets_ignored:0},requests=new WeakMap();let nextRequest=0;
  rendered.push(row);
  const add=event=>{if(detached||!armed)return;row.events_seen++;if(row.events.length===limit){row.events.shift();row.events_dropped++;}row.events.push({at_ms:at(),...event});};
  const requestData=request=>{if(!requests.has(request))requests.set(request,++nextRequest);return {request:requests.get(request),path:attachPathClass(request.url(),origin),type:resourceTypes.has(request.resourceType())?request.resourceType():'other'};};
  listen(page,'request',request=>add({event:'request',...requestData(request)}));
  listen(page,'requestfinished',request=>add({event:'request_finished',...requestData(request)}));
  listen(page,'requestfailed',request=>{const failure=attachFailureClass(request.failure()?.errorText);add({event:'request_failed',...requestData(request),failure,canceled:failure==='net::ERR_ABORTED'});});
  listen(page,'response',response=>{const status=response.status();add({event:'response',...requestData(response.request()),status:Number.isInteger(status)&&status>=100&&status<=599?status:null});});
  listen(page,'domcontentloaded',()=>add({event:'domcontentloaded'}));
  listen(page,'load',()=>add({event:'load'}));
  listen(page,'websocket',socket=>{
   row.sockets_seen++;if(row.sockets_seen>socketLimit){row.sockets_ignored++;return;}
   const id=row.sockets_seen,path=attachPathClass(socket.url(),origin);
   // Playwright emits websocket at creation, before its handshake completes.
   add({event:'socket_created',socket:id,path});
   listen(socket,'socketerror',()=>add({event:'socket_error',socket:id,path}));
   listen(socket,'close',()=>add({event:'socket_close',socket:id,path}));
   if(path!=='game_socket')return;
   for(const [name,direction]of [['framesent','sent'],['framereceived','received']])listen(socket,name,frame=>{const envelope=attachEnvelope(frame.payload);if(envelope){const {event:phoenix_event,...fields}=envelope;add({event:'phoenix',socket:id,path,direction,phoenix_event,...fields});}});
  });
 }
 function detach(){
  if(cleanup)return cleanup;
  detached=true;dispose(disposers);const started=now();
  cleanup=Promise.all(network.map(retire)).then(results=>({cleanup_limit_ms:cleanupLimit,duration_ms:Math.max(0,Math.round(now()-started)),detached:results.filter(value=>value===true).length,unavailable:results.filter(value=>value===false).length}));
  return cleanup;
 }
 return {
  prepare,
  // Workload prepares CDP before final admission, then arms synchronously at
  // the original attachment point. Only the diagnostic clock starts here.
  start(){if(!detached&&!armed){began=now();armed=true;}},
  stage(index,value){if(!detached&&armed&&stages[index]&&attachmentStages.has(value))stages[index]={index,stage:value,at_ms:at()};},
  detach,
  failure(index,stage){
   if(failureSnapshot)return failureSnapshot;
   const frozen_at_ms=at(),teardown=detach();
   const snapshot={schema:'jm-snake-attach-diagnostics-v1',failure_index:index,failure_stage:attachmentStages.has(stage)?stage:'start',frozen_at_ms,event_limit_per_page:limit,socket_limit_per_page:socketLimit,rendered_pages:rendered.map(row=>({...row,events:row.events.map(event=>({...event}))})),stages:stages.map(row=>({...row})),capture_boundary:'listeners frozen before failure DOM reads and context cleanup; DOM reads are subsequent bounded predicates',handshake_evidence:'socket creation is not handshake success; HTTP101 or sent/received Phoenix envelopes establish later transport milestones',network:{schema:'jm-snake-attach-network-v1',clock:'at_ms is driver elapsed since attachment start; network_ms is Chromium monotonic milliseconds, not one-way latency',event_limit_per_page:limit,request_limit_per_page:requestLimit,socket_limit_per_page:socketLimit,setup:setupSummary(),pages:network.map(({row})=>({...row,events:row.events.map(event=>({...event}))}))}};
   failureSnapshot=Promise.all([Promise.all(pages.slice(0,2).map(boundedPredicates)),teardown]).then(([predicates,summary])=>{for(let i=0;i<predicates.length;i++)snapshot.rendered_pages[i].predicates=predicates[i];snapshot.network.cleanup=summary;return snapshot;});
   return failureSnapshot;
  }
 };
}
