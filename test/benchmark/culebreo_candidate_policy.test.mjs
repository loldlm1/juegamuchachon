import test from 'node:test';
import assert from 'node:assert/strict';
import {localReplayPolicy, validateReplayManifest, withFinalInputObservations} from '../../deployment/benchmark/culebreo-replay-policy.mjs';

const original = {selection: 'original-0.2.0', database: 'juegamuchachon_e2e_spec97_i98_extension', port: '4498'};
const candidate = {selection: 'feedback-0.5.0', database: 'juegamuchachon_e2e_spec97_i107', port: '4507'};
const patch = {...candidate, selection: 'feedback-0.5.1'};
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

test('camera patch selection retains every controlled input and cannot relabel a saved feedback cohort', () => {
  const old = localReplayPolicy(candidate), next = localReplayPolicy(patch);
  assert.equal(next.game_release, '0.5.1');
  assert.equal(next.rules, old.rules);
  assert.equal(next.origin, old.origin);
  const saved = manifest('snake12-feedback', old.rules), fresh = manifest('snake12-camera', next.rules);
  assert.equal(validateReplayManifest(fresh, next), true);
  assert.equal(validateReplayManifest(saved, next), false);
  assert.equal(validateReplayManifest(fresh, old), false);
  assert.deepEqual({...fresh.profile, name: saved.profile.name}, saved.profile);
  assert.throws(() => localReplayPolicy({...patch, selection: 'feedback-0.5.3'}), /owned_local_replay/);
});

test('final input observations preserve every frozen active-play measurement and remain separate from histograms', () => {
  const measured = [{sent: 10, acked: 9, draws: 100, rejected: 0, terminal: 'pending_settlement', terminal_outcome: {players: [{score: 40, rank: 1}]},
    histograms: {draw_cpu: {count: 100, mean_ms: 1}, draw_interval: {mean_ms: 30}, matched_ack_rtt: {mean_ms: 20}},
    input_to_visible_response: {samples: 2, max_ms: 300}, activity: {score_gain_observations: 40}}];
  const latest = [{sent: 999, acked: 999, draws: 999, rejected: 99, terminal: 'settled', terminal_outcome: {players: [{score: 999, rank: 2}]},
    histograms: {draw_cpu: {count: 999, mean_ms: 999}, draw_interval: {mean_ms: 999}, matched_ack_rtt: {mean_ms: 999}},
    input_to_visible_response: {samples: 99, max_ms: 999}, activity: {score_gain_observations: 999}, raw_payload: 'must-never-copy',
    input_accounting: {sent: 10, acked: 9, rejected: 1, timeouts: 0, interrupted: 0, pending: 0, late_acked: 0, unresolved: 0},
    input_rejections: {limit: 16, terminal_pending_limit: 4, terminal_pending_lifetime_ms: 5000, first_terminal_at_ms: 100,
      reasons: {finished: 0, sequence: 0, invalid_input: 0, rate_limited: 0, unauthorized: 0, unavailable: 0, unmatched_topic: 1, other: 0},
      events: [{reason: 'unmatched_topic', sequence: 10, sent_at_ms: 90, reply_at_ms: 101, latest_public_status: 'pending_settlement', after_terminal: true}], dropped: 0}}];
  const before = structuredClone(measured), expectedFinal = structuredClone(latest[0]);
  latest[0].input_accounting.raw_payload = 'must-never-copy';latest[0].input_rejections.raw_payload = 'must-never-copy';
  latest[0].input_rejections.events[0].raw_payload = 'must-never-copy';
  const result = withFinalInputObservations(measured, latest);
  const preserved = Object.fromEntries(Object.keys(before[0]).map(key => [key, result[0][key]]));
  assert.deepEqual(preserved, before[0], 'off-play replies cannot replace Canvas, cadence, ACK, visible or activity measurements');
  assert.deepEqual(result[0].final_input_accounting, expectedFinal.input_accounting);
  assert.deepEqual(result[0].final_input_rejections, expectedFinal.input_rejections);
  assert.equal(result[0].raw_payload, undefined);assert.deepEqual(measured, before);
  latest[0].input_accounting.sent = 900;
  assert.equal(result[0].final_input_accounting.sent, 10, 'final metadata is a snapshot rather than a mutable report reference');
  assert.throws(() => withFinalInputObservations(measured, []), /matched_final_input/);
  assert.throws(() => withFinalInputObservations(measured, [{}]), /bounded_final_input/);
});

test('display patch has an exact additive selection and cannot relabel either saved candidate',()=>{
 const selected=localReplayPolicy({...candidate,selection:'feedback-0.5.2'});
 assert.equal(selected.game_release,'0.5.2');assert.equal(selected.manifest_name,'snake12-display');
 const fresh=manifest('snake12-display',selected.rules);
 assert.equal(validateReplayManifest(fresh,selected),true);
 for(const old of [candidate,patch]){
  const policy=localReplayPolicy(old);assert.equal(validateReplayManifest(fresh,policy),false);
  assert.equal(validateReplayManifest(manifest(policy.manifest_name,policy.rules),selected),false);
  assert.deepEqual({...selected,selection:policy.selection,game_release:policy.game_release,manifest_name:policy.manifest_name},policy);
 }
 assert.throws(()=>localReplayPolicy({...candidate,selection:'feedback-0.5.3'}),/owned_local_replay/);
});
