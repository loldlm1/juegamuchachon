import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrowthController} from '../../deployment/benchmark/culebreo-growth.mjs';

test('earned-growth generator skips food behind its turning circle and never invents mass or boost', () => {
  const steer = createGrowthController();
  const own = {user_id: 1, x: 140, y: 0, angle: 0, score: 0, body: [{x: 140, y: 0}]};
  const s = {arena_radius: 400, players: [own], food: [{id: 1, x: 139, y: 0}, {id: 2, x: 220, y: 20}]};
  const original = structuredClone(s), intent = steer(s, 1);
  assert.ok(intent.angle > 0 && intent.angle < .5);
  assert.equal(intent.boost, false); assert.deepEqual(s, original);
  own.score = 150; own.angle = Math.PI / 2;
  s.food = [{id: 3, x: 145, y: 5}, {id: 4, x: 200, y: 150}];
  const large = steer(s, 1); assert.ok(large.angle > .5 && large.angle < Math.PI);
});

test('growth generator prefers its initial half and turns inward before the real boundary', () => {
  const steer = createGrowthController();
  const own = {user_id: 1, x: 370, y: 0, angle: 0, score: 0, body: [{x: 370, y: 0}]};
  const s = {arena_radius: 400, players: [own], food: [{id: 1, x: 390, y: 0}, {id: 2, x: 200, y: 130}, {id: 3, x: -30, y: 0}]};
  const intent = steer(s, 1); assert.ok(Math.abs(intent.angle) > 1);
  for (const angle of [intent.angle, steer({...s, food: []}, 1).angle]) assert.ok(Number.isFinite(angle) && Math.abs(angle) <= Math.PI);
  assert.equal(steer(null, 1), null);
});
