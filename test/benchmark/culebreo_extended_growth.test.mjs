import test from 'node:test';
import assert from 'node:assert/strict';
import {createExtendedGrowthController} from '../../deployment/benchmark/culebreo-growth.mjs';

const own = () => ({user_id: 1, x: 140, y: 0, angle: 0, score: 0, deaths: 0, body: [{x: 140, y: 0}]});
test('extended ordinary food controller uses reachable food across the arena without creating score, food or boost', () => {
  const steer = createExtendedGrowthController(), player = own();
  const state = {arena_radius: 400, players: [player], food: [{id: 1, x: -140, y: 100}]};
  const original = structuredClone(state), intent = steer(state, 1);
  assert.ok(Number.isFinite(intent.angle) && Math.abs(intent.angle) <= Math.PI);
  assert.ok(intent.angle > .55, 'opposite-half observed food is an ordinary reachable target');
  assert.equal(intent.boost, false);
  assert.deepEqual(state, original);
  assert.equal(steer(null, 1), null);
  assert.equal(steer(state, 3), null);
});

test('extended controller retains a selected food target through harmless nearest-food changes and turns before the boundary', () => {
  const steer = createExtendedGrowthController(), player = own();
  const state = {arena_radius: 400, players: [player], food: [{id: 1, x: 240, y: 30}]};
  const first = steer(state, 1);
  state.food.push({id: 2, x: 200, y: -20});
  assert.deepEqual(steer(state, 1), first);
  player.x = 380; player.score = 120;
  const inward = steer(state, 1);
  assert.ok(Math.cos(inward.angle) < 0, 'large original-radius body turns inward before head boundary');
  assert.equal(inward.boost, false);
});

test('ordinary growth avoids observed opponent food contact and safely handles consumed targets and return resets', () => {
  const steer = createExtendedGrowthController(), player = own();
  const opponent = {user_id: 2, x: 240, y: 0, body: [{x: 240, y: 0}]};
  const state = {arena_radius: 400, players: [player, opponent], food: [{id: 1, x: 240, y: 0}, {id: 2, x: 220, y: 60}]};
  assert.ok(steer(state, 1).angle > 0, 'safe observed food remains available away from the opponent');
  state.food = [];
  assert.ok(Number.isFinite(steer(state, 1).angle));
  state.players = [player];state.food = [{id: 3, x: 240, y: 60}];
  assert.ok(steer(state, 1).angle > 0);
  state.food.push({id: 4, x: 220, y: -5});player.deaths = 1;
  assert.ok(steer(state, 1).angle < 0, 'a return clears the old target');
  assert.equal(steer({...state, arena_radius: NaN}, 1), null);
});
