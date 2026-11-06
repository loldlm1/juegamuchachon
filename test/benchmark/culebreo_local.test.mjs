import test from 'node:test';
import assert from 'node:assert/strict';
import {createSceneMeasurements, localBaselineTarget} from '../../deployment/benchmark/culebreo-local-scenes.mjs';

const state = (elapsed, points = 4) => ({status: 'running', elapsed_ms: elapsed,
  arena_radius: 400, food: [{x: 100, y: 0}], sequences: {1: 3, 2: 0},
  players: [{user_id: 1, x: 0, y: 0, angle: 0, score: points, deaths: 0,
    body: Array.from({length: points}, (_, i) => ({x: i * 10, y: 0}))},
  {user_id: 2, x: 40, y: 0, score: 0, deaths: 0, body: [{x: 40, y: 0}]}]});

test('local replay derives loopback only and refuses foreign databases and invalid ports', () => {
  assert.deepEqual(localBaselineTarget({database: 'juegamuchachon_e2e_spec97_i98', port: '4498'}),
    {database: 'juegamuchachon_e2e_spec97_i98', port: 4498, origin: 'http://127.0.0.1:4498'});
  for (const database of ['juegamuchachon_dev', 'juegamuchachon_production', 'juegamuchachon_e2e'])
    assert.throws(() => localBaselineTarget({database, port: '4498'}), /owned_local_baseline/);
  for (const port of ['443', '0', '65536', '4498;remote', '04498'])
    assert.throws(() => localBaselineTarget({database: 'juegamuchachon_e2e_spec97_i98', port}), /owned_local_baseline/);
});

test('scene receipt separates snapshot arrival age, camera interpolation offset and achieved workloads', () => {
  const measure = createSceneMeasurements();
  assert.equal(measure.observe(null, 0), false);
  assert.equal(measure.observe(state(0), 100), true);
  assert.equal(measure.observe(state(0), 110), false);
  assert.equal(measure.observe(state(-1), 120), false);
  const canvas = {width: 800, height: 600, dataset: {cameraX: '-3', cameraY: '-4', cameraCssScale: '1'},
    getBoundingClientRect: () => ({width: 800, height: 600})};
  measure.draw(canvas, 150, 1, {angle: 1, boost: true, seq: 7}, {mode: 'safe_turn', preferred_mode: 'food_path', guard_override: true,
    target_generation: 2, target_age_ms: 2500, preferred_path_cost: 70, target_distance: 30, token: 'forbidden', food_id: 9901});
  measure.observe(state(1000, 20), 1100);
  measure.draw(canvas, 1110, 1);
  measure.observe(state(2000, 50), 2100);
  measure.draw(canvas, 2110, 1);
  const report = measure.report();
  assert.equal(report.snapshots, 3);
  assert.deepEqual(report.body_points_per_player, {min: 1, max: 50});
  assert.deepEqual(report.total_body_points, {min: 5, max: 51});
  assert.equal(report.bands.small, 1);
  assert.equal(report.bands.medium, 1);
  assert.equal(report.bands.long, 1);
  assert.equal(report.snapshot_arrival_gap_ms.max, 1000);
  assert.equal(report.draw_snapshot_arrival_age_ms.max, 50);
  assert.equal(report.camera_offset_world.max, 5);
  assert.equal(report.samples[0].nearby_opponents, 1);
  assert.deepEqual(report.samples[0].intent, {angle: 1, boost: true, seq: 7});
  assert.equal(report.samples[0].authoritative_seq, 3);
  assert.equal(report.samples[0].own_angle, 0);
  assert.equal(report.samples[0].camera_x, -3);
  assert.deepEqual(report.samples[0].controller, {mode: 'safe_turn', preferred_mode: 'food_path', guard_override: true,
    target_generation: 2, target_age_ms: 2500, preferred_path_cost: 70, target_distance: 30});
  assert.equal(JSON.stringify(report).includes('forbidden'), false);
  assert.equal(report.samples[2].backing_pixels, 480000);
  report.samples[0].elapsed_ms = 999;
  assert.equal(measure.report().samples[0].elapsed_ms, 0);
});

test('bounded scene receipt never resets age on duplicate/backward state or retains arbitrary inputs', () => {
  const measure = createSceneMeasurements();
  const canvas = {width: 1, height: 1, dataset: {cameraX: '0', cameraY: '0', cameraCssScale: '1'},
    getBoundingClientRect: () => ({width: 1, height: 1})};
  measure.draw(canvas, 0, 1);
  for (let i = 0; i < 1000; i++) {measure.observe(state(i * 1000), i * 1000); measure.draw(canvas, i * 1000 + 2, 1);}
  assert.equal(measure.observe(state(1000001), 0), false);
  const report = measure.report();
  assert.equal(report.samples.length, 310);
  assert.equal(report.dropped_samples, 690);
  assert.equal(report.draw_snapshot_arrival_age_ms.max, 2);
  assert.equal(JSON.stringify(report).includes('user_id'), false);
});
