import test from 'node:test';
import assert from 'node:assert/strict';
import {createResourceGrowthController, createOuterOrbitController, createGuardedOuterOrbitController, createGuardedResourceGrowthController, createLatencyAwareOuterOrbitController, createLatencyAwareResourceGrowthController, createCoilingPeerController} from '../../deployment/benchmark/culebreo-growth.mjs';
import {segmentDistance, createPractice, snapshot, input, advance} from '../../assets/js/snake/practice_engine.ts';
import {profile as base} from '../../assets/js/snake/practice_test_profile.ts';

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

// Static PUBLIC geometry risk only, not an earned-mass engine or quality run.
test('orbiter clearance covers its bounded turning motion before reaching the requested heading', () => {
  const player = own({x: 330, angle: 0}), rival = {user_id: 2, x: 358, y: 115, angle: Math.PI / 2, score: 13,
    protected_ms: 0, body: [{x: 358, y: 115}, {x: 358, y: 15}]};
  const state = {arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player, rival], food: []};
  const intent = createGuardedOuterOrbitController()(state, 1);
  const p = {...player};let nearest = Infinity;
  for (let tick = 0; tick < 10; tick++) {
    const difference = Math.atan2(Math.sin(intent.angle - p.angle), Math.cos(intent.angle - p.angle));
    p.angle += Math.max(-.15, Math.min(.15, difference));p.x += 4.5 * Math.cos(p.angle);p.y += 4.5 * Math.sin(p.angle);
    for (let i = 1; i < rival.body.length; i++) nearest = Math.min(nearest, segmentDistance(p, rival.body[i - 1], rival.body[i]));
  }
  assert.ok(nearest >= 24, `requested ray is clear, actual first0.5s turn approaches foreign body to ${nearest}`);
  assert.equal(intent.diagnostic.command_safe, true);
});

test('guarded workload reports a trapped public geometry without claiming a safe command', () => {
  const player = own({x: 330, angle: 0}), rival = {user_id: 2, x: 380, y: 55, angle: 1.15, score: 14,
    protected_ms: 0, body: [{x: 380, y: 55}, {x: 358, y: 15}, {x: 350, y: -40}]};
  const state = {arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player, rival], food: []};
  const intent = createGuardedOuterOrbitController()(state, 1);
  assert.equal(intent.diagnostic.command_safe, false);assert.ok(intent.diagnostic.command_clearance < 0);
});

test('guarded orbit includes the previously sent target during the observed-age and renderer-pump hold', () => {
  const player = own({x: 300, angle: 0}), rival = {user_id: 2, x: 270, y: 218, angle: 2.278, score: 47,
    protected_ms: 0, body: [{x: 270, y: 218}, {x: 358, y: 115}, {x: 358, y: 15}]};
  const state = {elapsed_ms: 5000, sequences: {1: 5}, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player, rival], food: []};
  const transport = {epoch: 1, latest_sent: {angle: 0, boost: false, seq: 5, age_ms: 30}, acknowledged_seq: 5,
    snapshot_elapsed_ms: 5000, snapshot_arrival_age_ms: 50};
  const intent = createLatencyAwareOuterOrbitController()(state, 1, transport), p = {...player};let nearest = Infinity;
  for (let tick = 0; tick < 16; tick++) {
    const angle = tick < 6 ? transport.latest_sent.angle : intent.angle;
    p.angle += Math.max(-.15, Math.min(.15, Math.atan2(Math.sin(angle - p.angle), Math.cos(angle - p.angle))));
    p.x += 4.5 * Math.cos(p.angle);p.y += 4.5 * Math.sin(p.angle);
    for (let i = 1; i < rival.body.length; i++) nearest = Math.min(nearest, segmentDistance(p, rival.body[i - 1], rival.body[i]));
  }
  assert.ok(nearest >= 24, `immediate-new-command prediction missed prior-target hold; actual clearance ${nearest}`);
  assert.equal(intent.diagnostic.previous_target_known, true);assert.ok(intent.diagnostic.modelled_prior_hold_ms >= 300);
});

test('v4 reports finite preferred progress separately from final guard choice without food identities', () => {
  const control = createLatencyAwareResourceGrowthController(), player = own();
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player], food: [{id: 9901, x: 300, y: 0, value: 1}]};
  const first = control(state, 1).diagnostic;
  assert.equal(first.target_generation, 1);assert.equal(first.target_age_ms, 0);assert.equal(first.preferred_mode, 'food_path');
  assert.equal(first.preferred_path_cost, 160);assert.equal(first.target_distance, 160);assert.equal(first.nearest_food_distance, 160);
  assert.equal(first.guard_override, false);assert.equal(first.previous_target_known, false);
  state.elapsed_ms = 1000;player.x = 149;
  const next = control(state, 1).diagnostic;
  assert.equal(next.target_generation, 1);assert.equal(next.target_age_ms, 1000);assert.equal(next.target_distance, 151);
  assert.equal(next.preferred_path_cost, 151);assert.equal(JSON.stringify(next).includes('9901'), false);
});

test('bounded competition leaves a held loop for a materially cheaper newly observed forward pickup', () => {
  const control = createLatencyAwareResourceGrowthController({retainedTargetCompetition: true}), frozen = createLatencyAwareResourceGrowthController(), player = own({score: 54});
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player],
    food: [{id: 1, x: 300, y: 0, value: 1}]};
  assert.equal(control(state, 1).diagnostic.food_x, 300);frozen(state, 1);
  // Two public poses exercise the retained-food seam, without inventing an
  // authoritative trajectory or claiming that every cost rise is a wrap.
  Object.assign(player, {x: 200, angle: Math.PI / 2});
  state.food.push({id: 2, x: 200, y: 15, value: 1});state.elapsed_ms = 2000;
  const before = structuredClone(state), next = control(state, 1);
  const retained = frozen(state, 1).diagnostic;
  assert.equal(retained.food_x, 300);assert.equal(retained.command_safe, true);assert.equal(retained.guard_override, false);
  assert.ok(retained.preferred_path_cost > 500, 'the old held route remains feasible rather than entering fallback');
  assert.equal(next.diagnostic.food_x, 200, 'a feasible held turn must not indefinitely exclude a fifteen-unit forward pickup');
  assert.equal(next.diagnostic.food_y, 15);assert.equal(next.diagnostic.target_generation, 2);
  assert.ok(next.diagnostic.preferred_path_cost < 16);assert.equal(next.diagnostic.guard_override, false);
  assert.equal(next.boost, false);assert.deepEqual(state, before);
});

test('competition retains its target during the first second and through small cost improvements', () => {
  const control = createLatencyAwareResourceGrowthController({retainedTargetCompetition: true}), player = own();
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player],
    food: [{id: 1, x: 300, y: 0, value: 1}]};
  control(state, 1);state.food.push({id: 2, x: 155, y: 0, value: 1});state.elapsed_ms = 500;
  assert.equal(control(state, 1).diagnostic.food_x, 300, 'target acquisition starts the bounded comparison interval');
  state.elapsed_ms = 1000;assert.equal(control(state, 1).diagnostic.food_x, 155);
  state.food = [{id: 2, x: 300, y: 0, value: 1}, {id: 3, x: 290, y: 0, value: 1}];state.elapsed_ms = 2000;
  assert.equal(control(state, 1).diagnostic.food_x, 300, 'ten-unit improvements must not churn retained targets');
});

test('materially cheaper alternative food may use the opposite held sign without changing frozen v4', () => {
  const control = createLatencyAwareResourceGrowthController({retainedTargetCompetition: true}), frozen = createLatencyAwareResourceGrowthController(), player = own({score: 54});
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player],
    food: [{id: 1, x: 300, y: 0, value: 1}]};
  assert.equal(control(state, 1).diagnostic.turn_sign, -1);frozen(state, 1);
  Object.assign(player, {x: 200, angle: Math.PI / 2});state.elapsed_ms = 2000;
  state.food.push({id: 2, x: 180, y: 80, value: 1});
  const next = control(state, 1).diagnostic, previous = frozen(state, 1).diagnostic;
  assert.equal(previous.food_x, 300);assert.equal(previous.turn_sign, -1);assert.equal(previous.guard_override, false);
  assert.equal(next.food_x, 180);assert.equal(next.turn_sign, 1);assert.ok(next.preferred_path_cost < 83);
  assert.equal(next.guard_override, false);assert.equal(next.command_safe, true);
});

test('distinct unimpeded coiling peer remains in a small ordinary turning region without food, boost or state writes', () => {
  const control = createCoilingPeerController(), player = own(), center = {x: player.x, y: player.y + 30};
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player], food: []};
  let extent = 0;
  // Narrow unimpeded original90-speed/30-radius discrete motion model. This
  // isolates the role's spatial request; it is not an engine or quality run.
  for (let at = 0; at < 30000; at += 200) {
    const before = structuredClone(state), intent = control(state, 1);
    assert.deepEqual(state, before);assert.equal(intent.boost, false);assert.equal(intent.diagnostic.command_safe, undefined);
    for (let tick = 0; tick < 4; tick++) {
      const delta = Math.atan2(Math.sin(intent.angle - player.angle), Math.cos(intent.angle - player.angle));
      player.angle += Math.max(-.15, Math.min(.15, delta));
      player.x += 4.5 * Math.cos(player.angle);player.y += 4.5 * Math.sin(player.angle);
      extent = Math.max(extent, Math.hypot(player.x - center.x, player.y - center.y));
    }
    state.elapsed_ms += 200;
  }
  assert.ok(extent < 34, `unimpeded coiling must not sweep the collector's outer food region: ${extent}`);
  assert.equal(control(null, 1), null);
  state.players.push({user_id: 2, x: player.x + 15, y: player.y, body: [{x: player.x + 15, y: player.y}]});
  const nearby = control(state, 1);
  assert.ok(Math.abs(Math.atan2(Math.sin(nearby.angle - player.angle), Math.cos(nearby.angle - player.angle)) - 1) < 1e-10,
    'this ordinary peer keeps coiling when another head is near; the real engine may still collide/return it');
  assert.equal(nearby.diagnostic.command_safe, undefined, 'ordinary role makes no safety guarantee');
});

test('bounded no-progress retirement releases a cheap weighted held loop and prevents immediate reselection', () => {
  const control = createLatencyAwareResourceGrowthController({retainedTargetCompetition: true, retainedTargetProgress: true}), player = own({score: 54});
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player],
    food: [{id: 1, x: 300, y: 0, value: 10}]};
  assert.equal(control(state, 1).diagnostic.food_x, 300);
  state.food.push({id: 2, x: 140, y: 100, value: 1});state.elapsed_ms = 1000;
  assert.equal(control(state, 1).diagnostic.food_x, 300, 'normal bounded competition still preserves the cheaper held target');
  state.elapsed_ms = 2500;assert.equal(control(state, 1).diagnostic.food_x, 300, 'a short legitimate turn is not an age-only timeout');
  state.elapsed_ms = 3500;const before = structuredClone(state), alternative = control(state, 1).diagnostic;
  assert.equal(alternative.food_x, 140, 'indefinitely feasible weighted cost must not override absent observed pickup progress');
  assert.equal(alternative.food_y, 100);assert.equal(alternative.guard_override, false);
  state.elapsed_ms = 4500;assert.equal(control(state, 1).diagnostic.food_x, 140, 'retired target cannot win back the next comparison');
  assert.deepEqual(before.food, state.food);assert.equal(player.score, 54);
  state.elapsed_ms = 14500;assert.equal(control(state, 1).diagnostic.food_x, 300, 'cooldown expires on public game elapsed time');
});

test('steady observed pickup progress keeps a valuable target and a death clears old-position retirement', () => {
  const control = createLatencyAwareResourceGrowthController({retainedTargetCompetition: true, retainedTargetProgress: true}), player = own({score: 54});
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player],
    food: [{id: 1, x: 300, y: 0, value: 10}, {id: 2, x: 140, y: 100, value: 1}]};
  control(state, 1);
  for (let step = 1; step <= 3; step++) {
    state.elapsed_ms = step * 2500;player.x += 9;
    assert.equal(control(state, 1).diagnostic.food_x, 300, 'five-unit progress resets the stall window despite a long total target age');
  }
  state.elapsed_ms = 11000;assert.equal(control(state, 1).diagnostic.food_x, 140);
  state.elapsed_ms = 11200;player.deaths = 1;
  assert.equal(control(state, 1).diagnostic.food_x, 300, 'a return chooses afresh rather than retaining exclusions from its old location');
});

test('replanning the same food with the other sign is not observed pickup progress', () => {
  const control = createLatencyAwareResourceGrowthController({retainedTargetCompetition: true, retainedTargetProgress: true}), player = own({x: 350, angle: -Math.PI / 2, score: 54});
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player],
    food: [{id: 1, x: 300, y: 0, value: 10}, {id: 2, x: 140, y: 100, value: 1}]};
  assert.equal(control(state, 1).diagnostic.turn_sign, -1);
  state.elapsed_ms = 2500;player.angle = Math.PI / 2;
  const replanned = control(state, 1).diagnostic;
  assert.equal(replanned.food_x, 300);assert.equal(replanned.turn_sign, 1);
  state.elapsed_ms = 3500;
  assert.equal(control(state, 1).diagnostic.food_x, 140, 'route generation changes do not restart the physical-distance stall window');
});

test('a lone retired food receives a fresh progress window after its cooldown expires', () => {
  const control = createLatencyAwareResourceGrowthController({retainedTargetCompetition: true, retainedTargetProgress: true}), player = own();
  const state = {elapsed_ms: 0, arena_radius: 400, rules_version: 'snake-configured-steering-rules-v1', players: [player], food: [{id: 1, x: 300, y: 0, value: 1}]};
  control(state, 1);state.elapsed_ms = 3500;assert.equal(control(state, 1).diagnostic.mode, 'safe_turn');
  state.elapsed_ms = 14000;assert.equal(control(state, 1).diagnostic.food_x, 300);
  state.elapsed_ms = 14200;assert.equal(control(state, 1).diagnostic.food_x, 300, 'expired retirement may retry instead of inheriting the old stall age');
});

test('legacy-contract controller debug retains earned food through delayed sampled inputs and a moving practice rival', () => {
  const profile = {...base, game_release: '0.2.0', rules_version: 'snake-configured-steering-rules-v1', max_players: 2,
    camera: 'own-follow-520', movement_version: 'size-aware-radius-v1', turn_radius_base: 30, turn_radius_length_divisor: 8, turn_radius_arena_divisor: 4};
  let calls = 0, rng = 107;
  const s = createPractice(profile, () => {
    if (calls++ < 80) return calls % 2 ? (145.5 / 397) ** 2 : .5;
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;return rng / 2 ** 32;
  });
  const control = createGuardedResourceGrowthController({rivalPolicy: 'practice-150'}), history = [{at: 0, state: snapshot(s)}], queue = [];
  assert.equal(control(snapshot(s), 1).diagnostic.rival_speed_bound, 150);
  let rivalBoosts = 0;
  assert.deepEqual(s.players.map(player => player.score), [0, 0]);
  for (let at = 0; at < 30000; at += 50) {
    if (at % 200 === 0) queue.push({due: at + 50, intent: control(history.findLast(row => row.at <= Math.max(0, at - 100)).state, 1)});
    while (queue.length && queue[0].due <= at) {const {intent} = queue.shift();input(s, intent.angle, intent.boost);}
    advance(s, at + 50, true);history.push({at: at + 50, state: snapshot(s)});if (history.length > 5) history.shift();
    if (s.players[1].boosting) rivalBoosts++;
    if (at === 0) assert.equal(s.players[0].score, 40, 'all mass must be earned by real first-tick food pickups');
  }
  assert.equal(s.players[0].deaths, 0, 'debug fixture must not lose earned mass to delayed controller reversals or moving heads');
  assert.ok(s.players[0].score >= 40);
  assert.ok(rivalBoosts > 0, 'existing practice bot really uses its separately bounded150-speed policy');
  assert.throws(() => createGuardedResourceGrowthController({rivalPolicy: 'arbitrary'}), /exact_guarded_rival_policy/);
});
