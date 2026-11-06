// Measurement-only policies. The original-source default never means "latest".
export function localReplayPolicy({selection = 'original-0.2.0', database, port} = {}) {
  const policies = {
    'original-0.2.0': {game_release: '0.2.0', rules: 'snake-configured-steering-rules-v1',
      manifest_name: 'snake12', operator: 'deployment/benchmark/culebreo-local.sh', database: /^juegamuchachon_e2e_spec97_i98(?:_[a-z0-9]+)?$/},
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
