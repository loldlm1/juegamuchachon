import test from 'node:test';
import assert from 'node:assert/strict';
import {createDeathTransitionTrace} from '../../deployment/benchmark/culebreo-death-trace.mjs';

const state = (elapsed, deaths = 0) => ({status: 'running', elapsed_ms: elapsed, arena_radius: 400,
  rules_version: 'snake-configured-steering-rules-v1', sequences: {101: 3, 202: 4},
  players: [{user_id: 101, x: 100, y: 0, angle: Math.PI / 2, score: 40, deaths, protected_ms: deaths ? 1900 : 0,
    last_loss: deaths ? 40 : 0, last_drop: deaths ? 20 : 0, last_collision_ms: deaths ? elapsed : 0, body: [{x: 100, y: 0}]},
  {user_id: 202, x: 160, y: 0, angle: 0, score: 2, deaths: 0, protected_ms: 0, body: [{x: 160, y: 0}, {x: 160, y: 100}]}],
  food: [{id: 990, x: 120, y: 40, value: 1}], credentials: 'forbidden'});

test('death trace retains exactly eight pre and two post public samples and associates requested, sent and acknowledged controls', () => {
  const trace = createDeathTransitionTrace();
  trace.requested({angle: .8, boost: false, diagnostic: {mode: 'food_path', food_x: 120, food_y: 40, turn_sign: 1}, token: 'forbidden'});
  trace.sent({angle: .75, boost: false, seq: 3, cookie: 'forbidden'});trace.ack(3);
  for (let i = 0; i < 12; i++) trace.observe(state(i * 100), 101);
  trace.observe(state(1200, 1), 101);trace.observe(state(1300, 1), 101);trace.observe(state(1400, 1), 101);
  const result = trace.report(), event = result.events[0], first = event.before[0];
  assert.equal(event.before.length, 8);assert.equal(first.elapsed_ms, 400);assert.equal(event.after.length, 2);
  assert.equal(event.after[1].elapsed_ms, 1300);assert.equal(event.cause, 'unknown_public_transition');
  assert.deepEqual(first.requested, {angle: .8, boost: false, diagnostic: {mode: 'food_path', food_x: 120, food_y: 40, turn_sign: 1}});
  assert.deepEqual(first.sent, {angle: .75, boost: false, seq: 3});assert.equal(first.acknowledged_seq, 3);
  assert.equal(first.authoritative_seq, 3);assert.equal(first.geometry.boundary_clearance, 292);
  assert.equal(first.geometry.nearest_foreign_segment, 60);assert.equal(first.geometry.nearest_foreign_head, 60);
  assert.equal(first.geometry.turn_radius, 50);assert.deepEqual(first.geometry.turn_circle_extents, [200, 100]);
  assert.equal(first.own.score, 40);assert.equal(first.peers[0].score, 2);
  assert.equal(/forbidden|user_id|credentials|cookie|token|990|202|101/.test(JSON.stringify(result)), false);
  assert.deepEqual(result.request_counts, {total: 1, safe: 0, safety_unavailable: 0, guard_not_evaluated: 0, unspecified: 1});
  event.before.length = 0;assert.equal(trace.report().events[0].before.length, 8);
});

test('bounded diagnostic counts every requested command even after its event window ceiling', () => {
  const trace = createDeathTransitionTrace();
  for (let i = 0; i < 100; i++) trace.requested({angle: 0, boost: false, diagnostic: {mode: 'safe_turn', preferred_mode: 'food_path',
    command_safe: i % 2 === 0, guard_override: true, preferred_rejection: 'future_head', previous_target_known: false}});
  assert.deepEqual(trace.report().request_counts, {total: 100, safe: 50, safety_unavailable: 50, guard_not_evaluated: 0, unspecified: 0});
  assert.equal(trace.report().events.length, 0);
  assert.deepEqual(trace.report().controller_counts, {preferred: {food_path: 100, safe_turn: 0, outer_orbit: 0, unspecified: 0},
    final: {food_path: 0, safe_turn: 100, outer_orbit: 0, unspecified: 0}, overrides: 100, previous_target_unknown: 100,
    preferred_rejections: {none: 0, boundary_or_body: 0, future_head: 100, unspecified: 0}});
});

test('derived path cost statistics distinguish same-target increases without retaining food identities', () => {
  const trace = createDeathTransitionTrace();
  for (const [generation, cost] of [[1, 400], [1, 405], [1, 1000], [2, 100], [2, 500]])
    trace.requested({angle: 0, boost: false, diagnostic: {mode: 'food_path', target_generation: generation, preferred_path_cost: cost}});
  assert.deepEqual(trace.report().path_cost_statistics, {samples: 5, min: 100, max: 1000, same_target_increases: 3,
    same_target_large_increases: 2, large_increase_threshold: 100});
});

test('ordinary coiling peer guard-not-evaluated is distinct from safe, unsafe and unspecified commands', () => {
  const trace = createDeathTransitionTrace();
  trace.requested({angle: 1, boost: false, diagnostic: {mode: 'safe_turn', guard_evaluated: false}});
  assert.deepEqual(trace.report().request_counts, {total: 1, safe: 0, safety_unavailable: 0, guard_not_evaluated: 1, unspecified: 0});
  assert.equal(trace.latest().guard_evaluated, false);assert.equal(trace.latest().command_safe, undefined);
});

test('death trace has a fixed sixteen-event ceiling, rejects stale samples, and never changes observed game state', () => {
  const trace = createDeathTransitionTrace(), original = state(0), copy = structuredClone(original);
  trace.observe(original, 101);trace.observe(state(0, 99), 101);trace.observe(null, 101);
  for (let i = 1; i <= 20; i++) {trace.observe(state(i * 200, i), 101);trace.observe(state(i * 200 + 100, i), 101);}
  const result = trace.report();assert.equal(result.events.length, 16);assert.equal(result.dropped_events, 4);
  assert.equal(result.events[0].deaths, 1);assert.deepEqual(original, copy);
  assert.equal(result.scope, 'bounded public snapshots; causes remain unknown without authoritative feedback');
});
