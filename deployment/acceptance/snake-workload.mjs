// Reusable private real-Snake baseline. Local callers must prove Chromium's
// loopback peer first; target callers require the separate bounded grant.
import {devices, expect} from '@playwright/test';
import {setTimeout as delay} from 'node:timers/promises';
import {performance, monitorEventLoopDelay} from 'node:perf_hooks';
import {cpus, totalmem} from 'node:os';
import {randomUUID} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const clockTicks=Number(execFileSync('getconf',['CLK_TCK'],{encoding:'utf8'}).trim());
import {snakeObserverSource} from '../benchmark/snake-source.mjs';
import {createControlResponseProbe} from '../benchmark/snake-probe-plan.mjs';
import {amountMatches} from '../benchmark/amounts.mjs';
import {waitConnected} from './bootstrap.mjs';
import {attachmentStages,createSnakeAttachDiagnostics} from './snake-attach-diagnostics.mjs';
import {createBrowserFailureDiagnostics,freezeBrowserFailures} from './browser-failure-diagnostics.mjs';
const origin='https://juegamuchachon-staging.duckdns.org';
function generatorChildren(){
 try{const rows=new Map();for(const id of readdirSync('/proc').filter(s=>/^\d+$/.test(s))){try{const raw=readFileSync(`/proc/${id}/stat`,'utf8'),f=raw.slice(raw.lastIndexOf(')')+2).split(' ');rows.set(Number(id),{parent:Number(f[1]),rss:Number(f[21])*4096,ticks:Number(f[11])+Number(f[12])});}catch{}}
 const owned=new Set([process.pid]);let changed=true;while(changed){changed=false;for(const [id,r]of rows)if(owned.has(r.parent)&&!owned.has(id)){owned.add(id);changed=true;}}const children=[...owned].filter(i=>i!==process.pid).map(i=>rows.get(i)).filter(Boolean);return {child_processes:children.length,child_rss_bytes_sum:children.reduce((n,r)=>n+r.rss,0),child_cpu_ticks:children.reduce((n,r)=>n+r.ticks,0),clock_ticks_per_second:clockTicks,scope:'driver descendants, including browser and owned host reader; RSS shared pages counted repeatedly; instantaneous, not peak; process exits can lower cumulative totals'};
 }catch{return {unavailable:true};}
}
function must(v,code){if(!v)throw new Error(code);}
// Keep the existing fail-fast attachment semantics; callers supply ordinary
// page attachment, not a second transport or game authority.
export function runSnakeAttachments(pages,attach,recordFailure=()=>{},diagnostics){
 let captured=false,firstError,failureRecorded;
 return Promise.all(pages.map(async(page,index)=>{
  let stage='start';const began=performance.now();
  diagnostics?.stage(index,stage);
  try{return await attach(page,index,value=>{if(attachmentStages.has(value)){stage=value;diagnostics?.stage(index,stage);}});}
  catch(error){
   if(!captured){captured=true;firstError=error;failureRecorded=(async()=>{
    const detail={public:{index,stage,error_name:['Error','TimeoutError','AssertionError'].includes(error?.name)?error.name:'Error',duration_ms:performance.now()-began},private:{index,stage,error_name:String(error?.name||'Error').slice(0,64),message:String(error?.message||error).slice(0,8192),stack:String(error?.stack||'').slice(0,16384)}};
    if(diagnostics){try{detail.private.attachment_diagnostics=await diagnostics.failure(index,stage);}catch{detail.private.attachment_diagnostics={unavailable:true};}}
    try{await recordFailure(detail);}catch{}
   })();}
   await failureRecorded;throw firstError;
  }
 }));
}
export async function clickSnakeDirection(page,selector){
 const menu=page.locator('#snake-game-menu');
 const opened=await menu.count()>0&&!(await menu.evaluate(element=>element.open));
 if(opened)await menu.locator('summary').click();
 await page.locator(selector).click();
 if(opened)await menu.locator('summary').click();
}
export async function dispatchSnakeMouse(page,box,intent){
 const radius=Math.min(box.width,box.height)*.35;
 await page.mouse.move(box.x+box.width/2+Math.cos(intent.angle)*radius,box.y+box.height/2+Math.sin(intent.angle)*radius);
}
export async function dispatchSnakeTouch(cdp,state,stick,button,intent){
 const points=[{id:1,x:stick.x+stick.width/2+Math.cos(intent.angle)*25,y:stick.y+stick.height/2+Math.sin(intent.angle)*25}];if(intent.boost)points.push({id:2,x:button.x+button.width/2,y:button.y+button.height/2});
 if(state.touching&&state.boost&&!intent.boost){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});state.touching=false;}
 await cdp.send('Input.dispatchTouchEvent',{type:!state.touching||(!state.boost&&intent.boost)?'touchStart':'touchMove',touchPoints:points});state.touching=true;state.boost=intent.boost;
}
export function captureReady(text,runId,revision,image){
 if(typeof text!=='string'||text.length>1048576)return false;
 try{const lines=text.trim().split('\n');if(lines.length<2)return false;const h=JSON.parse(lines[0]),s=JSON.parse(lines[1]);
  return h.schema==='jm-benchmark-host-v1'&&h.run_id===runId&&h.services.app.loaded_image_id===image&&
   [['app',536870912,1000000000],['db',402653184,500000000],['gateway',100663296,250000000]].every(([name,memory,cpu])=>h.services[name].memory_limit_bytes===memory&&h.services[name].nano_cpus===cpu)&&
   Number.isFinite(s.at)&&s.runtime.run_id===runId&&s.runtime.revision===revision&&s.runtime.active===true;
 }catch{return false;}
}
export function renderedResponseReady(clients,{responseMetric='net-score-drop-v1'}={}){
 if(!['net-score-drop-v1','paid-impulso-pixels-v1'].includes(responseMetric))throw new Error('exact_response_metric_required');
 const paid=responseMetric==='paid-impulso-pixels-v1';
 return Array.isArray(clients)&&clients.length>=2&&clients.slice(0,2).every(c=>{
  const response=paid?c.input_to_paid_visible_response:c.input_to_visible_response,h=paid?c.histograms?.control_event_to_paid_visible_response:c.histograms?.control_event_to_visible_response;
  return c.visible_draws>=2&&c.histograms?.draw_interval?.count>=1&&response?.unavailable===false&&response.samples>=1&&response.samples<=16&&h?.count===response.samples&&Number.isFinite(h.mean_ms)&&h.mean_ms>=0&&Number.isFinite(h.max_ms)&&h.max_ms>=h.mean_ms;
 });
}
export async function configureSnakeBaseline(owner){
 await owner.goto('/admin/salas/configuracion?game=snake-primitive');
 for(const [id,value] of [['room-count','2'],['maximum-players','12'],['future-entry','100'],['future-fee','15'],['future-duration','300']])await owner.locator('#'+id).fill(value);
 await owner.getByRole('button',{name:'Guardar para nuevas ofertas',exact:true}).click();
 await owner.locator('#competition-enabled').check();await owner.locator('#practice-enabled').check();await owner.getByRole('button',{name:'Guardar disponibilidad',exact:true}).click();
 await owner.locator('#platform-competition-enabled').check();await owner.locator('#platform-practice-enabled').check();await owner.getByRole('button',{name:'Guardar puerta de la plataforma',exact:true}).click();
}
export async function restartSnakeCollector(owner,restart){
 await owner.goto('/admin/salas/configuracion?game=snake-primitive');
 await owner.locator('#competition-enabled').uncheck();await owner.locator('#practice-enabled').uncheck();await owner.getByRole('button',{name:'Guardar disponibilidad',exact:true}).click();
 await owner.locator('#platform-competition-enabled').uncheck();await owner.locator('#platform-practice-enabled').uncheck();await owner.getByRole('button',{name:'Guardar puerta de la plataforma',exact:true}).click();
 await restart();
 await configureSnakeBaseline(owner);
}
export async function runSnakeBaseline({browser,manifest,operator,localFixture=false,expectedPeer,beginCapture,reportProgress=()=>{},onPrivateFailure=()=>{},responseMetric='net-score-drop-v1'}){
 must(['net-score-drop-v1','paid-impulso-pixels-v1'].includes(responseMetric),'exact_response_metric_required');
 must((localFixture&&process.env.ACCEPTANCE_LOCAL_FIXTURE==='1')||(!localFixture&&process.env.ACCEPTANCE_TARGET_WINDOW==='1'),'explicit_workload_window_required');
 must(manifest.schema==='jm-benchmark-actors-v1'&&manifest.profile.name==='snake12'&&['snake-configured-contact-rules-v1','snake-configured-steering-rules-v1'].includes(manifest.profile.rules)&&manifest.actors.length===12&&manifest.rooms.length===1,'cohort_identity');
 must(typeof beginCapture==='function','whole_game_host_capture_required');
 const report={schema:'jm-snake-baseline-v1',run_id:manifest.run_id,started_at:new Date().toISOString(),source:manifest.profile.rules==='snake-configured-steering-rules-v1'?'actual configured-steering Snake 0.2.0':'actual configured-contact Snake 0.1.0',offered_input_hz:5,observations:[],clients:[],browser_errors:{page_errors:0,console_errors:0,failed_requests:0,http_errors:0},local_only:localFixture,automation:'12 scoped dummy accounts; 2 real rendered pages with ordinary mouse/keyboard/touch controls; 10 nonrendering browser-page WebSockets; no competitive platform bots',browser:await browser.version(),generator:{node:process.version,logical_cpus:cpus().length,cpu_model:cpus()[0]?.model,memory_bytes:totalmem(),support_browser_contexts_at_start:browser.contexts().length,support_browser_pages_at_start:browser.contexts().reduce((n,c)=>n+c.pages().length,0),workload_contexts:12,headless:true,network:localFixture?'owned loopback TLS gateway, Chromium-only mapping; local CA exception limited to owned contexts':'ordinary trusted public HTTPS/TLS; no artificial shaping'},limits:['JavaScript Canvas completion is not physical display latency','headless desktop and emulated phone are not physical device measurements','native clients run in browser pages, not host Node and not background workers','generator competes for local host resources during local preflight; target generator is off-host','snapshot cadence, simulation work, draw cadence, input-to-send and matching ACK RTT are separate clocks/quantities']};
 if(responseMetric!=='net-score-drop-v1')report.response_measurement={selection:responseMetric,scope:'prospective run only; legacy endpoint retained'};
 const pages=[],contexts=[],cdp=[],probes=[createControlResponseProbe(),createControlResponseProbe()],loop=monitorEventLoopDelay({resolution:20});loop.enable();const cpu=process.cpuUsage(),start=performance.now();let phase='login',capture,attachmentDiagnostics;
 const browserFailures=createBrowserFailureDiagnostics({origin});
 try{
  for(let index=0;index<12;index++){
   const context=await browser.newContext({...(index===1?devices['Pixel 5']:{viewport:{width:1280,height:1000}}),baseURL:origin,locale:'es-VE',ignoreHTTPSErrors:localFixture});contexts.push(context);context.setDefaultTimeout(10000);context.setDefaultNavigationTimeout(20000);
   await context.addInitScript({content:snakeObserverSource()});const page=await context.newPage();pages.push(page);
   browserFailures.observe(page,index);
   const health=await page.goto('/health');const peer=await health.serverAddr();const body=await health.json();must(body.environment==='staging','staging_health_required');
   if(localFixture)must(peer?.ipAddress==='127.0.0.1'&&String(peer.port)===String(expectedPeer.port)&&body.revision===expectedPeer.revision,'loopback_workload_peer');
   browserFailures.stage(index,'login_clock_headers');
   const before=Date.now();const clock=await page.evaluate(async()=>{const r=await fetch('/health');return r.headers.get('date');});const after=Date.now();
   report.clock_alignment={estimated_server_minus_driver_ms:Date.parse(clock)-(before+after)/2,uncertainty_ms:1000+(after-before)/2,source:'HTTP Date second precision plus half browser request/driver RTT'};
   const a=manifest.actors[index];browserFailures.stage(index,'login_navigation');await page.goto('/users/log-in');await waitConnected(page);const f=page.locator('#login_form_password');await f.getByLabel('Usuario o correo',{exact:true}).fill(a.email);await f.getByLabel('Contraseña',{exact:true}).fill(a.password);browserFailures.stage(index,'login_submit');await f.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
  }
  phase='admission';const room=manifest.rooms[0],identities=manifest.actors.map(()=>randomUUID());
  async function join(index){const page=pages[index];browserFailures.stage(index,'admission_navigation');await page.goto('/salas/'+room);await waitConnected(page);const form=page.locator('#room-join-form');const value=await form.locator('input[name="join[operation_id]"]').inputValue();identities[index]=value;browserFailures.stage(index,'admission_submit');await form.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();}
  for(let index=0;index<11;index++)await join(index);
  // Prepare observation before final admission starts the finite match. This
  // adds no wait/reset to the original attachment/readiness/first-state gates.
  try{
   attachmentDiagnostics=createSnakeAttachDiagnostics(pages,{origin,armed:false});
   report.attachment_diagnostics_setup={phase:'before_final_admission',...await attachmentDiagnostics.prepare()};
  }catch{
   report.attachment_diagnostics_setup={unavailable:true};
   await attachmentDiagnostics?.detach().catch(()=>{});attachmentDiagnostics=undefined;
  }
  const metrics=(await operator('metrics',manifest.run_id)).metrics;must(metrics.run_id===manifest.run_id&&metrics.revision===expectedPeer.revision&&metrics.active&&metrics.matches.length===0&&metrics.counters.cohort_overflow===0,'fresh_collector_required');report.metrics_before=metrics;
  capture=await beginCapture();must(capture?.ready===true&&capture.remaining_seconds>=320,'capture_outer_margin_required');
  must(Math.abs(report.clock_alignment.estimated_server_minus_driver_ms)<=5000,'clock_offset_exceeds_bounded_window');
  report.capture_priming_ms=Math.ceil(Math.abs(report.clock_alignment.estimated_server_minus_driver_ms)+report.clock_alignment.uncertainty_ms+2100);await delay(report.capture_priming_ms);
  // Start measurement BEFORE ordinary final admission starts the live clock.
  report.measured_started_at=new Date().toISOString();reportProgress({phase:'measurement_started',run_id:manifest.run_id,at:report.measured_started_at});await join(11);
  await expect(pages[11].locator('#open-game')).toBeVisible();const path=await pages[11].locator('#open-game').getAttribute('href');const matchId=path.split('/').at(-1),roster=manifest.actors.map(a=>String(a.id));report.match_id=matchId;
  phase='attach';
  attachmentDiagnostics?.start();
  try{await runSnakeAttachments(pages,async(page,index,stage)=>{
   if(index<2){browserFailures.stage(index,'rendered_navigation');stage('rendered_navigation');await page.goto(path);stage('rendered_status');await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status','running');if(index===0){stage('canvas_scroll');await page.locator('#game-canvas').scrollIntoViewIfNeeded();}if(index===1){stage('touch_scroll');await page.locator('#snake-joystick').scrollIntoViewIfNeeded();stage('touch_cdp');cdp[index]=await contexts[index].newCDPSession(page);}}
   else{browserFailures.stage(index,'wallet_navigation');stage('wallet_navigation');await page.goto('/saldo');browserFailures.stage(index,'csrf_read');stage('csrf_read');const csrf=await page.locator('meta[name="csrf-token"]').getAttribute('content');browserFailures.stage(index,'health_navigation');stage('health_navigation');await page.goto('/health');browserFailures.stage(index,'native_start');stage('start_native');await page.evaluate(args=>window.__snakeProbe.startNative(args),{user:manifest.actors[index].id,roster,matchId,csrf,index});}
  },detail=>{report.attachment_failure=detail.public;const d=detail.private.attachment_diagnostics;if(d?.schema)report.attachment_failure.diagnostics={schema:d.schema,rendered_pages:d.rendered_pages.length,events:d.rendered_pages.reduce((n,p)=>n+p.events.length,0),events_dropped:d.rendered_pages.reduce((n,p)=>n+p.events_dropped,0),stages:d.stages.length,network_pages:d.network?.pages.length||0,network_events:d.network?.pages.reduce((n,p)=>n+p.events.length,0)||0,network_events_dropped:d.network?.pages.reduce((n,p)=>n+p.events_dropped,0)||0};return onPrivateFailure(detail.private);},attachmentDiagnostics);}finally{if(attachmentDiagnostics)report.attachment_diagnostics_teardown=await attachmentDiagnostics.detach();}
  report.attached_at=new Date().toISOString();report.attachment_gap_ms=Date.parse(report.attached_at)-Date.parse(report.measured_started_at);
  report.renderers=[];for(let index=0;index<2;index++)report.renderers.push(await pages[index].evaluate(()=>{const c=document.querySelector('#game-canvas'),b=c.getBoundingClientRect();const gl=document.createElement('canvas').getContext('webgl');return {viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},user_agent:navigator.userAgent,visibility:document.visibilityState,canvas_intersects_viewport:b.bottom>0&&b.top<innerHeight,gpu:gl?.getParameter(gl.RENDERER),touch_points:navigator.maxTouchPoints};}));
  phase='active_game';let boost=[false,false];const touch={touching:false,boost:false};let nextSample=0,previousAcks=Array(12).fill(0);
  pages.forEach((_,index)=>browserFailures.stage(index,'active_game'));
  const deadline=performance.now()+325000;
  while(performance.now()<deadline){
   const tick=performance.now();const states=await Promise.all(pages.slice(0,2).map((p,index)=>p.evaluate(({index,responseMetric})=>window.__snakeProbe.intent(index,responseMetric),{index,responseMetric})));
   if(states.every(s=>s&&s.status!=='running'))break;
   for(let index=0;index<2;index++){
    let s=states[index];if(s?.status!=='running')continue;const page=pages[index];
    if(probes[index].preparing()&&!s.response_probe.ready){
     try{await page.waitForFunction(({index,responseMetric})=>{const s=window.__snakeProbe.intent(index,responseMetric);return s.status!=='running'||!s.response_probe.eligible||s.response_probe.ready;},{index,responseMetric},{timeout:300,polling:'raf'});}catch(error){if(error.name!=='TimeoutError')throw error;}
     s=await page.evaluate(({index,responseMetric})=>window.__snakeProbe.intent(index,responseMetric),{index,responseMetric});if(s?.status!=='running')continue;
    }
    const intent=probes[index].intent(s,performance.now());
    // Dispatch a real boost edge before any new steering event can race its
    // strictly observed accepted/drawn false baseline.
    if(index===0){if(intent.boost!==boost[0]){await page.keyboard[intent.boost?'down':'up']('Space');boost[0]=intent.boost;}const box=await page.locator('#game-canvas').boundingBox();await dispatchSnakeMouse(page,box,intent);}
    else{
     const stick=await page.locator('#snake-joystick').boundingBox(),button=await page.locator('#snake-boost').boundingBox();await dispatchSnakeTouch(cdp[1],touch,stick,button,intent);
    }
   }
   if(tick>=nextSample){const at=Date.now(),clients=await Promise.all(pages.map(p=>p.evaluate(()=>window.__snakeProbe.report())));report.observations.push({generator:generatorChildren(),at:new Date(at).toISOString(),observation_duration_ms:Date.now()-at,players:clients.map((c,index)=>({index,acked:c.acked,ack_delta:c.acked-previousAcks[index],last_ack_age_ms:c.last_ack_age_ms,elapsed_ms:c.last_state_elapsed_ms,status:c.terminal})),active_clients:clients.filter(c=>c.terminal==='running').length,fresh_clients:clients.filter(c=>c.last_ack_age_ms!==null&&c.last_ack_age_ms<=1000).length});previousAcks=clients.map(c=>c.acked);nextSample=tick+2000;reportProgress({phase:'active_game',elapsed_ms:states[0]?.elapsed_ms,clients:clients.filter(c=>c.terminal==='running').length,response_samples:clients.slice(0,2).map(c=>c.input_to_visible_response.samples),probe_attempts:probes.map(p=>p.report().attempts),readiness_reasons:clients.slice(0,2).map(c=>c.input_to_visible_response.readiness_reasons)});}
   await delay(Math.max(0,200-(performance.now()-tick)));
  }
  for(let attempt=0;attempt<75;attempt++){
   report.clients=await Promise.all(pages.map((p,index)=>p.evaluate(()=>window.__snakeProbe.report()).then(c=>({index,...c}))));
   if(report.clients.every(c=>['pending_settlement','settled'].includes(c.terminal)))break;
   await delay(200);
  }
  must(report.clients.every(c=>['pending_settlement','settled'].includes(c.terminal)),'all_twelve_terminal_readbacks_required');
  report.measured_finished_at=new Date().toISOString();
  must(report.clients.every(c=>c.last_state_elapsed_ms>=295000&&c.acked>=100&&c.first_state_elapsed_ms<10000&&c.last_acked_at_ms-c.first_acked_at_ms>=285000&&c.max_ack_gap_ms<=5000&&c.terminal_observed_at_ms-c.last_acked_at_ms<=5000&&c.invalid===0&&c.timeouts===0&&c.native_errors===0),'sustained_twelve_activity_required');
  report.achieved_concurrency={samples:report.observations.length,full_fresh_samples:report.observations.filter(s=>s.fresh_clients===12).length,sample_interval_ms:2000,freshness_ms:1000,max_accepted_input_gap_ms:Math.max(...report.clients.map(c=>c.max_ack_gap_ms)),max_terminal_input_gap_ms:Math.max(...report.clients.map(c=>c.terminal_observed_at_ms-c.last_acked_at_ms)),active_span_min_ms:Math.min(...report.clients.map(c=>c.last_acked_at_ms-c.first_acked_at_ms)),qualification:'each player active input span>=285s after disclosed attachment; no accepted-input gap>5s; timestamped2s freshness/deltas retained; no FPS/latency target'};
  must(report.achieved_concurrency.full_fresh_samples>0,'twelve_fresh_overlap_required');
  must(renderedResponseReady(report.clients,{responseMetric}),'attributable_visible_response_on_both_renderers_required');
  // Stop owned native transports before result navigation; the rendered
  // clients have already observed their ordinary finite terminal transition.
  await Promise.all(pages.map(p=>p.evaluate(()=>window.__snakeProbe.stop())));
  const activity=report.clients.map(c=>c.activity);must(activity.some(a=>a.score_gain_observations>0)&&activity.some(a=>a.prepaid_boost_observations>0&&a.boost_spend_observations>0)&&activity.some(a=>a.death_increments>0&&a.protection_observations>0)&&activity.some(a=>a.collision_loss_observations>0&&a.collision_food_observations>0),'actual_food_boost_contact_protection_required');
  phase='settlement';pages.forEach((_,index)=>browserFailures.stage(index,'settlement'));let checked;for(let n=0;n<40;n++){try{checked=await operator('snake_invariants',manifest.run_id);break;}catch{await delay(500);}}
  must(checked?.ok&&checked.outcome.elapsed_ms===300000,'exact_full_deadline_settlement_required');report.invariants=checked;const scores=rows=>JSON.stringify(rows.map(p=>[p.user_id,p.score,p.rank]).sort((a,b)=>a[0]-b[0]));must(report.clients.every(c=>c.terminal_outcome&&scores(c.terminal_outcome.players)===scores(checked.outcome.players)),'client_terminal_saved_outcome_mismatch');
  for(let index=0;index<12;index++){
   const p=pages[index],a=checked.players.find(a=>a.user_id===manifest.actors[index].id);must(a.join_operation_id===identities[index],'original_join_identity_mismatch');browserFailures.stage(index,'result_navigation');await p.goto(path+'/resultado');await expect(p.locator('#match-result')).toHaveAttribute('data-status','settled');const result=await p.content();must(amountMatches(result,'match-entry',10000)&&amountMatches(result,'match-prize',a.prize_minor)&&amountMatches(result,'match-net',a.net_minor),'owner_result_amounts');browserFailures.stage(index,'wallet_readback');await p.goto('/saldo');must(amountMatches(await p.content(),'available-balance',a.available_minor)&&amountMatches(await p.content(),'reserved-balance',0),'owner_wallet_amounts');browserFailures.stage(index,'ranking_navigation');await p.goto('/ranking?period=weekly');const ranking=await p.locator('#ranking-own p').innerText();must(amountMatches('<p id="ranking-net">'+ranking.split(' · ').at(-1)+'</p>','ranking-net',a.net_minor),'owner_ranking_net');
  }
  const p=pages[0];browserFailures.stage(0,'replay_navigation');await p.goto('/salas/'+room);const csrf=await p.locator('meta[name="csrf-token"]').getAttribute('content');browserFailures.stage(0,'replay_request');const replayResponse=await p.evaluate(async({room,csrf,id})=>{const r=await fetch('/salas/'+room+'/entrar',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({_csrf_token:csrf,'join[quote_id]':room,'join[operation_id]':id})});return {status:r.status,path:new URL(r.url).pathname,body:await r.text()};},{room,csrf,id:identities[0]});must(replayResponse.status===200&&replayResponse.path==='/salas/'+room&&replayResponse.body.includes('Solicitud ya procesada; consulta tu participación. No se reservó una nueva plaza.'),'original_join_replay_not_accepted');
  const replay=await operator('snake_invariants',manifest.run_id);must(JSON.stringify(replay)===JSON.stringify(checked),'original_join_replay_changed');report.original_join_identity_replay_unchanged=true;
  report.metrics_after=(await operator('metrics',manifest.run_id)).metrics;must(report.metrics_after.active&&report.metrics_after.matches.length===1&&report.metrics_after.counters.cohort_overflow===0,'single_collector_cohort_required');
  report.financial_readback_finished_at=new Date().toISOString();must(Object.values(freezeBrowserFailures(report,browserFailures,'gate')).every(n=>n===0),'unexpected_browser_errors');report.ok=true;
 }catch(error){freezeBrowserFailures(report,browserFailures,'catch');report.ok=false;report.failed_phase=phase;report.error=/^[a-z_]+$/.test(error.message||'')?error.message:'snake_baseline_assertion_failed';reportProgress({phase:'failed',step:phase,error:report.error});}
 finally{
  if(attachmentDiagnostics)report.attachment_diagnostics_teardown=await attachmentDiagnostics.detach();
  report.generator.final_children=generatorChildren();report.generator.cpu_us=process.cpuUsage(cpu);report.generator.elapsed_ms=performance.now()-start;report.generator.node_rss_bytes=process.memoryUsage().rss;report.generator.event_loop_ms={mean:loop.mean/1e6,max:loop.max/1e6,p95:loop.percentile(95)/1e6};loop.disable();
  report.control_response_probes=probes.map(p=>p.report());
  if(!report.clients.length)report.clients=await Promise.all(pages.map((p,index)=>p.evaluate(()=>window.__snakeProbe?.report()).then(c=>({index,...c})).catch(()=>({index,unavailable:true}))));
  await Promise.allSettled(pages.map(p=>p.evaluate(()=>window.__snakeProbe?.stop())));await Promise.allSettled(contexts.map(c=>c.close()));report.finished_at=new Date().toISOString();
 }
 return report;
}
