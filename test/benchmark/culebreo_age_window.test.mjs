import test from 'node:test';
import assert from 'node:assert/strict';
import {createSceneMeasurements} from '../../deployment/benchmark/culebreo-local-scenes.mjs';

const state = elapsed_ms => ({status: 'running', elapsed_ms, food: [],
  players: [{user_id: 1, x: 0, y: 0, score: 0, angle: 0, body: [{x: 0, y: 0}]}]});
const canvas = {width: 1, height: 1, dataset: {cameraX: '0', cameraY: '0', cameraCssScale: '1'},
  getBoundingClientRect: () => ({width: 1, height: 1})};
const draw = (m, completed, started = completed - 1, user = 1) => m.draw(canvas, completed, user, null, null, started);
const windowOf = m => m.report().snapshot_age_window;

// Numeric records: kind,status,source,arrivalOrdinal,drawOrdinal,publicElapsed,arrivalAt,clearStart,completion.
test('first strict age crossing freezes two arrivals/two draws and the same-draw split without identifiers', () => {
  const m = createSceneMeasurements({snapshotAgeWindow: true});
  m.observe(state(0), 10, 1); draw(m, 20, 18);
  m.observe(state(100), 110, 1); draw(m, 120, 118); draw(m, 332, 330);
  assert.equal(windowOf(m)?.crossing_total, 0, '222 equality stays below the strict crossing');
  draw(m, 340, 335);
  const w = windowOf(m);
  assert.equal(w.crossing_total, 1);
  assert.deepEqual(w.records, [[1,1,1,1,0,0,10,-1,-1], [1,1,1,2,0,100,110,-1,-1],
    [2,1,0,2,2,100,110,118,120], [2,1,0,2,3,100,110,330,332], [3,1,0,2,4,100,110,335,340]]);
  assert.deepEqual(w.crossing_split_ms, {age: 230, before_clear: 225, clear_to_completion: 5});
  assert.equal(w.missing_prior_arrivals, 0); assert.equal(w.missing_prior_draws, 0);
  assert.equal(w.next_observation_missing, true); assert.equal(w.next_draw_missing, true); assert.equal(w.unfinished, true);
  assert.equal(JSON.stringify(w).includes('user_id'), false);
});

test('next accepted arrival and its first following draw are retained once; later metrics keep accumulating', () => {
  const on = createSceneMeasurements({snapshotAgeWindow: true}), off = createSceneMeasurements();
  for (const m of [on, off]) {m.observe(state(0), 10, 1); draw(m, 240, 235); draw(m, 260, 255);
    m.observe(state(100), 310, 1); draw(m, 320, 315); m.observe(state(200), 410, 2); draw(m, 900, 890);}
  const w = windowOf(on);
  assert.equal(w.records.length, 4); assert.equal(w.crossing_total, 3);
  assert.deepEqual(w.records.slice(-2), [[5,1,1,2,0,100,310,-1,-1], [4,1,0,2,3,100,310,315,320]]);
  assert.equal(w.unfinished, false); assert.equal(w.missing_prior_arrivals, 1); assert.equal(w.missing_prior_draws, 2);
  assert.deepEqual(w.bracketing_arrival_deltas_ms, {browser: 300, public_elapsed: 100});
  const {snapshot_age_window, ...legacy} = on.report(); assert.deepEqual(legacy, off.report());
  assert.equal(legacy.draw_snapshot_arrival_age_ms.max, 490);
  w.records[0][6] = 999; assert.equal(windowOf(on).records[0][6], 10);
});

test('first known terminal marker never resets the legacy running arrival or filters terminal draws', () => {
  const m = createSceneMeasurements({snapshotAgeWindow: true});
  m.observe(state(0), 10, 2); draw(m, 240, 230);
  assert.equal(m.observe({status: 'settled', elapsed_ms: 300000, private: 'forbidden'}, 250, 1), false);
  m.observe({status: 'interrupted', elapsed_ms: 300001}, 255, 1); draw(m, 300, 290);
  const w = windowOf(m);
  assert.deepEqual(w.records[2], [6,3,1,1,0,300000,250,-1,-1]);
  assert.equal(w.next_observation_missing, false); assert.equal(w.unfinished, false);
  assert.equal(m.report().snapshots, 1); assert.equal(m.report().draw_snapshot_arrival_age_ms.max, 290);
  assert.equal(w.bracketing_arrival_deltas_ms, null, 'terminal public time is not an accepted-running bracket');
  assert.equal(JSON.stringify(w).includes('forbidden'), false);
});

test('duplicate/backward/invalid arrivals and ineligible draws cannot replace crossing context', () => {
  const m = createSceneMeasurements({snapshotAgeWindow: true});
  draw(m, 999, 990); m.observe(state(0), 10, 1);
  for (const [s, at] of [[null,20],[state(0),20],[state(-1),20],[state(1),9],[state(1),NaN],[state(1),Infinity],[state(1),-1]])
    assert.equal(m.observe(s, at, 1), false);
  draw(m, NaN); draw(m, 9, 8); draw(m, 240, 235, 2);
  assert.equal(windowOf(m).crossing_total, 0);
  draw(m, 240, 235); const frozen = windowOf(m).records;
  m.observe({status: 'unknown', elapsed_ms: 1}, 250, 1); m.observe({status: 'settled'}, NaN, 1);
  assert.deepEqual(windowOf(m).records, frozen); assert.equal(windowOf(m).next_observation_missing, true);
  assert.equal(m.observe(state(100), 300, 1), true); draw(m, 320, 315);
  assert.equal(windowOf(m).records.length, 4); assert.equal(windowOf(m).crossing_total, 1);
});

test('crossings survive early and capped legacy sample returns with fixed bounded retention', () => {
  const m = createSceneMeasurements({snapshotAgeWindow: true});
  for (let i = 0; i < 1000; i++) {m.observe(state(i * 1000), i * 1000, 1); draw(m, i * 1000 + 300, i * 1000 + 290);}
  const w = windowOf(m); assert.equal(w.crossing_total, 1000); assert.equal(w.records.length, 4);
  assert.equal(w.record_limit, 7); assert.equal(w.dropped_records, 0);
  assert.equal(m.report().samples.length, 310); assert.equal(m.report().dropped_samples, 690);
  m.observe(state(999100), 1000000, 1); draw(m, 1000300, 1000290);
  assert.equal(windowOf(m).crossing_total, 1001); assert.equal(m.report().samples.length, 310);
});

test('missing or invalid clear boundary is explicit; no clock or Canvas reads are added by pure trace', () => {
  const m = createSceneMeasurements({snapshotAgeWindow: true});
  m.observe(state(0), 10); draw(m, 240, 241); draw(m, 250, NaN);
  const w = windowOf(m); assert.equal(w.crossing_total, 2); assert.equal(w.missing_clear_boundaries, 2);
  assert.deepEqual(w.crossing_split_ms, {age: 230, before_clear: null, clear_to_completion: null});
  assert.equal(w.records[1][7], -1); assert.equal(w.records.length, 2);
  assert.equal(w.next_observation_missing, true); assert.equal(w.next_draw_missing, true); assert.equal(w.unfinished, true);
});

test('default-off reports retain exactly the old shape; legacy effect exceptions propagate before trace', () => {
  const off = createSceneMeasurements(); off.observe(state(0), 10); draw(off, 240, 235);
  assert.equal(Object.hasOwn(off.report(), 'snapshot_age_window'), false);
  const on = createSceneMeasurements({snapshotAgeWindow: true}); on.observe(state(0), 10);
  const broken = {...canvas, getBoundingClientRect() {throw new Error('existing_scene_effect');}};
  assert.throws(() => on.draw(broken, 240, 1, null, null, 235), /existing_scene_effect/);
  assert.equal(windowOf(on).crossing_total, 0);
  assert.equal(on.report().draw_snapshot_arrival_age_ms.max, 230, 'already-recorded legacy effects remain');
});

test('a backwards draw after terminal cannot masquerade as the draw after its marker', () => {
  const m = createSceneMeasurements({snapshotAgeWindow: true});
  m.observe(state(0), 10, 1); draw(m, 240, 230);
  m.observe({status: 'settled'}, 400, 1); draw(m, 350, 340);
  const waiting = windowOf(m);
  assert.equal(waiting.next_draw_missing, true);
  assert.equal(waiting.unfinished, true);
  assert.equal(waiting.records.length, 3);
  assert.equal(m.report().draw_snapshot_arrival_age_ms.max, 340, 'legacy terminal age remains eligible');
  draw(m, 450, 440);
  assert.deepEqual(windowOf(m).records[3], [4,1,0,1,3,0,10,440,450]);
  assert.equal(windowOf(m).next_draw_missing, false);
  assert.equal(windowOf(m).crossing_total, 3);
});
