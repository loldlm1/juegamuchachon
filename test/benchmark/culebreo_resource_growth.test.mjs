import test from 'node:test';
import assert from 'node:assert/strict';
import {createResourceGrowthController, createOuterOrbitController} from '../../deployment/benchmark/culebreo-growth.mjs';

const own = change => ({user_id: 1, x: 140, y: 0, angle: 0, score: 0, deaths: 0, body: [{x: 140, y: 0}], ...change});
test('resource collector retains reachable outer food while a long tangential head has a safe inward turn circle', () => {
  const player = own({x: 300, angle: Math.PI / 2, score: 119, body: [{x: 300, y: 0}]});
  const state = {arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player], food: [{id: 1, x: 310, y: 100, value: 1}]};
  const before = structuredClone(state), intent = createResourceGrowthController()(state, 1);
  assert.ok(Math.cos(intent.angle) > -.1, 'a legal near-tangential food route must not become a fixed inner territory');
  assert.equal(intent.boost, false);assert.deepEqual(state, before);
});

test('resource collector rejects the straight connector through a foreign trail and ignores harmless own body', () => {
  const player = own({body: [{x: 140, y: 0}, {x: 220, y: -30}, {x: 220, y: 30}]});
  const state = {arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player], food: [{id: 1, x: 300, y: 0, value: 1}]};
  assert.ok(Math.abs(createResourceGrowthController()(state, 1).angle) < .1, 'own crossing is harmless');
  state.players.push({user_id: 2, x: 220, y: 30, angle: Math.PI / 2, score: 0, protected_ms: 0, body: [{x: 220, y: -30}, {x: 220, y: 30}]});
  const blocked = createResourceGrowthController()(state, 1);
  assert.ok(Math.abs(blocked.angle) > .2, 'the whole foreign connector must be considered');
  assert.equal(blocked.boost, false);
});

test('outer orbit is an ordinary bounded yielding role and creates no food, mass or boost', () => {
  const steer = createOuterOrbitController(), player = own({x: 330});
  const state = {arena_radius: 400, players: [player], food: []}, before = structuredClone(state);
  const tangent = steer(state, 1);assert.ok(Math.abs(Math.cos(tangent.angle)) < 1e-10);
  player.x = 380;assert.ok(Math.cos(steer(state, 1).angle) < 0);
  player.x = 150;assert.ok(Math.cos(steer(state, 1).angle) > 0);
  assert.equal(tangent.boost, false);assert.deepEqual(before.food, state.food);
  assert.equal(steer(null, 1), null);assert.equal(createResourceGrowthController()(null, 1), null);
});
