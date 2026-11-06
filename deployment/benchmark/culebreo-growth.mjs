// Local workload correction after the nearest-food generator failed to grow a
// long body. Only ordinary requested heading changes; no game state mutation.
export function createGrowthController() {
  let side = null;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  return (state, user) => {
    const own = state?.players?.find(p => String(p.user_id) === String(user));
    if (!own) return null;
    side ??= own.x >= 0 ? 1 : -1;
    // Read the original 0.2.0 turning envelope for reachable-food selection.
    // These are generator observations, never server tuning or saved rules.
    const radius = Math.min(state.arena_radius / 4, 30 + own.score / 2);
    const edge = Math.hypot(own.x, own.y) > state.arena_radius - radius - 50;
    if (edge) return {angle: Math.atan2(-own.y, side * state.arena_radius * .35 - own.x), boost: false};
    const options = state.food.filter(f => f.x * side > 20).map(food => {
      const dx = food.x - own.x, dy = food.y - own.y, distance = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx), delta = Math.abs(wrap(angle - own.angle));
      const reachable = delta < 1.25 && distance >= 2 * radius * Math.sin(delta);
      const blocked = state.players.some(p => p !== own && p.body.some(b => Math.hypot(b.x - food.x, b.y - food.y) < 45));
      return {angle: distance < 12 ? own.angle : angle, cost: distance + delta * 45, reachable: reachable && !blocked};
    }).filter(f => f.reachable).sort((a, b) => a.cost - b.cost);
    return {angle: wrap(options[0]?.angle ?? own.angle + .55), boost: false};
  };
}

// Distinct ordinary long-resource workload, preserving the original controller
// above. Follow observed food using the original saved turning envelope, across
// both halves. No initializer, time, food, score, body or outcome writes.
export function createExtendedGrowthController() {
  let selected = null, deaths = null;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const positive = a => (a % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  return (state, user) => {
    const own = state?.players?.find(p => String(p.user_id) === String(user));
    if (!own || !Number.isFinite(state.arena_radius) || !Array.isArray(state.food)) return null;
    if (own.deaths !== deaths) {selected = null; deaths = own.deaths;}
    const radius = Math.min(state.arena_radius / 4, 30 + own.score / 2);
    const distance = Math.hypot(own.x, own.y);
    const outward = own.x * Math.cos(own.angle) + own.y * Math.sin(own.angle);
    if (distance > state.arena_radius - radius - 55 && outward > 0) {
      selected = null;
      return {angle: Math.atan2(-own.y, -own.x), boost: false};
    }
    const paths = food => [-1, 1].map(sign => {
      const x = own.x - sign * radius * Math.sin(own.angle), y = own.y + sign * radius * Math.cos(own.angle);
      const d = Math.hypot(food.x - x, food.y - y);
      if (d <= radius + 1) return null;
      const start = own.angle - sign * Math.PI / 2;
      const end = Math.atan2(food.y - y, food.x - x) - sign * Math.acos(radius / d);
      const arc = positive(sign * (end - start));
      // Reject an observed target whose turning arc leaves the real arena or
      // passes through an opponent. Own-body contact remains harmless.
      for (let i = 0; i <= 8; i++) {
        const a = start + sign * arc * i / 8, px = x + radius * Math.cos(a), py = y + radius * Math.sin(a);
        if (Math.hypot(px, py) > state.arena_radius - 16 || state.players.some(p => p !== own &&
            p.body.some((b, index) => index % 3 === 0 && Math.hypot(b.x - px, b.y - py) < 24))) return null;
      }
      if (state.players.some(p => p !== own && p.body.some(b => Math.hypot(b.x - food.x, b.y - food.y) < 30))) return null;
      return {food, cost: radius * arc + Math.sqrt(d * d - radius * radius),
        angle: arc < .18 ? Math.atan2(food.y - own.y, food.x - own.x) : own.angle + sign};
    }).filter(Boolean).sort((a, b) => a.cost - b.cost)[0];
    let path = selected === null ? null : paths(state.food.find(f => f.id === selected) || {});
    if (!path || !Number.isFinite(path.cost)) path = state.food.map(paths).filter(Boolean).sort((a, b) => a.cost - b.cost)[0];
    selected = path?.food.id ?? null;
    return {angle: wrap(path?.angle ?? Math.atan2(-own.y, -own.x)), boost: false};
  };
}
