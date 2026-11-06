import {segmentDistance} from '../../assets/js/snake/practice_engine.ts';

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

const wrapped = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
const positiveAngle = angle => (angle % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
const pointDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function segmentGap(a, b, c, d) {
  const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  if (Math.max(a.x, b.x) >= Math.min(c.x, d.x) && Math.min(a.x, b.x) <= Math.max(c.x, d.x) &&
      Math.max(a.y, b.y) >= Math.min(c.y, d.y) && Math.min(a.y, b.y) <= Math.max(c.y, d.y) &&
      cross(a, b, c) * cross(a, b, d) <= 0 && cross(c, d, a) * cross(c, d, b) <= 0) return 0;
  return Math.min(segmentDistance(a, c, d), segmentDistance(b, c, d), segmentDistance(c, a, b), segmentDistance(d, a, b));
}
function observedRadius(state, own) {
  if (['snake-configured-steering-rules-v1', 'snake-configured-impulso-rules-v1'].includes(state.rules_version))
    return Math.min(state.arena_radius / 4, 30 + own.score / 2);
  if (['snake-configured-coiling-rules-v1', 'snake-configured-feedback-rules-v1'].includes(state.rules_version))
    return Math.min(state.arena_radius / 10, 30 + own.score / 16);
  throw new Error('supported_saved_growth_rules_required');
}
function observedClearance(state, own, points) {
  let travelled = 0;
  const others = state.players.filter(player => player !== own);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (Math.hypot(b.x, b.y) > state.arena_radius - 12) return false;
    for (const other of others) {
      if (travelled < 60 && segmentDistance(other, a, b) < 43) return false;
      for (let j = 1; j < other.body.length; j++) {
        const c = other.body[j - 1], d = other.body[j];
        if (Math.max(a.x, b.x) + 24 < Math.min(c.x, d.x) || Math.min(a.x, b.x) - 24 > Math.max(c.x, d.x) ||
            Math.max(a.y, b.y) + 24 < Math.min(c.y, d.y) || Math.min(a.y, b.y) - 24 > Math.max(c.y, d.y)) continue;
        if (segmentGap(a, b, c, d) < 24) return false;
      }
    }
    travelled += pointDistance(a, b);
  }
  return true;
}
function arcPoints(center, radius, start, arc, sign) {
  const n = Math.max(1, Math.ceil(radius * arc / 6));
  return Array.from({length: n + 1}, (_, i) => ({x: center.x + radius * Math.cos(start + sign * arc * i / n),
    y: center.y + radius * Math.sin(start + sign * arc * i / n)}));
}
function growthPaths(state, own, food, radius, sign) {
  const safeRadius = state.arena_radius - 12, distance = Math.hypot(food.x, food.y);
  const ratio = distance > safeRadius ? safeRadius / distance : 1;
  // A real pickup reaches11 units. The outermost natural center is397;
  // an observed head target at388 remains inside the actual392 head boundary.
  const goal = {x: food.x * ratio, y: food.y * ratio};
  const center = {x: own.x - sign * radius * Math.sin(own.angle), y: own.y + sign * radius * Math.cos(own.angle)};
  const start = own.angle - sign * Math.PI / 2, d = pointDistance(goal, center), paths = [];
  const add = (points, kind) => {
    if (!observedClearance(state, own, points)) return;
    const length = points.slice(1).reduce((sum, point, i) => sum + pointDistance(points[i], point), 0);
    paths.push({food: food.id, sign, points, kind, cost: length / (food.value || 1)});
  };
  if (d > radius + .01) {
    const tangent = Math.atan2(goal.y - center.y, goal.x - center.x) - sign * Math.acos(radius / d);
    const heading = tangent + sign * Math.PI / 2;
    const canExit = [-1, 1].some(turn => Math.hypot(goal.x - turn * radius * Math.sin(heading), goal.y + turn * radius * Math.cos(heading)) + radius <= safeRadius);
    if (canExit) add([...arcPoints(center, radius, start, positiveAngle(sign * (tangent - start)), sign), goal], 'point_tangent');
  }
  // Same-direction circle/straight/circle approach supplies a tangential exit
  // for outer food; there is no fixed inner territory or invented food point.
  const radial = Math.atan2(goal.y, goal.x);
  const targetCenter = {x: goal.x - radius * Math.cos(radial), y: goal.y - radius * Math.sin(radial)};
  const between = pointDistance(center, targetCenter);
  if (between > .01) {
    const heading = Math.atan2(targetCenter.y - center.y, targetCenter.x - center.x);
    const tangent = heading - sign * Math.PI / 2;
    const first = arcPoints(center, radius, start, positiveAngle(sign * (tangent - start)), sign);
    const second = arcPoints(targetCenter, radius, tangent, positiveAngle(sign * (radial - tangent)), sign);
    add([...first, ...second], 'circle_tangent');
  }
  return paths;
}

// Distinct v2 workload: stable observed food/sign, full foreign connectors and
// bounded heading-aware boundary paths. Actual saved curves are explicit inputs
// to the SAME policy on both artifacts; they are never written into the game.
function resourceGrowthController(stableFallback = false, progress = false, competition = false, requireProgress = false) {
  let selected = null, heldSign = null, deaths = null;
  let generation = 0, selectedAt = 0, comparedAt = -Infinity;
  let bestDistance = Infinity, progressedAt = 0, progressFood = null;
  const retired = new Map();
  return (state, user) => {
    const own = state?.players?.find(player => String(player.user_id) === String(user));
    if (!own) return null;
    if (own.deaths !== deaths) {selected = null; heldSign = null; progressFood = null; comparedAt = -Infinity; retired.clear(); deaths = own.deaths;}
    const radius = observedRadius(state, own);
    let choices = [];
    let held = null, nearest = Infinity;
    // One existing target-lookup pass also supplies bounded progress facts.
    for (const food of state.food) {if (food.id === selected) held = food;if (progress) nearest = Math.min(nearest, pointDistance(food, own));}
    if (requireProgress) {
      for (const [food, until] of retired) if (until <= state.elapsed_ms) retired.delete(food);
      if (held) {
        const distance = pointDistance(held, own);
        if (distance <= bestDistance - 5) {bestDistance = distance;progressedAt = state.elapsed_ms;}
        // A low value-weighted cost can otherwise retain a non-progressing
        // outer-food circuit forever. Retire only that observed target, using
        // a small bounded cooldown set rather than changing any route math.
        if (state.elapsed_ms - progressedAt >= 3000) {
          retired.set(held.id, state.elapsed_ms + 10000);
          if (retired.size > 8) retired.delete(retired.keys().next().value);
          held = null;progressFood = null;
        }
      }
    }
    const eligible = food => !requireProgress || !retired.has(food.id);
    if (held) choices = growthPaths(state, own, held, radius, heldSign);
    // v5 measurement policy only: a feasible retained turn can gain a whole
    // circle when its tangent is passed. At most once per observed second,
    // compare other food against the held route. The25%/30-unit hysteresis is
    // a declared collection policy, not a game rule or optimality claim.
    if (competition && choices.length && state.elapsed_ms - comparedAt >= 1000) {
      comparedAt = state.elapsed_ms;
      const heldCost = Math.min(...choices.map(path => path.cost));
      const alternatives = state.food.filter(food => food.id !== selected && eligible(food))
        .flatMap(food => [-1, 1].flatMap(sign => growthPaths(state, own, food, radius, sign)))
        .filter(path => path.cost <= heldCost * .75 && heldCost - path.cost >= 30);
      choices.push(...alternatives);
    }
    if (!choices.length) {
      choices = state.food.filter(eligible).flatMap(food => [-1, 1].flatMap(sign => growthPaths(state, own, food, radius, sign)));
      if (competition) comparedAt = state.elapsed_ms;
    }
    choices.sort((a, b) => a.cost - b.cost);
    const path = choices[0];
    if (path) {
      if (requireProgress && progressFood !== path.food) {
        bestDistance = pointDistance(state.food.find(food => food.id === path.food), own);progressedAt = state.elapsed_ms;progressFood = path.food;
      }
      if (progress && (selected !== path.food || heldSign !== path.sign)) {generation++;selectedAt = state.elapsed_ms;}
      selected = path.food; heldSign = path.sign;
      let remaining = 60, goal = path.points.at(-1);
      for (let i = 1; i < path.points.length; i++) {
        const a = path.points[i - 1], b = path.points[i], distance = pointDistance(a, b);
        if (distance >= remaining) {goal = {x: a.x + (b.x - a.x) * remaining / distance, y: a.y + (b.y - a.y) * remaining / distance}; break;}
        remaining -= distance;
      }
      const food = state.food.find(food => food.id === path.food);
      return {angle: Math.atan2(goal.y - own.y, goal.x - own.x), boost: false,
        diagnostic: {mode: 'food_path', food_x: food.x, food_y: food.y, turn_sign: path.sign, turn_radius: radius,
          ...(progress ? {target_generation: generation, target_age_ms: state.elapsed_ms - selectedAt, target_distance: pointDistance(food, own),
            preferred_path_cost: path.cost, path_kind: path.kind, nearest_food_distance: Number.isFinite(nearest) ? nearest : null} : {})}};
    }
    selected = null;
    const turns = [-1, 1].map(sign => {
      const center = {x: own.x - sign * radius * Math.sin(own.angle), y: own.y + sign * radius * Math.cos(own.angle)};
      const points = arcPoints(center, radius, own.angle - sign * Math.PI / 2, 1, sign);
      return {sign, safe: observedClearance(state, own, points), extent: Math.hypot(center.x, center.y) + radius};
    }).sort((a, b) => Number(b.safe) - Number(a.safe) || a.extent - b.extent);
    heldSign = (stableFallback ? turns.find(turn => turn.safe && turn.sign === heldSign) : null)?.sign ?? turns[0].sign;
    return {angle: wrapped(own.angle + heldSign), boost: false, diagnostic: {mode: 'safe_turn', turn_sign: heldSign, turn_radius: radius,
      ...(progress ? {nearest_food_distance: Number.isFinite(nearest) ? nearest : null} : {})}};
  };
}
export function createResourceGrowthController() {return resourceGrowthController();}

export function createOuterOrbitController() {
  return (state, user) => {
    const own = state?.players?.find(player => String(player.user_id) === String(user));
    if (!own) return null;
    const radial = Math.atan2(own.y, own.x), r = Math.hypot(own.x, own.y), target = state.arena_radius - 70;
    const correction = Math.max(-.5, Math.min(.5, Math.atan((r - target) / 80)));
    let angle = wrapped(radial + Math.PI / 2 + correction);
    if (state.rules_version) {
      const radius = observedRadius(state, own);
      const points = [own, {x: own.x + 45 * Math.cos(angle), y: own.y + 45 * Math.sin(angle)}];
      if (!observedClearance(state, own, points)) {
        const turns = [-1, 1].map(sign => {
          const center = {x: own.x - sign * radius * Math.sin(own.angle), y: own.y + sign * radius * Math.cos(own.angle)};
          return {sign, safe: observedClearance(state, own, arcPoints(center, radius, own.angle - sign * Math.PI / 2, 1, sign)), extent: Math.hypot(center.x, center.y) + radius};
        }).sort((a, b) => Number(b.safe) - Number(a.safe) || a.extent - b.extent);
        angle = wrapped(own.angle + turns[0].sign);
      }
    }
    return {angle, boost: false, diagnostic: {mode: 'outer_orbit'}};
  };
}

// v3 measurement policy: inspect the discrete 50ms motion that an ordinary
// command actually requests. Keep the frozen v2 controller available above.
function commandClearance(state, own, angle, rivalSpeed, model = {hold_ticks: 0, previous_angle: own.angle}) {
  const radius = observedRadius(state, own), turn = Math.min(.15, 4.5 / radius), points = [{...own}];
  let p = {...own}, physical = Infinity, head = Infinity;
  for (let tick = 0; tick < model.hold_ticks + 12; tick++) {
    const target = tick < model.hold_ticks ? model.previous_angle : angle;
    p = {...p, angle: wrapped(p.angle + Math.max(-turn, Math.min(turn, wrapped(target - p.angle))))};
    p.x += 4.5 * Math.cos(p.angle);p.y += 4.5 * Math.sin(p.angle);points.push(p);
    physical = Math.min(physical, state.arena_radius - 12 - Math.hypot(p.x, p.y));
    if (p.x * Math.cos(p.angle) + p.y * Math.sin(p.angle) > 0) {
      const extent = Math.min(...[-1, 1].map(sign =>
        Math.hypot(p.x - sign * radius * Math.sin(p.angle), p.y + sign * radius * Math.cos(p.angle)) + radius));
      physical = Math.min(physical, state.arena_radius - 12 - extent);
    }
  }
  for (let i = 1; i < points.length; i++) for (const other of state.players.filter(player => player !== own)) {
    // Declared rival policy: contact16, relative travel during100ms sampled
    // state age +50ms delivery, then the bounded peer travel along this path.
    head = Math.min(head, segmentDistance(other, points[i - 1], points[i]) - (16 + (90 + rivalSpeed) * .15 + rivalSpeed * .05 * i));
    for (let j = 1; j < other.body.length; j++)
      physical = Math.min(physical, segmentGap(points[i - 1], points[i], other.body[j - 1], other.body[j]) - 24);
  }
  return {physical, head, clearance: Math.min(physical, head)};
}
function guardedController(create, rivalPolicy, latencyAware = false) {
  const rivalSpeed = rivalPolicy === 'unboosted-90' ? 90 : rivalPolicy === 'practice-150' ? 150 : null;
  if (rivalSpeed === null) throw new Error('exact_guarded_rival_policy_required');
  const preferred = create();
  return (state, user, transport) => {
    const own = state?.players?.find(player => String(player.user_id) === String(user));
    if (!own) return null;
    const intent = preferred(state, user);
    const latest = transport?.latest_sent;
    const known = Number.isInteger(transport?.epoch) && transport.epoch > 0 && Number.isFinite(latest?.angle) && latest.boost === false &&
      Number.isInteger(latest.seq) && latest.seq > 0 && (transport.acknowledged_seq === latest.seq || state.sequences?.[user] >= latest.seq);
    const observedAge = Number.isFinite(transport?.snapshot_arrival_age_ms) && transport.snapshot_arrival_age_ms >= 0 ? transport.snapshot_arrival_age_ms : null;
    // Assumption, not a guaranteed network/acceptance bound:200ms retained
    // target allowance + observed arrival age +50ms local delivery allowance.
    // Actual rendered flush minimum is100ms, additionally gated by RAF/inFlight.
    const model = latencyAware ? {hold_ticks: Math.min(30, Math.ceil((250 + Math.min(observedAge ?? 100, 1000)) / 50)),
      previous_angle: known ? latest.angle : own.angle} : {hold_ticks: 0, previous_angle: own.angle};
    const modelDiagnostic = latencyAware ? {...intent.diagnostic, guard_evaluated: true, preferred_mode: intent.diagnostic.mode, previous_target_known: known, modelled_prior_hold_ms: model.hold_ticks * 50,
      observed_arrival_age_ms: observedAge, transport_epoch: transport?.epoch ?? null,
      prior_sent_seq: latest?.seq ?? null, prior_acknowledged_seq: transport?.acknowledged_seq ?? null} : {guard_evaluated: true};
    const current = commandClearance(state, own, intent.angle, rivalSpeed, model);
    if (current.clearance >= 0) return {...intent, diagnostic: {...intent.diagnostic, command_safe: true, command_clearance: current.clearance, rival_speed_bound: rivalSpeed,
      ...modelDiagnostic, ...(latencyAware ? {guard_override: false, preferred_rejection: 'none'} : {})}};
    const angles = [-1, 1].map(sign => ({angle: wrapped(own.angle + sign), sign}));
    angles.push({angle: Math.atan2(-own.y, -own.x), sign: 0}, {angle: own.angle, sign: 0}, {angle: intent.angle, sign: 0});
    const options = angles.map(option => ({...option, ...commandClearance(state, own, option.angle, rivalSpeed, model)}))
      .sort((a, b) => Number(b.physical >= 0) - Number(a.physical >= 0) ||
        (a.physical < 0 && b.physical < 0 ? b.physical - a.physical : 0) ||
        Number(b.clearance >= 0) - Number(a.clearance >= 0) ||
        (a.clearance >= 0 && b.clearance >= 0 ? Math.abs(wrapped(a.angle - intent.angle)) - Math.abs(wrapped(b.angle - intent.angle)) : b.clearance - a.clearance));
    const selected = options[0];
    return {angle: selected.angle, boost: false, diagnostic: {...modelDiagnostic, mode: 'safe_turn', turn_sign: selected.sign, turn_radius: observedRadius(state, own),
      command_safe: selected.clearance >= 0, command_clearance: selected.clearance, rival_speed_bound: rivalSpeed,
      ...(latencyAware ? {guard_override: Math.abs(wrapped(selected.angle - intent.angle)) > 1e-6,
        preferred_rejection: current.physical < 0 ? 'boundary_or_body' : 'future_head'} : {})}};
  };
}
export function createGuardedResourceGrowthController({rivalPolicy = 'unboosted-90'} = {}) {return guardedController(() => resourceGrowthController(true), rivalPolicy);}
export function createGuardedOuterOrbitController({rivalPolicy = 'unboosted-90'} = {}) {return guardedController(createOuterOrbitController, rivalPolicy);}

export function createLatencyAwareResourceGrowthController({rivalPolicy = 'unboosted-90', retainedTargetCompetition = false, retainedTargetProgress = false} = {}) {
  return guardedController(() => resourceGrowthController(true, true, retainedTargetCompetition, retainedTargetProgress), rivalPolicy, true);
}
export function createLatencyAwareOuterOrbitController({rivalPolicy = 'unboosted-90'} = {}) {return guardedController(createOuterOrbitController, rivalPolicy, true);}

// Distinct ordinary peer role after the orbit repeatedly crossed the food
// collector. The ordinary role holds its heading lead even near a rival;
// engine collisions/returns remain active and no command safety is claimed.
export function createCoilingPeerController() {
  return (state, user) => {
    const own = state?.players?.find(player => String(player.user_id) === String(user));
    if (!own) return null;
    return {angle: wrapped(own.angle + 1), boost: false,
      diagnostic: {mode: 'safe_turn', turn_sign: 1, turn_radius: observedRadius(state, own), guard_evaluated: false}};
  };
}
export function createLatencyAwareCoilingPeerController({rivalPolicy = 'unboosted-90'} = {}) {
  return guardedController(createCoilingPeerController, rivalPolicy, true);
}
