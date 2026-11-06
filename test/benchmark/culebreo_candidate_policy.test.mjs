import test from 'node:test';
import assert from 'node:assert/strict';
import {localReplayPolicy, validateReplayManifest} from '../../deployment/benchmark/culebreo-replay-policy.mjs';

const original = {selection: 'original-0.2.0', database: 'juegamuchachon_e2e_spec97_i98_extension', port: '4498'};
const candidate = {selection: 'feedback-0.5.0', database: 'juegamuchachon_e2e_spec97_i107', port: '4507'};
const manifest = (name, rules) => ({schema: 'jm-benchmark-actors-v1', run_id: '00000000-0000-4000-8000-000000000107',
  profile: {name, competitors: 12, lobbies: 0, seats: 12, duration_ms: 300000, rules, input_hz: 5},
  actors: Array.from({length: 12}, (_, i) => ({id: i + 1})), rooms: ['00000000-0000-4000-8000-000000000001']});

test('original and feedback replay policies select exact independent owned loopback targets', () => {
  const old = localReplayPolicy(original), next = localReplayPolicy(candidate);
  assert.equal(old.rules, 'snake-configured-steering-rules-v1');
  assert.equal(old.game_release, '0.2.0');
  assert.equal(old.origin, 'http://127.0.0.1:4498');
  assert.equal(next.rules, 'snake-configured-feedback-rules-v1');
  assert.equal(next.game_release, '0.5.0');
  assert.equal(next.origin, 'http://127.0.0.1:4507');
  for (const invalid of [{...candidate, selection: 'latest'}, {...candidate, selection: '0.6.0'},
    {...candidate, database: original.database}, {...original, database: candidate.database},
    {...candidate, database: 'juegamuchachon_dev'}, {...candidate, port: '65536'}, {...candidate, port: '04507'}])
    assert.throws(() => localReplayPolicy(invalid), /owned_local_replay/);
});

test('an explicit candidate manifest cannot qualify as the original-source cohort or silently alter its workload', () => {
  const old = localReplayPolicy(original), next = localReplayPolicy(candidate);
  const before = manifest('snake12', old.rules), after = manifest('snake12-feedback', next.rules);
  assert.equal(validateReplayManifest(before, old), true);
  assert.equal(validateReplayManifest(after, next), true);
  assert.equal(validateReplayManifest(before, next), false);
  assert.equal(validateReplayManifest(after, old), false);
  for (const bad of [{...after, actors: after.actors.slice(1)}, {...after, actors: [...after.actors.slice(1), after.actors[1]]},
    {...after, rooms: []}, {...after, profile: {...after.profile, duration_ms: 30000}},
    {...after, profile: {...after.profile, input_hz: 10}}, {...after, profile: {...after.profile, rules: 'unreviewed'}}])
    assert.equal(validateReplayManifest(bad, next), false);
});
