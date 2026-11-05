import {setTimeout as delay} from 'node:timers/promises';
import {createHash} from 'node:crypto';
import {parseHTTP} from './client.mjs';
import {totp} from './bootstrap.mjs';

function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));return value;}
export const fingerprint=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
export function preservedRows(before,after,primaryKey){
  if(before.length!==after.length||before.some(row=>!Object.hasOwn(row,primaryKey)||row[primaryKey]===null)||new Set(before.map(row=>row[primaryKey])).size!==before.length)return false;
  return before.every(row=>{
    const matches=after.filter(candidate=>candidate[primaryKey]===row[primaryKey]);
    return matches.length===1&&Object.keys(row).every(key=>Object.hasOwn(matches[0],key)&&fingerprint(matches[0][key])===fingerprint(row[key]));
  });
}
export function csrf(body){
  for(const tag of body.match(/<(?:input|meta)\b[^>]*>/g)||[]){
    const attributes=Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
    if(attributes.name==='_csrf_token')return attributes.value;
    if(attributes.name==='csrf-token')return attributes.content;
  }
  throw new Error('private_csrf_missing');
}
function sessionCookie(cookies){return cookies.filter(c=>c.name==='__Host-jm_staging_session').map(c=>`${c.name}=${c.value}`).join('; ');}
async function http(client,path,cookie='',body){const response=await client.http(path,cookie,body);return parseHTTP(response.response,cookie);}
function must(value,code){if(!value)throw new Error(code);}
export function financialSummary(snapshots,{issued,house}={}){
  const rows=snapshots.flatMap(s=>s.ledger),operations=snapshots.flatMap(s=>s.operations),wallets=snapshots.flatMap(s=>s.wallets),matches=snapshots.flatMap(s=>s.matches);
  const sum=account=>rows.filter(e=>e.account===account).reduce((n,e)=>n+e.delta_minor,0);
  must(new Set(operations.map(o=>o.id)).size===operations.length,'duplicate_operation_identity');
  for(const operation of operations)must(rows.filter(e=>e.operation_id===operation.id).reduce((n,e)=>n+e.delta_minor,0)===0,'unbalanced_operation');
  for(const wallet of wallets)must(sum(`user:${wallet.user_id}:available`)===wallet.available_minor&&sum(`user:${wallet.user_id}:reserved`)===wallet.reserved_minor,'wallet_ledger_mismatch');
  for(const match of matches)must(['settled','refunded'].includes(match.status)&&sum(`match:${match.id}:pot`)===0,'nonterminal_or_nonzero_pot');
  const fee=sum('system:test_house_fee'),available=wallets.reduce((n,w)=>n+w.available_minor,0),reserved=wallets.reduce((n,w)=>n+w.reserved_minor,0),incoming=wallets.reduce((n,w)=>n+w.incoming_capacity_minor,0);
  if(house!==undefined)must(fee===house,'house_fee_mismatch');
  if(issued!==undefined)must(available+reserved+fee===issued,'issuance_conservation_mismatch');
  return {available_minor:available,reserved_minor:reserved,incoming_capacity_minor:incoming,house_minor:fee,conserved_minor:available+reserved+fee,operations:operations.length,terminal_matches:matches.length,pot_minor:0};
}
export function restoredPaymentRequests(snapshot,userId){
  // The old drill's 12.34 credit is an existing identity; current drills fund
  // whole chapitas. Replay the exact saved amount and reject ambiguous setup.
  const requests=[['recharge',[10000],'completed'],['recharge',[1200,1234],'pending'],['withdrawal',[234],'pending']];
  return requests.map(([kind,amounts,status])=>{
    const matches=snapshot.operations.filter(o=>o.user_id===userId&&o.kind===kind&&amounts.includes(o.amount_minor)&&o.status===status);
    must(matches.length===1,'restore_payment_identity');
    const amount=matches[0].amount_minor,text=`${Math.floor(amount/100)},${String(amount%100).padStart(2,'0')}`;
    return {path:kind==='recharge'?'/saldo/recargas':'/saldo/retiros',fields:{[`${kind}[operation_id]`]:matches[0].id,[`${kind}[amount]`]:text},flash:kind==='recharge'?'Recarga simulada completada.':'Retiro simulado recibido.'};
  });
}
export function financialReplayProof(before,after,expected){
  const projection=snapshots=>snapshots.map(s=>Object.fromEntries(['wallets','operations','ledger','matches'].map(key=>[key,s[key]])));
  financialSummary(before,expected);
  const summary=financialSummary(after,expected);
  must(summary.reserved_minor===0&&summary.incoming_capacity_minor===0,'restore_replay_held_capacity');
  must(fingerprint(projection(before))===fingerprint(projection(after)),'restore_replay_changed_finances');
  return summary;
}

export async function verifyPriorSessions(client,actors,cookies){
  for(let index=0;index<actors.length;index++){
    const cookie=sessionCookie(cookies[index]);must(Boolean(cookie),'restore_cookie_missing');
    // Ordinary session validity is independent of the settings sudo timer.
    const response=await http(client,'/saldo',cookie);
    const username=response.body.match(/<span\b[^>]*\bid="public-username"[^>]*>([^<]*)<\/span>/)?.[1].trim();
    must(response.status===200&&typeof actors[index].username==='string'&&username===actors[index].username,'restore_prior_session_invalid');
  }
  return actors.length;
}

// The source app/DB are stopped before this function. The clone has no public
// port/network and uses the selected known-good image pinned by T17's resolver.
// All cookies/password/TOTP material stays private; return only measurements.
export async function verifyRestore({client,state,auxiliary,snapshot,auxSnapshot,cookies,ownership,auxOwnership,backup,expected={issued:32469,house:300}}){
  const evidence={kind:'isolated-full-staging-restore',public_tls_browser:false,image_id:client.expected.docker_image_id,image_config_digest:client.expected.image_config_digest};
  let prepared=false,started=false,prepareAttempted=false;
  try{
    prepareAttempted=true;await client.restore('prepare');prepared=true;
    await client.restore('restore');
    const before=(await client.operator('verify_snapshot',state.runId,'clone-offline')).snapshot;
    const auxBefore=(await client.operator('verify_snapshot',auxiliary.runId,'clone-offline')).snapshot;
    must(fingerprint(before)===fingerprint(snapshot)&&fingerprint(auxBefore)===fingerprint(auxSnapshot),'restore_snapshot_mismatch');
    must(before.owner_mfa?.secret_roundtrip===true&&before.owner_mfa.recovery_codes_count===8,'restore_mfa_ciphertext');
    must(before.operations.filter(o=>o.status==='pending').length===2,'restore_pending_payments');
    evidence.preboot_snapshot_sha256=fingerprint(before);evidence.preboot_aux_snapshot_sha256=fingerprint(auxBefore);
    evidence.mfa_secret_roundtrip=true;evidence.pending_preserved=2;evidence.backup=backup;
    await client.restore('start');started=true;
    await client.ownership(state.runId,ownership,'clone');await client.ownership(auxiliary.runId,auxOwnership,'clone');
    const afterBoot=(await client.operator('verify_snapshot',state.runId,'clone')).snapshot;
    must(fingerprint(afterBoot)===fingerprint(snapshot),'restore_boot_mutated_saved_state');
    evidence.boot_preserved_terminal_and_pending_state=true;

    // Use exact pre-backup signed cookies against container-loopback HTTP. This
    // proves persisted raw sessions/signing configuration, not public clone TLS.
    evidence.prior_sessions_valid=await verifyPriorSessions(client,state.actors,cookies);
    // A fresh normal password login must still challenge the restored MFA.
    let response=await http(client,'/users/log-in');
    response=await http(client,'/users/log-in',response.cookie,{'_csrf_token':csrf(response.body),'user[identifier]':state.owner.email,'user[password]':state.owner.password});
    must(response.status===302,'restore_password_login');
    response=await http(client,'/admin',response.cookie);
    must(response.status===302&&response.location==='/admin/mfa/challenge','restore_mfa_bypass');
    response=await http(client,response.location,response.cookie);
    must(response.status===200&&response.body.includes('Verificación de administración'),'restore_mfa_challenge');
    const previous=snapshot.owner_mfa.last_totp_step;
    if(Math.floor(Date.now()/30000)<=previous)await delay((previous+1)*30000-Date.now()+150);
    const time=Date.now();
    response=await http(client,'/admin/mfa/challenge',response.cookie,{'_csrf_token':csrf(response.body),'mfa[code]':totp(state.owner.secret,time)});
    must(response.status===302&&response.location==='/admin','restore_mfa_code_rejected');
    response=await http(client,'/admin',response.cookie);
    must(response.status===200&&response.body.includes('Administración'),'restore_owner_authorization');
    evidence.fresh_password_and_authenticator=true;
    // The restored player's old/current password may have been changed again
    // on source after B. B's exact current password must work in this clone.
    let player=await http(client,'/users/log-in');
    player=await http(client,'/users/log-in',player.cookie,{'_csrf_token':csrf(player.body),'user[identifier]':state.actors[2].email,'user[password]':state.actors[2].password});
    must(player.status===302,'restore_player_password');
    player=await http(client,'/admin',player.cookie);must(player.status===403,'restore_player_admin_denial');
    evidence.player_admin_denied=true;

    response=await http(client,'/admin/salas/configuracion',response.cookie);
    response=await http(client,'/admin/salas/disponibilidad',response.cookie,{'_csrf_token':csrf(response.body),'modes[competition_enabled]':'false','modes[practice_enabled]':'false'});
    must(response.status===302,'clone_modes_not_closed');
    await client.operator('verify_complete',state.runId,'clone');
    let completed;
    for(let attempt=0;attempt<40;attempt++){
      completed=(await client.operator('verify_snapshot',state.runId,'clone')).snapshot;
      if(completed.operations.every(o=>o.status!=='pending'))break;
      await delay(250);
    }
    must(completed.operations.every(o=>o.status!=='pending')&&completed.wallets.every(w=>w.reserved_minor===0&&w.incoming_capacity_minor===0),'clone_pending_reconciliation');
    const byId=new Map(snapshot.operations.map(o=>[o.id,o]));
    for(const operation of completed.operations.filter(o=>o.kind==='match_settlement'||o.kind==='match_refund'))must(byId.has(operation.id),'clone_duplicate_terminal_effect');
    const auxCompleted=(await client.operator('verify_snapshot',auxiliary.runId,'clone')).snapshot;
    evidence.after_normal_reconciliation=financialSummary([completed,auxCompleted],expected);
    must(evidence.after_normal_reconciliation.reserved_minor===0&&evidence.after_normal_reconciliation.incoming_capacity_minor===0,'clone_aggregate_holds');
    let replayCookie=sessionCookie(cookies[1]);
    // Reuse the three original accepted identities from B through the ordinary
    // authenticated forms. Success flash proves acceptance rather than merely
    // treating an error redirect/no-op as an idempotent successful replay.
    const replays=restoredPaymentRequests(snapshot,state.actors[1].id);
    for(const replay of replays){
      let wallet=await http(client,'/saldo',replayCookie);must(wallet.status===200,'clone_replay_wallet');
      const result=await http(client,replay.path,wallet.cookie,{'_csrf_token':csrf(wallet.body),...replay.fields});
      must(result.status===302&&result.location==='/saldo','clone_replay_http');
      wallet=await http(client,result.location,result.cookie);replayCookie=wallet.cookie;
      must(wallet.status===200&&wallet.body.includes(replay.flash),'clone_replay_not_accepted');
    }
    const replayed=(await client.operator('verify_snapshot',state.runId,'clone')).snapshot;
    const auxReplayed=(await client.operator('verify_snapshot',auxiliary.runId,'clone')).snapshot;
    evidence.after_original_http_replays=financialReplayProof([completed,auxCompleted],[replayed,auxReplayed],expected);
    evidence.original_funding_credit_debit_replays=3;evidence.normal_reconciliation_once=true;
    await client.operator('verify_cleanup',auxiliary.runId,'clone');await client.operator('verify_cleanup',state.runId,'clone');
    evidence.scoped_clone_cleanup=true;
    await client.restore('stop');started=false;
    await client.restore('remove');await client.removeCloneStorage();prepared=false;prepareAttempted=false;
    return evidence;
  }finally{
    // On failure stop only this isolated clone. Preserve data/selection for
    // review instead of deleting evidence or starting the source implicitly.
    // prepare can start DB before returning or fail during its health wait.
    // The private bridge still verifies the pinned clone before stopping it.
    if(started||prepareAttempted)try{await client.restore('stop');}catch{}
    if(prepared||prepareAttempted)evidence.cleanup_deferred=true;
  }
}
