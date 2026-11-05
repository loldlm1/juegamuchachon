import test from 'node:test';
import assert from 'node:assert/strict';
import { backingSize, makeScene, pose, summarize, protocol } from '../../design/identity/render-model.mjs';

test('backing resolution preserves the renderer cap, floors pixels and allows sub-one ratios', () => {
  assert.deepEqual(backingSize(1000, 650, 3), { width: 1754, height: 1140, ratio: Math.sqrt(2_000_000 / 650000) });
  assert.equal(backingSize(4000, 3000, 2).ratio < 1, true);
  assert.deepEqual(backingSize(320, 200, 0), { width: 320, height: 200, ratio: 1 });
  for (const args of [[0, 2, 1], [2, -1, 1], [Infinity, 2, 1], [2, 2, NaN]]) assert.throws(() => backingSize(...args), RangeError);
});
test('fixtures reuse art counts with deterministic seed and meaningful long-body/value-label costs', () => {
  const a = makeScene('sparse', 64), b = makeScene('crowded', 64);
  assert.deepEqual(a, makeScene('sparse', 64));
  assert.notDeepEqual(a.food, makeScene('sparse', 65).food);
  assert.equal(a.players.length, 2); assert.equal(a.food.length, 14);
  assert.equal(b.players.length, 12); assert.equal(b.food.length, 80);
  assert.equal(b.food.filter(f => f.value !== null).length, 10);
  assert.equal(b.players.filter(p => p.body.length === 80).length, 3);
  assert.equal(b.players.filter(p => p.body.length === 24).length, 9);
  assert.throws(() => makeScene('infinite'), RangeError);
  assert.throws(() => makeScene('sparse', NaN), RangeError);
});
test('motion is frame-indexed and returns an identical pose for every treatment', () => {
  const player = makeScene('crowded', 64).players[2];
  assert.deepEqual(pose(player, 44), pose(player, 44));
  assert.notDeepEqual(pose(player, 0), pose(player, 44));
  assert.throws(() => pose(player, -1), RangeError);
});
test('summaries preserve distributions and distinguish draw CPU, callback cadence and stalls', () => {
  const result = summarize([1, 2, 3, 4, 5], [10, 10, 20, 60, 100]);
  assert.equal(result.cpuMs.p50, 3); assert.equal(result.cpuMs.p95, 5);
  assert.equal(result.rafMs.p50, 20); assert.equal(result.rafMs.max, 100);
  assert.equal(result.intervalsOver50ms, 2); assert.equal(result.drawsPerSecond, 25);
  assert.equal(result.draws, 5); assert.equal(result.elapsedMs, 200);
  assert.throws(() => summarize([], []), RangeError);
  assert.throws(() => summarize([1], [0]), RangeError);
  assert.throws(() => summarize([1, 2], [10]), RangeError);
  assert.throws(() => summarize([NaN], [10]), RangeError);
  assert.equal(protocol.repeats, 3); assert.equal(protocol.warmupFrames, 30);
});
