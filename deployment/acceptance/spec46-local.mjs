// Bounded, local-only actual-artifact rehearsal. Never connects to a target DB.
// Every Docker resource is uniquely labelled. Private material stays in memory
// or the mode-0700 run directory; only redacted measurements leave this helper.
import {chromium, expect} from '@playwright/test';
import {execFileSync,spawn} from 'node:child_process';
import {randomUUID, randomBytes} from 'node:crypto';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, chmodSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve, join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {bootstrap, configure, enroll, loginAdmin, totp, waitConnected} from './bootstrap.mjs';
import {fingerprint, preservedRows} from './restore.mjs';
import {captureReady,configureSnakeBaseline,restartSnakeCollector,runSnakeBaseline,clickSnakeDirection} from './snake-workload.mjs';
import {writePrivateDiagnostic} from './private-diagnostic.mjs';
import {runSnakeTraceProof,traceControlCode,parseTraceControlOutput} from './snake-trace-control.mjs';
import {localSnakeRehearsalArguments,assertLocalSnakeSchema,assertCurrentSnakePredecessor,assertLocalSnakeImage,completeLocalRoomHandoff,localSnakePreservationImages,localRoomHandoffRequired} from './spec46-mode.mjs';

if (process.env.SPEC46_LOCAL_REHEARSAL !== '1' || process.env.BASE_URL || process.env.ACCEPTANCE_TARGET_WINDOW) throw new Error('explicit_local_rehearsal_required');
const root=resolve(new URL('../..',import.meta.url).pathname);
const selection=localSnakeRehearsalArguments(process.argv.slice(2));
const sameSchemaForward=selection.roomHandoffForward||selection.gameTransportForward;
const preservationForward=selection.steeringForward||sameSchemaForward;
const historicalSeed=JSON.parse(readFileSync(join(root,'docs/work/spec27/issue-44-compatibility.json'))).artifacts.at(-1);
const oldRevision=selection.predecessorRevision;
// Fractional historical operations are genuinely seeded by the original22
// image. Contact0.1 preparation on7a precedes the actual current-image baseline.
const contactPredecessor=preservationForward?JSON.parse(readFileSync(join(root,'docs/work/spec46/admin-combined-artifact.json'))):historicalSeed;
const preparation=preservationForward?localSnakePreservationImages(selection,{contact:contactPredecessor,steering:sameSchemaForward?JSON.parse(readFileSync(join(root,'docs/work/spec46/stabilization-compatibility.json'))).artifacts.at(-1):undefined,handoff:selection.gameTransportForward?JSON.parse(readFileSync(join(root,'docs/work/spec46/issue-61-room-handoff-compatibility.json'))).artifacts.at(-1):undefined}):null;
const old=preparation?.current??contactPredecessor;
const next=JSON.parse(readFileSync(selection.manifestPath));
assertLocalSnakeSchema(next,selection);
if(preservationForward){assertCurrentSnakePredecessor(contactPredecessor);assertCurrentSnakePredecessor(old,selection);}
const output=resolve(selection.output);
const runId=randomUUID(),task='jm-spec46-'+runId.slice(0,8),label='io.juegamuchachon.rehearsal='+task;
const directory=mkdtempSync(join(tmpdir(),task+'-'));chmodSync(directory,0o700);
const network=task+'-net',gatewayNetwork=task+'-edge',db=task+'-db',app=task+'-app',gateway=task+'-gateway';
const host='juegamuchachon-staging.duckdns.org',origin='https://'+host;
const localEnv=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('DOCKER_')&&!key.startsWith('COMPOSE_')&&key!=='APP_IMAGE'));localEnv.DOCKER_HOST='unix:///var/run/docker.sock';
const names=[],createdNetworks=[],report={kind:selection.gameTransportForward?'local-actual-images-spec63-game-transport-forward':selection.roomHandoffForward?'local-actual-images-spec61-room-handoff-forward':preservationForward?'local-actual-images-spec46-steering-forward':selection.adminForward?'local-actual-images-spec46-admin-forward':'local-actual-images-spec46-forward',run_id:runId,helper_revision:command(['git','-C',root,'rev-parse','HEAD']).trim(),old_revision:oldRevision,target_revision:next.source_revision,external_mail:false,production:false,phases:[],measurements:{}};
let browser,bundle,current,ownedManifest,cohortManifest,cohortRun,agent,agentSession,preserveRecovery=false,incidentPrepared=false,phase='identity',oldSnakeMatch;
const incidentDirectory=join(directory,'incidents'),diagnosticRun=randomBytes(18).toString('base64url');
function command(args,input,timeout=180000){return execFileSync(args[0],args.slice(1),{input,env:localEnv,encoding:'utf8',stdio:['pipe','pipe','pipe'],timeout,maxBuffer:4*1024*1024});}
const docker=(args,input,timeout)=>command(['docker',...args],input,timeout);
function must(value,code){if(!value)throw new Error(code);}
function mark(name){phase=name;report.phases.push({phase:name,at:new Date().toISOString()});console.log(JSON.stringify({phase:name,run_id:runId}));}
const privateFile=(name,value)=>{const p=join(directory,name);writeFileSync(p,value,{mode:0o600});return p;};
function sql(query){return JSON.parse(docker(['exec',db,'psql','-XqAt','-U','postgres','-d','juegamuchachon_staging','-v','ON_ERROR_STOP=1','-c',query]).trim());}
function rows(table){return sql(`SELECT COALESCE(json_agg(t ORDER BY row_to_json(t)::text),'[]'::json) FROM ${table} t`);}
function snapshot(){return Object.fromEntries(['users','users_tokens','admin_credentials','wallets','wallet_operations','ledger_entries','matches','room_participations','mock_transfer_receipts'].map(t=>[t,rows(t)]));}
function accounts(s){return Object.fromEntries(['users','users_tokens','admin_credentials'].map(t=>[t,s[t]]));}
function financial(s){return Object.fromEntries(['wallets','wallet_operations','ledger_entries','matches','room_participations','mock_transfer_receipts'].map(t=>[t,s[t].map(row=>Object.fromEntries(Object.entries(row).filter(([key])=>!['last_attempt_at','updated_at'].includes(key))))]));}
function authority(s,id){return {users:s.users.filter(row=>row.id===id),tokens:s.users_tokens.filter(row=>row.user_id===id),mfa:s.admin_credentials.filter(row=>row.user_id===id)};}
function versions(){return sql("SELECT json_agg(version::text ORDER BY version) FROM schema_migrations");}
function evalRelease(code,{image=current,offline=false,input}={}){
  const prelude=`Logger.configure(level: :error); Application.ensure_loaded(:juegamuchachon); for a <- [:ssl,:ecto_sql,:postgrex,:swoosh,:bcrypt_elixir,:phoenix_pubsub], do: Application.ensure_all_started(a); Application.put_env(:juegamuchachon,Juegamuchachon.Repo,Keyword.put(Application.fetch_env!(:juegamuchachon,Juegamuchachon.Repo),:log,false)); {:ok,_}=Supervisor.start_link([{Phoenix.PubSub,name: Juegamuchachon.PubSub}],strategy: :one_for_one); {:ok,_}=Juegamuchachon.RateLimit.start_link([]); {:ok,result,_}=Ecto.Migrator.with_repo(Juegamuchachon.Repo, fn _ -> ${code} end); IO.puts("LOCAL_PRIVATE:"<>Jason.encode!(result))`;
  const args=offline?['run','--rm','-i',...appOptions(),image.docker_image_id]:['exec','-i',app];
  const raw=docker([...args,'/app/bin/juegamuchachon','eval','Code.eval_string(IO.read(:stdio, :eof))'],prelude);
  const line=raw.split('\n').find(l=>l.startsWith('LOCAL_PRIVATE:'));must(line,'private_result_missing');return JSON.parse(line.slice(14));
}
function operator(command,id=runId){return evalRelease(`{:ok,result}=Juegamuchachon.Benchmarks.Verification.run(:${command},"${id}"); Map.put(result,:ok,true)`);}
function cohortOperator(command,id){
  must(['snake_prepare','snake_open','snake_invariants','snake_cleanup','metrics'].includes(command)&&/^[a-f0-9-]{36}$/.test(id),'fixed_cohort_command');
  // Bounded cryptographic cohort setup in this fresh eval VM; app/game Repo
  // and every other fixed command retain their existing budgets.
  const setup=command==='snake_prepare'?'Application.ensure_loaded(:juegamuchachon); if Process.whereis(Juegamuchachon.Supervisor) || Process.whereis(Juegamuchachon.Repo), do: raise("fresh_prepare_vm_required"); Application.put_env(:juegamuchachon,Juegamuchachon.Repo,Keyword.put(Application.fetch_env!(:juegamuchachon,Juegamuchachon.Repo),:timeout,60_000)); ':'';
  const raw=docker(['exec',app,'/app/bin/juegamuchachon','eval',setup+`Juegamuchachon.Benchmarks.Operator.run(:${command}, "${id}")`]);
  const line=raw.split('\n').find(l=>l.startsWith('BENCHMARK_JSON:'));must(line,'cohort_result');const result=JSON.parse(line.slice(15));must(result.ok,'cohort_command_failed');return result;
}
function appOptions(){return [...(preservationForward?['--mount',`type=bind,src=${incidentDirectory},dst=/var/lib/juegamuchachon/incidents`]:[]),'--label',label,'--network',network,'--read-only','--cap-drop','ALL','--security-opt','no-new-privileges:true','--memory','512m','--cpus','1','--pids-limit','256','--tmpfs','/tmp:rw,noexec,nosuid,size=64m,uid=10002,gid=10002','--env-file',join(directory,'app.env')];}
async function start(image,{existing=false}={}){current=image;if(existing)docker(['start',app]);else docker(['run','-d','--name',app,'--network-alias','app',...appOptions(),image.docker_image_id]);if(!names.includes(app))names.push(app);for(let i=0;i<90;i++){try{const health=JSON.parse(docker(['exec',app,'curl','--fail','--silent','--max-time','2','http://127.0.0.1:4000/health']));if(health.revision===image.source_revision){if(ownedManifest)docker(['exec','-i',app,'sh','-ec',`umask 077; cat > /tmp/jm-verification-${runId}.json`],ownedManifest);if(cohortManifest)docker(['exec','-i',app,'sh','-ec',`umask 077; cat > /tmp/jm-benchmark-${cohortRun}.json`],cohortManifest);return;}}catch{}await delay(1000);}throw new Error('local_app_health');}
function stop({remove=true}={}){
  ownedManifest=docker(['exec',app,'cat',`/tmp/jm-verification-${runId}.json`]);
  must(docker(['inspect','--format','{{index .Config.Labels "io.juegamuchachon.rehearsal"}}',app]).trim()===task,'stop_ownership');
  const code=`import json,sys
from deployment.staging.release import DrainGuard,checked
c=json.load(sys.stdin)
command=['docker','exec','-i',c['db'],'psql','-XqAt','-v','ON_ERROR_STOP=1','-U','juegamuchachon_staging','-d','juegamuchachon_staging']
with DrainGuard(command,c['versions']) as guard:
 checked(['docker','stop','--time','30',c['app']],timeout=60,monitor=guard.ensure_alive)
 guard.ensure_alive()
print(json.dumps({'gate_held_through_stop':True,'versions':len(c['versions'])}))`;
  const stopped=JSON.parse(command(['python3','-c',code],JSON.stringify({db,app,versions:versions()})));
  report.measurements.drain_stops??=[];report.measurements.drain_stops.push(stopped);
  if(remove)docker(['rm',app]);
}
function migrate(image){docker(['run','--rm',...appOptions(),image.docker_image_id,'/app/bin/migrate']);}
function incidentSummary({seed=false,image=next}={}){
  // The sentinel has one writer only, before the new app starts. Live checks
  // use read-only release eval; they never start a second journal or prune.
  const prefix=seed?`{:ok,_}=Juegamuchachon.Diagnostics.Journal.start_link(); :ok=Juegamuchachon.Diagnostics.record(%{game: "snake-primitive", game_release: "0.2.0", mode: "practice", run_id: "${diagnosticRun}"}, "mount"); `:'';
  const method=seed?'export':'read';
  const code=`Application.ensure_loaded(:juegamuchachon); ${prefix}{:ok,events}=Juegamuchachon.Diagnostics.Journal.${method}(run_id: "${diagnosticRun}", limit: 1000, max_bytes: 65536); true=length(events)==1; result=%{count: length(events), sha256: Base.encode16(:crypto.hash(:sha256,Jason.encode!(events)),case: :lower)}; IO.puts("LOCAL_INCIDENT:"<>Jason.encode!(result))`;
  const args=seed?['run','--rm',...appOptions(),image.docker_image_id]:['exec',app];
  const raw=docker([...args,'/app/bin/juegamuchachon','eval',code]);
  const line=raw.split('\n').find(value=>value.startsWith('LOCAL_INCIDENT:'));must(line,'incident_readback_missing');return JSON.parse(line.slice(15));
}
function traceReleaseEval(action,context){
  must(preservationForward&&current.source_revision===next.source_revision&&current.docker_image_id===next.docker_image_id,'trace_control_context');
  const selected=docker(['inspect','--format','{{.Config.Image}} {{index .Config.Labels "io.juegamuchachon.rehearsal"}}',app]).trim().split(/\s+/);
  must(selected[0]===next.docker_image_id&&selected[1]===task,'trace_control_context');
  // Deliberately separate from evalRelease: this VM starts no services. The
  // fixed program checks source/distribution/UID/private permissions and absence
  // of Supervisor, Repo and Journal before and after each typed operation.
  const raw=docker(['exec','--user','10002:10002',app,'/app/bin/juegamuchachon','eval',traceControlCode(action,context)],undefined,5000);
  return parseTraceControlOutput(raw);
}
function identity(m){return Object.fromEntries(['source_revision','docker_image_id','image_config_digest','schema_sha256','archive_sha256','archive_bytes'].map(k=>[k,m[k]]));}
function privateProvision(entry,payload){
  must(['provision_staging_agent','bootstrap_owner'].includes(entry),'fixed_private_provisioner');
  const raw=docker(['exec','-i',app,'/app/bin/juegamuchachon','eval',`Juegamuchachon.Release.${entry}()`],JSON.stringify(payload));
  const prefix=entry==='provision_staging_agent'?'STAGING_AGENT_BOOTSTRAP_JSON:':'OWNER_BOOTSTRAP_JSON:';
  const line=raw.split('\n').find(value=>value.startsWith(prefix));must(line,'private_provision_result');
  const result=JSON.parse(line.slice(prefix.length));must(result.ok===true,'private_provision_failed');return result.status;
}
async function closeSnake(owner){
  await owner.goto('/admin/salas/configuracion?game=snake-primitive');await expect(owner.locator('#future-room-settings')).toBeVisible();
  await owner.locator('#competition-enabled').uncheck();await owner.locator('#practice-enabled').uncheck();await owner.getByRole('button',{name:'Guardar disponibilidad',exact:true}).click();
  await owner.locator('#platform-competition-enabled').uncheck();await owner.locator('#platform-practice-enabled').uncheck();await owner.getByRole('button',{name:'Guardar puerta de la plataforma',exact:true}).click();
}
async function createLocalAgent(ownerId){
  const ownerBefore=fingerprint(authority(snapshot(),ownerId));
  agent={email:'staging-agent@juegamuchachon.invalid',password:randomBytes(24).toString('base64url')};
  privateFile('agent.json',JSON.stringify(agent));
  must(privateProvision('provision_staging_agent',agent)==='created','new_agent_provision');
  const user=rows('users').find(row=>row.email===agent.email);
  must(user&&user.id!==ownerId&&user.username==='staging_agent'&&user.role==='admin'&&user.email_verification_source==='staging_agent'&&user.terms_version===null,'technical_identity_without_invented_terms');
  agent.id=user.id;
  const context=await browser.newContext({baseURL:origin,ignoreHTTPSErrors:true,locale:'es-VE'}),page=await context.newPage();
  try{
    await page.goto('/users/log-in');await waitConnected(page);const form=page.locator('#login_form_password');
    await form.getByLabel('Usuario o correo',{exact:true}).fill(agent.email);await form.getByLabel('Contraseña',{exact:true}).fill(agent.password);
    const [response]=await Promise.all([page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/users/log-in'),form.getByRole('button',{name:'Iniciar sesión',exact:true}).click()]);must(response.status()===302,'normal_agent_password');
    await expect(page).toHaveURL(/\/users\/onboarding$/);await expect(page.locator('#owner_onboarding_form')).toBeVisible();
    await expect(page.getByLabel('Acepto los términos',{exact:true})).not.toBeChecked();await page.getByLabel('Acepto los términos',{exact:true}).check();await page.getByRole('button',{name:'Aceptar términos',exact:true}).click();
    await expect(page).toHaveURL(/\/admin\/mfa\/enroll$/);await page.goto('/admin');await expect(page).toHaveURL(/\/admin\/mfa\/enroll$/);
    Object.assign(agent,await enroll(page));must(agent.secret!==bundle.state.owner.secret,'independent_agent_authenticator');
    writeFileSync(join(directory,'agent.json'),JSON.stringify(agent),{mode:0o600});
  }finally{await context.close();}
  // A new password session has no owner's MFA grant; it must answer this
  // account's ordinary challenge with its own independently enrolled secret.
  agentSession=await loginAdmin({browser,access:{url:origin},admin:agent,localFixture:true});
  await agentSession.page.goto('/admin/usuarios/'+agent.id);await waitConnected(agentSession.page);
  await expect(agentSession.page.locator('#user-verification')).toHaveText('Acceso técnico de staging');
  const beforeRetry=snapshot();
  must(privateProvision('provision_staging_agent',{email:agent.email,password:agent.password})==='unchanged','agent_retry');
  must(privateProvision('bootstrap_owner',{email:bundle.state.owner.email,password:bundle.state.owner.password})==='unchanged','owner_bootstrap_with_multiple_admins');
  const afterRetry=snapshot();
  must(fingerprint(accounts(beforeRetry))===fingerprint(accounts(afterRetry)),'retry_changed_authority');
  must(fingerprint(authority(afterRetry,ownerId))===ownerBefore,'original_owner_changed_by_agent');
  report.measurements.agent={administrators:afterRetry.users.filter(row=>row.role==='admin').length,distinct_identity:true,technical_provenance:'staging_agent',mailbox_claim:false,normal_terms:true,pre_mfa_admin_denied:true,independent_secret:true,fresh_password_totp:true,owner_authority_preserved:true,matching_retry_unchanged:true,configured_owner_bootstrap_unchanged:true};
}
async function cleanupLocalAgent(){
  await agentSession?.context.close();agentSession=null;
  for(const resource of [app,db])must(docker(['inspect','--format','{{index .Config.Labels "io.juegamuchachon.rehearsal"}}',resource]).trim()===task,'local_agent_cleanup_ownership');
  must(Number.isSafeInteger(agent.id)&&agent.id>0,'local_agent_cleanup_identity');
  const result=evalRelease(`import Ecto.Query; true=Application.get_env(:juegamuchachon,:environment)==:staging; true=Juegamuchachon.Admin.StagingAgent.configured_email()=="staging-agent@juegamuchachon.invalid"; {:ok,result}=Juegamuchachon.Repo.transact(fn -> u=Juegamuchachon.Repo.get!(Juegamuchachon.Accounts.User,${agent.id}); true=u.email=="staging-agent@juegamuchachon.invalid" and u.username=="staging_agent" and u.role==:admin and u.email_verification_source=="staging_agent"; for query <- [from(p in Juegamuchachon.Rooms.Participation,where: p.user_id==^u.id),from(w in Juegamuchachon.Wallets.Wallet,where: w.user_id==^u.id),from(o in Juegamuchachon.Wallets.Operation,where: o.user_id==^u.id),from(r in Juegamuchachon.Payments.MockTransfer,where: r.user_id==^u.id)], do: false=Juegamuchachon.Repo.exists?(query); Juegamuchachon.Repo.delete!(u); {:ok,%{removed_local_technical_admin: 1}} end); result`);
  must(result.removed_local_technical_admin===1,'local_agent_cleanup_failed');return result;
}
// APIRequestContext bypasses Chromium's resolver, so every HTTP action must
// stay inside this browser and its explicit loopback origin mapping.
async function browserHTTP(page,path,form){
  const response= form ? page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname===path) : null;
  const followed=await page.evaluate(async ({path,form})=>{
    const result=await fetch(path,form?{method:'POST',credentials:'same-origin',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(form)}:{credentials:'same-origin'});
    return {status:result.status,path:new URL(result.url).pathname,body:await result.text()};
  },{path,form});
  if(response){const initial=await response;return {...followed,status:initial.status(),location:initial.headers().location};}
  return followed;
}
async function fund(page,amount='100'){await page.goto('/saldo');await waitConnected(page);await page.locator('#recharge-amount').fill(amount);const [request]=await Promise.all([page.waitForRequest(r=>r.method()==='POST'&&new URL(r.url()).pathname==='/saldo/recargas'),page.getByRole('button',{name:'Recarga simulada gratuita',exact:true}).click()]);const id=new URLSearchParams(request.postData()||'').get('recharge[operation_id]');must(id,'recharge_identity_missing');await expect.poll(()=>rows('wallet_operations').find(o=>o.id===id)?.status).toBe('completed');if(amount==='100')await expect(page.locator('#available-balance')).toHaveText('100 chapitas');return id;}
async function playFixture(fractional=false){const opened=fractional?evalRelease(`{:ok,r}=Juegamuchachon.Rooms.open_fixture_room(); %{room_id: r.id}`):operator('verify_open');const [one,two]=bundle.pages.slice(1);for(const page of [one,two]){await page.goto('/salas/'+opened.room_id);await waitConnected(page);await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();}await expect(one.locator('#open-game')).toBeVisible();const path=await one.locator('#open-game').getAttribute('href');await one.goto(path);await expect(one.locator('#authoritative-game')).toHaveAttribute('data-status','running');await one.locator('#game-right').click();await expect(one.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');await one.goto(path+'/resultado');await expect(one.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:90000});return path.split('/').at(-1);}
async function playSnake(owner,player,other,{onRunning}={}){
  await configureSnake(owner);
  const opened=evalRelease(`{:ok,r}=Juegamuchachon.Rooms.open_game_room("snake-primitive"); %{room_id: r.id}`);
  for(const [index,page] of [player,other].entries()){
    await page.goto('/salas/'+opened.room_id);await waitConnected(page);
    const verifyHandoff=localRoomHandoffRequired(selection,current.source_revision,next.source_revision,index);
    const joinOperationId=verifyHandoff?await page.locator('#room-join-form input[name="join[operation_id]"]').inputValue():null;
    await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();
    if(verifyHandoff){
      await waitConnected(page);const userId=bundle.state.actors[1].id;
      await completeLocalRoomHandoff(page,async()=>{
        await expect.poll(()=>rows('room_participations').some(participation=>participation.room_id===opened.room_id&&participation.user_id===userId&&participation.ready===true)).toBe(true);
        return {participation:rows('room_participations').find(value=>value.room_id===opened.room_id&&value.user_id===userId),wallet:rows('wallets').find(value=>value.user_id===userId)};
      },{roomId:opened.room_id,userId,joinOperationId,entryMinor:1000});
      report.measurements.room_handoff={ordinary_http_reservation:true,replacement_liveview_connected:true,waiting_ready_connected_once:true,original_join_identity:true,no_early_release:true,entry_hold_minor:1000};
    }
  }
  await expect(player.locator('#open-game')).toBeVisible();const path=await player.locator('#open-game').getAttribute('href');
  await Promise.all([player.goto(path),other.goto(path)]);await expect(player.locator('#authoritative-game')).toHaveAttribute('data-status','running');
  await clickSnakeDirection(player,'#snake-north');await expect(player.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');
  if(onRunning){await onRunning(path.split('/').at(-1));await expect(player.locator('#authoritative-game')).toHaveAttribute('data-status','running');}
  await closeSnake(owner);
  await player.goto(path+'/resultado');await expect(player.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:90000});
  return path;
}
async function configureSnake(owner){await owner.goto('/admin/salas/configuracion?game=snake-primitive');await owner.locator('#room-count').fill('2');await owner.locator('#maximum-players').fill('2');await owner.locator('#future-entry').fill('10');await owner.locator('#future-fee').fill('15');await owner.locator('#future-duration').fill('30');await owner.getByRole('button',{name:'Guardar para nuevas ofertas',exact:true}).click();await owner.locator('#competition-enabled').check();await owner.locator('#practice-enabled').uncheck();await owner.getByRole('button',{name:'Guardar disponibilidad',exact:true}).click();await owner.locator('#platform-competition-enabled').check();await owner.locator('#platform-practice-enabled').uncheck();await owner.getByRole('button',{name:'Guardar puerta de la plataforma',exact:true}).click();}
try {
  must(old.source_revision===oldRevision,'exact_transition_images');
  if(sameSchemaForward){
    // Only the new reviewed descendant may be the target. All historical-image
    // execution below is ordered before its supported schema expansion.
    command(['git','-C',root,'merge-base','--is-ancestor',oldRevision,next.source_revision]);
    for(const manifest of [historicalSeed,contactPredecessor,...(selection.gameTransportForward?[preparation.preparation]:[]),old,next])assertLocalSnakeImage(manifest,JSON.parse(docker(['image','inspect','--format','{{json .}}',manifest.docker_image_id])));
  }
  if(preservationForward){
    must(historicalSeed.source_revision==='59023d521c9e7320362565dcd49b3bac8c5878c5'&&contactPredecessor.schema_sha256==='448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1'&&contactPredecessor.docker_image_id==='sha256:c954eb1b860194b36aa81c00194b1f7e4cedf3b23eef15ccca73d46e231c5ec1','exact_current_predecessor');
    mkdirSync(incidentDirectory,{mode:0o700});
    // Local Docker performs only this owned leaf's required service ownership.
    docker(['run','--rm','--label',label,'--user','0:0','--network','none','--mount',`type=bind,src=${incidentDirectory},dst=/owned-incidents`,old.docker_image_id,'sh','-ec','chown 10002:10002 /owned-incidents; chmod 0700 /owned-incidents']);
    incidentPrepared=true;
  }
  const password=randomBytes(24).toString('hex');
  const dbEnv=privateFile('db.env',`POSTGRES_USER=postgres\nPOSTGRES_PASSWORD=${randomBytes(24).toString('hex')}\nSTAGING_DATABASE_PASSWORD=${password}\n`);
  docker(['network','create','--internal','--label',label,network]);createdNetworks.push(network);
  // Docker does not publish ports for an internal-only endpoint. Only the TLS
  // gateway also joins this owned bridge; the app and DB remain internal-only.
  docker(['network','create','--label',label,gatewayNetwork]);createdNetworks.push(gatewayNetwork);
  docker(['run','-d','--name',db,'--label',label,'--network',network,'--memory','384m','--cpus','0.5','--env-file',dbEnv,'--tmpfs','/var/lib/postgresql:rw,noexec,nosuid,size=256m','--mount',`type=bind,src=${root}/deployment/staging/init-db.sh,dst=/docker-entrypoint-initdb.d/01-init.sh,readonly`,'postgres:18.6-alpine@sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5']);names.push(db);
  for(let i=0;i<60;i++){try{if(sql('SELECT 1')===1)break;}catch{}await delay(1000);}
  const caddy=privateFile('Caddyfile',`{\n admin off\n auto_https disable_redirects\n}\n${host} {\n tls internal\n reverse_proxy app:4000 {\n header_up -Authorization\n header_up X-Real-IP {remote_host}\n }\n}\n`);chmodSync(caddy,0o644);
  docker(['run','-d','--name',gateway,'--label',label,'--network',gatewayNetwork,'--network',network,'--memory','96m','--cpus','0.25','--publish','127.0.0.1::443','--mount',`type=bind,src=${caddy},dst=/etc/caddy/Caddyfile,readonly`,'caddy:2.11.7-alpine@sha256:e70b164da81ef698b3ad19af799ea6086ce6d9e48ed4079eb9fe26f6fbf14ee5']);names.push(gateway);
  const gatewayInfo=JSON.parse(docker(['inspect','--format','{{json .NetworkSettings}}',gateway]));const binding=gatewayInfo.Ports['443/tcp']?.[0];must(binding?.HostIp==='127.0.0.1'&&/^\d+$/.test(binding.HostPort),'gateway_loopback_binding');const proxyIP=gatewayInfo.Networks[network].IPAddress,port=binding.HostPort;
  privateFile('app.env',`APP_ENV=staging\nPHX_HOST=${host}\nPHX_SERVER=true\nMAIL_DELIVERY_MODE=fake\nMAIL_RECIPIENT_ALLOWLIST=\nDATABASE_URL=ecto://juegamuchachon_staging:${password}@${db}/juegamuchachon_staging\nSECRET_KEY_BASE=${randomBytes(64).toString('hex')}\nMFA_ENCRYPTION_KEY=${randomBytes(32).toString('base64')}\nPOOL_SIZE=2\nRELEASE_DISTRIBUTION=none\nTRUSTED_PROXY_IP=${proxyIP}\nROOMS_FIXTURE_ENABLED=true\nBENCHMARK_FIXTURES_ENABLED=true\nGAME_RUNTIME_ENABLED=true\nSNAKE_STAGING_ENABLED=true\n`);
  mark(preservationForward?'historical22_fixture_preparation':'old_public_accounts_mfa_and_finance');migrate(historicalSeed);await start(historicalSeed);must(versions().length===22,'old_schema');
  must(docker(['network','inspect','--format','{{.Internal}}',network]).trim()==='true','internal_fixture_network');
  for(const resource of [app,db]){const settings=JSON.parse(docker(['inspect','--format','{{json .NetworkSettings}}',resource]));must(JSON.stringify(Object.keys(settings.Networks))===JSON.stringify([network])&&Object.values(settings.Ports||{}).every(value=>value===null),'private_fixture_endpoint');}
  report.measurements.isolation={app_and_database_internal_only:true,gateway_only_external_bridge:true,published_gateway_host:'127.0.0.1',docker_local_unix_socket:true};
  process.env.ACCEPTANCE_LOCAL_FIXTURE='1';
  browser=await chromium.launch({headless:true,args:[`--host-resolver-rules=MAP ${host} 127.0.0.1:${port}`,'--no-proxy-server']});
  const probeContext=await browser.newContext({ignoreHTTPSErrors:true});const probe=await probeContext.newPage();const probeResponse=await probe.goto(origin+'/health');const address=await probeResponse.serverAddr();must(address?.ipAddress==='127.0.0.1'&&String(address.port)===port&&(await probeResponse.json()).revision===historicalSeed.source_revision,'loopback_fixture_identity');await probeContext.close();

  bundle=await bootstrap({browser,access:{url:origin},runId,operator:async cmd=>operator(cmd),readManifest:async()=>JSON.parse(docker(['exec',app,'cat',`/tmp/jm-verification-${runId}.json`])),statePath:join(directory,'actors.json'),localFixture:true});
  const owner=bundle.pages[0],player=bundle.pages[1],other=bundle.pages[2];
  await configure(owner,{rules:'fixture-rules-short-v1'});
  const credit=await fund(player);await fund(other);
  const oldMatch=await playFixture();
  // Historical offered precision is an isolated predecessor fixture, entered
  // and completed through normal players; no outcome or awards are injected.
  evalRelease(`{:ok,_}=Juegamuchachon.Rooms.configure_fixture(%{"entry_minor"=>1034,"fee_basis_points"=>1525}); %{ok: true}`);
  const fractionalMatch=await playFixture(true);
  const fractional=rows('matches').find(m=>m.id===fractionalMatch);
  must(fractional.financial_receipt.entry_minor===1034&&fractional.financial_receipt.fee_minor===315,'fractional_fixture_terms');
  // This original public predecessor operation remains replayable after new
  // recharge input becomes whole-only; the exact identity is the exception.
  const fractionalCredit=await fund(player,'12,34');
  must(rows('wallet_operations').find(o=>o.id===fractionalCredit)?.amount_minor===1234,'fractional_recharge_amount');
  // Close through the predecessor's ordinary owner/MFA workflow before stopping.
  await configure(owner,{competition:false,practice:false});
  if(preservationForward){
    const seeded=snapshot();stop();
    writeFileSync(join(directory,'app.env'),readFileSync(join(directory,'app.env'),'utf8')+`STAGING_AGENT_ENABLED=true\nSTAGING_AGENT_EMAIL=staging-agent@juegamuchachon.invalid\nOWNER_EMAIL=${bundle.state.owner.email}\nGAME_INCIDENT_DIR=/var/lib/juegamuchachon/incidents\n`,{mode:0o600});
    migrate(contactPredecessor);await start(contactPredecessor);must(fingerprint(versions())===fingerprint(Object.keys(next.schema_migrations).filter(name=>name!=='20261104020000_allow_snake_steering_offers.exs').map(name=>name.slice(0,14)).sort()),'current28_schema');
    const upgraded=snapshot();for(const [table,oldRows] of Object.entries(seeded))must(preservedRows(oldRows,upgraded[table],table==='wallets'?'user_id':'id'),'historical_fixture_preparation_changed');
    mark('actual_current28_owner_agent_and_saved_snake');await createLocalAgent(bundle.state.owner.id);
    oldSnakeMatch=(await playSnake(owner,player,other)).split('/').at(-1);
    const saved=rows('matches').find(m=>m.id===oldSnakeMatch);must(saved.contract.game_release==='0.1.0'&&saved.contract.adapter==='snake-configured-contact-v1','saved_contact_reader_fixture');
    if(sameSchemaForward){
      const contact=snapshot();stop();migrate(preparation.preparation);
      must(fingerprint(versions())===fingerprint(Object.keys(old.schema_migrations).map(name=>name.slice(0,14)).sort()),'current29_schema');
      const prepared=snapshot();for(const [table,oldRows] of Object.entries(contact))must(preservedRows(oldRows,prepared[table],table==='wallets'?'user_id':'id'),'current29_preparation_changed');
      mark(selection.gameTransportForward?'actual_902_fixture_preparation':'actual_current29_preservation_baseline');
      report.measurements.diagnostics={probe:'owned synthetic storage sentinel seeded before actual current29 app; no claimed gameplay incident cause',run_id:diagnosticRun,before_start:incidentSummary({seed:true,image:preparation.preparation}),read_only_live_export:true,byte_budget:65536,seeded_before_predecessor_start:true};
      await start(preparation.preparation);const retained=incidentSummary();must(fingerprint(retained)===fingerprint(report.measurements.diagnostics.before_start),'predecessor_incident_changed');
      if(selection.gameTransportForward){
        const steering=snapshot(),settings=rows('game_room_settings');
        report.measurements.diagnostics.steering_preparation_live=retained;
        stop();migrate(old);
        must(fingerprint(versions())===fingerprint(Object.keys(old.schema_migrations).map(name=>name.slice(0,14)).sort()),'actual_a3_schema');
        must(fingerprint(snapshot())===fingerprint(steering)&&fingerprint(rows('game_room_settings'))===fingerprint(settings),'a3_noop_preparation_changed');
        mark('actual_a3_current29_preservation_baseline');await start(old);
        must(fingerprint(incidentSummary())===fingerprint(retained),'a3_predecessor_incident_changed');
        report.measurements.handoff_preparation={artifact:identity(preparation.preparation),actual_baseline:identity(old),schema_versions:29,all_original_rows_exact:true,game_settings_exact:true};
      }
      report.measurements.diagnostics.predecessor_live=incidentSummary();
      for(const page of [owner,agentSession.page]){await page.goto('/admin');await expect(page.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();}
    }
    report.measurements.historical_fixture_preparation={seed:identity(historicalSeed),upgraded_to:identity(old),actual_current_schema_versions:sameSchemaForward?29:28,fractional_operations_genuine:true,never_executed_seed_after_expansion:true,saved_snake_match:oldSnakeMatch};
    if(sameSchemaForward)report.measurements.historical_fixture_preparation.contact_preparation=identity(contactPredecessor);
    if(sameSchemaForward)report.measurements.historical_fixture_preparation.current_owner_agent_sessions_verified=true;
  }
  const before=snapshot(),beforeRooms=rows('rooms'),beforeSettings=rows('room_settings'),beforeGameSettings=preservationForward?rows('game_room_settings'):null;
  must(before.matches.every(m=>['settled','refunded'].includes(m.status)),'terminal_cutover');
  report.measurements.predecessor={schema_versions:sameSchemaForward?29:preservationForward?28:22,accounts_sha256:fingerprint(accounts(before)),financial_sha256:fingerprint(financial(before)),fixture_match:oldMatch,fractional_match:fractionalMatch,fractional_entry_minor:1034,fractional_fee_minor:315,fractional_recharge_minor:1234};
  mark('new_repo_only_migration');stop();
  if(selection.adminForward)writeFileSync(join(directory,'app.env'),readFileSync(join(directory,'app.env'),'utf8')+`STAGING_AGENT_ENABLED=true\nSTAGING_AGENT_EMAIL=staging-agent@juegamuchachon.invalid\nOWNER_EMAIL=${bundle.state.owner.email}\n`,{mode:0o600});
  migrate(next);
  const migrated=snapshot();
  if(sameSchemaForward)must(fingerprint(migrated)===fingerprint(before),'same_schema_rows_changed');
  for(const [table,oldRows] of Object.entries(before)){
    must(preservedRows(oldRows,migrated[table],table==='wallets'?'user_id':'id'),'original_columns_changed');
  }
  must(preservedRows(beforeRooms,rows('rooms'),'id'),'original_room_changed');
  must(fingerprint(rows('room_settings'))===fingerprint(beforeSettings),'original_global_settings_changed');
  const fixtureSettings=rows('game_room_settings').find(s=>s.game_key==='internal-integration'),originalSettings=beforeSettings.find(s=>s.id===1);
  if(!preservationForward)must(fixtureSettings&&originalSettings&&fixtureSettings.gate_id===1&&fixtureSettings.duration_seconds===10&&['max_active_rooms','practice_enabled','competition_enabled','min_players','max_players','entry_minor','fee_basis_points','fee_version','rules_version','inserted_at','updated_at'].every(key=>fingerprint(fixtureSettings[key])===fingerprint(originalSettings[key])),'game_settings_backfill_changed');
  must(versions().length===selection.versions,'new_schema');
  if(preservationForward){must(fingerprint(versions())===fingerprint(Object.keys(next.schema_migrations).map(name=>name.slice(0,14)).sort()),'exact_new_schema');const omitUpdated=values=>values.map(({updated_at,...row})=>row);const expected=beforeGameSettings.map(row=>row.game_key==='snake-primitive'?{...row,rules_version:'snake-configured-steering-rules-v1'}:row);must(fingerprint(omitUpdated(rows('game_room_settings')))===fingerprint(omitUpdated(expected)),'future_settings_migration_changed');}
  if(sameSchemaForward)must(fingerprint(rows('game_room_settings'))===fingerprint(beforeGameSettings),'same_schema_game_settings_changed');
  report.measurements.migration={versions:selection.versions,schema_sha256:selection.schemaSha256,original_account_and_financial_columns_exact:true,room_columns_exact:true,original_global_settings_columns_exact:true,game_settings_backfilled:!preservationForward,future_settings_only_advanced:selection.steeringForward};
  if(sameSchemaForward)report.measurements.migration.same_schema_all_original_rows_exact=true;
  if(preservationForward){mark('owned_durable_incident_sentinel');if(!sameSchemaForward)report.measurements.diagnostics={probe:'owned synthetic storage sentinel; no claimed gameplay incident cause',run_id:diagnosticRun,before_start:incidentSummary({seed:true}),read_only_live_export:true,byte_budget:65536};}
  mark('new_preserved_auth_mfa_financial_replay');await start(next);
  if(preservationForward)must(fingerprint(incidentSummary())===fingerprint(report.measurements.diagnostics.before_start),'incident_initial_app_start_changed');
  await owner.goto('/admin');await expect(owner.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();
  await player.goto('/partidas/'+oldMatch+'/resultado');await expect(player.locator('#match-result')).toHaveAttribute('data-status','settled');
  await player.goto('/partidas/'+fractionalMatch+'/resultado');await expect(player.locator('#match-entry')).toHaveText('10,34 chapitas');
  await player.goto('/saldo');const csrf=await player.locator('meta[name="csrf-token"]').getAttribute('content');
  const replayBefore=snapshot();
  for(const [id,amount] of [[credit,'100'],[fractionalCredit,'12,34']]){
    const replay=await browserHTTP(player,'/saldo/recargas',{_csrf_token:csrf,'recharge[operation_id]':id,'recharge[amount]':amount});
    must(replay.status===302&&replay.path==='/saldo'&&replay.body.includes('Recarga simulada completada.'),'original_identity_replay_not_accepted');
    must(fingerprint(financial(replayBefore))===fingerprint(financial(snapshot())),'accepted_identity_replay_changed');
  }
  // Existing authenticator enrollment and recovery facts remain byte-identical.
  must(fingerprint(rows('admin_credentials'))===fingerprint(before.admin_credentials),'mfa_state_changed');
  const fresh=await browser.newContext({baseURL:origin,ignoreHTTPSErrors:true});const fp=await fresh.newPage();
  await fp.goto('/users/log-in');await waitConnected(fp);const form=fp.locator('#login_form_password');await form.getByLabel('Usuario o correo',{exact:true}).fill(bundle.state.actors[0].email);await form.getByLabel('Contraseña',{exact:true}).fill(bundle.state.actors[0].password);await form.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await expect(fp.locator('a[href="/users/settings"]')).toBeVisible();await fp.goto('/admin');await expect(fp).toHaveURL(/\/admin\/mfa\/challenge$/);
  const step=rows('admin_credentials')[0].last_totp_step;await delay(Math.max(0,(step+1)*30000-Date.now()+150));await fp.getByLabel('Código de Authenticator',{exact:true}).fill(totp(bundle.state.owner.secret));await fp.getByRole('button',{name:'Verificar código',exact:true}).click();await expect(fp.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();await fresh.close();
  report.measurements.auth_replay={retained_signed_sessions:3,original_password_and_authenticator:true,recovery_ciphertext_preserved:true,original_recharge_identity_replayed_once:true,original_fractional_recharge_identity_replayed_once:true,replay_success_response_verified:true,old_fixture_result_readable:true,fractional_fixture_terms_and_receipt_preserved:true};
  if(selection.adminForward){mark('independent_staging_agent_normal_terms_and_totp');await createLocalAgent(bundle.state.owner.id);}
  if(preservationForward){await player.goto('/partidas/'+oldSnakeMatch+'/resultado');await expect(player.locator('#match-result')).toHaveAttribute('data-status','settled');must(rows('matches').find(m=>m.id===oldSnakeMatch).financial_receipt.game_release==='0.1.0','saved_contact_result_changed');await agentSession.page.goto('/admin');await expect(agentSession.page.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();report.measurements.auth_replay.saved_snake01_result_readable=true;report.measurements.auth_replay.current_agent_session_preserved=true;}
  mark('ordinary_snake_offer_drain_and_completion');
  const played=await runSnakeTraceProof({enabled:preservationForward,revision:current.source_revision,selectedRevision:next.source_revision,evaluate:traceReleaseEval,pause:delay,play:onRunning=>playSnake(owner,player,other,{onRunning})});
  const path=played.path;
  if(played.trace)report.measurements.diagnostics.trace_control=played.trace;
  const snake=snapshot().matches.find(m=>m.id===path.split('/').at(-1));must(snake&&snake.financial_receipt.game_key==='snake-primitive'&&snake.financial_receipt.gross_minor===2000&&snake.financial_receipt.fee_minor===300,'snake_settlement');
  must(sql('SELECT count(*) FROM (SELECT operation_id FROM ledger_entries GROUP BY operation_id HAVING sum(delta_minor)<>0) t')===0,'ledger_balance');
  if(preservationForward)must(snake.contract.adapter==='snake-configured-steering-v1'&&snake.contract.game_release==='0.2.0'&&snake.contract.movement_version==='size-aware-radius-v1'&&snake.contract.camera==='own-follow-520'&&snake.contract.duration_ms===30000,'actual_new_steering_contract');
  report.measurements.snake={match:snake.id,adapter:snake.contract.adapter,duration_ms:snake.contract.duration_ms,game_release:snake.financial_receipt.game_release,gross_minor:2000,fee_minor:300,pool_minor:1700,ordinary_drain:true,real_clock:true,public_input:true};
  mark('same_new_immutable_artifact_restart');const final=snapshot();
  if(preservationForward){stop({remove:false});await start(next,{existing:true});const retained=incidentSummary();must(fingerprint(retained)===fingerprint(report.measurements.diagnostics.before_start),'incident_restart_not_preserved');report.measurements.diagnostics.same_container_restart=retained;}
  stop();await start(next);
  if(preservationForward){const retained=incidentSummary();must(fingerprint(retained)===fingerprint(report.measurements.diagnostics.before_start),'incident_replacement_not_preserved');report.measurements.diagnostics.container_replacement=retained;}
  must(fingerprint(financial(snapshot()))===fingerprint(financial(final)),'restart_duplicate_effect');await owner.goto('/admin');await expect(owner.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();await player.goto(path+'/resultado');await expect(player.locator('#match-result')).toHaveAttribute('data-status','settled');
  report.measurements.restart={same_image:true,financial_sha256:fingerprint(financial(final)),retained_owner_session:true};
  if(selection.adminForward||preservationForward){
    const checkpoint=fingerprint(accounts(snapshot()));
    await agentSession.page.goto('/admin');await expect(agentSession.page.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();
    must(fingerprint(accounts(snapshot()))===checkpoint,'restart_agent_session_changed_authority');
    await agentSession.context.close();agentSession=await loginAdmin({browser,access:{url:origin},admin:agent,localFixture:true});
    report.measurements.restart.retained_agent_session=true;report.measurements.restart.fresh_agent_password_totp=true;
  }
  mark('assembled_private_practice_worker');
  await configureSnakeBaseline(owner);
  const beforePractice=financial(snapshot());
  const workerResponse=player.waitForResponse(r=>new URL(r.url()).pathname==='/practica/serpientes/worker.js');
  await player.goto('/practica/serpientes');await player.locator('#practice-start').click();await expect(player.locator('#snake-practice')).toHaveAttribute('data-status','running');
  const worker=await workerResponse;must(worker.status()===200&&(await worker.body()).length>10000,'packaged_private_practice_worker');
  await expect(player.locator('#practice-state')).toContainText('Masa ganada');await player.locator('#practice-exit').click();await expect(player.locator('#snake-practice')).toHaveAttribute('data-status','disposed');
  must(fingerprint(financial(snapshot()))===fingerprint(beforePractice),'practice_financial_effect');
  report.measurements.practice={packaged_private_worker:true,ordinary_authenticated_download:true,actual_worker_running:true,exit_disposed:true,financial_unchanged:true};
  if(process.env.SPEC46_FULL_BASELINE==='1'){
    mark('prepare_real_twelve_player_baseline');preserveRecovery=true;cohortRun=randomUUID();cohortOperator('snake_prepare',cohortRun);cohortManifest=docker(['exec',app,'cat',`/tmp/jm-benchmark-${cohortRun}.json`]);
    // Provision before the fresh bounded collector VM; preserve genuine sessions.
    await restartSnakeCollector(owner,async()=>{stop();writeFileSync(join(directory,'app.env'),readFileSync(join(directory,'app.env'),'utf8')+`BENCHMARK_ENABLED=true\nBENCHMARK_RUN_ID=${cohortRun}\n`,{mode:0o600});await start(next);});
    cohortOperator('snake_open',cohortRun);cohortManifest=docker(['exec',app,'cat',`/tmp/jm-benchmark-${cohortRun}.json`]);
    const hostOutput=output+'.host.jsonl',baselineOutput=output+'.baseline.json',analysisOutput=output+'.analysis.json';let sampler,sampling;
    const baseline=await runSnakeBaseline({browser,manifest:JSON.parse(cohortManifest),operator:async(c,id)=>cohortOperator(c,id),localFixture:true,expectedPeer:{port,revision:next.source_revision},reportProgress:value=>console.log(JSON.stringify(value)),onPrivateFailure:value=>writePrivateDiagnostic(output+'.failure.json',value),beginCapture:async()=>{
      const started=Date.now();sampler=spawn('python3',['deployment/benchmark/sampler.py','--local-task',task,'--seconds','360','--run-id',cohortRun,'--output',hostOutput],{cwd:root,env:localEnv,stdio:['ignore','ignore','pipe']});sampler.stderr.on('data',()=>{});sampling=new Promise(resolve=>{sampler.on('error',()=>resolve(false));sampler.on('close',code=>resolve(code===0));});
      for(let i=0;i<100;i++){try{if(captureReady(readFileSync(hostOutput,'utf8'),cohortRun,next.source_revision,next.docker_image_id))return {ready:true,remaining_seconds:360-(Date.now()-started)/1000};}catch{}if(sampler.exitCode!==null)break;await delay(100);}throw new Error('local_host_capture_not_ready');
    }});
    writeFileSync(baselineOutput,JSON.stringify(baseline,null,2)+'\n',{mode:0o600});
    if(sampling)must(await sampling,'local_host_capture_failed');
    report.measurements.baseline={ok:baseline.ok,run_id:cohortRun,match_id:baseline.match_id,artifact:identity(next),report:'actual-rehearsal.json.baseline.json',host_capture:'actual-rehearsal.json.host.jsonl',target_acceptance:false};
    if(!baseline.ok){preserveRecovery=true;throw new Error('real_twelve_local_baseline_failed');}
    command(['python3','deployment/benchmark/analyze.py',baselineOutput,hostOutput,analysisOutput]);report.measurements.baseline.analysis=true;
    report.measurements.baseline.cleanup=cohortOperator('snake_cleanup',cohortRun);cohortManifest=null;preserveRecovery=false;
  }
  if(selection.adminForward||preservationForward){
    mark('normal_owned_fixture_cleanup');await closeSnake(owner);
    report.measurements.agent_cleanup=await cleanupLocalAgent();
    report.measurements.fixture_cleanup=operator('verify_cleanup');
    const counts=sql("SELECT json_build_object('users',(SELECT count(*) FROM users),'waiting',(SELECT count(*) FROM rooms WHERE status='waiting'),'nonterminal',(SELECT count(*) FROM matches WHERE status NOT IN ('settled','refunded')),'pending',(SELECT count(*) FROM wallet_operations WHERE status='pending'),'held',(SELECT count(*) FROM wallets WHERE reserved_minor<>0 OR incoming_capacity_minor<>0))");
    must(Object.values(counts).every(value=>value===0),'owned_cleanup_not_empty');report.measurements.final_counts=counts;
  }
  report.ok=true;report.predecessor=identity(old);report.target=identity(next);
}catch(error){report.ok=false;report.failed_phase=phase;report.error=/^[a-z_]+$/.test(error.message||'')?error.message:'local_rehearsal_assertion_failed';report.failure_location=String(error.stack||'').split('\n').filter(line=>line.includes('spec46-local.mjs:')).map(line=>line.match(/spec46-local\.mjs:\d+:\d+/)?.[0]).filter(Boolean);process.exitCode=1;}
finally{
  let cleaned=true;try{await browser?.close();}catch{cleaned=false;}
  if(!preserveRecovery)for(const name of [app,gateway,db]){try{const actual=docker(['inspect','--format','{{index .Config.Labels "io.juegamuchachon.rehearsal"}}',name]).trim();must(actual===task,'cleanup_ownership');docker(['rm','-fv',name]);}catch{try{docker(['inspect',name]);cleaned=false;}catch{}}}
  if(!preserveRecovery)for(const ownedNetwork of createdNetworks.reverse()){try{must(docker(['network','inspect','--format','{{index .Labels "io.juegamuchachon.rehearsal"}}',ownedNetwork]).trim()===task,'cleanup_network');docker(['network','rm',ownedNetwork]);}catch{cleaned=false;}}
  if(preserveRecovery){cleaned=false;report.recovery_retained={task,run_id:cohortRun,private_directory_retained:true,normal_finite_recovery_required:true};}
  report.scoped_cleanup=cleaned;report.ok=report.ok===true&&cleaned;if(!report.ok)process.exitCode=1;writeFileSync(output,JSON.stringify(report,null,2)+'\n',{mode:0o600});if(cleaned){try{if(incidentPrepared)docker(['run','--rm','--label',label,'--user','0:0','--network','none','--mount',`type=bind,src=${incidentDirectory},dst=/owned-incidents`,next.docker_image_id,'sh','-ec','find /owned-incidents -type f -delete; chown '+process.getuid()+':'+process.getgid()+' /owned-incidents']);rmSync(directory,{recursive:true,force:true});}catch{cleaned=false;report.scoped_cleanup=false;report.ok=false;process.exitCode=1;writeFileSync(output,JSON.stringify(report,null,2)+'\n',{mode:0o600});}}
  console.log(JSON.stringify({ok:report.ok,phase,scoped_cleanup:cleaned,receipt:output}));
}
