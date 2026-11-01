import test from 'node:test';
import assert from 'node:assert/strict';
import {fingerprint,csrf,financialSummary} from '../../deployment/acceptance/restore.mjs';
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
