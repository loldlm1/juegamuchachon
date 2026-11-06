import test from 'node:test';
import assert from 'node:assert/strict';
import {walletFinancialFacts} from '../../deployment/benchmark/culebreo-wallet-facts.mjs';

const snapshot = () => ({available: '85,00 chapitas', reserved: '0,00 chapitas', incoming: '0,00 · No es saldo disponible.',
  total: '4', complete: 'true', rows: Array.from({length: 4}, (_, i) => ({id: `00000000-0000-4000-8000-00000000000${i}`,
    text: `Movimiento ${i} · 100,00 · Completada`})), read_at: 'first consultation', form_operation_id: 'unsubmitted'});
const facts = (value, options = {}) => walletFinancialFacts(value, {operationIds: snapshot().rows.map(row => row.id), ...options});

test('practice isolation compares all exact financial facts and complete operation rows while consultation time may advance', () => {
  const before = snapshot(), after = snapshot(); after.read_at = 'later consultation'; after.form_operation_id = 'fresh unsubmitted form';
  assert.deepEqual(facts(before), facts(after));
  for (const altered of [{...after, available: '86,00 chapitas'}, {...after, reserved: '1,00 chapitas'},
    {...after, incoming: '1,00 · No es saldo disponible.'},
    {...after, rows: after.rows.map((row, i) => i === 0 ? {...row, text: row.text + ' cambiado'} : row)}])
    assert.notDeepEqual(facts(before), facts(altered));
  for (const invalid of [{...after, complete: 'false'}, {...after, total: '5'}, {...after, incoming: null},
    {...after, rows: after.rows.slice(1)}, {...after, rows: [after.rows[0], ...after.rows.slice(0, 3)]}])
    assert.throws(() => facts(invalid), /confirmed_complete_owned_wallet/);
});

test('original wallet rows require the independently verified exact four-operation cohort despite its historical100 cap', () => {
  const old = {...snapshot(), incoming: null, total: null, complete: null};
  const observed = facts(old, {legacy: true});
  assert.equal(observed.total, 4); assert.equal(observed.incoming, null);
  assert.equal(observed.operations.length, 4);
  assert.throws(() => facts({...old, rows: old.rows.slice(1)}, {legacy: true}), /confirmed_complete_owned_wallet/);
  assert.throws(() => facts({...old, rows: old.rows.concat(old.rows)}, {legacy: true}), /confirmed_complete_owned_wallet/);
});

test('four unchanged foreign or stale UUID rows cannot certify the current actor wallet', () => {
  const expected = snapshot().rows.map(row => row.id), foreign = snapshot();
  foreign.rows = foreign.rows.map(row => ({...row, id: row.id.replace('00000000-', '10000000-')}));
  for (const legacy of [false, true]) {
    assert.throws(() => walletFinancialFacts(foreign, {legacy, operationIds: expected}), /confirmed_complete_owned_wallet/);
    assert.throws(() => walletFinancialFacts(snapshot(), {legacy, operationIds: expected.slice(1)}), /confirmed_complete_owned_wallet/);
  }
});
