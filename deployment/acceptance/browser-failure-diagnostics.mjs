// Off-image observation only. No URL, query, header, body, text, raw error or
// identifier enters a record. Counters cover every error, including aborts.
import {performance} from 'node:perf_hooks';
import {attachPathClass,attachFailureClass} from './snake-attach-diagnostics.mjs';

const phases=new Set(['login_health_navigation','login_clock_headers','login_navigation','login_submit','admission_navigation','admission_submit','rendered_navigation','wallet_navigation','csrf_read','health_navigation','native_start','active_game','settlement','result_navigation','wallet_readback','ranking_navigation','replay_navigation','replay_request','other']);
const resources=new Set(['document','stylesheet','image','media','font','script','texttrack','xhr','fetch','eventsource','websocket','manifest','other']);
const methods=new Set(['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS','CONNECT','TRACE']);
const clone=value=>JSON.parse(JSON.stringify(value));
const status=value=>Number.isInteger(value)&&value>=100&&value<=599?value:null;
const expectedClassification='expected_optional_incident_response_canceled';
const incidentScope=value=>(value.same_origin_https===true||value.same_origin_owned_loopback===true)&&value.path==='incident_report'&&value.method==='POST'&&value.resource==='fetch'&&value.navigation===false&&value.metadata_unavailable!==true;
const ownedHTTPOrigin=origin=>typeof origin==='string'&&/^http:\/\/127\.0\.0\.1:[1-9][0-9]{3,4}$/.test(origin)&&Number(origin.slice('http://127.0.0.1:'.length))<=65535;

export function browserFailurePath(raw,origin,ownedLoopback=false){
 let classified=raw,expected=origin;
 if(ownedLoopback){
  if(!ownedHTTPOrigin(origin)||typeof raw!=='string')return 'invalid_url';
  try{if(new URL(raw).protocol!=='http:')return 'invalid_url';}catch{return 'invalid_url';}
  // Reuse fixed path classes only. Transport provenance below remains HTTP.
  classified=raw.replace(/^http:/,'https:');expected=origin.replace(/^http:/,'https:');
 }
 const base=attachPathClass(classified,expected);if(base!=='other_path')return base;
 const path=new URL(raw).pathname;
 if(path==='/juegos/incidencias')return 'incident_report';
 if(path==='/ranking')return 'ranking';
 if(path==='/live/longpoll')return 'live_longpoll';
 if(/^\/partidas\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\/resultado$/.test(path))return 'result';
 return base;
}

export function createBrowserFailureDiagnostics({origin,now=()=>performance.now(),ownedLoopback=false}={}){
 if(ownedLoopback!==false&&(ownedLoopback!==true||!ownedHTTPOrigin(origin)))throw new Error('owned_loopback_origin_required');
 const began=now(),controls=new Map(),counts={page_errors:0,console_errors:0,failed_requests:0,http_errors:0},unexpectedCounts={...counts};
 let frozen,detached=false,observationErrors=0,detachErrors=0,expectedCancellations=0;
 const elapsed=()=>{const value=now()-began;return Number.isFinite(value)?Math.min(900000,Math.max(0,Math.round(value))):0;};
 function observe(page,index){
  if(detached||!Number.isInteger(index)||index<0||index>=12||controls.has(index))throw new Error('browser_failure_scope');
  const row={index,events:[],events_seen:0,events_dropped:0},responses=new WeakMap(),disposers=[];
  const control={row,phase:'login_health_navigation',disposers};controls.set(index,control);
  const known=request=>request&&typeof request==='object'?responses.get(request):undefined;
  const metadata=request=>{
   const prior=known(request),out={resource:'other',path:'invalid_url',method:'other',navigation:null,same_origin_https:false,same_origin_owned_loopback:false,
    status:prior?.status??null,status_source:prior?.status!==null&&prior?.status!==undefined?'prior_playwright_response':'unavailable',body_finished:prior?.body_finished===true,
    request_phase:prior?.request_phase??'other',request_start_elapsed_ms:prior?.request_start_elapsed_ms??null};
   try{
    const raw=request.url();out.path=browserFailurePath(raw,origin,ownedLoopback);
    if(out.path!=='invalid_url'){const url=new URL(raw),expected=new URL(origin);out.same_origin_https=url.protocol==='https:'&&expected.protocol==='https:'&&url.origin===expected.origin&&!url.username&&!url.password;out.same_origin_owned_loopback=ownedLoopback&&url.protocol==='http:'&&url.origin===expected.origin&&!url.username&&!url.password;}
    const resource=request.resourceType(),method=request.method();out.resource=resources.has(resource)?resource:'other';out.method=methods.has(method)?method:'other';
    const navigation=request.isNavigationRequest();out.navigation=typeof navigation==='boolean'?navigation:null;
   }catch{out.metadata_unavailable=true;}
   return out;
  };
  const add=(counter,event,fields={})=>{
   counts[counter]++;row.events_seen++;
   const classification=fields.classification===expectedClassification?expectedClassification:'unexpected';
   if(classification===expectedClassification)expectedCancellations++;else unexpectedCounts[counter]++;
   if(row.events.length===64){row.events.shift();row.events_dropped++;}
   row.events.push({index,phase:control.phase,elapsed_ms:elapsed(),event,...fields,classification});
  };
  const listen=(name,callback)=>{
   const safe=value=>{if(!detached){try{callback(value);}catch{observationErrors++;}}};
   page.on(name,safe);disposers.push(()=>page.off(name,safe));
  };
  listen('pageerror',()=>add('page_errors','page_error',{failure:'page_error',provenance:'playwright_pageerror'}));
  listen('console',message=>{if(message.type()==='error')add('console_errors','console_error',{failure:'console_error',provenance:'playwright_console'});});
  listen('request',request=>{if(request&&typeof request==='object')responses.set(request,{request_phase:control.phase,request_start_elapsed_ms:elapsed(),status:null,body_finished:false});});
  listen('requestfailed',request=>{
   let failure='other_network_error';try{failure=attachFailureClass(request.failure()?.errorText);}catch{}
   const fields=metadata(request),prior=known(request);
   const expected=incidentScope(fields)&&prior?.optional_incident_response===true&&fields.status===202&&fields.status_source==='prior_playwright_response'&&fields.body_finished===false&&failure==='net::ERR_ABORTED';
   add('failed_requests','request_failed',{...fields,failure,canceled:failure==='net::ERR_ABORTED',provenance:'playwright_requestfailed',classification:expected?expectedClassification:'unexpected'});
  });
  listen('response',response=>{
   const value=response.status(),normalized=status(value);let request;
   try{request=response.request();if(request&&typeof request==='object')responses.set(request,{...known(request),status:normalized,body_finished:known(request)?.body_finished===true,optional_incident_response:normalized===202&&incidentScope(metadata(request))});}catch{}
   // Preserve the original decision predicate; malformed metadata is projected
   // to null rather than retained. Every HTTP error remains unexpected.
   if(value>=400)add('http_errors','http_error',{...metadata(request),status:normalized,status_source:normalized===null?'unavailable':'playwright_response',failure:'http_error_status',provenance:'playwright_response'});
  });
  listen('requestfinished',request=>{if(request&&typeof request==='object')responses.set(request,{...known(request),status:known(request)?.status??null,body_finished:true});});
 }
 function freeze(reason){
  if(!frozen){
   detached=true;
   for(const {disposers}of controls.values())for(const remove of disposers){try{remove();}catch{detachErrors++;}}
   frozen=clone({schema:'jm-browser-failures-v1',freeze_reason:['gate','catch'].includes(reason)?reason:'other',
    counts,unexpected_counts:unexpectedCounts,expected_cancellations:expectedCancellations,pages:[...controls.values()].map(c=>c.row).sort((a,b)=>a.index-b.index),
    events_dropped:[...controls.values()].reduce((n,c)=>n+c.row.events_dropped,0),observation_errors:observationErrors,detach_errors:detachErrors,
    limits:{pages:12,events_per_page:64,records:768,retention:'latest64 error observations per page; all errors still counted',cleanup:'listeners detached at freeze; cleanup observations unobserved',
     expected_cancellation:`only same-request prior HTTP202, same-origin ${ownedLoopback?'explicit owned loopback HTTP':'HTTPS'} incident_report POST/fetch, non-navigation, unfinished body, exact net::ERR_ABORTED; no durability claim`}});
   controls.clear();
  }
  return clone(frozen);
 }
 return {observe,stage(index,value){const control=controls.get(index);if(control&&!detached)control.phase=phases.has(value)?value:'other';},freeze};
}

export function freezeBrowserFailures(report,observer,reason){
 const snapshot=observer.freeze(reason);report.browser_failure_diagnostics=snapshot;report.browser_errors=clone(snapshot.unexpected_counts);
 report.browser_errors_semantics='unexpected errors; raw counts remain in browser_failure_diagnostics.counts';return report.browser_errors;
}
