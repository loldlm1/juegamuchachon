import {Histogram} from './protocol.mjs';
// Measurement-only policies. The original-source default never means "latest".
export function localReplayPolicy({selection = 'original-0.2.0', database, port} = {}) {
  const policies = {
    'original-0.2.0': {game_release: '0.2.0', rules: 'snake-configured-steering-rules-v1',
      manifest_name: 'snake12', operator: 'deployment/benchmark/culebreo-local.sh', database: /^juegamuchachon_e2e_spec97_i98(?:_[a-z0-9]+)?$/},
    'feedback-0.5.2': {game_release: '0.5.2', rules: 'snake-configured-feedback-rules-v1',
      manifest_name: 'snake12-display', operator: 'deployment/benchmark/culebreo-candidate.sh', database: /^juegamuchachon_e2e_spec97_i107(?:_[a-z0-9]+)?$/},
    'feedback-0.5.1': {game_release: '0.5.1', rules: 'snake-configured-feedback-rules-v1',
      manifest_name: 'snake12-camera', operator: 'deployment/benchmark/culebreo-candidate.sh', database: /^juegamuchachon_e2e_spec97_i107(?:_[a-z0-9]+)?$/},
    'feedback-0.5.0': {game_release: '0.5.0', rules: 'snake-configured-feedback-rules-v1',
      manifest_name: 'snake12-feedback', operator: 'deployment/benchmark/culebreo-candidate.sh', database: /^juegamuchachon_e2e_spec97_i107(?:_[a-z0-9]+)?$/},
  };
  const policy = Object.hasOwn(policies, selection) ? policies[selection] : null;
  if (!policy || !policy.database.test(database || '') || !/^[1-9][0-9]{3,4}$/.test(String(port)) || Number(port) > 65535)
    throw new Error('owned_local_replay_required');
  return {...policy, selection, database, port: Number(port), origin: `http://127.0.0.1:${port}`};
}

export function validateReplayManifest(m, policy) {
  if (!m || m.schema !== 'jm-benchmark-actors-v1' || !/^[a-f0-9-]{36}$/.test(m.run_id || '') ||
      !Array.isArray(m.actors) || m.actors.length !== 12 ||
      !m.actors.every(a => Number.isSafeInteger(a?.id) && a.id > 0) || new Set(m.actors.map(a => a.id)).size !== 12 ||
      !Array.isArray(m.rooms) || m.rooms.length !== 1 || !/^[a-f0-9-]{36}$/.test(m.rooms[0] || '') ||
      !m.profile || Object.keys(m.profile).sort().join(',') !== 'competitors,duration_ms,input_hz,lobbies,name,rules,seats') return false;
  const expected = {name: policy.manifest_name, rules: policy.rules, competitors: 12, lobbies: 0,
    seats: 12, duration_ms: 300000, input_hz: 5};
  return Object.entries(expected).every(([key, value]) => m.profile[key] === value);
}

// Only this owned browser child loses desktop display variables. The parent,
// BEAM, PostgreSQL, binary, flags and private non-display settings are preserved.
export function headlessBrowserLaunch(policy, environment) {
  const checked = localReplayPolicy({selection: policy?.selection, database: policy?.database, port: policy?.port});
  if (policy.origin !== checked.origin || policy.rules !== checked.rules || policy.manifest_name !== checked.manifest_name)
    throw new Error('owned_local_browser_required');
  const env = {...environment};
  delete env.DISPLAY;delete env.WAYLAND_DISPLAY;
  return {launch: {headless: true, env}, metadata: {mode: 'owned-browser-child-display-isolation-v1',
    parent_display_present: Object.hasOwn(environment, 'DISPLAY'), parent_wayland_display_present: Object.hasOwn(environment, 'WAYLAND_DISPLAY'),
    child_display_present: false, child_wayland_display_present: false}};
}

// Keep the original active-play measurement snapshot. Only the bounded,
// explicitly named post-play input observations come from a later read.
export function withFinalInputObservations(measured, latest) {
  if (!Array.isArray(measured) || !Array.isArray(latest) || measured.length !== latest.length)
    throw new Error('matched_final_input_observations_required');
  const pick = (value, keys) => {
    if (!value || keys.some(key => !Object.hasOwn(value, key))) throw new Error('bounded_final_input_observations_required');
    return Object.fromEntries(keys.map(key => [key, structuredClone(value[key])]));
  };
  return measured.map((client, i) => {
    const accounting = pick(latest[i]?.input_accounting, ['sent', 'acked', 'late_acked', 'rejected', 'timeouts', 'interrupted', 'pending', 'unresolved']);
    const source = latest[i]?.input_rejections;
    if (!Array.isArray(source?.events) || source.events.length > 16) throw new Error('bounded_final_input_observations_required');
    const rejections = pick(source, ['limit', 'terminal_pending_limit', 'terminal_pending_lifetime_ms', 'first_terminal_at_ms', 'dropped']);
    rejections.reasons = pick(source.reasons, ['finished', 'sequence', 'invalid_input', 'rate_limited', 'unauthorized', 'unavailable', 'unmatched_topic', 'other']);
    rejections.events = source.events.map(event => pick(event, ['reason', 'sequence', 'sent_at_ms', 'reply_at_ms', 'latest_public_status', 'after_terminal']));
    return {...client, final_input_accounting: accounting, final_input_rejections: rejections};
  });
}

// Node-only, fixed-role aggregation of the existing controller-duration sample.
// No clock reads, state/intent references, scheduling or controller policy lives here.
export function createControllerDecisionMeasurements() {
  const roles = {main: new Histogram(), peer: new Histogram()};
  return {
    observe(role, duration) {
      return Object.hasOwn(roles, role) ? roles[role].add(duration) : false;
    },
    report() {
      return {clock: 'Node performance.now; existing controller callback only, excludes state-read and dispatch awaits',
        scope: 'every completed already-timed controller call by fixed role; no per-call samples or state',
        roles: Object.fromEntries(Object.entries(roles).map(([role, histogram]) => [role,
          {...histogram.report(), sum_ms: histogram.sum, bucket_counts: [...histogram.bins]}]))};
    },
  };
}
