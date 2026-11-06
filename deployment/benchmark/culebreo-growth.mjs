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
