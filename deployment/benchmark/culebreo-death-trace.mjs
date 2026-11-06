// Private observer only: fixed, derived public-state windows, never raw frames.
// No actor IDs, food IDs, request bodies or authoritative cause attribution.
export function boundedControllerDiagnostic(value) {
  const modes = ['food_path', 'safe_turn', 'outer_orbit'];
  if (!modes.includes(value?.mode)) return null;
  const result = {mode: value.mode};
  if (modes.includes(value.preferred_mode)) result.preferred_mode = value.preferred_mode;
  if (['none', 'boundary_or_body', 'future_head'].includes(value.preferred_rejection)) result.preferred_rejection = value.preferred_rejection;
  if (['point_tangent', 'circle_tangent'].includes(value.path_kind)) result.path_kind = value.path_kind;
  for (const key of ['food_x', 'food_y', 'turn_sign', 'turn_radius', 'command_clearance', 'rival_speed_bound',
    'target_generation', 'target_age_ms', 'target_distance', 'preferred_path_cost', 'nearest_food_distance',
    'modelled_prior_hold_ms', 'observed_arrival_age_ms', 'transport_epoch', 'prior_sent_seq', 'prior_acknowledged_seq', 'decision_compute_ms'])
    if (Number.isFinite(value[key])) result[key] = value[key];
  for (const key of ['command_safe', 'guard_evaluated', 'guard_override', 'previous_target_known']) if (typeof value[key] === 'boolean') result[key] = value[key];
  return result;
}
export function createDeathTransitionTrace() {
  const ring = [], events = [];let lastElapsed = -1, lastDeaths = null, dropped = 0;
  const requestCounts = {total: 0, safe: 0, safety_unavailable: 0, guard_not_evaluated: 0, unspecified: 0};
  const modeCounts = () => ({food_path: 0, safe_turn: 0, outer_orbit: 0, unspecified: 0});
  const controllerCounts = {preferred: modeCounts(), final: modeCounts(), overrides: 0, previous_target_unknown: 0,
    preferred_rejections: {none: 0, boundary_or_body: 0, future_head: 0, unspecified: 0}};
  const pathCosts = {samples: 0, min: null, max: null, same_target_increases: 0, same_target_large_increases: 0, large_increase_threshold: 100};
  let lastPath = null;
  let requested = null, sent = null, acknowledged = null;
  const finite = value => Number.isFinite(value) ? value : null;
  const actor = player => Object.fromEntries(['x', 'y', 'angle', 'score', 'deaths', 'protected_ms',
    'last_loss', 'last_drop', 'last_collision_ms'].map(key => [key, finite(player[key])]));
  const gap = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, square = dx * dx + dy * dy;
    const t = square ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / square)) : 0;
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  };
  return {
    requested(value) {
      if (!Number.isFinite(value?.angle) || typeof value.boost !== 'boolean') return;
      requested = {angle: value.angle, boost: value.boost};
      const d = boundedControllerDiagnostic(value.diagnostic);
      requestCounts.total++;requestCounts[d?.guard_evaluated === false ? 'guard_not_evaluated' : d?.command_safe === true ? 'safe' : d?.command_safe === false ? 'safety_unavailable' : 'unspecified']++;
      controllerCounts.preferred[d?.preferred_mode ?? 'unspecified']++;controllerCounts.final[d?.mode ?? 'unspecified']++;
      controllerCounts.preferred_rejections[d?.preferred_rejection ?? 'unspecified']++;
      if (d?.guard_override) controllerCounts.overrides++;if (d?.previous_target_known === false) controllerCounts.previous_target_unknown++;
      if (Number.isFinite(d?.preferred_path_cost)) {
        const cost = d.preferred_path_cost;pathCosts.samples++;pathCosts.min = Math.min(pathCosts.min ?? cost, cost);pathCosts.max = Math.max(pathCosts.max ?? cost, cost);
        if (lastPath && lastPath.generation === d.target_generation) {
          if (cost > lastPath.cost) pathCosts.same_target_increases++;
          if (cost - lastPath.cost > 100) pathCosts.same_target_large_increases++;
        }
        lastPath = {generation: d.target_generation, cost};
      } else lastPath = null;
      if (d) requested.diagnostic = d;
    },
    sent(value) {
      if (Number.isFinite(value?.angle) && typeof value.boost === 'boolean' && Number.isInteger(value.seq))
        sent = {angle: value.angle, boost: value.boost, seq: value.seq};
    },
    ack(seq) {if (Number.isInteger(seq)) acknowledged = seq;},
    latest: () => structuredClone(requested?.diagnostic ?? null),
    observe(state, user) {
      const own = state?.players?.find(player => String(player.user_id) === String(user));
      if (state?.status !== 'running' || !own || !Number.isFinite(state.elapsed_ms) || state.elapsed_ms <= lastElapsed) return;
      const peers = state.players.filter(player => player !== own);
      const divisor = ['snake-configured-coiling-rules-v1', 'snake-configured-feedback-rules-v1'].includes(state.rules_version) ? 16 : 2;
      const radius = Math.min(state.arena_radius / (divisor === 16 ? 10 : 4), 30 + own.score / divisor);
      const segmentDistances = peers.flatMap(player => player.body.slice(1).map((point, i) => gap(own, player.body[i], point)));
      const sample = {elapsed_ms: state.elapsed_ms, own: actor(own), peers: peers.map(actor), requested: structuredClone(requested),
        sent: structuredClone(sent), acknowledged_seq: acknowledged, authoritative_seq: finite(state.sequences?.[user]),
        geometry: {boundary_clearance: state.arena_radius - 8 - Math.hypot(own.x, own.y),
          nearest_foreign_segment: segmentDistances.length ? Math.min(...segmentDistances) : null,
          nearest_foreign_head: peers.length ? Math.min(...peers.map(player => Math.hypot(player.x - own.x, player.y - own.y))) : null,
          turn_radius: radius, turn_circle_extents: [-1, 1].map(sign =>
            Math.hypot(own.x - sign * radius * Math.sin(own.angle), own.y + sign * radius * Math.cos(own.angle)) + radius)}};
      for (const event of events) if (event.after.length < 2) event.after.push(structuredClone(sample));
      if (lastDeaths !== null && own.deaths > lastDeaths) {
        if (events.length < 16) events.push({deaths: own.deaths, cause: 'unknown_public_transition',
          before: structuredClone(ring), after: [structuredClone(sample)]});
        else dropped++;
      }
      ring.push(sample);if (ring.length > 8) ring.shift();
      lastElapsed = state.elapsed_ms;lastDeaths = own.deaths;
    },
    report: () => ({scope: 'bounded public snapshots; causes remain unknown without authoritative feedback',
      before_limit: 8, after_limit: 2, event_limit: 16, dropped_events: dropped, request_counts: {...requestCounts},
      controller_counts: structuredClone(controllerCounts), path_cost_statistics: {...pathCosts}, events: structuredClone(events)})
  };
}
