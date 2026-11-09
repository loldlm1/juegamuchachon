import test from 'node:test';
import assert from 'node:assert/strict';
import {Histogram} from '../../deployment/benchmark/protocol.mjs';
import {createDrawCostMeasurements} from '../../deployment/benchmark/snake-draw-cost.mjs';

test('fixed groups retain large bodies and elapsed tails while incomplete, invalid and cross-canvas scopes stay explicit', () => {
  const meter = createDrawCostMeasurements(() => new Histogram());
  const canvas = {width: 1280, height: 1000}, other = {width: 1, height: 1};
  const context = {canvas, lineWidth: 12, fillStyle: '#ff8d61', font: '12px sans-serif'};
  for (const count of [31, 32, 63, 64, 127, 128, 255, 256, 500]) {
    meter.begin(canvas);
    for (let i = 0; i < count; i++) meter.lineTo(context);
    meter.arc(context, 7);context.fillStyle='#ffffff';meter.label(context);context.fillStyle='#ff8d61';
    meter.ownLabel(context);meter.complete(canvas, count === 500 ? 70000 : 1, true);
  }
  meter.begin(canvas);meter.begin(canvas);meter.ownLabel(context);meter.complete(canvas, 2, true);
  meter.begin(canvas);meter.complete(other, 3, true);
  meter.begin(canvas);meter.arc(context, 7);meter.complete(canvas, 4, true);
  meter.begin(canvas);meter.complete(canvas, NaN, true);
  meter.begin(canvas);
  const report = meter.report();
  assert.equal(report.abandoned_frames, 1);
  assert.equal(report.incomplete_frames, 1);
  assert.equal(report.invalid_duration_draws, 1);
  assert.equal(report.unpaired_draws, 3);
  assert.equal(report.groups.body_256_plus_collision.cost.count, 2);
  assert.equal(report.groups.body_256_plus_collision.cost.max_ms, 70000);
  assert.equal(report.groups.body_256_plus_collision.cost.bucket_counts.at(-1), 1);
  const groups = [...Object.values(report.groups), report.unpaired];
  assert.equal(groups.reduce((n,g) => n + g.cost.count, 0), report.recorded_costs);
  assert.equal(report.recorded_costs + report.invalid_duration_draws, report.completed_draw_scopes);
  for (const group of groups) assert.equal(group.cost.bucket_counts.reduce((a,b)=>a+b,0),group.cost.count);
  report.groups.body_256_plus_collision.cost.bucket_counts.fill(999);
  assert.equal(meter.report().groups.body_256_plus_collision.cost.count, 2);
  assert.ok(!meter.report().groups.body_256_plus_collision.cost.bucket_counts.includes(999));
  assert.equal(JSON.stringify(meter.report()).includes('\"canvas\":'), false, 'no live Canvas reference is serialized');
  assert.equal(JSON.stringify(meter.report()).includes('user_id'), false);
});

