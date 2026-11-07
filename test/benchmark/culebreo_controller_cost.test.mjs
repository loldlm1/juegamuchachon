import test from 'node:test';
import assert from 'node:assert/strict';
import * as replay from '../../deployment/benchmark/culebreo-replay-policy.mjs';
import {createLatencyAwareResourceGrowthController, createCoilingPeerController} from '../../deployment/benchmark/culebreo-growth.mjs';

function exercise(measurement) {
  const controls = [createLatencyAwareResourceGrowthController({retainedTargetCompetition: true, retainedTargetProgress: true}), createCoilingPeerController()];
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1',
    players: [{user_id: 1, x: 140, y: 0, angle: 0, score: 54, deaths: 0, body: [{x: 140, y: 0}]},
      {user_id: 2, x: -100, y: -100, angle: 0, score: 0, deaths: 0, body: [{x: -100, y: -100}]}],
    food: [{id: 1, x: 300, y: 0, value: 10}]};
  const dispatch = [], intents = [], elapsed = [0, 1000, 2500, 3500, 4500, 14500];
  for (const [index, at] of elapsed.entries()) {
    state.elapsed_ms = at;
    if (index === 1) state.food.push({id: 2, x: 140, y: 100, value: 1});
    for (let role = 0; role < 2; role++) {
      const before = structuredClone(state), intent = controls[role](state, role + 1);
      assert.deepEqual(state, before, 'measurement must not mutate observed state');
      assert.equal(intent.boost, false);
      // Unit-only controlled durations stand for the driver's already measured values.
      const duration = (index + 1) * (role + 1);
      intent.diagnostic.decision_compute_ms = duration;
      measurement?.observe(role === 0 ? 'main' : 'peer', duration);
      intents.push(structuredClone(intent));
      dispatch.push(['requested', role, structuredClone(intent)], ['mouse', role, structuredClone(intent)]);
    }
  }
  return {intents, dispatch, state};
}

test('all completed v6 calls are aggregated by role without changing intent, retirement, state or dispatch order', () => {
  const before = exercise(null), measurements = replay.createControllerDecisionMeasurements?.(), after = exercise(measurements);
  assert.deepEqual(after, before);
  assert.deepEqual(after.intents.filter((_, i) => i % 2 === 0).map(i => i.diagnostic.food_x), [300, 300, 300, 140, 140, 300]);
  assert.equal(after.dispatch.length, 24);
  assert.equal(measurements?.report().roles.main.count, 6);
  assert.equal(measurements.report().roles.peer.count, 6);
  assert.equal(measurements.report().roles.main.sum_ms, 21);
  assert.equal(measurements.report().roles.peer.sum_ms, 42);
  assert.equal(measurements.report().roles.main.max_ms, 6);
  assert.equal(measurements.report().roles.peer.max_ms, 12);
});

test('fixed-role duration summaries retain all finite tails, reject invalid data and return detached bounded snapshots', () => {
  const measurements = replay.createControllerDecisionMeasurements();
  assert.equal(measurements.report().roles.main.count, 0);
  assert.equal(measurements.report().roles.main.max_ms, null);
  for (const duration of [.05, .051, 1, 60001]) assert.equal(measurements.observe('main', duration), true);
  for (const duration of [NaN, Infinity, -1, '1', undefined]) assert.equal(measurements.observe('main', duration), false);
  assert.equal(measurements.observe('raw-user-secret', 10), false);
  assert.equal(measurements.observe('__proto__', 10), false);
  const before = measurements.report();
  assert.equal(before.roles.main.count, 4);
  assert.equal(before.roles.main.max_ms, 60001);
  assert.equal(before.roles.main.sum_ms, 60002.101);
  assert.equal(before.roles.main.bucket_counts.reduce((a, b) => a + b, 0), 4);
  assert.equal(before.roles.main.bucket_counts.at(-1), 1, 'no finite tail is filtered');
  before.roles.main.bucket_counts.fill(999);
  for (let i = 0; i < 10000; i++) measurements.observe('peer', i % 7);
  const after = measurements.report();
  assert.deepEqual(Object.keys(after.roles), ['main', 'peer']);
  assert.equal(after.roles.main.count, 4);
  assert.equal(after.roles.main.bucket_counts.reduce((a, b) => a + b, 0), 4);
  assert.equal(after.roles.peer.count, 10000);
  assert.equal(after.roles.peer.bucket_counts.length, 19);
  assert.ok(JSON.stringify(after).length < 2000);
  assert.equal(JSON.stringify(after).includes('secret'), false);
});
