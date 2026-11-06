import test from 'node:test';
import * as model from '../../design/identity/render-model.mjs';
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

test('revised adapter uses current cylindrical strips, pattern and tangent on every actual body point', () => {
  const [own, rival] = makeScene('sparse').players;
  const {bodyLayers, bodyBounds} = model;
  const layers = bodyLayers(own);
  assert.equal(layers.length, 11);
  assert.equal(layers[0].width, 18.75);
  assert.equal(layers[1].fill, '#a6dfff');
  assert.equal(layers[9].fill, '#df37fc');
  assert.equal(layers[10].opacity, .5);
  assert.deepEqual(layers[10].dash, [6, 24]);
  assert.deepEqual(bodyLayers(rival)[10].dash, [1, 14]);
  assert.equal(bodyLayers(rival)[10].opacity, .9);
  assert.match(layers[1].d, /^M/);
  assert.equal((layers[0].d.match(/L/g) || []).length, own.body.length - 1);
  const bounds = bodyBounds(own);
  assert.ok(bounds.x < Math.min(...own.body.map(p => p.x)));
  assert.ok(bounds.y < Math.min(...own.body.map(p => p.y)));
  assert.ok(bounds.x + bounds.width > Math.max(...own.body.map(p => p.x)));
  assert.ok(bounds.y + bounds.height > Math.max(...own.body.map(p => p.y)));
});

test('preview report retains failures and unavailable cadence without fabricated statistics', () => {
  assert.deepEqual(model.previewSamples({cpu:[],intervals:[],frames:0}), {cpuMsRaw:[],rafMsRaw:[],framesIncludingWarmup:0,stats:null});
  const complete = model.previewSamples({cpu:Array(120).fill(2),intervals:[null,...Array(119).fill(16)],frames:120});
  assert.equal(complete.cpuMsRaw.length,90); assert.equal(complete.stats.cpuMs.mean,2);
  const broken = model.previewSamples({cpu:Array(32).fill(2),intervals:Array(32).fill(null),frames:32});
  assert.equal(broken.stats,null); assert.deepEqual(broken.rafMsRaw,[null,null]);
  const partial = model.previewSamples({cpu:Array(32).fill(2),intervals:Array(32).fill(20),frames:32});
  assert.equal(partial.stats.draws,2);
});
