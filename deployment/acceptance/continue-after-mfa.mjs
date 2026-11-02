// Continue only the recorded MFA-readiness interruption. No games, funding,
// payment identities or recovery codes are recreated by this operator tool.
import {chromium} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {loginOwner,configure,savePrivate} from './bootstrap.mjs';
import {StagingClient,privateJSON} from './client.mjs';
import {verifyRestore,fingerprint,financialSummary} from './restore.mjs';

if(process.version!=='v24.16.0'||process.env.ACCEPTANCE_TARGET_WINDOW!=='1')throw new Error('pinned_node_and_serialized_window_required');
const c=privateJSON(process.env.ACCEPTANCE_CHECKPOINT),d=c.directory;
const original=privateJSON(d+'/report.json'),primary=privateJSON(d+'/primary.json'),auxiliary=privateJSON(d+'/auxiliary.json'),backup=privateJSON(d+'/backup-private.json');
const mfa=privateJSON(d+'/mfa-normal-probe.json'),contrast=privateJSON(d+'/logout-ready-contrast.json'),manifest=JSON.parse(readFileSync(c.manifest)),access=privateJSON(c.access);
const checkpointOnly=process.env.ACCEPTANCE_CHECKPOINT_ONLY==='1';
const client=new StagingClient({manifest}),output=d+(checkpointOnly?'/checkpoint-validation-report.json':'/continuation-report.json');
// Reserve exclusively before any SSH and outside catch/finally. A refused
// repeat/concurrent attempt cannot replace the receipt for earlier effects.
if(!checkpointOnly)writeFileSync(output,JSON.stringify({schema:'jm-staging-acceptance-continuation-reservation-v1',run_id:c.run_id,reserved_at:new Date().toISOString()}),{flag:'wx',mode:0o600});
const report={schema:'jm-staging-acceptance-continuation-v1',run_id:c.run_id,kind:'same-run-continuation-after-proven-client-readiness-error',source_revision:manifest.source_revision,image_id:manifest.docker_image_id,image_config_digest:manifest.image_config_digest,schema_sha256:manifest.schema_sha256,phase_history:[],checks:{},source_owner_browser_errors:{page:0,console:0},original_execution_remains_failed:true,original_console_error_count:original.errors?.console,started_at:new Date().toISOString(),source_stopped:false};
let browser,auth,phase='checkpoint_validation';
const must=(value,code)=>{if(!value)throw new Error(code);};
const digestFile=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const ids=state=>state.actors.map(a=>a.id).sort((a,b)=>a-b).join(',');
function currentSecretDigest(key){must(/^[A-Z2-7]{32}$/.test(key),'private_current_key_shape');const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',bits=[...key].map(x=>alphabet.indexOf(x).toString(2).padStart(5,'0')).join('');return createHash('sha256').update(Buffer.from(bits.match(/.{8}/g).map(x=>parseInt(x,2)))).digest('hex');}
function mark(name){phase=name;const at=new Date().toISOString();report.phase_history.push({phase:name,at});console.log(JSON.stringify({phase:name,run_id:c.run_id,at}));}
async function snapshot(run,scope='source'){return (await client.operator('verify_snapshot',run,scope)).snapshot;}
try{
  for(const name of ['report.json','backup-private.json','mfa-normal-probe.json','logout-ready-contrast.json'])must(/^[a-f0-9]{64}$/.test(c.expected_file_sha256?.[name]||'')&&digestFile(d+'/'+name)===c.expected_file_sha256[name],'approved_checkpoint_file_changed');
  must(/^[a-f0-9]{64}$/.test(c.expected_backup_sha256||'')&&Number.isSafeInteger(c.expected_backup_bytes)&&c.expected_backup_bytes>0&&original.backup_b.sha256===c.expected_backup_sha256&&original.backup_b.bytes===c.expected_backup_bytes,'approved_backup_metadata_changed');
  must(original.run_id===c.run_id&&primary.runId===c.run_id&&backup.state.runId===c.run_id&&original.aux_run_id===auxiliary.runId&&backup.auxiliary.runId===auxiliary.runId,'checkpoint_scope_mismatch');
  must(primary.actors.length===3&&auxiliary.actors.length===3&&new Set([...primary.actors,...auxiliary.actors].map(a=>a.id)).size===6&&ids(primary)===ids(backup.state)&&ids(auxiliary)===ids(backup.auxiliary),'checkpoint_actor_mismatch');
  must(original.failed_phase==='post_backup_mfa_recovery'&&original.failure_code==='assembled_workflow_failed'&&original.ok===false&&original.errors.page===0&&original.errors.console===1,'unexpected_interruption');
  for(const check of ['normal_registration_terms_confirmation_password_mfa','local_practice_error_reset_no_financial_effect','future_quotes_modes_ready_multitab','normal_settlement_reconnect_once','actual_owned_vm_crash_refund_waiting_release_no_conflict','payment_pending_late_failure_duplicate_once'])must(original.checks[check]===true,'prior_workflow_check_missing');
  for(const [field,key] of [['source_revision','source_revision'],['image_id','docker_image_id'],['image_config_digest','image_config_digest'],['schema_sha256','schema_sha256']])must(original[field]===manifest[key],'checkpoint_artifact_mismatch');
  must(mfa.run_id===c.run_id&&mfa.ok&&mfa.old_recovery_code_denied&&mfa.old_authenticator_denied&&mfa.new_authenticator_accepted&&mfa.requests.some(r=>r.path==='/users/log-out'&&r.method==='GET'&&r.status===404),'normal_mfa_proof_missing');
  must(contrast.run_id===c.run_id&&contrast.ok&&contrast.admin_connected_before_logout&&contrast.email_readonly===false&&contrast.signed_in_nav===0&&contrast.logout_requests.some(r=>r.method==='POST'&&r.status===302),'connected_logout_proof_missing');
  must(backup.cookies.length===3&&backup.cookies.every(jar=>jar.some(cookie=>cookie.name==='__Host-jm_staging_session'&&cookie.value))&&fingerprint(backup.snapshot)===original.backup_b_snapshot_sha256,'original_backup_state_or_cookies_missing');
  const saved=financialSummary([backup.snapshot,backup.auxSnapshot],{issued:31235,house:300});must(saved.reserved_minor===234&&saved.incoming_capacity_minor===1234&&backup.snapshot.operations.filter(o=>o.status==='pending').length===2,'backup_pending_state_mismatch');
  const live=await snapshot(primary.runId),auxLive=await snapshot(auxiliary.runId);
  must(primary.owner.id===primary.actors[0].id&&ids({actors:live.users})===ids(primary)&&ids({actors:auxLive.users})===ids(auxiliary)&&ids({actors:backup.snapshot.users})===ids(backup.state)&&ids({actors:backup.auxSnapshot.users})===ids(backup.auxiliary),'snapshot_actor_binding_mismatch');
  must(live.owner_mfa?.version===3&&backup.snapshot.owner_mfa?.version===1&&live.owner_mfa.activated_at&&!live.owner_mfa.recovery_required&&live.owner_mfa.recovery_codes_count===8&&live.owner_mfa.secret_roundtrip&&live.owner_mfa.secret_digest===currentSecretDigest(primary.owner.secret)&&primary.owner.secret!==backup.state.owner.secret,'current_mfa_checkpoint_mismatch');
  const current=financialSummary([live,auxLive],{issued:32469,house:300});must(current.reserved_minor===0&&current.incoming_capacity_minor===0&&live.matches.length===2&&live.operations.every(o=>o.status!=='pending'),'source_financial_checkpoint_mismatch');
  const retained=await client.backupEvidence();must(retained.sha256===c.expected_backup_sha256&&retained.bytes===c.expected_backup_bytes,'selected_B_archive_changed');
  report.checkpoint={original_report_sha256:digestFile(d+'/report.json'),private_B_state_sha256:digestFile(d+'/backup-private.json'),normal_mfa_proof_sha256:digestFile(d+'/mfa-normal-probe.json'),connected_logout_proof_sha256:digestFile(d+'/logout-ready-contrast.json'),archive_sha256:retained.sha256,archive_bytes:retained.bytes,source_mfa_version:3,backup_mfa_version:1,source_financial:current,backup_financial:saved};
  report.verified_prior_checks=original.checks;report.checks.genuine_mfa_recovery_reenroll_old_material_denied=true;
  if(checkpointOnly){report.ok=true;report.checkpoint_only=true;console.log(JSON.stringify({ok:true,checkpoint_only:true,run_id:c.run_id,source_financial:current,backup_sha256:retained.sha256}));}
  else{
    mark('source_post_recovery_close');savePrivate(output,report);
    browser=await chromium.launch({headless:true});auth=await loginOwner({browser,access,state:primary,onPage:page=>{page.on('pageerror',()=>report.source_owner_browser_errors.page++);page.on('console',message=>{if(message.type()==='error')report.source_owner_browser_errors.console++;});}});await configure(auth.page,{seats:12,rules:'fixture-rules-v1',competition:false,practice:false});must(report.source_owner_browser_errors.page===0&&report.source_owner_browser_errors.console===0,'source_owner_browser_errors');savePrivate(d+'/primary.json',primary);await auth.context.close();auth=null;await browser.close();browser=null;
    const post=await snapshot(primary.runId),auxPost=await snapshot(auxiliary.runId);report.source_post_financial=financialSummary([post,auxPost],{issued:32469,house:300});must(report.source_post_financial.reserved_minor===0&&report.source_post_financial.incoming_capacity_minor===0,'source_post_holds');report.source_post_snapshot_sha256=fingerprint(post);report.source_post_aux_sha256=fingerprint(auxPost);
    await client.release('stop');report.source_stopped=true;mark('failed_backup_preserves_B');let failed=false;try{await client.backup();}catch{failed=true;}must(failed,'stopped_database_backup_unexpected_success');
    const afterFailed=await client.backupEvidence();must(afterFailed.sha256===retained.sha256&&afterFailed.bytes===retained.bytes&&afterFailed.status.result==='failed'&&Date.parse(afterFailed.status.attempt_at)>Date.parse(original.backup_b.status.attempt_at)&&afterFailed.status.last_success.dump_sha256===original.backup_b.status.last_success.dump_sha256,'failed_backup_did_not_preserve_B');report.failed_backup=afterFailed;report.checks.failed_backup_preserved_latest=true;savePrivate(output,report);
    mark('exact_image_restore');report.restore=await verifyRestore({client,state:backup.state,auxiliary:backup.auxiliary,snapshot:backup.snapshot,auxSnapshot:backup.auxSnapshot,cookies:backup.cookies,ownership:primary.ownership,auxOwnership:auxiliary.ownership,backup:original.backup_b});savePrivate(output,report);
    mark('source_isolation_cleanup');await client.release('start');report.source_stopped=false;must(fingerprint(await snapshot(primary.runId))===fingerprint(post)&&fingerprint(await snapshot(auxiliary.runId))===fingerprint(auxPost),'clone_changed_source_database');
    await client.ownership(primary.runId,primary.ownership);await client.ownership(auxiliary.runId,auxiliary.ownership);const auxClean=await client.operator('verify_cleanup',auxiliary.runId),primaryClean=await client.operator('verify_cleanup',primary.runId);must(auxClean.removed_accounts===3&&primaryClean.removed_accounts===3,'exact_six_cleanup_failed');report.removed_accounts=6;report.checks.source_isolation_and_exact_scoped_cleanup=true;
    await client.release('stop');report.source_stopped=true;report.retained_backup='Exact tested B drill point with scoped dummy MFA/session/pending rows; later source cleanup is not in this older snapshot.';report.ok=true;
  }
}catch(error){report.ok=false;report.failed_phase=phase;report.failure_code=/^[a-z_]{1,96}$/.test(error?.message||'')?error.message:'checkpoint_continuation_failed';}
finally{await auth?.context.close();await browser?.close();report.finished_at=new Date().toISOString();savePrivate(output,report);console.log(JSON.stringify({ok:report.ok,checkpoint_only:checkpointOnly,report:output,failed_phase:report.failed_phase,failure_code:report.failure_code}));if(!report.ok)process.exitCode=1;}
