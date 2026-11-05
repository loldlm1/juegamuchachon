import test from 'node:test';
import assert from 'node:assert/strict';
import {fingerprint,csrf,financialSummary} from '../../deployment/acceptance/restore.mjs';
import * as restore from '../../deployment/acceptance/restore.mjs';
test('original migration rows bind wallet user identity while allowing new columns and order',()=>{
  const before=[{user_id:11,available_minor:1234,reserved_minor:0},{user_id:22,available_minor:5000,reserved_minor:0}];
  const after=[{...before[1],new_column:null},{...before[0],new_column:null}];
  assert.equal(restore.preservedRows(before,after,'user_id'),true);
  assert.equal(restore.preservedRows(before,after,'id'),false);
  assert.equal(restore.preservedRows(before,[{...after[0],available_minor:5001},after[1]],'user_id'),false);
  assert.equal(restore.preservedRows(before,[after[0]],'user_id'),false);
  assert.equal(restore.preservedRows(before,[...after,{user_id:33,available_minor:1,reserved_minor:0}],'user_id'),false);
  assert.equal(restore.preservedRows(before,[after[0],after[0]],'user_id'),false);
});
test('original migration rows preserve each account and credential column exactly',()=>{
  const before=[{id:1,encrypted_secret:'retained-ciphertext',last_totp_step:4},{id:2,encrypted_secret:'other-ciphertext',last_totp_step:6}];
  const after=before.map(row=>({...row,new_column:'allowed'})).reverse();
  assert.equal(restore.preservedRows(before,after,'id'),true);
  assert.equal(restore.preservedRows(before,[{...after[0],last_totp_step:7},after[1]],'id'),false);
  assert.equal(restore.preservedRows(before,[{id:2,last_totp_step:6},after[1]],'id'),false);
});
test('restore comparisons ignore JSON key order but preserve financial and MFA differences',()=>{
  assert.equal(fingerprint({b:2,a:{z:1,y:0}}),fingerprint({a:{y:0,z:1},b:2}));
  assert.notEqual(fingerprint({balance:100}),fingerprint({balance:101}));
  assert.notEqual(fingerprint({mfa_version:1}),fingerprint({mfa_version:2}));
});
test('cross-feature proof rejects unbalanced effects, wrong wallet sums and incorrect issuance',()=>{
  const snapshot={operations:[{id:'credit'}],wallets:[{user_id:1,available_minor:100,reserved_minor:0,incoming_capacity_minor:5}],matches:[],ledger:[{operation_id:'credit',account:'user:1:available',delta_minor:100},{operation_id:'credit',account:'system:test_issuance',delta_minor:-100}]};
  assert.equal(financialSummary([snapshot],{issued:100,house:0}).conserved_minor,100);
  assert.throws(()=>financialSummary([{...snapshot,wallets:[{...snapshot.wallets[0],available_minor:101}]}]),/wallet_ledger_mismatch/);
  assert.throws(()=>financialSummary([{...snapshot,ledger:snapshot.ledger.slice(0,1)}]),/unbalanced_operation/);
  assert.throws(()=>financialSummary([snapshot],{issued:105}),/issuance_conservation_mismatch/);
});
test('private HTTP CSRF uses the genuine rendered input or meta token',()=>{
  assert.equal(csrf('<input type="hidden" name="_csrf_token" value="dummy">'),'dummy');
  assert.equal(csrf('<meta name="csrf-token" content="dummy">'),'dummy');
  assert.throws(()=>csrf('<html>missing</html>'),/private_csrf_missing/);
});
test('restored replays bind the original owned funding and pending credit/debit identities',()=>{
  const operation=(id,user_id,kind,amount_minor,status)=>({id,user_id,kind,amount_minor,status});
  const snapshot={operations:[operation('fund',1,'recharge',10000,'completed'),operation('credit',1,'recharge',1234,'pending'),operation('debit',1,'withdrawal',234,'pending'),operation('earlier-credit',1,'recharge',1234,'completed'),operation('foreign',2,'recharge',10000,'completed')]};
  const requests=restore.restoredPaymentRequests(snapshot,1);
  assert.deepEqual(requests.map(r=>r.fields),[{'recharge[operation_id]':'fund','recharge[amount]':'100,00'},{'recharge[operation_id]':'credit','recharge[amount]':'12,34'},{'withdrawal[operation_id]':'debit','withdrawal[amount]':'2,34'}]);
  assert.throws(()=>restore.restoredPaymentRequests({...snapshot,operations:snapshot.operations.slice(1)},1),/restore_payment_identity/);
  assert.throws(()=>restore.restoredPaymentRequests({...snapshot,operations:[...snapshot.operations,operation('second-fund',1,'recharge',10000,'completed')]},1),/restore_payment_identity/);
});
test('restored whole-credit replays preserve exact identities alongside historical fractions',()=>{
  const op=(id,kind,amount_minor,status)=>({id,user_id:1,kind,amount_minor,status});
  const snapshot={operations:[op('fund','recharge',10000,'completed'),op('credit','recharge',1200,'pending'),op('debit','withdrawal',234,'pending')]};
  assert.deepEqual(restore.restoredPaymentRequests(snapshot,1).map(r=>r.fields),[
    {'recharge[operation_id]':'fund','recharge[amount]':'100,00'},
    {'recharge[operation_id]':'credit','recharge[amount]':'12,00'},
    {'withdrawal[operation_id]':'debit','withdrawal[amount]':'2,34'},
  ]);
  assert.throws(()=>restore.restoredPaymentRequests({...snapshot,operations:[...snapshot.operations,op('second-credit','recharge',1234,'pending')]},1),/restore_payment_identity/);
  assert.throws(()=>restore.restoredPaymentRequests({...snapshot,operations:snapshot.operations.map(o=>o.id==='credit'?{...o,amount_minor:1250}:o)},1),/restore_payment_identity/);
});
test('replay proof rejects a balanced transfer even when total issuance remains unchanged',()=>{
  const account=(id)=>({operations:[{id:'credit-'+id}],wallets:[{user_id:id,available_minor:100,reserved_minor:0,incoming_capacity_minor:0}],matches:[],ledger:[{operation_id:'credit-'+id,account:`user:${id}:available`,delta_minor:100},{operation_id:'credit-'+id,account:'system:test_issuance',delta_minor:-100}]});
  const before=[account(1),account(2)],same=structuredClone(before);same[0].sessions=[{id:'new-session'}];
  assert.equal(restore.financialReplayProof(before,same,{issued:200,house:0}).conserved_minor,200);
  const changed=structuredClone(before);changed[0].wallets[0].available_minor=90;changed[1].wallets[0].available_minor=110;
  changed[0].operations.push({id:'transfer'});changed[0].ledger.push({operation_id:'transfer',account:'user:1:available',delta_minor:-10},{operation_id:'transfer',account:'user:2:available',delta_minor:10});
  assert.equal(financialSummary(changed,{issued:200,house:0}).conserved_minor,200);
  assert.throws(()=>restore.financialReplayProof(before,changed,{issued:200,house:0}),/restore_replay_changed_finances/);
});
test('retained sessions identify their exact public username without exposing the private email', async()=>{
  const actor={email:'private@example.test',username:'known_player'},cookies=[[{name:'__Host-jm_staging_session',value:'synthetic-cookie'}]];
  const client=body=>({http:async()=>({response:`HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n${body}`})});
  assert.equal(await restore.verifyPriorSessions(client('<span id="public-username" class="label">known_player</span>'),[actor],cookies),1);
  await assert.rejects(restore.verifyPriorSessions(client('<span id="public-username">wrong_player</span><p>known_player</p>'),[actor],cookies),/restore_prior_session_invalid/);
  await assert.rejects(restore.verifyPriorSessions(client('<p>private@example.test</p>'),[actor],cookies),/restore_prior_session_invalid/);
  await assert.rejects(restore.verifyPriorSessions(client('<span id="public-username">known_player</span>'),[{email:actor.email}],cookies),/restore_prior_session_invalid/);
});
