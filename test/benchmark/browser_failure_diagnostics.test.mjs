import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createBrowserFailureDiagnostics,freezeBrowserFailures,browserFailurePath} from '../../deployment/acceptance/browser-failure-diagnostics.mjs';

const origin='https://example.invalid',secret='PRIVATE_TOKEN_SENTINEL',uuid='12345678-1234-4234-9234-123456789abc';
function request(change={}){return {url:()=>origin+'/health?token='+secret,method:()=> 'GET',resourceType:()=> 'fetch',isNavigationRequest:()=>false,failure:()=>({errorText:'net::ERR_ABORTED'}),headers(){throw new Error(secret);},postData(){throw new Error(secret);},...change};}

test('decision snapshot equals the original counters and detaches before context cleanup',()=>{
 const page=new EventEmitter();let now=10;const observer=createBrowserFailureDiagnostics({origin,now:()=>now});observer.observe(page,0);observer.stage(0,'login_clock_headers');now=25;
 page.emit('pageerror',new Error(secret));page.emit('console',{type:()=> 'error',text(){throw new Error(secret);}});
 const req=request();page.emit('response',{status:()=>200,request:()=>req});page.emit('requestfailed',req);page.emit('response',{status:()=>503,request:()=>request()});
 const report={};const gate=freezeBrowserFailures(report,observer,'gate');
 assert.deepEqual(gate,{page_errors:1,console_errors:1,failed_requests:1,http_errors:1});
 assert.deepEqual(report.browser_errors,report.browser_failure_diagnostics.counts);
 assert.equal(report.browser_failure_diagnostics.freeze_reason,'gate');
 assert.equal(report.browser_failure_diagnostics.pages[0].events[2].status,200);
 assert.equal(report.browser_failure_diagnostics.pages[0].events[2].status_source,'prior_playwright_response');
 assert.equal(report.browser_failure_diagnostics.pages[0].events[2].phase,'login_clock_headers');
 assert.equal(report.browser_failure_diagnostics.pages[0].events[2].elapsed_ms,15);
 for(const name of ['pageerror','console','request','requestfailed','response','requestfinished'])assert.equal(page.listenerCount(name),0);
 page.emit('requestfailed',request());assert.deepEqual(freezeBrowserFailures(report,observer,'catch'),gate);
 const copy=observer.freeze('catch');copy.counts.failed_requests=99;copy.pages[0].events.length=0;
 assert.deepEqual(observer.freeze('gate'),report.browser_failure_diagnostics);
 assert.doesNotMatch(JSON.stringify(report),new RegExp(secret+'|example\\.invalid|'+uuid));
});

test('rolling64 records per page and12 pages retain exact counters and explicit drops',()=>{
 const observer=createBrowserFailureDiagnostics({origin}),pages=Array.from({length:12},()=>new EventEmitter());
 for(const [index,page]of pages.entries()){observer.observe(page,index);for(let n=0;n<70;n++)page.emit('requestfailed',request());}
 assert.throws(()=>observer.observe(new EventEmitter(),12),/browser_failure_scope/);
 assert.throws(()=>observer.observe(pages[0],0),/browser_failure_scope/);
 const frozen=observer.freeze('catch');assert.equal(frozen.pages.length,12);assert.equal(frozen.counts.failed_requests,840);
 assert.equal(frozen.events_dropped,72);assert.equal(frozen.pages.flatMap(p=>p.events).length,768);
 assert.ok(frozen.pages.every(p=>p.events_seen===70&&p.events_dropped===6));
 assert.throws(()=>observer.observe(new EventEmitter(),1),/browser_failure_scope/);
});

test('fixed path classes retain no query, header, body, user or match identifier',()=>{
 for(const [path,expected]of [['/juegos/incidencias','incident_report'],['/ranking?period='+secret,'ranking'],['/partidas/'+uuid+'/resultado?secret='+secret,'result'],['/live/longpoll?token='+secret,'live_longpoll'],['/salas/'+uuid,'room'],['/health','health']])assert.equal(browserFailurePath(origin+path,origin),expected);
 assert.equal(browserFailurePath('https://user:'+secret+'@example.invalid/health',origin),'invalid_url');
 assert.equal(browserFailurePath('https://elsewhere.invalid/health?token='+secret,origin),'other_origin');
 for(const value of [null,'bad',origin+'/'+'x'.repeat(4096),origin+'/health\n'])assert.equal(browserFailurePath(value,origin),'invalid_url');
 assert.equal(browserFailurePath(origin+'/users/'+secret,origin),'other_path');
});

test('malformed classes, metadata getters and console text cannot leak or suppress failure counts',()=>{
 const observer=createBrowserFailureDiagnostics({origin,now:()=>Infinity}),page=new EventEmitter();observer.observe(page,0);observer.stage(0,secret);
 page.emit('console',{type:()=> 'warning'});page.emit('response',{status:()=>200,request:()=>request()});
 page.emit('requestfailed',request({url:()=>origin+'/secret/'+secret,method:()=>secret,resourceType:()=>secret,failure:()=>({errorText:secret})}));
 page.emit('requestfailed',request({url(){throw new Error(secret);}}));
 page.emit('requestfailed',request({failure:()=>null}));
 page.emit('response',{status:()=> '500',request:()=>request()});
 observer.stage(99,secret);const frozen=observer.freeze(secret);
 assert.deepEqual(frozen.counts,{page_errors:0,console_errors:0,failed_requests:3,http_errors:1});
 const events=frozen.pages[0].events;assert.equal(events[0].method,'other');assert.equal(events[0].resource,'other');assert.equal(events[0].failure,'other_network_error');
 assert.equal(events[1].metadata_unavailable,true);assert.equal(events[2].failure,'other_network_error');
 assert.equal(events[3].status,null);assert.ok(events.every(e=>e.phase==='other'&&e.elapsed_ms===0));
 assert.equal(frozen.freeze_reason,'other');assert.doesNotMatch(JSON.stringify(frozen),new RegExp(secret));
});

test('successful request completion and nonerror console/HTTP responses add no error records',()=>{
 let now=100;const observer=createBrowserFailureDiagnostics({origin,now:()=>now}),page=new EventEmitter();observer.observe(page,0);
 const req=request();page.emit('response',{status:()=>204,request:()=>req});page.emit('requestfinished',req);page.emit('console',{type:()=> 'log'});
 now=50;page.emit('requestfailed',req);const snapshot=observer.freeze('catch');
 assert.equal(snapshot.pages[0].events[0].body_finished,true);assert.equal(snapshot.pages[0].events[0].elapsed_ms,0);
 assert.deepEqual(snapshot.counts,{page_errors:0,console_errors:0,failed_requests:1,http_errors:0});
});

test('delayed failures distinguish the request start phase from the observed failure phase',()=>{
 let now=5;const observer=createBrowserFailureDiagnostics({origin,now:()=>now}),page=new EventEmitter();observer.observe(page,0);
 const req=request();observer.stage(0,'login_clock_headers');now=10;page.emit('request',req);page.emit('response',{status:()=>200,request:()=>req});
 observer.stage(0,'login_navigation');now=25;page.emit('requestfailed',req);
 const record=observer.freeze('gate').pages[0].events[0];
 assert.equal(record.request_phase,'login_clock_headers');assert.equal(record.request_start_elapsed_ms,5);assert.equal(record.phase,'login_navigation');assert.equal(record.elapsed_ms,20);
});

test('only same-request accepted202 optional incident cancellation changes the unexpected decision',()=>{
 const observer=createBrowserFailureDiagnostics({origin}),page=new EventEmitter();observer.observe(page,0);
 const req=request({url:()=>origin+'/juegos/incidencias?token='+secret,method:()=> 'POST'});
 page.emit('request',req);page.emit('response',{status:()=>202,request:()=>req});observer.stage(0,'result_navigation');page.emit('requestfailed',req);
 page.emit('pageerror',new Error(secret));page.emit('console',{type:()=> 'error'});page.emit('response',{status:()=>500,request:()=>request()});
 const report={};const decision=freezeBrowserFailures(report,observer,'gate'),snapshot=report.browser_failure_diagnostics;
 assert.deepEqual(snapshot.counts,{page_errors:1,console_errors:1,failed_requests:1,http_errors:1});
 assert.deepEqual(decision,{page_errors:1,console_errors:1,failed_requests:0,http_errors:1});
 assert.deepEqual(snapshot.unexpected_counts,decision);assert.equal(snapshot.expected_cancellations,1);
 assert.match(report.browser_errors_semantics,/unexpected/);
 assert.equal(snapshot.pages[0].events[0].classification,'expected_optional_incident_response_canceled');
 assert.ok(snapshot.pages[0].events.slice(1).every(event=>event.classification==='unexpected'));
 assert.equal(snapshot.pages[0].events[0].status,202);assert.equal(snapshot.pages[0].events[0].failure,'net::ERR_ABORTED');
 assert.doesNotMatch(JSON.stringify(snapshot),new RegExp(secret));
});

test('all changed or missing eligibility metadata remains unexpected, including every other abort',()=>{
 const cases=['no_response','other_request','200','201','204','400','500','status_string','status_missing','get','resource','navigation','navigation_missing','navigation_throw','finished','other_path','other_origin','wss','http','malformed_url','unknown_failure','other_failure','missing_failure','metadata_throw','changed_response_scope'];
 for(const change of cases){
  const observer=createBrowserFailureDiagnostics({origin}),page=new EventEmitter();observer.observe(page,0);let responseScope=false;
  const req=request({url:()=>change==='changed_response_scope'&&responseScope?origin+'/health':origin+'/juegos/incidencias',method:()=> 'POST'});
  if(change==='get')req.method=()=> 'GET';if(change==='resource')req.resourceType=()=> 'xhr';
  if(change==='navigation')req.isNavigationRequest=()=>true;if(change==='navigation_missing')req.isNavigationRequest=()=>undefined;
  if(change==='navigation_throw')req.isNavigationRequest=()=>{throw new Error(secret);};
  if(change==='other_path')req.url=()=>origin+'/health';if(change==='other_origin')req.url=()=> 'https://elsewhere.invalid/juegos/incidencias';
  if(change==='wss')req.url=()=> 'wss://example.invalid/juegos/incidencias';if(change==='http')req.url=()=> 'http://example.invalid/juegos/incidencias';
  if(change==='malformed_url')req.url=()=> 'malformed';if(change==='metadata_throw')req.method=()=>{throw new Error(secret);};
  if(change==='unknown_failure')req.failure=()=>({errorText:secret});if(change==='other_failure')req.failure=()=>({errorText:'net::ERR_FAILED'});if(change==='missing_failure')req.failure=()=>null;
  page.emit('request',req);responseScope=true;
  const value=/^\d{3}$/.test(change)?Number(change):change==='status_string'?'202':change==='status_missing'?null:202;
  if(change!=='no_response')page.emit('response',{status:()=>value,request:()=>change==='other_request'?request({url:()=>origin+'/juegos/incidencias',method:()=> 'POST'}):req});
  responseScope=false;if(change==='finished')page.emit('requestfinished',req);page.emit('requestfailed',req);
  const frozen=observer.freeze('gate');assert.equal(frozen.expected_cancellations,0,change);assert.equal(frozen.unexpected_counts.failed_requests,1,change);
  assert.equal(frozen.counts.failed_requests,1,change);assert.equal(frozen.pages[0].events.at(-1).classification,'unexpected',change);
 }
});

test('expected raw counts survive ring drops and freeze without discarding cancellation records',()=>{
 const observer=createBrowserFailureDiagnostics({origin}),page=new EventEmitter();observer.observe(page,0);
 for(let n=0;n<70;n++){const req=request({url:()=>origin+'/juegos/incidencias',method:()=> 'POST'});page.emit('response',{status:()=>202,request:()=>req});page.emit('requestfailed',req);}
 const snapshot=observer.freeze('gate');assert.equal(snapshot.counts.failed_requests,70);assert.equal(snapshot.expected_cancellations,70);assert.equal(snapshot.unexpected_counts.failed_requests,0);
 assert.equal(snapshot.events_dropped,6);assert.equal(snapshot.pages[0].events.length,64);assert.ok(snapshot.pages[0].events.every(event=>event.classification==='expected_optional_incident_response_canceled'));
 page.emit('requestfailed',request());assert.deepEqual(observer.freeze('catch'),snapshot);
});

test('explicit owned loopback HTTP records its actual transport and exact optional202 abort while HTTPS remains the default',()=>{
 const local='http://127.0.0.1:4498',page=new EventEmitter();
 const observer=createBrowserFailureDiagnostics({origin:local,ownedLoopback:true});observer.observe(page,0);
 const req=request({url:()=>local+'/juegos/incidencias?token='+secret,method:()=> 'POST'});
 page.emit('request',req);page.emit('response',{status:()=>202,request:()=>req});page.emit('requestfailed',req);
 const frozen=observer.freeze('gate'),record=frozen.pages[0].events[0];
 assert.equal(record.path,'incident_report');assert.equal(record.same_origin_https,false);assert.equal(record.same_origin_owned_loopback,true);
 assert.equal(frozen.counts.failed_requests,1);assert.equal(frozen.expected_cancellations,1);assert.equal(frozen.unexpected_counts.failed_requests,0);
 assert.doesNotMatch(JSON.stringify(frozen),new RegExp(secret+'|127\\.0\\.0\\.1'));
 assert.equal(browserFailurePath(local+'/juegos/incidencias',local),'invalid_url');
 for(const invalid of ['http://localhost:4498','http://127.0.0.2:4498','http://user:password@127.0.0.1:4498','https://127.0.0.1:4498','http://127.0.0.1'])
  assert.throws(()=>createBrowserFailureDiagnostics({origin:invalid,ownedLoopback:true}),/owned_loopback/);
});

test('owned HTTP optin does not qualify foreign ports, userinfo, nonloopback or changed request predicates',()=>{
 const local='http://127.0.0.1:4498';
 for(const changed of [{url:()=> 'http://127.0.0.1:4499/juegos/incidencias'}, {url:()=> 'http://user:password@127.0.0.1:4498/juegos/incidencias'},
  {url:()=> 'http://elsewhere.invalid:4498/juegos/incidencias'}, {url:()=>local+'/health'}, {method:()=> 'GET'},
  {resourceType:()=> 'xhr'}, {isNavigationRequest:()=>true}, {failure:()=>({errorText:'net::ERR_FAILED'})}]){
  const page=new EventEmitter(),observer=createBrowserFailureDiagnostics({origin:local,ownedLoopback:true});observer.observe(page,0);
  const req=request({url:()=>local+'/juegos/incidencias',method:()=> 'POST',...changed});
  page.emit('response',{status:()=>202,request:()=>req});page.emit('requestfailed',req);
  const result=observer.freeze('gate');assert.equal(result.expected_cancellations,0);assert.equal(result.unexpected_counts.failed_requests,1);
 }
});
