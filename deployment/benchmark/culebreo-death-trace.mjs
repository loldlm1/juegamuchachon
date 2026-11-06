// Private observer only: fixed, derived public-state windows, never raw frames.
// No actor IDs, food IDs, request bodies or authoritative cause attribution.
export function createDeathTransitionTrace() {
  const ring = [], events = [];let lastElapsed = -1, lastDeaths = null, dropped = 0;
  const requestCounts = {total: 0, safe: 0, safety_unavailable: 0, unspecified: 0};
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
      const d = value.diagnostic;
      requestCounts.total++;requestCounts[d?.command_safe === true ? 'safe' : d?.command_safe === false ? 'safety_unavailable' : 'unspecified']++;
      if (['food_path', 'safe_turn', 'outer_orbit'].includes(d?.mode)) {
        requested.diagnostic = {mode: d.mode};
        for (const key of ['food_x', 'food_y', 'turn_sign', 'turn_radius', 'command_clearance', 'rival_speed_bound'])
          if (Number.isFinite(d[key])) requested.diagnostic[key] = d[key];
        if (typeof d.command_safe === 'boolean') requested.diagnostic.command_safe = d.command_safe;
      }
    },
    sent(value) {
      if (Number.isFinite(value?.angle) && typeof value.boost === 'boolean' && Number.isInteger(value.seq))
        sent = {angle: value.angle, boost: value.boost, seq: value.seq};
    },
    ack(seq) {if (Number.isInteger(seq)) acknowledged = seq;},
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
      before_limit: 8, after_limit: 2, event_limit: 16, dropped_events: dropped, request_counts: {...requestCounts}, events: structuredClone(events)})
  };
}
