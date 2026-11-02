import {chromium,expect} from '@playwright/test';
import {execFile,execFileSync} from 'node:child_process';
import {promisify} from 'node:util';
import {readFileSync,writeFileSync,lstatSync,readdirSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {performance,monitorEventLoopDelay} from 'node:perf_hooks';
import {setTimeout as delay} from 'node:timers/promises';
import {GameClient,Histogram,assertOrigin,verifyNativeHeaders} from './protocol.mjs';
import {primeRoomAdmissions} from './admissions.mjs';
import {getResponse,readHTML,postForm,requestDiagnostic,requestPolicy} from './requests.mjs';

if(process.version!=='v24.16.0')throw new Error('Use pinned Node v24.16.0');
function amountMatches(source,id,expected){
  const element=source.match(new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*\\sid="${id}"[^>]*>([\\s\\S]*?)</\\1>`,'i'));
  const amounts=element?.[2].replace(/<[^>]*>/g,' ').match(/-?[0-9][0-9.]*,[0-9]{2}/g);
  return amounts?.length===1&&Number(amounts[0].replaceAll('.','').replace(',',''))===expected;
}
function privateJSON(path,max=65536){const s=lstatSync(path);if(!s.isFile()||s.size>max||(s.mode&0o077)!==0)throw new Error('private_input_required');return JSON.parse(readFileSync(path,'utf8'));}
const manifest=privateJSON(process.env.BENCHMARK_MANIFEST);
const local=manifest.profile.name==='local-smoke';
const origin=assertOrigin(process.env.BENCHMARK_ORIGIN,local).origin;
const expected=local?{competitors:4,lobbies:2,seats:2,duration_ms:10000,rules:'fixture-rules-short-v1',input_hz:5}:{competitors:24,lobbies:26,seats:12,duration_ms:90000,rules:'fixture-rules-v1',input_hz:5};
if(!['local-smoke','staging50'].includes(manifest.profile.name)||manifest.actors.length!==(local?6:50)||Object.entries(expected).some(([k,v])=>manifest.profile[k]!==v)||!/^[-a-f0-9]{36}$/.test(manifest.run_id)||new Set(manifest.actors.map(a=>a.id)).size!==manifest.actors.length||manifest.actors.some((a,i)=>!Number.isSafeInteger(a.id)||a.id<=0||a.index!==i||a.email!==`bench-${manifest.run_id}-${i}@example.test`||typeof a.password!=='string'||a.password.length<12||a.password.length>72))throw new Error('invalid_profile');
const access=local?null:privateJSON(process.env.BENCHMARK_ACCESS);
if(!local&&process.env.BENCHMARK_MODE!=='staging')throw new Error('explicit_staging_operator_required');
if(access&&access.url!==origin)throw new Error('staging_access_origin_mismatch');
const operator=process.env.BENCHMARK_OPERATOR||new URL('./operator.sh',import.meta.url).pathname;
const output=process.env.BENCHMARK_REPORT||`/tmp/jm-benchmark-driver-${manifest.run_id}.json`;
const contexts=[],lobbies=[],roomPages=[],clients=[],errors={page:0,console:0,http:0,console_kinds:{dev_live_reload:0,websocket:0,other:0}};
const report={schema:'jm-benchmark-driver-v1',run_id:manifest.run_id,profile:manifest.profile,origin,kind:'internal-fixture-platform-only',input_hz:5,tick_ms:100,snapshot_ms:200,inactivity_ms:5000,entry_minor:1000,fee_basis_points:1500,payout_version:null,seed:19770311,started_at:new Date().toISOString(),http_request_policy:requestPolicy,observations:[],setup_counts:{logged_in:0,lobbies_connected:0},errors};
const loop=monitorEventLoopDelay({resolution:20});loop.enable();
let browser,server,inputTimer,sampleTimer,baselineCPU,baselineTime,measuredStart,seed=report.seed,phase='native_header_probe';
const execute=promisify(execFile);
function fixedError(code){throw new Error(code);}
async function control(command){try{const {stdout:text}=await execute(operator,[command,manifest.run_id],{encoding:'utf8',timeout:60000,maxBuffer:131072});const line=text.split('\n').find(s=>s.startsWith('BENCHMARK_JSON:'));const value=JSON.parse(line?.slice(15));if(value.ok!==true)fixedError('operator_rejected');return value;}catch{fixedError(`operator_${command}_failed`);}}
function csrf(html,meta=false){if(html.length>1_048_576)fixedError('html_bound');const tags=html.match(meta?/<meta\b[^>]*>/g:/<input\b[^>]*>/g)||[];for(const tag of tags){const attrs=Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));if(attrs.name===(meta?'csrf-token':'_csrf_token'))return attrs[meta?'content':'value'];}if(!meta)return csrf(html,true);fixedError('csrf_missing');}
async function html(context,path,substep='html_read'){return readHTML(context,path,substep);}
async function post(context,path,fields){const token=csrf(await html(context,path.startsWith('/saldo')?'/saldo':path.includes('/entrar')?path.replace('/entrar',''):'/users/log-in','csrf_read'));return postForm(context,path,{_csrf_token:token,...fields});}
function observePage(page){page.on('pageerror',()=>errors.page++);page.on('console',m=>{if(m.type()==='error'){errors.console++;const text=m.text();const kind=text.includes('/phoenix/live_reload')?'dev_live_reload':text.includes('WebSocket')?'websocket':'other';errors.console_kinds[kind]++;}});page.on('response',r=>{if(r.status()>=400)errors.http++;});}
async function connected(page){await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/,{timeout:15000});}
async function joinHTTP(actorIndex,room){const actor=manifest.actors[actorIndex];actor.join_id=randomUUID();await post(contexts[actorIndex],`/salas/${room}/entrar`,{'join[operation_id]':actor.join_id,'join[quote_id]':room});}
async function joinPage(actorIndex,room){const page=await contexts[actorIndex].newPage();observePage(page);roomPages.push(page);await page.goto(`/salas/${room}`);await connected(page);manifest.actors[actorIndex].join_id=await page.locator('input[name="join[operation_id]"]').inputValue();await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();await connected(page);return page;}
function browserUsage(){
  try{const rows=new Map();for(const id of readdirSync('/proc').filter(s=>/^\d+$/.test(s))){try{const raw=readFileSync(`/proc/${id}/stat`,'utf8');const fields=raw.slice(raw.lastIndexOf(')')+2).split(' ');rows.set(Number(id),{parent:Number(fields[1]),ticks:Number(fields[11])+Number(fields[12]),rss:Number(fields[21])*4096});}catch{}}
    const owned=new Set([server.process().pid]);let changed=true;while(changed){changed=false;for(const [id,r]of rows)if(owned.has(r.parent)&&!owned.has(id)){owned.add(id);changed=true;}}
    const selected=[...owned].map(id=>rows.get(id)).filter(Boolean);return {processes:selected.length,rss_bytes_sum:selected.reduce((s,r)=>s+r.rss,0),cpu_ticks:selected.reduce((s,r)=>s+r.ticks,0),clock_ticks_per_second:Number(execFileSync('getconf',['CLK_TCK'],{encoding:'utf8'}).trim()),rss_note:'sum includes shared pages'};
  }catch{return {unavailable:true};}
}
async function sample(){const observedAt=Date.now(),observedMono=performance.now();const activeGame=clients.filter(c=>c.connected&&c.running&&observedMono-(c.lastSnapshotAt||0)<2000).length;let activeLobby=0;for(const page of lobbies){try{if(await page.locator('[data-phx-main]').evaluate(e=>e.classList.contains('phx-connected')))activeLobby++;}catch{}}report.observations.push({at:new Date(observedAt).toISOString(),elapsed_ms:Math.round(observedMono-measuredStart),observation_duration_ms:performance.now()-observedMono,game_fresh:activeGame,lobby_connected:activeLobby,node_rss_bytes:process.memoryUsage().rss,browser:browserUsage()});if(report.observations.length>100)fixedError('sample_bound');}

try{
  await verifyNativeHeaders();
  phase='browser_launch';
  server=await chromium.launchServer({headless:true});browser=await chromium.connect(server.wsEndpoint());
  phase='account_logins';
  let previous=0;
  for(const actor of manifest.actors){
    await delay(Math.max(0,1100-(performance.now()-previous)));previous=performance.now();
    const context=await browser.newContext({baseURL:origin,locale:'es-VE',ignoreHTTPSErrors:false});contexts.push(context);
    await post(context,'/users/log-in',{'user[identifier]':actor.email,'user[password]':actor.password});
    const check=await html(context,'/salas');if(!check.includes('room-available'))fixedError('ordinary_login_missing');
    report.setup_counts.logged_in++;
    if(report.setup_counts.logged_in%10===0)console.log(JSON.stringify({phase:'setup_progress',step:phase,completed:report.setup_counts.logged_in,at:new Date().toISOString()}));
  }
  phase='lobby_live_connections';
  for(let index=manifest.profile.competitors;index<manifest.actors.length;index++){
    const page=await contexts[index].newPage();observePage(page);await page.goto('/salas');await connected(page);lobbies.push(page);
    report.setup_counts.lobbies_connected++;
    if(report.setup_counts.lobbies_connected%5===0)console.log(JSON.stringify({phase:'setup_progress',step:phase,completed:report.setup_counts.lobbies_connected,at:new Date().toISOString()}));
  }
  phase='fresh_collector';
  report.metrics_before=(await control('metrics')).metrics;
  if(report.metrics_before.matches.length!==0||report.metrics_before.counters.cohort_overflow!==0)fixedError('fresh_collector_required');
  phase='room_bootstrap';
  const rooms=(await control('open')).rooms;if(!Array.isArray(rooms)||rooms.length!==2)fixedError('two_rooms_required');report.rooms=rooms;
  manifest.rooms=rooms;writeFileSync(process.env.BENCHMARK_MANIFEST,JSON.stringify(manifest),{mode:0o600});
  const seats=manifest.profile.seats,bootstrap=Math.min(2,seats-1),firstPages=[];
  for(let roomIndex=0;roomIndex<2;roomIndex++)for(let n=0;n<bootstrap;n++){
    const page=await joinPage(roomIndex*seats+n,rooms[roomIndex]);if(n===0)firstPages[roomIndex]=page;
  }
  // A genuine post-join PubSub update, not merely 26 open handshakes.
  for(const page of lobbies)for(const room of rooms)await expect(page.locator(`#room-${room}`)).toBeVisible();
  report.lobby_update_verified=lobbies.length;
  await primeRoomAdmissions(rooms,seats,bootstrap,joinHTTP);
  const releaseAt=performance.now();await Promise.all(rooms.map((room,i)=>joinHTTP(i*seats+seats-1,room)));
  report.final_join_barrier_ms=performance.now()-releaseAt;
  if(local)for(let i=0;i<2;i++){const page=await contexts[i*seats+seats-1].newPage();observePage(page);roomPages.push(page);await page.goto(`/salas/${rooms[i]}`);await connected(page);}
  const matches=[];for(const page of firstPages){await expect(page.locator('#open-game')).toBeVisible({timeout:15000});const href=await page.locator('#open-game').getAttribute('href');matches.push(href.split('/').pop());await expect(page.locator('#match-roster-size')).toHaveText(`Participantes fijados: ${seats}`);}
  report.matches=matches;
  phase='native_game_connections';
  await Promise.all(manifest.actors.slice(0,manifest.profile.competitors).map(async(actor,index)=>{
    const context=contexts[index],match=matches[Math.floor(index/seats)];
    const token=csrf(await html(context,`/partidas/${match}`),true);
    const cookies=await context.cookies(origin);const cookie=cookies.map(c=>`${c.name}=${c.value}`).join('; ');
    const url=new URL('/game/websocket',origin);url.protocol=url.protocol==='https:'?'wss:':'ws:';url.searchParams.set('vsn','2.0.0');url.searchParams.set('_csrf_token',token);
    const headers={Cookie:cookie,Origin:origin};
    const client=new GameClient({url:url.href,headers,match,user:actor.id});clients[index]=client;await client.connect();
  }));
  await Promise.all(roomPages.map(page=>page.close()));roomPages.length=0;
  report.bootstrap_room_views_closed=true;
  const clockSent=Date.now(),clockResponse=await getResponse(contexts[0],'/health','health_read'),clockReceived=Date.now();
  if(clockResponse.status()!==200)fixedError('clock_alignment_health_failed');
  const serverDate=Date.parse(clockResponse.headers().date||'');
  report.clock_alignment=Number.isFinite(serverDate)?{server_http_date:new Date(serverDate).toISOString(),driver_midpoint_at:new Date((clockSent+clockReceived)/2).toISOString(),estimated_server_minus_driver_ms:serverDate-(clockSent+clockReceived)/2,uncertainty_ms:(clockReceived-clockSent)/2+1000,note:'HTTP Date has one-second precision; cross-host alignment is approximate.'}:{unavailable:true};
  measuredStart=performance.now();report.measured_started_at=new Date().toISOString();baselineTime=measuredStart;baselineCPU=process.cpuUsage();loop.reset();
  phase='measured_workload';
  console.log(JSON.stringify({phase:'measurement_started',run_id:manifest.run_id,at:report.measured_started_at}));
  report.driver_browser_baseline=browserUsage();
  inputTimer=setInterval(()=>{for(const c of clients){seed=(Math.imul(seed,1664525)+1013904223)>>>0;c.offer(['left','right','stop'][seed%3]);}},200);
  let sampling=false;sampleTimer=setInterval(()=>{if(!sampling){sampling=true;sample().catch(()=>errors.page++).finally(()=>sampling=false);}},2000);
  await sample();
  // Funded extra actor exercises ordinary rejected admission; it stays a lobby.
  const capIndex=manifest.actors.length-2;await joinHTTP(capIndex,rooms[0]);
  const capHTML=await html(contexts[capIndex],'/saldo');if(!/<dd\b[^>]*id="available-balance"[^>]*>\s*100 chapitas\s*<\/dd>/.test(capHTML))fixedError('admission_boundary_balance');
  const mixIndex=manifest.actors.length-1,mixed=manifest.mixed;
  const mixedPost=async()=>{
    await post(contexts[mixIndex],'/saldo/recargas',{'recharge[operation_id]':mixed.credit,'recharge[amount]':'2,34'});
    await post(contexts[mixIndex],'/saldo/retiros',{'withdrawal[operation_id]':mixed.debit,'withdrawal[amount]':'1,00'});
  };
  await mixedPost();report.mixed_pending_verified=/pendiente/i.test(await html(contexts[mixIndex],'/saldo'));if(!report.mixed_pending_verified)fixedError('mixed_pending_missing');
  const churnAt=local?1500:15000;await delay(Math.max(0,churnAt-(performance.now()-measuredStart)));
  report.churn_started_ms=performance.now()-measuredStart;
  await Promise.all([clients[0].reconnect(),clients[seats].reconnect(),...lobbies.slice(0,local?1:2).map(async p=>{await p.reload();await connected(p);for(const room of rooms)await expect(p.locator(`#room-${room}`)).toBeVisible();})]);
  report.churn_completed_ms=performance.now()-measuredStart;
  await control('complete_mixed');await mixedPost();
  const deadline=measuredStart+manifest.profile.duration_ms+20000;
  while(clients.some(c=>!c.terminal)&&performance.now()<deadline)await delay(200);
  if(clients.some(c=>!['pending_settlement','settled'].includes(c.terminal)))fixedError('terminal_not_observed');
  report.active_workload_ms=performance.now()-measuredStart;
  report.measured_finished_at=new Date().toISOString();
  console.log(JSON.stringify({phase:'measurement_finished',run_id:manifest.run_id,at:report.measured_finished_at}));
  clearInterval(inputTimer);inputTimer=null;clearInterval(sampleTimer);sampleTimer=null;await sample();
  report.driver_cpu_us=process.cpuUsage(baselineCPU);report.driver_elapsed_ms=performance.now()-baselineTime;report.driver_browser_final=browserUsage();
  report.driver_event_loop_delay_ms={mean:loop.mean/1e6,max:loop.max/1e6,p95:loop.percentile(95)/1e6,p99:loop.percentile(99)/1e6};
  phase='financial_readback';
  const settledResults=[];
  for(let i=0;i<clients.length;i++){
    const match=matches[Math.floor(i/seats)],context=contexts[i];
    let result;for(let n=0;n<40;n++){result=await html(context,`/partidas/${match}/resultado`);if(/data-status="settled"/.test(result))break;await delay(250);}
    if(!/data-status="settled"/.test(result))fixedError('owner_result_missing');
    settledResults.push(result);
  }
  // The private reader checks scores, saved version, ledger conservation and
  // once-only identities independently before supplying exact owner amounts.
  const checked=await control('invariants');
  const payoutVersions=[...new Set(checked.contracts.map(c=>c.payout_version))];
  if(payoutVersions.length!==1)fixedError('mixed_payout_versions');
  report.payout_version=payoutVersions[0];
  for(let i=0;i<clients.length;i++){
    const own=checked.players.find(p=>p.user_id===manifest.actors[i].id);
    if(!own||own.match_id!==matches[Math.floor(i/seats)])fixedError('owner_result_missing');
    const result=settledResults[i];
    if(!amountMatches(result,'match-entry',1000)||!amountMatches(result,'match-prize',own.prize_minor)||!amountMatches(result,'match-net',own.net_minor))fixedError('owner_result_missing');
    const wallet=await html(contexts[i],'/saldo');
    if(!amountMatches(wallet,'available-balance',own.available_minor)||!amountMatches(wallet,'reserved-balance',0))fixedError('owner_wallet_missing');
  }
  // Replay the ORIGINAL accepted identity through HTTP, then verify no new seat
  // or financial effect. No new admission identity or backend winner trigger.
  await post(contexts[0],`/salas/${rooms[0]}/entrar`,{'join[operation_id]':manifest.actors[0].join_id,'join[quote_id]':rooms[0]});
  report.invariants=await control('invariants');report.metrics_after=(await control('metrics')).metrics;report.clients=clients.map((c,index)=>({index,...c.report()}));
  report.financial_readback_finished_at=new Date().toISOString();
  if(report.metrics_after.matches.length!==2||report.metrics_after.matches.some(m=>!Number.isInteger(m.outcome_at_ms))||report.metrics_after.counters.cohort_overflow!==0)fixedError('collector_cohort_missing');
  report.start_skew_ms=Math.abs(report.metrics_after.matches[0].started_at_ms-report.metrics_after.matches[1].started_at_ms);
  report.outcome_skew_ms=Math.abs(report.metrics_after.matches[0].outcome_at_ms-report.metrics_after.matches[1].outcome_at_ms);
  report.full_observed_samples=report.observations.filter(s=>s.game_fresh===expected.competitors&&s.lobby_connected===expected.lobbies).length;
  report.sample_interval_ms=2000;
  if(report.full_observed_samples===0)fixedError('expected_overlap_missing');
  if(errors.page||errors.console||errors.http||clients.some(c=>c.stats.errors||c.stats.timeouts))fixedError('workload_errors');
  report.ok=true;
}catch(error){report.ok=false;report.failure_step=phase;const diagnostic=requestDiagnostic(error);if(diagnostic)report.request_failure=diagnostic;report.failure_class=diagnostic?.failure_class||(/timeout|timed out/i.test(error?.message||'')?'timeout':'unexpected_error');report.failure_code=/^[a-z_]{1,64}$/.test(error?.message||'')?error.message:`${phase}_failed`;}
finally{
  report.clients=clients.map((c,index)=>({index,...c.report()}));
  clearInterval(inputTimer);clearInterval(sampleTimer);loop.disable();await Promise.allSettled(clients.map(c=>c.disconnect()));
  await Promise.allSettled(contexts.map(c=>c.close()));await Promise.allSettled([browser?.close(),server?.close()]);
  report.finished_at=new Date().toISOString();writeFileSync(output,JSON.stringify(report,null,2),{mode:0o600});
  // Terminal-only cleanup refuses active matches, preserving failure evidence.
  try{report.cleanup=await control('cleanup');}catch{report.cleanup={ok:false,error:'terminal_cleanup_deferred'};if(report.ok){report.ok=false;report.failure_code='scoped_cleanup_failed';}}
  writeFileSync(output,JSON.stringify(report,null,2),{mode:0o600});
  console.log(JSON.stringify({ok:report.ok,report:output,failure_code:report.failure_code}));if(!report.ok)process.exitCode=1;
}
