import test from 'node:test';
import assert from 'node:assert/strict';
import {createFramePhases, installFramePhaseWrappers} from '../../deployment/benchmark/culebreo-frame-phases.mjs';

function draw(m, timestamp, start, duration = 2) {
  m.enter(timestamp, start); m.clearBefore(start + .2); m.clearAfter(start + .3);
  m.restoreBefore(start + 1); m.restoreAfter(start + 1.5); m.leave(start + duration);
}
const sum = h => h.bins.reduce((a, b) => a + b, 0);

test('keeps warm and measured populations, exact joins, all intervals and independent maxima', () => {
  const m = createFramePhases({block: 2, page: 1, warm: 2, measured: 3});
  [0, 16, 48, 64, 112].forEach((t, i) => draw(m, t, t + 1, i === 0 ? 8 : 2));
  const r = m.report();
  assert.deepEqual(r.counts, {callbacks: 5, draws: 5, warm: 2, measured: 3, callbacks_without_draw: 0,
    invalid: 0, missing: 0, double_draw: 0, overflow: 0, incomplete: 0});
  assert.equal(r.groups[0][6].max, 8); assert.equal(r.groups[1][6].max, 2);
  assert.equal(r.groups[1][1].count, 3); assert.equal(r.groups[1][1].sum, 96);
  assert.equal(r.groups[1][1].max, 48);
  for (const group of r.groups) for (const h of group) assert.equal(sum(h), h.count);
  assert.equal(r.gaps[0].length, 0); assert.equal(r.gaps[1].length, 3);
  assert.equal(r.gap_counts[1], 2); assert.equal(r.complete, true);
});

test('retains missing draw, incomplete stages, ordering, invalid clocks, duplicate draw and overflow explicitly', () => {
  const m = createFramePhases({warm: 0, measured: 2});
  m.enter(0, 0); m.leave(1);
  m.enter(16, 17); m.clearBefore(18); m.clearBefore(18); m.restoreBefore(19); m.restoreAfter(20); m.leave(21);
  draw(m, 32, 33); draw(m, 48, 49); draw(m, 64, 65);
  m.enter(80, 81);
  const r = m.report();
  assert.equal(r.counts.callbacks_without_draw, 1);
  assert.ok(r.counts.invalid > 0); assert.ok(r.counts.missing > 0);
  assert.equal(r.counts.double_draw, 1); assert.equal(r.counts.overflow, 2); assert.equal(r.counts.incomplete, 1);
  const bad = createFramePhases({warm: 0, measured: 1});
  bad.clearAfter(3); bad.restoreBefore(2); bad.restoreAfter(NaN); bad.leave(4);
  bad.enter(NaN, -1); bad.enter(2, 1); bad.clearBefore(0); bad.clearAfter(0);
  bad.restoreBefore(0); bad.restoreAfter(0); bad.leave(0);
  assert.ok(bad.report().counts.invalid >= 5); assert.equal(bad.report().complete, false);
});

test('hard context and callback bounds preserve totals and numeric-only privacy-safe export', () => {
  const m = createFramePhases({block: 7, page: 1, warm: 1, measured: 10});
  for (let i = 0; i < 20; i++) draw(m, i * 40, i * 40 + 1);
  const r = m.report();
  assert.equal(r.gaps[1].length, 7); assert.equal(r.gap_counts[1], 10);
  assert.equal(r.counts.draws, 20); assert.equal(r.counts.measured, 10); assert.equal(r.counts.overflow, 9);
  const bounded = createFramePhases({warm: 0, measured: 1});
  for (let i = 0; i < 515; i++) {bounded.enter(i, i); bounded.leave(i);}
  assert.equal(bounded.report().counts.callbacks, 515); assert.equal(bounded.report().counts.overflow, 3);
  const visit = value => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (value && typeof value === 'object') return Object.values(value).forEach(visit);
    assert.ok(value === null || typeof value === 'number' && Number.isFinite(value) || typeof value === 'boolean');
  };
  visit(r); assert.ok(JSON.stringify(r).length < 30000);
  r.groups[1][0].bins[0] = 999; assert.notEqual(m.report().groups[1][0].bins[0], 999);
  for (const options of [{warm: -1}, {measured: 0}, {measured: 181}, {block: 8}, {page: 2}, {gap: 0}])
    assert.throws(() => createFramePhases(options), /bounded/);
});

test('native callback timestamp and receiver pass through once; chained Canvas observers stay unchanged and cleanup restores ownership', () => {
  let callback, scheduled = 0, now = 10, legacyClear = 0, legacyRestore = 0, completed = 0;
  const environment = {requestAnimationFrame(fn) {callback = fn; scheduled++; return 123;},
    CanvasRenderingContext2D: class {}, performance: {now: () => ++now}};
  const proto = environment.CanvasRenderingContext2D.prototype;
  proto.clearRect = function(...a) {legacyClear++; return a.length;};
  proto.restore = function() {legacyRestore++; return 8;};
  const original = {raf: environment.requestAnimationFrame, clear: proto.clearRect, restore: proto.restore};
  const m = createFramePhases({warm: 0, measured: 1}), receiver = {}, context = new environment.CanvasRenderingContext2D();
  context.canvas = {id: 'game-canvas'};
  const cleanup = installFramePhaseWrappers(environment, m, () => {completed++;});
  let passed;
  assert.equal(environment.requestAnimationFrame(function(timestamp) {
    assert.equal(this, receiver); passed = timestamp;
    assert.equal(context.clearRect(0, 0, 1, 1), 4); assert.equal(context.restore(), 8);
  }), 123);
  callback.call(receiver, 7.125);
  assert.equal(passed, 7.125); assert.equal(scheduled, 1); assert.equal(completed, 1);
  assert.deepEqual([legacyClear, legacyRestore], [1, 1]); assert.equal(m.report().complete, true);
  cleanup(); cleanup(); assert.equal(environment.requestAnimationFrame, original.raf);
  assert.equal(proto.clearRect, original.clear); assert.equal(proto.restore, original.restore);
});

test('non-game contexts bypass measurement; exceptions propagate after leave; newer wrappers are preserved on cleanup', () => {
  let callback, now = 0;
  const env = {requestAnimationFrame(fn) {callback = fn; return 4;}, CanvasRenderingContext2D: class {}, performance: {now: () => ++now}};
  const proto = env.CanvasRenderingContext2D.prototype;
  proto.clearRect = () => 1; proto.restore = () => 2;
  const m = createFramePhases({warm: 0, measured: 1}), cleanup = installFramePhaseWrappers(env, m);
  const ctx = new env.CanvasRenderingContext2D(); ctx.canvas = {id: 'other'};
  assert.equal(ctx.clearRect(), 1); assert.equal(ctx.restore(), 2);
  env.requestAnimationFrame(() => {throw new Error('fixture_failure');});
  assert.throws(() => callback(1), /fixture_failure/); assert.equal(m.report().counts.callbacks_without_draw, 1);
  const newer = () => {}; env.requestAnimationFrame = newer; proto.clearRect = newer; proto.restore = newer;
  cleanup(); assert.equal(env.requestAnimationFrame, newer); assert.equal(proto.clearRect, newer); assert.equal(proto.restore, newer);
});

test('native intervals and callback work include callbacks without a draw, independently of clear intervals', () => {
  const m = createFramePhases({warm: 0, measured: 2});
  draw(m, 0, 1); m.enter(16, 17); m.leave(18); draw(m, 32, 33);
  const r = m.report();
  assert.equal(r.groups[1][0].count, 2); assert.equal(r.groups[1][0].sum, 32);
  assert.equal(r.groups[1][6].count, 3); assert.equal(r.groups[1][8].count, 2);
  assert.equal(r.groups[1][1].count, 1); assert.equal(r.groups[1][1].sum, 32);
  assert.equal(r.counts.callbacks_without_draw, 1); assert.equal(r.complete, false);
});

test('seven retained context rows is a page/block bound; warm excursions stay counted without context export', () => {
  const m = createFramePhases({warm: 10, measured: 10});
  for (let i = 0; i < 20; i++) draw(m, i * 40, i * 40 + 1);
  const r = m.report();
  assert.ok(r.gaps.flat().length <= 7); assert.deepEqual(r.gap_counts, [9, 10]);
  assert.deepEqual(r.gaps[0], []); assert.equal(r.gaps[1].length, 7);
});
