import test from 'node:test';
import assert from 'node:assert/strict';
import { lobbyPresentation } from '../../design/identity/rooms-model.mjs';

test('fixed moments distinguish spendable held committed and released entry', () => {
  for (const phase of ['before', 'cancelled', 'released', 'connection-lost']) {
    const state = lobbyPresentation(phase);
    assert.deepEqual(state.balance, { available: 500, reserved: 0, committed: 0 });
    assert.equal(state.rows.length, 0);
  }
  for (const phase of ['waiting', 'countdown']) {
    assert.deepEqual(lobbyPresentation(phase).balance, { available: 400, reserved: 100, committed: 0 });
  }
  assert.deepEqual(lobbyPresentation('started').balance, { available: 400, reserved: 0, committed: 100 });
});

test('Listo changes readiness alone without starting or bypassing the connected minimum', () => {
  for (const phase of ['waiting', 'countdown']) {
    const state = lobbyPresentation(phase, { ready: true });
    assert.equal(state.rows[0].ready, true);
    assert.equal(state.counts.ready, 1);
    assert.equal(state.counts.connected, phase === 'waiting' ? 1 : 2);
    assert.equal(state.balance.reserved, 100);
    assert.equal(state.balance.committed, 0);
  }
  assert.equal(lobbyPresentation('countdown').counts.ready, 0);
});

test('started roster keeps disconnected participant and never presents waiting-seat entitlement', () => {
  const state = lobbyPresentation('started', { ready: true, long: true });
  assert.equal(state.rows.length, 2);
  assert.equal(state.rows[1].connected, false);
  assert.equal(state.rows[0].ready, false);
  assert.match(state.rows[0].name, /ArepitaConQueso/);
  assert.equal(state.counts.connected, 1);
  const lost = lobbyPresentation('connection-lost');
  assert.equal(lost.held, false);
  assert.equal(lost.balance.reserved, 0);
  assert.equal(lost.rows.length, 0);
});

test('unconfirmed reads preserve the fixture amounts but withhold actions and freshness claims', () => {
  for (const read of ['loading', 'partial', 'stale', 'error']) {
    const state = lobbyPresentation('countdown', { read });
    assert.equal(state.confirmed, false);
    assert.deepEqual(state.balance, { available: 400, reserved: 100, committed: 0 });
  }
  assert.equal(lobbyPresentation('waiting').confirmed, true);
});
