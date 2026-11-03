// Bounded, local-only actual-artifact rehearsal. Never connects to a target DB.
// Every Docker resource is uniquely labelled. Private material stays in memory
// or the mode-0700 run directory; only redacted measurements leave this helper.
import {chromium, expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {randomUUID, randomBytes, createHash} from 'node:crypto';
import {mkdtempSync, writeFileSync, readFileSync, chmodSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {configure, totp, waitConnected} from './bootstrap.mjs';
import {fingerprint, financialSummary} from './restore.mjs';

if (process.env.SPEC27_LOCAL_REHEARSAL !== '1' || process.env.BASE_URL || process.env.ACCEPTANCE_TARGET_WINDOW) throw new Error('explicit_local_rehearsal_required');
const root=resolve(new URL('../..',import.meta.url).pathname), oldRevision='1c2fb9cb1205faafeb9d2952ce34906c2ff7228d';
const old=JSON.parse(readFileSync(join(root,'docs/evidence/issue26-public-owner.json'))).artifact;
const next=JSON.parse(readFileSync(process.argv[2]));
const output=resolve(process.argv[3]);
const runId=randomUUID(),task='jm-spec27-'+runId.slice(0,8),label='io.juegamuchachon.rehearsal='+task;
const directory=mkdtempSync(join(tmpdir(),task+'-'));chmodSync(directory,0o700);
const network=task+'-net',gatewayNetwork=task+'-edge',db=task+'-db',app=task+'-app',gateway=task+'-gateway';
const host='juegamuchachon-staging.duckdns.org',origin='https://'+host;
const localEnv=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('DOCKER_')&&!key.startsWith('COMPOSE_')&&key!=='APP_IMAGE'));localEnv.DOCKER_HOST='unix:///var/run/docker.sock';
const names=[],createdNetworks=[],report={kind:'local-actual-images-spec27-forward',run_id:runId,old_revision:oldRevision,target_revision:next.source_revision,external_mail:false,production:false,phases:[],measurements:{}};
let browser,bundle,current,ownedManifest,phase='identity';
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
function versions(){return sql("SELECT json_agg(version::text ORDER BY version) FROM schema_migrations");}
function evalRelease(code,{image=current,offline=false,input}={}){
  const prelude=`Logger.configure(level: :error); Application.ensure_loaded(:juegamuchachon); for a <- [:ssl,:ecto_sql,:postgrex,:swoosh,:bcrypt_elixir,:phoenix_pubsub], do: Application.ensure_all_started(a); Application.put_env(:juegamuchachon,Juegamuchachon.Repo,Keyword.put(Application.fetch_env!(:juegamuchachon,Juegamuchachon.Repo),:log,false)); {:ok,_}=Supervisor.start_link([{Phoenix.PubSub,name: Juegamuchachon.PubSub}],strategy: :one_for_one); {:ok,_}=Juegamuchachon.RateLimit.start_link([]); {:ok,result,_}=Ecto.Migrator.with_repo(Juegamuchachon.Repo, fn _ -> ${code} end); IO.puts("LOCAL_PRIVATE:"<>Jason.encode!(result))`;
  const args=offline?['run','--rm','-i',...appOptions(),image.docker_image_id]:['exec','-i',app];
  const raw=docker([...args,'/app/bin/juegamuchachon','eval','Code.eval_string(IO.read(:stdio, :eof))'],prelude);
  const line=raw.split('\n').find(l=>l.startsWith('LOCAL_PRIVATE:'));must(line,'private_result_missing');return JSON.parse(line.slice(14));
}
function operator(command,id=runId){return evalRelease(`{:ok,result}=Juegamuchachon.Benchmarks.Verification.run(:${command},"${id}"); Map.put(result,:ok,true)`);}
function appOptions(){return ['--label',label,'--network',network,'--read-only','--cap-drop','ALL','--security-opt','no-new-privileges:true','--memory','512m','--cpus','1','--pids-limit','256','--tmpfs','/tmp:rw,noexec,nosuid,size=64m,uid=10002,gid=10002','--env-file',join(directory,'app.env')];}
async function start(image){current=image;docker(['run','-d','--name',app,'--network-alias','app',...appOptions(),image.docker_image_id]);if(!names.includes(app))names.push(app);for(let i=0;i<90;i++){try{const health=JSON.parse(docker(['exec',app,'curl','--fail','--silent','--max-time','2','http://127.0.0.1:4000/health']));if(health.revision===image.source_revision){if(ownedManifest)docker(['exec','-i',app,'sh','-ec',`umask 077; cat > /tmp/jm-verification-${runId}.json`],ownedManifest);return;}}catch{}await delay(1000);}throw new Error('local_app_health');}
function stop(){ownedManifest=docker(['exec',app,'cat',`/tmp/jm-verification-${runId}.json`]);docker(['stop','--time','30',app]);docker(['rm',app]);}
function migrate(image){docker(['run','--rm',...appOptions(),image.docker_image_id,'/app/bin/migrate']);}
function identity(m){return Object.fromEntries(['source_revision','docker_image_id','image_config_digest','schema_sha256','archive_sha256','archive_bytes'].map(k=>[k,m[k]]));}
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
async function login(page,actor,oldVersion=false){await page.goto('/users/log-in');await waitConnected(page);const form=page.locator('#login_form_password');await form.getByLabel(oldVersion?'Correo electrónico':'Usuario o correo',{exact:true}).fill(actor.email);await form.getByLabel('Contraseña',{exact:true}).fill(actor.password);await form.getByRole('button',{name:oldVersion?'Iniciar sesión y recordar este dispositivo':'Iniciar sesión',exact:true}).click();await expect(page.locator('a[href="/users/settings"]')).toBeVisible();}
async function acceptedPayment(page,kind,button){const [request]=await Promise.all([page.waitForRequest(r=>r.method()==='POST'&&new URL(r.url()).pathname===(kind==='recharge'?'/saldo/recargas':'/saldo/retiros')),page.getByRole('button',{name:button,exact:true}).click()]);const id=new URLSearchParams(request.postData()||'').get(kind+'[operation_id]');must(id,'accepted_payment_identity_missing');return id;}
async function fund(page,amount='100,00'){await page.goto('/saldo');await waitConnected(page);await page.locator('#recharge-amount').fill(amount);const id=await acceptedPayment(page,'recharge','Recarga simulada gratuita');await expect(page.locator('#available-balance')).toHaveText(current.source_revision===oldRevision?'Bs 100,00':'100 chapitas');return id;}
async function play(oldVersion){
  const opened=operator('verify_open');must(opened.ok&&opened.room_id,'owned_room_open');const one=bundle.pages[1],two=bundle.pages[2];
  for(const page of [one,two]){await page.goto('/salas/'+opened.room_id);await waitConnected(page);await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();}
  await expect(one.locator('#open-game')).toBeVisible();const path=await one.locator('#open-game').getAttribute('href');
  await one.goto(path);await expect(one.locator('#authoritative-game')).toHaveAttribute('data-status','running');await one.locator('#game-right').click();await expect(one.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');
  await one.goto(path+'/resultado');await expect(one.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:120000});
  await expect(one.locator('#match-prize')).toHaveText(oldVersion?'Bs 8,50':'17 chapitas');
  return path.split('/').pop();
}
async function credential(actor,purpose){return evalRelease(`u=Juegamuchachon.Accounts.get_user_by_email(${JSON.stringify(actor.email)}); ref=make_ref(); {:ok,_}=Juegamuchachon.Accounts.${purpose}(u,fn token -> Process.put(ref,token); "https://${host}/credential/"<>token end); %{token: Process.delete(ref)}`).token;}
async function verify(page,actor){const token=await credential(actor,'deliver_verification_instructions');await page.goto('/users/verify-email/'+token);await page.locator('#email_verification_form').getByRole('button').click();await expect(page).toHaveURL(/\/users\/verification$/);}
async function completeUsername(page,actor){await page.goto('/users/username');await page.getByLabel('Nombre de usuario',{exact:true}).fill(actor.username);await page.getByRole('button',{name:'Guardar nombre de usuario',exact:true}).click();await expect(page.locator('#public-username')).toHaveText(actor.username);}
try{
  for(const m of [old,next]){const info=JSON.parse(docker(['image','inspect','--format','{{json .}}',m.docker_image_id]));must(info.Id===m.docker_image_id&&info.Config.Labels['org.opencontainers.image.revision']===m.source_revision&&info.Config.Labels['io.juegamuchachon.release-scope']==='staging','artifact_identity');}
  must(old.source_revision===oldRevision&&Object.keys(next.schema_migrations).length===22,'exact_transition_images');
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
  privateFile('app.env',`APP_ENV=staging\nPHX_HOST=${host}\nPHX_SERVER=true\nMAIL_DELIVERY_MODE=fake\nMAIL_RECIPIENT_ALLOWLIST=\nDATABASE_URL=ecto://juegamuchachon_staging:${password}@${db}/juegamuchachon_staging\nSECRET_KEY_BASE=${randomBytes(64).toString('hex')}\nMFA_ENCRYPTION_KEY=${randomBytes(32).toString('base64')}\nPOOL_SIZE=2\nRELEASE_DISTRIBUTION=none\nTRUSTED_PROXY_IP=${proxyIP}\nROOMS_FIXTURE_ENABLED=true\nBENCHMARK_FIXTURES_ENABLED=true\nGAME_RUNTIME_ENABLED=true\n`);
  mark('old_public_accounts_mfa_and_finance');migrate(old);await start(old);must(versions().length===17,'old_schema');
  must(docker(['network','inspect','--format','{{.Internal}}',network]).trim()==='true','internal_fixture_network');
  for(const resource of [app,db]){const settings=JSON.parse(docker(['inspect','--format','{{json .NetworkSettings}}',resource]));must(JSON.stringify(Object.keys(settings.Networks))===JSON.stringify([network])&&Object.values(settings.Ports||{}).every(value=>value===null),'private_fixture_endpoint');}
  report.measurements.isolation={app_and_database_internal_only:true,gateway_only_external_bridge:true,published_gateway_host:'127.0.0.1',docker_local_unix_socket:true};
  process.env.ACCEPTANCE_LOCAL_FIXTURE='1';
  browser=await chromium.launch({headless:true,args:[`--host-resolver-rules=MAP ${host} 127.0.0.1:${port}`,'--no-proxy-server']});
  const probeContext=await browser.newContext({ignoreHTTPSErrors:true});const probe=await probeContext.newPage();const probeResponse=await probe.goto(origin+'/health');const address=await probeResponse.serverAddr();must(address?.ipAddress==='127.0.0.1'&&String(address.port)===port&&(await probeResponse.json()).revision===oldRevision,'loopback_fixture_identity');await probeContext.close();
  const oldSource=command(['git','-C',root,'show',oldRevision+':deployment/acceptance/bootstrap.mjs']).replace("from '@playwright/test'",`from '${pathToFileURL(join(root,'node_modules/@playwright/test/index.mjs')).href}'`);
  const oldHelpers=await import('data:text/javascript;base64,'+Buffer.from(oldSource).toString('base64'));
  bundle=await oldHelpers.bootstrap({browser,access:{url:origin},runId,operator:async cmd=>operator(cmd),readManifest:async()=>JSON.parse(docker(['exec',app,'cat',`/tmp/jm-verification-${runId}.json`])),statePath:join(directory,'actors.json'),localFixture:true});
  bundle.state.actors.forEach((a,i)=>a.username=['old_owner','old_one','old_two'][i]+'_'+runId.slice(0,5));
  mark('old_normal_recovery_and_reenrollment');
  const previousCodes=[...bundle.state.owner.recoveryCodes];
  const op=bundle.pages[0];await op.locator('a[href="/users/log-out"]').click();await login(op,bundle.state.actors[0],true);await op.goto('/admin');
  await op.getByRole('link',{name:'Usar un código de recuperación',exact:true}).click();await op.getByLabel('Código de recuperación',{exact:true}).fill(previousCodes[0]);await op.getByRole('button',{name:'Verificar recuperación',exact:true}).click();await expect(op).toHaveURL(/\/admin\/mfa\/enroll$/);
  const consumedSnapshot=snapshot();must(consumedSnapshot.admin_credentials[0].recovery_code_hashes.length===7&&consumedSnapshot.admin_credentials[0].recovery_required===true,'old_recovery_consumption');
  bundle.state.owner={...bundle.state.owner,...await oldHelpers.enroll(op)};
  report.measurements.old_recovery={consumed_once:true,remaining_before_normal_reenrollment:7,reenrolled_on_predecessor:true};
  mark('old_financial_seed');
  await oldHelpers.configure(bundle.pages[0],{rules:'fixture-rules-v1'});
  const credit=await fund(bundle.pages[1]);await fund(bundle.pages[2]);const oldMatch=await play(true);must(rows('matches').find(match=>match.id===oldMatch)?.contract.payout_version==='fixture-equal-v1','old_payout_version');
  await bundle.pages[1].goto('/saldo');await waitConnected(bundle.pages[1]);await bundle.pages[1].locator('#withdrawal-amount').fill('2,34');const debit=await acceptedPayment(bundle.pages[1],'withdrawal','Solicitar retiro simulado');await expect(bundle.pages[1].locator('#available-balance')).toHaveText('Bs 96,16');await expect(bundle.pages[1].locator('#reserved-balance')).toHaveText('Bs 0,00');
  const pending=operator('verify_receipts');must(pending.ok,'pending_receipts');
  for(const [path,fields] of [['/saldo/recargas',{'recharge[operation_id]':pending.credit,'recharge[amount]':'12,34'}],['/saldo/retiros',{'withdrawal[operation_id]':pending.debit,'withdrawal[amount]':'2,34'}]]){const csrf=await bundle.pages[1].locator('meta[name="csrf-token"]').getAttribute('content');must((await browserHTTP(bundle.pages[1],path,{_csrf_token:csrf,...fields})).status===302,'old_pending_http');}
  await oldHelpers.configure(bundle.pages[0],{competition:false,practice:false});
  // A legacy passwordless account and unused old access credential are created
  // by the predecessor's ordinary registration/mail contexts in this owned DB.
  const legacy={email:`acceptance-one-${randomUUID()}@example.test`,username:'legacy_'+runId.slice(0,8),password:randomBytes(24).toString('base64url')};
  const legacyState=evalRelease(`alias Juegamuchachon.Accounts; {:ok,u}=Accounts.register_user(%{"email"=>${JSON.stringify(legacy.email)},"accept_terms"=>true,"adult_declaration"=>true,"terms_version"=>Accounts.User.terms_version()}); ref=make_ref(); {:ok,_}=Accounts.deliver_login_instructions(u,fn token -> Process.put(ref,token); "https://${host}/users/log-in/"<>token end); %{id: u.id,token: Process.delete(ref)}`);legacy.id=legacyState.id;
  ownedManifest=docker(['exec',app,'cat',`/tmp/jm-verification-${runId}.json`]);stop();const before=snapshot();must(before.wallet_operations.filter(o=>o.status==='pending').length===2,'pending_seed');must(before.matches.every(m=>['settled','refunded'].includes(m.status)),'terminal_cutover');
  report.measurements.old={users:before.users.length,schema_versions:17,financial_sha256:fingerprint(financial(before)),account_sha256:fingerprint(accounts(before)),settled_equal_match:oldMatch,pending_operations:2,public_password_accounts:3,authenticator_enrolled:true};
  const cookies=await Promise.all(bundle.contexts.map(c=>c.cookies(origin)));
  mark('new_repo_only_migration');migrate(next);const migrated=snapshot();
  for(const table of Object.keys(before)){const original=migrated[table].map(row=>Object.fromEntries(Object.keys(before[table][0]||row).map(k=>[k,row[k]])));must(fingerprint(original)===fingerprint(before[table]),'migration_changed_'+table);}
  must(JSON.stringify(versions())===JSON.stringify(Object.keys(next.schema_migrations).sort().map(name=>name.slice(0,14))),'new_schema');must(migrated.users.every(u=>u.username===null&&u.email_verified_at===null&&u.email_verification_source===null),'fabricated_account_completion');must(migrated.matches.every(m=>m.finished_at===null),'fabricated_historic_finish');
  report.measurements.migration={versions:22,original_columns_exact:true,username_and_email_proof_not_fabricated:true,historic_finish_not_fabricated:true,accounts_sha256:fingerprint(accounts(before)),finances_sha256:fingerprint(financial(before))};
  mark('new_public_preserved_sessions_and_completion');await start(next);
  const boot=snapshot();must(fingerprint(financial(boot))===fingerprint(financial(migrated)),'startup_financial_mutation');
  for(let i=0;i<3;i++){
    const page=bundle.pages[i],actor=bundle.state.actors[i];await page.goto('/users/username');must(await page.locator('#username_form').isVisible(),'prior_signed_identity');
    must((await browserHTTP(page,'/saldo')).status===403,'legacy_finance_gate');
    await completeUsername(page,actor);must(rows('users').find(u=>u.username===actor.username)?.id===actor.id,'prior_signed_account_replaced');await verify(page,actor);await page.goto('/users/settings');await waitConnected(page);must((await page.locator('#email_form input[name="user[email]"]').inputValue())===actor.email,'private_account_identity');
  }
  const owner=bundle.pages[0];await owner.goto('/admin');await expect(owner.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();
  const completed=snapshot();must(bundle.state.actors.every(actor=>completed.users.find(user=>user.id===actor.id)?.email_verification_source==='test_protocol'),'synthetic_proof_provenance');for(const row of before.admin_credentials)must(fingerprint(completed.admin_credentials.find(r=>r.id===row.id))===fingerprint(row),'owner_mfa_changed');
  for(const row of before.users){const after=completed.users.find(r=>r.id===row.id);for(const key of ['id','email','hashed_password','role','terms_version','terms_accepted_at','adult_declared_at','confirmed_at'])must(after[key]===row[key],'owner_or_consent_changed');}
  for(const row of before.users_tokens.filter(t=>t.context==='session')){const after=completed.users_tokens.find(t=>t.id===row.id);must(after&&after.token===row.token&&after.mfa_verified_at===row.mfa_verified_at&&after.authenticated_at===row.authenticated_at,'session_authority_changed');}
  // Password login remains ordinary, challenges the existing authenticator,
  // and does not rotate or replace the enrollment.
  const fresh=await browser.newContext({baseURL:origin,ignoreHTTPSErrors:true});const freshPage=await fresh.newPage();await login(freshPage,bundle.state.actors[0]);await freshPage.goto('/admin');await expect(freshPage).toHaveURL(/\/admin\/mfa\/challenge$/);
  const step=completed.admin_credentials[0].last_totp_step;await delay(Math.max(0,(step+1)*30000-Date.now()+150));await freshPage.getByLabel('Código de Authenticator',{exact:true}).fill(totp(bundle.state.owner.secret));await freshPage.getByRole('button',{name:'Verificar código',exact:true}).click();await expect(freshPage.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();await fresh.close();
  const legacyContext=await browser.newContext({baseURL:origin,ignoreHTTPSErrors:true});const lp=await legacyContext.newPage();must((await lp.goto('/users/log-in/'+legacyState.token)).status()===404,'old_magic_access_not_retired');await verify(lp,legacy);await delay(61000);
  const reset=await credential(legacy,'deliver_password_reset_instructions');await lp.goto('/users/reset-password/'+reset);await lp.getByLabel('Nueva contraseña',{exact:true}).fill(legacy.password);await lp.getByLabel('Confirmar nueva contraseña',{exact:true}).fill(legacy.password);await lp.getByRole('button',{name:'Guardar contraseña',exact:true}).click();await expect(lp).toHaveURL(/\/users\/log-in$/);await login(lp,legacy);await completeUsername(lp,legacy);must((await browserHTTP(lp,'/saldo')).status===200&&rows('users').find(u=>u.email===legacy.email)?.id===legacy.id,'legacy_setup_ineligible');await legacyContext.close();
  report.measurements.auth={retained_signed_sessions:3,original_ids_passwords_consent_preserved:true,owner_mfa_ciphertext_version_recovery_preserved:true,original_mfa_deadline_preserved:true,fresh_password_and_original_authenticator:true,legacy_password_setup:true,old_magic_denied:true,proof_source:'test_protocol_only'};
  mark('original_financial_replay_and_versioned_results');operator('verify_complete');for(let i=0;i<40&&snapshot().wallet_operations.some(o=>o.status==='pending');i++)await delay(250);must(!snapshot().wallet_operations.some(o=>o.status==='pending'),'pending_completion');const beforeReplay=snapshot();const player=bundle.pages[1];
  for(const [path,fields] of [['/saldo/recargas',{'recharge[operation_id]':credit,'recharge[amount]':'100,00'}],['/saldo/retiros',{'withdrawal[operation_id]':debit,'withdrawal[amount]':'2,34'}],['/saldo/recargas',{'recharge[operation_id]':pending.credit,'recharge[amount]':'12,34'}],['/saldo/retiros',{'withdrawal[operation_id]':pending.debit,'withdrawal[amount]':'2,34'}]]){await player.goto('/saldo');const csrf=await player.locator('meta[name="csrf-token"]').getAttribute('content');const result=await browserHTTP(player,path,{_csrf_token:csrf,...fields});must(result.status===302&&result.location==='/saldo'&&/Recarga simulada completada|Retiro simulado recibido/.test(result.body),'new_replay_http');}
  const afterReplay=snapshot();must(fingerprint(financial(beforeReplay))===fingerprint(financial(afterReplay)),'replay_finances_changed');
  await player.goto('/partidas/'+oldMatch+'/resultado');await expect(player.locator('#match-prize')).toHaveText('8,50 chapitas');
  await owner.goto('/admin/usuarios/'+bundle.state.actors[1].id);await expect(owner.locator('#admin-user-detail')).toContainText(bundle.state.actors[1].email);
  await owner.goto('/admin/usuarios/'+bundle.state.actors[1].id+'/partidas/'+oldMatch);await expect(owner.locator('#admin-result')).toContainText(oldMatch);

  await configure(owner,{rules:'fixture-rules-v1'});const newMatch=await play(false);await configure(owner,{competition:false,practice:false});
  const final=snapshot();must(fingerprint(final.matches.find(m=>m.id===oldMatch))===fingerprint(migrated.matches.find(m=>m.id===oldMatch)),'old_receipt_changed');must(final.matches.find(m=>m.id===newMatch).contract.payout_version==='fixture-highest-score-v1','new_rules');
  must(sql('SELECT count(*) FROM (SELECT operation_id FROM ledger_entries GROUP BY operation_id HAVING sum(delta_minor)<>0) t')===0,'ledger_balance');
  const conservation=financialSummary([{wallets:final.wallets,operations:final.wallet_operations,ledger:final.ledger_entries,matches:final.matches}],{issued:21000,house:600});must(conservation.reserved_minor===0&&conservation.incoming_capacity_minor===0,'terminal_holds');
  report.measurements.financial={conservation,original_accepted_http_replays:4,replay_sha256:fingerprint(financial(afterReplay)),legacy_equal_receipt_unchanged:true,new_highest_score_match:newMatch,balanced_operations:true,pending_reconciled_once:true};
  mark('actual_new_artifact_restart');stop();await start(next);must(fingerprint(financial(snapshot()))===fingerprint(financial(final)),'restart_duplicate_effect');await owner.goto('/admin');await expect(owner.getByRole('heading',{name:'Resumen',exact:true})).toBeVisible();await player.goto('/partidas/'+newMatch+'/resultado');await expect(player.locator('#match-prize')).toHaveText('17 chapitas');report.measurements.restart={same_artifact:true,financial_sha256:fingerprint(financial(final)),old_session_mfa_authority:true};
  mark('separate_pending_owner_preservation');stop();
  // Destroy only this owned ephemeral DB before recreating an empty predecessor
  // fixture. Never start the predecessor against the migrated primary DB.
  must(docker(['inspect','--format','{{index .Config.Labels "io.juegamuchachon.rehearsal"}}',db]).trim()===task,'pending_fixture_owner');docker(['rm','-fv',db]);
  docker(['run','-d','--name',db,'--label',label,'--network',network,'--memory','384m','--cpus','0.5','--env-file',dbEnv,'--tmpfs','/var/lib/postgresql:rw,noexec,nosuid,size=256m','--mount',`type=bind,src=${root}/deployment/staging/init-db.sh,dst=/docker-entrypoint-initdb.d/01-init.sh,readonly`,'postgres:18.6-alpine@sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5']);
  for(let i=0;i<60;i++){try{if(sql('SELECT 1')===1)break;}catch{}await delay(1000);}
  migrate(old);const pendingPassword=randomBytes(24).toString('base64url');
  evalRelease(`Application.put_env(:juegamuchachon,:owner_email,"pending-local@example.test"); {:ok,:created}=Juegamuchachon.Admin.bootstrap_owner("pending-local@example.test",${JSON.stringify(pendingPassword)}); %{ok: true}`,{image:old,offline:true});
  const pendingBefore=snapshot();must(pendingBefore.users.length===1&&pendingBefore.users[0].role==='admin'&&pendingBefore.users[0].terms_accepted_at===null&&pendingBefore.admin_credentials.length===0,'pending_shape');migrate(next);const pendingAfter=snapshot();
  const pendingOriginal=pendingAfter.users.map(row=>Object.fromEntries(Object.keys(pendingBefore.users[0]).map(k=>[k,row[k]])));must(fingerprint(pendingOriginal)===fingerprint(pendingBefore.users),'pending_owner_changed');
  must(pendingAfter.users[0].username===null&&pendingAfter.users[0].email_verified_at===null&&pendingAfter.admin_credentials.length===0,'pending_owner_fabrication');
  report.measurements.pending_owner={separate_empty_database:true,one_admin:true,original_columns_preserved:true,no_consent_proof_username_or_mfa_fabricated:true};
  report.ok=true;report.predecessor=identity(old);report.target=identity(next);
}catch(error){report.ok=false;report.failed_phase=phase;report.error=/^[a-z_]+$/.test(error.message||'')?error.message:'local_rehearsal_assertion_failed';report.failure_location=String(error.stack||'').split('\n').filter(line=>line.includes('spec27-local.mjs:')).map(line=>line.match(/spec27-local\.mjs:\d+:\d+/)?.[0]).filter(Boolean);process.exitCode=1;}
finally{
  let cleaned=true;try{await browser?.close();}catch{cleaned=false;}
  for(const name of [app,gateway,db]){try{const actual=docker(['inspect','--format','{{index .Config.Labels "io.juegamuchachon.rehearsal"}}',name]).trim();must(actual===task,'cleanup_ownership');docker(['rm','-fv',name]);}catch{try{docker(['inspect',name]);cleaned=false;}catch{}}}
  for(const ownedNetwork of createdNetworks.reverse()){try{must(docker(['network','inspect','--format','{{index .Labels "io.juegamuchachon.rehearsal"}}',ownedNetwork]).trim()===task,'cleanup_network');docker(['network','rm',ownedNetwork]);}catch{cleaned=false;}}
  report.scoped_cleanup=cleaned;report.ok=report.ok===true&&cleaned;if(!report.ok)process.exitCode=1;writeFileSync(output,JSON.stringify(report,null,2)+'\n',{mode:0o600});if(cleaned)rmSync(directory,{recursive:true,force:true});
  console.log(JSON.stringify({ok:report.ok,phase,scoped_cleanup:cleaned,receipt:output}));
}
