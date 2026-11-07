import test from 'node:test';
import assert from 'node:assert/strict';
import {localReplayPolicy, headlessBrowserLaunch} from '../../deployment/benchmark/culebreo-replay-policy.mjs';

test('owned headless display isolation copies its child environment without changing parent or browser flags', () => {
  const parent = {DISPLAY: ':test-display', WAYLAND_DISPLAY: 'test-wayland', PRESERVED: 'sentinel'}, before = {...parent};
  for (const [selection, database] of [['original-0.2.0', 'juegamuchachon_e2e_spec97_i98'], ['feedback-0.5.0', 'juegamuchachon_e2e_spec97_i107'], ['feedback-0.5.1', 'juegamuchachon_e2e_spec97_i107'], ['feedback-0.5.2', 'juegamuchachon_e2e_spec97_i107']]) {
    const policy = localReplayPolicy({selection, database, port: '4498'}), result = headlessBrowserLaunch(policy, parent);
    assert.deepEqual(parent, before);
    assert.deepEqual(result.launch, {headless: true, env: {PRESERVED: 'sentinel'}});
    assert.equal(result.metadata.mode, 'owned-browser-child-display-isolation-v1');
    assert.equal(result.metadata.parent_display_present, true);
    assert.equal(result.metadata.parent_wayland_display_present, true);
    assert.equal(result.metadata.child_display_present, false);
    assert.equal(result.metadata.child_wayland_display_present, false);
    assert.doesNotMatch(JSON.stringify(result.metadata), /test-display|test-wayland|sentinel/);
  }
});

test('display repair refuses foreign, mismatched or unknown targets and retains absent-parent provenance', () => {
  const policy = localReplayPolicy({selection: 'original-0.2.0', database: 'juegamuchachon_e2e_spec97_i98', port: '4498'});
  for (const invalid of [{...policy, origin: 'https://elsewhere.invalid'}, {...policy, database: 'juegamuchachon_dev'},
    {...policy, selection: 'latest'}, {...policy, rules: 'unreviewed'}, {...policy, origin: 'http://user:password@127.0.0.1:4498'}])
    assert.throws(() => headlessBrowserLaunch(invalid, {}), /owned_local/);
  const result = headlessBrowserLaunch(policy, {PRESERVED: 'sentinel'});
  assert.equal(result.metadata.parent_display_present, false);assert.equal(result.metadata.parent_wayland_display_present, false);
  assert.deepEqual(result.launch.env, {PRESERVED: 'sentinel'});
});
