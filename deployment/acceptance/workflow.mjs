// Run only in the explicit serialized staging window after T17/T19 handoff.
// Credential-bearing state never goes to stdout, screenshots or traces.
import {chromium,expect} from '@playwright/test';
import {randomUUID,randomBytes} from 'node:crypto';
import {readFileSync,mkdirSync,rmSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {bootstrap,configure,closeActors,enroll,waitConnected,totp,savePrivate,openAdminAfterPassword} from './bootstrap.mjs';
import {StagingClient,privateJSON} from './client.mjs';
import {verifyRestore,fingerprint,financialSummary} from './restore.mjs';

if(process.version!=='v24.16.0'||process.env.ACCEPTANCE_TARGET_WINDOW!=='1')throw new Error('pinned_node_and_serialized_handoff_required');
const access=privateJSON(process.env.ACCEPTANCE_ACCESS||'.env.t16-staging-access.json');
const manifest=JSON.parse(readFileSync(process.env.ACCEPTANCE_MANIFEST,'utf8'));
const client=new StagingClient({manifest});
const runId=process.env.ACCEPTANCE_RUN_ID||randomUUID(),auxId=randomUUID();
if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(runId))throw new Error('invalid_run_identity');
const directory=process.env.ACCEPTANCE_DIRECTORY||`/tmp/jm-acceptance-${runId}`;
mkdirSync(directory,{mode:0o700});
const report={schema:'jm-staging-acceptance-v1',run_id:runId,aux_run_id:auxId,source_revision:manifest.source_revision,image_id:manifest.docker_image_id,image_config_digest:manifest.image_config_digest,schema_sha256:manifest.schema_sha256,archive_sha256:manifest.archive_sha256,kind:'simulation-only-private-fixture',external_mail_delivery:'deferred',production:'inactive',started_at:new Date().toISOString(),checks:{},phase_history:[],errors:{page:0,console:0,expected_auth_rejection:0,expected_network_during_owned_crash:0}};
let browser,primary,auxiliary,phase='bootstrap',crashing=false,expectedRejection=false,sourceStopped=false;
const contextCookies=[];
function observe(page){page.on('pageerror',()=>report.errors.page++);page.on('console',message=>{if(message.type()==='error'){const text=message.text();if(crashing&&(/WebSocket.*(?:closed|failed|error|connection)/i.test(text)||/Failed to load resource.*502/.test(text)))report.errors.expected_network_during_owned_crash++;else if(expectedRejection&&/Failed to load resource.*422/.test(text))report.errors.expected_auth_rejection++;else report.errors.console++;}});}
function setPhase(name){phase=name;const at=new Date().toISOString();report.phase_history.push({phase:name,at});console.log(JSON.stringify({phase:name,run_id:runId,at}));}
function must(value,code){if(!value)throw new Error(code);}
function persist(){savePrivate(directory+'/primary.json',primary.state);savePrivate(directory+'/auxiliary.json',auxiliary.state);}
async function ownership(){await client.ownership(runId,primary.state.ownership);await client.ownership(auxId,auxiliary.state.ownership);persist();}
async function open(bundle){const value=await client.operator('verify_open',bundle.state.runId);bundle.state.ownership.rooms.push(value.room_id);persist();return value.room_id;}
async function fund(page,amount='100,00'){
  await page.goto('/saldo');await waitConnected(page);await page.locator('#recharge-amount').fill(amount);await page.getByRole('button',{name:'Recarga simulada gratuita',exact:true}).click();
}
async function enter(page,room){await page.goto(`/salas/${room}`);await waitConnected(page);await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();await expect(page.locator('#room-ready')).toBeVisible();}
async function receipts(){const pair=await client.operator('verify_receipts',runId);primary.state.ownership.payments.push({credit:pair.credit,debit:pair.debit});persist();return pair;}
async function payment(pair){
  const page=primary.pages[1];await page.goto('/saldo');await waitConnected(page);
  const csrf=await page.locator('meta[name="csrf-token"]').getAttribute('content');
  for(const [path,fields] of [['/saldo/recargas',{'recharge[operation_id]':pair.credit,'recharge[amount]':'12'}],['/saldo/retiros',{'withdrawal[operation_id]':pair.debit,'withdrawal[amount]':'2,34'}]]){
    const response=await page.request.post(path,{form:{_csrf_token:csrf,...fields},maxRedirects:0});must(response.status()===302,'normal_payment_http_failed');
  }
  await page.goto('/saldo');await waitConnected(page);
}
async function snapshot(id=runId){return (await client.operator('verify_snapshot',id)).snapshot;}
async function complete(){await client.operator('verify_complete',runId);for(let i=0;i<40;i++){const s=await snapshot();if(s.operations.every(o=>o.status!=='pending'))return s;await delay(250);}throw new Error('normal_payment_reconciliation_timeout');}
async function sourceRecovery(){
  const page=primary.pages[0],old={...primary.state.owner,recoveryCodes:[...primary.state.owner.recoveryCodes]};
  await page.locator('a[href="/users/log-out"]').click();
  await page.goto('/users/log-in');await waitConnected(page);
  const form=page.locator('#login_form_password');await form.getByLabel('Correo electrónico',{exact:true}).fill(old.email);await form.getByLabel('Contraseña',{exact:true}).fill(old.password);
  await openAdminAfterPassword(page);
  await expect(page.getByRole('heading',{name:'Verificación de administración',exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Usar un código de recuperación',exact:true}).click();await page.getByLabel('Código de recuperación',{exact:true}).fill(old.recoveryCodes[0]);
  await page.getByRole('button',{name:'Verificar recuperación',exact:true}).click();await expect(page).toHaveURL(/\/admin\/mfa\/enroll$/);
  primary.state.owner={...primary.state.owner,...await enroll(page)};persist();
  // Old recovery codes and the previous authenticator must not authorize a new login.
  await page.locator('a[href="/users/log-out"]').click();await page.goto('/users/log-in');await waitConnected(page);
  await page.locator('#login_form_password').getByLabel('Correo electrónico',{exact:true}).fill(old.email);
  await page.locator('#login_form_password').getByLabel('Contraseña',{exact:true}).fill(old.password);
  await openAdminAfterPassword(page);
  await page.getByRole('link',{name:'Usar un código de recuperación',exact:true}).click();await page.getByLabel('Código de recuperación',{exact:true}).fill(old.recoveryCodes[1]);
  expectedRejection=true;
  await page.getByRole('button',{name:'Verificar recuperación',exact:true}).click();await expect(page.locator('#flash-error')).toContainText('inválido');
  await page.goto('/admin');
  const next=primary.state.owner;let step=Math.floor(Date.now()/30000);
  if(step<=next.lastStep){await delay((next.lastStep+1)*30000-Date.now()+150);step=Math.floor(Date.now()/30000);}
  if(totp(old.secret)===totp(next.secret)){await delay((step+1)*30000-Date.now()+150);}
  await page.getByLabel('Código de Authenticator',{exact:true}).fill(totp(old.secret));await page.getByRole('button',{name:'Verificar código',exact:true}).click();
  await expect(page.locator('#flash-error')).toContainText(/inválido|utilizado|caducado/);
  const time=Date.now();await page.getByLabel('Código de Authenticator',{exact:true}).fill(totp(next.secret,time));await page.getByRole('button',{name:'Verificar código',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Administración',exact:true})).toBeVisible();next.lastStep=Math.floor(time/30000);persist();
  expectedRejection=false;
  return old;
}
try{
  setPhase('bootstrap');
  browser=await chromium.launch({headless:true});
  primary=await bootstrap({browser,access,runId,operator:client.operator,readManifest:()=>client.manifest(runId),statePath:directory+'/primary.json',onPage:observe});
  auxiliary=await bootstrap({browser,access,runId:auxId,operator:client.operator,readManifest:()=>client.manifest(auxId),statePath:directory+'/auxiliary.json',promote:false,onPage:observe});
  report.checks.normal_registration_terms_confirmation_password_mfa=true;
  await ownership();await configure(primary.pages[0]);
  await fund(primary.pages[1]);await fund(primary.pages[2]);await fund(auxiliary.pages[1]);
  for(const page of [primary.pages[1],primary.pages[2],auxiliary.pages[1]])await expect(page.locator('#available-balance')).toHaveText('100 chapitas');

  setPhase('practice');
  const practice=auxiliary.pages[1];await practice.goto('/practica/integracion');await practice.locator('#practice-start').click();await expect(practice.locator('#local-practice')).toHaveAttribute('data-status','running');
  await practice.locator('#practice-input').click();await expect(practice.locator('#practice-state')).toContainText('Jugador: 1');await practice.locator('#practice-fail').click();await expect(practice.locator('#local-practice')).toHaveAttribute('data-status','error');
  await practice.locator('#practice-reset').click();await expect(practice.locator('#local-practice')).toHaveAttribute('data-status','completed');await practice.goto('/saldo');await expect(practice.locator('#available-balance')).toHaveText('100 chapitas');report.checks.local_practice_error_reset_no_financial_effect=true;

  setPhase('future_policy_and_readiness');
  const waiting=await open(primary),one=primary.pages[1],two=primary.pages[2],owner=primary.pages[0];await enter(one,waiting);await one.locator('#room-ready').click();await expect(one.locator('#room-ready-status')).toContainText('Listo');await expect(one.locator('#match-started')).toHaveCount(0);
  const tab=await primary.contexts[1].newPage();observe(tab);await tab.goto(`/salas/${waiting}`);await waitConnected(tab);await expect(tab.locator('#room-ready-status')).toContainText('Listo');await tab.close();await expect(one.locator('#room-reserved')).toHaveText('10 chapitas');
  await configure(owner,{seats:4,rules:'fixture-rules-v1'});await expect(one.getByRole('main')).toContainText('mínimo 2, máximo 2');await expect(one.getByRole('main')).toContainText('Duración: 10 segundos');
  await configure(owner,{competition:false,practice:false});await expect(one.locator('#room-reserved')).toHaveText('0 chapitas');
  await configure(owner);report.checks.future_quotes_modes_ready_multitab=true;

  setPhase('normal_settlement');
  await configure(owner,{rules:'fixture-rules-v1'});
  const room=await open(primary);await enter(one,room);await expect(one.locator('#room-ready-status')).toContainText('Sin marcar Listo');await enter(two,room);
  await expect(one.locator('#open-game')).toBeVisible();const gamePath=await one.locator('#open-game').getAttribute('href'),settledId=gamePath.split('/').pop();
  await one.goto(gamePath);await expect(one.locator('#authoritative-game')).toHaveAttribute('data-status','running');await one.locator('#game-right').click();await expect(one.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');
  await one.reload();await expect(one.locator('#authoritative-game')).toHaveAttribute('data-status','running');await expect(one.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');
  // Only player one moves: the new saved rule awards the 2000 - 300 pool to that player.
  await one.goto(gamePath+'/resultado');await expect(one.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:120000});await expect(one.locator('#match-prize')).toHaveText('17 chapitas');await expect(one.locator('#match-net')).toHaveText('7 chapitas');
  const original=(await snapshot()).matches.find(m=>m.id===settledId);report.checks.normal_settlement_reconnect_once=true;

  setPhase('owned_vm_crash');await configure(owner,{rules:'fixture-rules-v1'});
  const interrupted=await open(primary),auxRoom=await open(auxiliary);await enter(auxiliary.pages[1],auxRoom);await enter(one,interrupted);await enter(two,interrupted);
  await expect(one.locator('#open-game')).toBeVisible();const crashPath=await one.locator('#open-game').getAttribute('href'),crashId=crashPath.split('/').pop();await one.goto(crashPath);await expect(one.locator('#authoritative-game')).toHaveAttribute('data-status','running');
  crashing=true;report.crash=await client.crash(runId,crashId,[runId,auxId]);await ownership();
  await one.reload();await expect(one.locator('#authoritative-game')).toHaveAttribute('data-status','refunded',{timeout:30000});await one.goto(crashPath+'/resultado');await expect(one.locator('#match-result')).toHaveAttribute('data-status','refunded');await expect(one.locator('#match-refund')).toHaveText('10 chapitas');await expect(one.locator('#match-net')).toHaveText('0 chapitas');
  await auxiliary.pages[1].goto('/saldo');await expect(auxiliary.pages[1].locator('#available-balance')).toHaveText('100 chapitas');await expect(auxiliary.pages[1].locator('#reserved-balance')).toHaveText('0 chapitas');await delay(500);crashing=false;
  const recovered=await snapshot();must(fingerprint(recovered.matches.find(m=>m.id===settledId))===fingerprint(original),'earlier_settlement_changed_by_crash');must(recovered.matches.find(m=>m.id===crashId).financial_receipt.decision==='refunded','crash_not_refunded');report.checks.actual_owned_vm_crash_refund_waiting_release_no_conflict=true;

  setPhase('normal_pending_late_payments');const first=await receipts();await payment(first);let pending=await snapshot();must(pending.operations.filter(o=>o.status==='pending').length===2,'pending_operations_missing');await complete();await payment(first);await complete();report.checks.payment_pending_late_failure_duplicate_once=true;
  const second=await receipts();await payment(second);
  setPhase('backup_a');report.backup_a_snapshot_sha256=fingerprint(await snapshot());await client.backup();report.backup_a=await client.backupEvidence();
  // Change state between retained snapshots through ordinary account/payment UI.
  await fund(one,'1');await expect(one.locator('#available-balance')).toHaveText('117,66 chapitas');
  primary.state.actors[2].password=randomBytes(24).toString('base64url');await two.goto('/users/settings');await waitConnected(two);await two.getByLabel('Nueva contraseña',{exact:true}).fill(primary.state.actors[2].password);await two.getByLabel('Confirmar nueva contraseña',{exact:true}).fill(primary.state.actors[2].password);await two.locator('#password_form').getByRole('button').click();await expect(two.locator('#flash-info')).toContainText('Contraseña actualizada');persist();
  setPhase('backup_b');const snapshotB=await snapshot(),auxSnapshotB=await snapshot(auxId),stateB=structuredClone(primary.state),auxB=structuredClone(auxiliary.state);for(const context of primary.contexts)contextCookies.push(await context.cookies(access.url));
  savePrivate(directory+'/backup-private.json',{state:stateB,auxiliary:auxB,cookies:contextCookies,snapshot:snapshotB,auxSnapshot:auxSnapshotB});
  report.backup_b_snapshot_sha256=fingerprint(snapshotB);must(report.backup_b_snapshot_sha256!==report.backup_a_snapshot_sha256,'between_backup_state_unchanged');
  report.backup_b_financial=financialSummary([snapshotB,auxSnapshotB],{issued:31300,house:300});must(report.backup_b_financial.reserved_minor===234&&report.backup_b_financial.incoming_capacity_minor===1200,'backup_pending_holds');
  await client.backup();report.backup_b=await client.backupEvidence();must(report.backup_a.sha256!==report.backup_b.sha256,'backup_not_replaced');
  setPhase('post_backup_mfa_recovery');await complete();await sourceRecovery();report.checks.genuine_mfa_recovery_reenroll_old_material_denied=true;
  await configure(owner,{seats:12,rules:'fixture-rules-v1',competition:false,practice:false});const post=await snapshot(),auxPost=await snapshot(auxId);report.post_backup_source_snapshot_sha256=fingerprint(post);
  report.post_backup_financial=financialSummary([post,auxPost],{issued:32500,house:300});must(report.post_backup_financial.reserved_minor===0&&report.post_backup_financial.incoming_capacity_minor===0,'post_reconciliation_holds');
  await closeActors(primary);await closeActors(auxiliary);await client.release('stop');sourceStopped=true;
  let failed=false;try{await client.backup();}catch{failed=true;}must(failed,'stopped_database_backup_unexpected_success');const retained=await client.backupEvidence();must(retained.sha256===report.backup_b.sha256,'failed_backup_replaced_good_archive');report.checks.failed_backup_preserved_latest=true;

  setPhase('exact_image_restore');report.restore=await verifyRestore({client,state:stateB,auxiliary:auxB,snapshot:snapshotB,auxSnapshot:auxSnapshotB,cookies:contextCookies,ownership:primary.state.ownership,auxOwnership:auxiliary.state.ownership,backup:report.backup_b,expected:{issued:32500,house:300}});
  setPhase('source_isolation_cleanup');await client.release('start');sourceStopped=false;
  must(fingerprint(await snapshot())===fingerprint(post)&&fingerprint(await snapshot(auxId))===fingerprint(auxPost),'clone_changed_source_database');
  await ownership();await client.operator('verify_cleanup',auxId);await client.operator('verify_cleanup',runId);report.checks.source_isolation_and_exact_scoped_cleanup=true;
  report.retained_backup='Exact tested B drill point, including scoped fake MFA/session/pending rows; later source cleanup is not in this older snapshot.';
  await client.release('stop');sourceStopped=true;
  must(report.errors.page===0&&report.errors.console===0,'unexpected_browser_error');report.ok=true;
}catch(error){report.ok=false;report.failed_phase=phase;report.failure_code=/^[a-z_]{1,96}$/.test(error?.message||'')?error.message:'assembled_workflow_failed';}
finally{
  if(primary)await closeActors(primary);if(auxiliary)await closeActors(auxiliary);await browser?.close();
  report.finished_at=new Date().toISOString();report.source_stopped=sourceStopped;
  savePrivate(directory+'/report.json',report);
  if(report.ok){for(const file of ['primary.json','auxiliary.json','backup-private.json'])try{rmSync(directory+'/'+file);}catch{}}
  console.log(JSON.stringify({ok:report.ok,report:directory+'/report.json',failed_phase:report.failed_phase,failure_code:report.failure_code}));if(!report.ok)process.exitCode=1;
}
