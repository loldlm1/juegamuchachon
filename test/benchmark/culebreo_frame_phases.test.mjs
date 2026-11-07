import test from 'node:test';
import * as phases from '../../deployment/benchmark/culebreo-frame-phases.mjs';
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
  let completedTimestamp;
  const cleanup = installFramePhaseWrappers(environment, m, timestamp => {completed++; completedTimestamp = timestamp;});
  let passed;
  assert.equal(environment.requestAnimationFrame(function(timestamp) {
    assert.equal(this, receiver); passed = timestamp;
    assert.equal(context.clearRect(0, 0, 1, 1), 4); assert.equal(context.restore(), 8);
  }), 123);
  callback.call(receiver, 7.125);
  assert.equal(passed, 7.125); assert.equal(scheduled, 1); assert.equal(completed, 1); assert.equal(completedTimestamp, 7.125);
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


test('phase 9 retains every finite signed native offset, exact extrema and first seven independent origins', () => {
  const m = createFramePhases({warm: 2, measured: 10});
  for (let i = 0; i < 12; i++) draw(m, i * 40 + .25, i * 40, 2);
  const r = m.report();
  assert.equal(r.counts.invalid, 0);
  for (const [group, count] of [[0, 2], [1, 10]]) {
    const h = r.groups[group][9];
    assert.equal(h.count, count); assert.equal(h.negative_count, count);
    assert.equal(h.min, -.25); assert.equal(h.max, -.25); assert.equal(h.sum, -.25 * count);
    assert.equal(sum(h), count); assert.ok(r.offset_bounds.length <= 96);
  }
  assert.equal(r.negative_offsets.length, 7); assert.equal(r.gaps.flat().length, 7);
  assert.deepEqual(r.negative_offsets[0], [0, 0, 1, 1, .25, 0, -.25]);
  assert.equal(r.complete, true);
});

test('signed offsets preserve positive zero and negative values while same-clock reversal and nonfinite clocks fail', () => {
  const m = createFramePhases({warm: 0, measured: 3});
  draw(m, 1, 0); draw(m, 40, 40); draw(m, 79, 80);
  const r = m.report(), h = r.groups[1][9];
  assert.equal(r.complete, true); assert.equal(h.count, 3); assert.equal(h.min, -1); assert.equal(h.max, 1);
  assert.equal(h.sum, 0); assert.equal(h.negative_count, 1);
  const bad = createFramePhases({warm: 0, measured: 2});
  draw(bad, NaN, 0); draw(bad, 40, 40); bad.enter(80, 80); bad.clearBefore(81);
  bad.clearAfter(80.5); bad.restoreBefore(80.4); bad.restoreAfter(81.5); bad.leave(81);
  assert.ok(bad.report().counts.invalid > 0); assert.equal(bad.report().complete, false);
});

test('queued native callback passes through after cleanup without modifying frozen diagnostic counts', () => {
  let callback, now = 0, ran = 0;
  const env = {requestAnimationFrame(fn) {callback = fn; return 1;}, CanvasRenderingContext2D: class {}, performance: {now: () => ++now}};
  const proto = env.CanvasRenderingContext2D.prototype; proto.clearRect = () => 1; proto.restore = () => 2;
  const m = createFramePhases({warm: 0, measured: 1}), stop = installFramePhaseWrappers(env, m);
  env.requestAnimationFrame(() => {ran++;}); stop(); const before = m.report(); callback(1);
  assert.equal(ran, 1); assert.deepEqual(m.report(), before);
});

test('freezing phase capture preserves native callbacks and legacy draws until coordinated cleanup', () => {
  let callback, now = 0, ran = 0, complete = 0;
  const env = {requestAnimationFrame(fn) {callback = fn; return 1;}, CanvasRenderingContext2D: class {}, performance: {now: () => ++now}};
  const proto = env.CanvasRenderingContext2D.prototype; proto.clearRect = () => 1; proto.restore = () => 2;
  const m = createFramePhases({warm: 0, measured: 1}), stop = installFramePhaseWrappers(env, m, () => complete++);
  const ctx = new env.CanvasRenderingContext2D(); ctx.canvas = {id: 'game-canvas'};
  const run = () => {ran++; ctx.clearRect(); ctx.restore();};
  env.requestAnimationFrame(run); callback(1); const before = m.report();
  stop.freeze(); env.requestAnimationFrame(run); callback(20);
  assert.equal(ran, 2); assert.equal(complete, 2); assert.deepEqual(m.report(), before); stop();
});


function readyPair() {
  const b = phases.createFrameOverlap();
  b.prepare(0); b.prepare(1); assert.ok(b.release()); b.mount(0); b.mount(1);
  return b;
}
function joinPair(b) {
  for (const p of [0, 1]) {b.native(p, 1); b.advance(p, 7, 2);}
  const ordinal = b.join(); assert.ok(ordinal);
  b.ack(0, ordinal); b.ack(1, ordinal); return ordinal;
}
test('overlap requires both ready, native callbacks and advancing observers before page ACK and measured draws', () => {
  const b = readyPair(), join = joinPair(b);
  for (const p of [0, 1]) {assert.equal(b.measure(p, 61, join), true); assert.equal(b.target(p, 180), true);}
  assert.equal(b.report().complete, false);
  assert.equal(b.stop(0, 184, 184), true); assert.equal(b.stop(1, 181, 181), true);
  const r = b.report(); assert.equal(r.complete, true); assert.equal(r.invalid, 0);
  assert.deepEqual(r.pages.map(p => p.tail_callbacks), [4, 1]);
  assert.deepEqual(r.pages.map(p => p.tail_draws), [4, 1]);
  assert.ok(r.release > Math.max(...r.pages.map(p => p.prepared)));
  assert.ok(r.join > Math.max(...r.pages.map(p => p.native), ...r.pages.map(p => p.advanced)));
  assert.ok(Math.min(...r.pages.map(p => p.stopped)) > Math.max(...r.pages.map(p => p.target)));
  r.pages[0].prepared = 900; assert.notEqual(b.report().pages[0].prepared, 900);
});

test('old Promise.all alone, delayed peer and missing join ACK cannot pass or repair the first measured boundary', () => {
  const old = phases.createFrameOverlap(); old.prepare(0); old.mount(0); old.prepare(1); old.mount(1);
  old.native(0, 1); old.native(1, 1); old.advance(0, 7, 2); old.advance(1, 7, 2);
  assert.equal(old.measure(0, 61, 0), false); assert.equal(old.report().complete, false);
  const delayed = readyPair(); delayed.native(0, 1); delayed.advance(0, 7, 2);
  assert.equal(delayed.join(), 0); assert.equal(delayed.measure(0, 61, 0), false);
  delayed.native(1, 1); delayed.advance(1, 7, 2); const lateJoin = delayed.join();
  delayed.ack(0, lateJoin); delayed.ack(1, lateJoin);
  assert.equal(delayed.measure(0, 62, lateJoin), false); assert.ok(delayed.report().invalid > 0);
  const noAck = readyPair(), join = joinPair(noAck);
  assert.equal(noAck.measure(0, 61, 0), false); assert.equal(noAck.report().complete, false);
});

test('early peer stop, overflow, duplicate milestones, wrong counts and deadline remain explicit overlap failures', () => {
  const b = readyPair(), join = joinPair(b); b.measure(0, 61, join); b.measure(1, 61, join);
  b.target(0, 180); assert.equal(b.stop(0, 180, 180), false);
  b.target(1, 180); b.stop(1, 181, 181); assert.equal(b.report().complete, false);
  const tooMany = readyPair(), j = joinPair(tooMany);
  tooMany.measure(0, 61, j); tooMany.measure(1, 61, j); tooMany.target(0, 180); tooMany.target(1, 180);
  assert.equal(tooMany.stop(0, 513, 513), false); tooMany.stop(1, 180, 180);
  assert.equal(tooMany.report().complete, false);
  const invalid = phases.createFrameOverlap(); invalid.prepare(2); invalid.prepare(0); invalid.prepare(0);
  invalid.native(0, 2); invalid.advance(0, 3, 1); invalid.target(1, 179); invalid.fail(6);
  assert.ok(invalid.report().invalid >= 6);
  for (const options of [{warm: -1}, {measured: 0}, {measured: 181}])
    assert.throws(() => phases.createFrameOverlap(options), /bounded/);
});


// The retained runner published joined in the page before ACK after evaluate.
// Keep that exact ordering as an explicit negative control, including during RED.
const legacyPageJoin = async (_notify, publish, value) => {publish(value); return true;};
async function notificationRace(pageJoin, legacy = false) {
  const b = readyPair();
  for (const p of [0, 1]) {b.native(p, 1); b.advance(p, 7, 2);}
  const join = b.join(); b.ack(1, join);
  let joined = 0, responseResolved = false, releaseResponse;
  const response = new Promise(resolve => {releaseResponse = resolve;});
  const evaluation = (async () => {
    const accepted = await pageJoin((kind, n, value) => {
      assert.deepEqual([kind, n], [5, 0]); return b.ack(0, value);
    }, value => {joined = value;}, join);
    await response; responseResolved = true; return accepted;
  })();
  // This is the actual first-measure notification path, while evaluate is pending.
  await Promise.resolve(); await Promise.resolve();
  assert.equal(responseResolved, false);
  const measured = b.measure(0, 61, joined);
  releaseResponse(); await evaluation;
  if (legacy) b.ack(0, join);
  return {b, join, measured, responseResolved};
}

test('page ACK reaches coordinator before callback 61 even when evaluate response resolves after measure notification', async () => {
  const pageJoin = phases.acknowledgeFrameJoin;
  const r = await notificationRace(pageJoin);
  assert.equal(r.measured, true, 'valid page join must not be rejected before evaluate response');
  assert.equal(r.b.report().invalid, 0);
  assert.ok(r.b.report().pages[0].acknowledged < r.b.report().pages[0].measured);
});

test('legacy post-evaluate ACK reproduces permanent false rejection under the same notification order', async () => {
  const r = await notificationRace(legacyPageJoin, true);
  assert.equal(r.measured, false); assert.ok(r.b.report().invalid > 0);
  assert.equal(r.b.measure(0, 62, r.join), false);
});


test('delayed or refused ACK never exposes joined, extends or repairs the measured boundary', async () => {
  const pageJoin = phases.acknowledgeFrameJoin;
  for (const delayed of [false, true]) {
    const b = readyPair();
    for (const p of [0, 1]) {b.native(p, 1); b.advance(p, 7, 2);}
    const join = b.join(); let joined = 0, release;
    const pending = pageJoin(() => delayed ? new Promise(resolve => {release = resolve;}) : false,
      value => {joined = value;}, join);
    await Promise.resolve();
    assert.equal(joined, 0);
    assert.equal(b.measure(0, 61, joined), false);
    if (delayed) {b.ack(0, join); release(true);}
    assert.equal(await pending, delayed);
    assert.equal(b.measure(0, 62, joined), false);
    assert.equal(b.report().pages[0].measured, 0); assert.equal(b.report().complete, false);
  }
});

test('missing and rejected ACK keep page join unpublished', async () => {
  const pageJoin = phases.acknowledgeFrameJoin;
  let joined = 0;
  assert.equal(await pageJoin(() => undefined, value => {joined = value;}, 10), false);
  assert.equal(joined, 0);
  await assert.rejects(pageJoin(() => Promise.reject(new Error('ack_failure')), value => {joined = value;}, 10), /ack_failure/);
  assert.equal(joined, 0);
});
