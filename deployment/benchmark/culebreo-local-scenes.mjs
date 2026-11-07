// Private local baseline aggregates. No raw frames, identities or credentials.
import {boundedControllerDiagnostic} from './culebreo-death-trace.mjs';
import {createSnapshotAgeWindow} from './culebreo-age-window.mjs';
export function localBaselineTarget({database, port}) {
  if (!/^juegamuchachon_e2e_spec97_i98(?:_[a-z0-9]+)?$/.test(database || '') ||
      !/^[1-9][0-9]{3,4}$/.test(String(port)) || Number(port) > 65535)
    throw new Error('owned_local_baseline_required');
  return {database, port: Number(port), origin: `http://127.0.0.1:${port}`};
}

// Serialized into the owned browser. Age uses its monotonic arrival clock;
// it is neither server-state age nor one-way network delay.
export function createSceneMeasurements({snapshotAgeWindow = false} = {}) {
  const ageWindow = snapshotAgeWindow ? createSnapshotAgeWindow() : null;
  const range = () => ({min: null, max: null});
  const add = (r, n) => {if (Number.isFinite(n)) {r.min = r.min === null ? n : Math.min(r.min, n); r.max = r.max === null ? n : Math.max(r.max, n);}};
  const result = {snapshots: 0, dropped_samples: 0, samples: [], bands: {small: 0, medium: 0, long: 0},
    participants: range(), food: range(), body_points_per_player: range(), total_body_points: range(),
    snapshot_arrival_gap_ms: range(), draw_snapshot_arrival_age_ms: range(), camera_offset_world: range()};
  let current = null, arrived = null, sampled = -Infinity, diagnosticErrors = 0;
  const legacy = {
    observe(state, at) {
      if (!state || state.status !== 'running' || !Array.isArray(state.players) || !state.players.length ||
          !Array.isArray(state.food) || !Number.isFinite(at) || at < 0 ||
          !Number.isFinite(state.elapsed_ms) || state.elapsed_ms < 0 ||
          current && (state.elapsed_ms <= current.elapsed_ms || at < arrived)) return false;
      if (arrived !== null) add(result.snapshot_arrival_gap_ms, at - arrived);
      current = state; arrived = at; result.snapshots++;
      add(result.participants, state.players.length); add(result.food, state.food.length);
      state.players.forEach(p => add(result.body_points_per_player, p.body.length));
      add(result.total_body_points, state.players.reduce((n, p) => n + p.body.length, 0));
      return true;
    },
    draw(canvas, at, user, intent = null, controller = null) {
      if (!current || !Number.isFinite(at) || at < arrived) return;
      const own = current.players.find(p => String(p.user_id) === String(user));
      if (!own) return;
      add(result.draw_snapshot_arrival_age_ms, at - arrived);
      const x = Number(canvas.dataset.cameraX), y = Number(canvas.dataset.cameraY);
      add(result.camera_offset_world, Math.hypot(x - own.x, y - own.y));
      if (current.elapsed_ms - sampled < 1000) return true;
      sampled = current.elapsed_ms;
      if (result.samples.length >= 310) {result.dropped_samples++; return true;}
      const rect = canvas.getBoundingClientRect(), scale = Number(canvas.dataset.cameraCssScale);
      const band = own.body.length <= 10 ? 'small' : own.body.length <= 30 ? 'medium' : 'long';
      result.bands[band]++;
      result.samples.push({elapsed_ms: current.elapsed_ms, own_score: own.score, own_body_points: own.body.length,
        own_x: own.x, own_y: own.y, own_angle: own.angle, authoritative_seq: current.sequences?.[user] ?? null,
        camera_x: x, camera_y: y, intent: intent ? {angle: intent.angle, boost: intent.boost, seq: intent.seq} : null,
        controller: boundedControllerDiagnostic(controller),
        own_body_arc: own.body.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - own.body[i].x, p.y - own.body[i].y), 0),
        participants: current.players.length, total_body_points: current.players.reduce((n, p) => n + p.body.length, 0),
        food: current.food.length, nearby_opponents: current.players.filter(p => p !== own && Math.hypot(p.x - own.x, p.y - own.y) <= 260).length,
        visible_heads: scale > 0 ? current.players.filter(p => Math.abs(p.x - x) * scale <= rect.width / 2 && Math.abs(p.y - y) * scale <= rect.height / 2).length : null,
        backing_width: canvas.width, backing_height: canvas.height, backing_pixels: canvas.width * canvas.height,
        css_width: rect.width, css_height: rect.height, band});
      return true;
    },
  };
  return {
    observe(state, at, source = 0) {
      const accepted = legacy.observe(state, at);
      try {ageWindow?.arrival(state, at, source, accepted);} catch {diagnosticErrors++;}
      return accepted;
    },
    draw(canvas, at, user, intent = null, controller = null, clearStart = null) {
      const eligible = legacy.draw(canvas, at, user, intent, controller);
      if (eligible) {try {ageWindow?.draw(current.elapsed_ms, arrived, at, clearStart);} catch {diagnosticErrors++;}}
    },
    report: () => ({...structuredClone(result), ...(ageWindow ? {snapshot_age_window: {...ageWindow.report(), diagnostic_errors: diagnosticErrors}} : {})}),
  };
}
