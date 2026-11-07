// Browser-only counterpart of the saved 0.1.0, 0.2.0, 0.3.0 0.4.0 0.5.0 0.5.1 and 0.5.2 Snake readers.
// Two fixed local actors; this module has no transport, storage or platform outcome.
import type { Point, Running, Encounter } from './protocol.ts'
export type Profile = Record<string, any>
type Actor = Point & {
  angle: number
  target: number
  score: number
  body: Point[]
  boost: boolean
  boosting: boolean
  boost_until_ms: number
  boost_credit_ms: number
  protected_until_ms: number
  deaths: number
  last_loss: number
  last_drop: number
  last_collision_ms: number
  last_cause: Encounter['cause']
  last_retained: number
}
type Food = Point & {
  id: number
  value: number
  kind: 'natural' | 'collision'
}
export type Practice = {
  c: Profile
  players: Actor[]
  food: Food[]
  tick: number
  elapsed_ms: number
  next_food: number
  natural_introduced: number
  random: () => number
}
const fixed = {
  tick_ms: 50,
  snapshot_ms: 100,
  arena_radius: 400,
  spawn_radius: 150,
  starter_length: 48,
  length_per_point: 4,
  speed_per_second: 90,
  turn_milliradians_per_second: 3000,
  head_radius: 8,
  food_radius: 3,
  natural_per_player: 20,
  natural_per_player_second: 1,
  boost_speed_per_second: 150,
  boost_cost_mass: 1,
  boost_quantum_ms: 250,
  protection_ms: 2000,
  return_grid_step: 18,
  return_sample_step: 4.5,
  contact_radius: 14,
  head_contact_radius: 16
}
const steering = {camera: 'own-follow-520', movement_version: 'size-aware-radius-v1', turn_radius_base: 30,
  turn_radius_length_divisor: 8, turn_radius_arena_divisor: 4}
const coiling = {...steering, movement_version: 'coil-radius-v1', turn_radius_length_divisor: 64, turn_radius_arena_divisor: 10}
export function validProfile(c: unknown): c is Profile {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false
  const p = c as Profile
  const selected = ['0.5.0','0.5.1','0.5.2'].includes(p.game_release) && p.rules_version === 'snake-configured-feedback-rules-v1' && p.feedback_version === 'encounter-v1' && Object.entries(coiling).every(([key,value])=>p[key]===value) || p.game_release === '0.4.0' && p.rules_version === 'snake-configured-coiling-rules-v1' && Object.entries(coiling).every(([key,value])=>p[key]===value) || p.game_release === '0.1.0' && p.rules_version === 'snake-configured-contact-rules-v1' && p.movement_version === undefined ||
    (p.game_release === '0.2.0' && p.rules_version === 'snake-configured-steering-rules-v1' || p.game_release === '0.3.0' && p.rules_version === 'snake-configured-impulso-rules-v1') && Object.entries(steering).every(([key,value])=>p[key]===value)
  return selected && Number.isInteger(p.duration_ms) && p.duration_ms >= 30000 && p.duration_ms <= 300000 && p.duration_ms % 1000 === 0 && Number.isInteger(p.max_players) && p.max_players >= 2 && p.max_players <= 12 && Object.entries(fixed).every(([key, value]) => p[key] === (key === 'boost_quantum_ms' && ['0.3.0','0.4.0','0.5.0','0.5.1','0.5.2'].includes(p.game_release) ? 500 : value))
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    d = dx * dx + dy * dy,
    t = d === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / d))
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy)
}
function trim(body: Point[], length: number) {
  const out = [body[0]]
  let remaining = length
  for (let i = 1; i < body.length; i++) {
    const a = out.at(-1)!,
      b = body[i],
      d = distance(a, b)
    if (d === 0) continue
    if (d < remaining) {
      out.push(b)
      remaining -= d
    } else {
      out.push({
        x: a.x + (b.x - a.x) * remaining / d,
        y: a.y + (b.y - a.y) * remaining / d
      })
      break
    }
  }
  return out
}
function randomFood(s: Practice) {
  const u = s.random(),
    v = s.random()
  if (!Number.isFinite(u) || !Number.isFinite(v) || u < 0 || u >= 1 || v < 0 || v >= 1) throw Error('Invalid randomness')
  const r = Math.sqrt(u) * (s.c.arena_radius - s.c.food_radius)
  s.food.push({
    id: s.next_food++,
    x: r * Math.cos(2 * Math.PI * v),
    y: r * Math.sin(2 * Math.PI * v),
    kind: 'natural',
    value: 1
  })
  s.natural_introduced++
}
export function createPractice(profile: Profile, random: () => number = Math.random): Practice {
  if (!validProfile(profile)) throw Error('Unsupported practice profile')
  const c = {
    ...fixed,
    ...(profile.movement_version === 'coil-radius-v1' ? coiling : profile.movement_version === 'size-aware-radius-v1' ? steering : {}),
    boost_quantum_ms: profile.boost_quantum_ms,
    ...(['0.5.0','0.5.1','0.5.2'].includes(profile.game_release) ? {feedback_version: profile.feedback_version} : {}),
    game_release: profile.game_release,
    rules_version: profile.rules_version,
    duration_ms: profile.duration_ms,
    max_players: profile.max_players
  }
  const players = [0, 1].map(i => {
    const phi = Math.PI + Math.PI * i,
      angle = Math.atan2(Math.sin(phi + Math.PI), Math.cos(phi + Math.PI)),
      x = c.spawn_radius * Math.cos(phi),
      y = c.spawn_radius * Math.sin(phi)
    return {
      x,
      y,
      angle,
      target: angle,
      score: 0,
      body: trim(Array.from({
        length: Math.ceil(c.starter_length / 4.5) + 1
      }, (_, j) => ({
        x: x - Math.cos(angle) * 4.5 * j,
        y: y - Math.sin(angle) * 4.5 * j
      })), c.starter_length),
      boost: false,
      boosting: false,
      boost_until_ms: 0,
      boost_credit_ms: 0,
      protected_until_ms: 0,
      deaths: 0,
      last_loss: 0,
      last_drop: 0,
      last_collision_ms: 0,
      last_cause: null,
      last_retained: 0
    }
  })
  const s: Practice = {
    c,
    players,
    food: [],
    tick: 0,
    elapsed_ms: 0,
    next_food: 1,
    natural_introduced: 0,
    random
  }
  for (let i = 0; i < 40; i++) randomFood(s)
  return s
}
export function input(s: Practice, angle: number, boost: boolean) {
  if (s.elapsed_ms >= s.c.duration_ms || typeof angle !== 'number' || !Number.isFinite(angle) || Math.abs(angle) > Math.PI || typeof boost !== 'boolean') return false
  const p = s.players[0]
  p.target = angle
  p.boost = boost
  p.boost_until_ms = s.elapsed_ms + 300
  p.boosting = boost && p.boosting
  return true
}
export function retained(mass: number, elapsed: number, duration: number) {
  const numerator = 5 * elapsed <= duration ? 0 : 5 * elapsed <= 4 * duration ? 10 * elapsed - 2 * duration : 5 * elapsed + 2 * duration
  return Math.floor(mass * numerator / (10 * duration))
}
const protectedAt = (p: Actor, at: number) => p.protected_until_ms > at
function clip(polygon: Point[], signed: (p: Point) => number) {
  const out: Point[] = []
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i],
      b = polygon[(i + 1) % polygon.length],
      fa = signed(a),
      fb = signed(b)
    if (fa <= 1e-10 && fb <= 1e-10) out.push(b);else if (!(fa > 1e-10 && fb > 1e-10)) {
      const t = fa / (fa - fb)
      out.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t
      })
      if (fb <= 1e-10) out.push(b)
    }
  }
  return out
}
function contact(old: Point, p: Point, a: Point, b: Point, domain: Point[], radius: number) {
  if (!domain.length) return false
  const polygon = domain.map(({
      x: t,
      y: u
    }) => ({
      x: old.x + (p.x - old.x) * t - a.x - (b.x - a.x) * u,
      y: old.y + (p.y - old.y) * t - a.y - (b.y - a.y) * u
    })),
    crosses: number[] = []
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i],
      b = polygon[(i + 1) % polygon.length]
    if (segmentDistance({
      x: 0,
      y: 0
    }, a, b) <= radius) return true
    crosses.push(a.x * b.y - a.y * b.x)
  }
  return Math.abs(crosses.reduce((n, v) => n + v, 0)) > 1e-10 && (crosses.every(v => v >= -1e-10) || crosses.every(v => v <= 1e-10))
}
export function contacts(before: Actor[], moved: Actor[], c: Profile, at: number) {
  const hits = new Set<number>(),
    actors = moved.map((p, id) => ({
      id,
      p,
      old: before[id]
    })).filter(a => !protectedAt(a.old, at))
  for (const a of actors) for (const b of actors) if (a.id < b.id && segmentDistance({
    x: 0,
    y: 0
  }, {
    x: a.old.x - b.old.x,
    y: a.old.y - b.old.y
  }, {
    x: a.p.x - b.p.x,
    y: a.p.y - b.p.y
  }) <= c.head_contact_radius) {
    hits.add(a.id)
    hits.add(b.id)
  }
  for (const a of actors) {
    if (hits.has(a.id)) continue
    for (const b of actors) {
      if (a.id === b.id) continue
      if (contact(a.old, a.p, b.old, b.p, [{
        x: 0,
        y: 0
      }, {
        x: 1,
        y: 0
      }, {
        x: 1,
        y: 1
      }], c.contact_radius)) {
        hits.add(a.id)
        break
      }
      let arc = 0
      const travel = distance(b.old, b.p),
        length = c.starter_length + b.p.score * c.length_per_point
      for (let i = 1; i < b.old.body.length; i++) {
        const start = b.old.body[i - 1],
          end = b.old.body[i],
          d = distance(start, end)
        if (arc > length) break
        const domain = clip([{
          x: 0,
          y: 0
        }, {
          x: 1,
          y: 0
        }, {
          x: 1,
          y: 1
        }, {
          x: 0,
          y: 1
        }], p => travel * p.x + d * p.y + arc - length)
        if (contact(a.old, a.p, start, end, domain, c.contact_radius)) {
          hits.add(a.id)
          break
        }
        arc += d
      }
      if (hits.has(a.id)) break
    }
  }
  return hits
}
function clear(p: Point, body: Point[], radius = 18) {
  return body.slice(1).every((b, i) => segmentDistance(p, body[i], b) > radius)
}
export function safe(p: Actor, others: Actor[], c: Profile) {
  return p.body.every(q => Math.hypot(q.x, q.y) <= c.arena_radius - c.head_radius) && others.every(q => clear(p, q.body) && clear(q, p.body))
}
export function place(p: Actor, others: Actor[], c: Profile) {
  const length = c.starter_length + p.score * c.length_per_point,
    radius = c.arena_radius - c.head_radius,
    step = c.return_sample_step
  const candidates: Point[] = []
  for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) candidates.push({
    x: x * 54,
    y: y * 54
  })
  candidates.sort((a, b) => a.x * a.x + a.y * a.y - b.x * b.x - b.y * b.y || a.y - b.y || a.x - b.x)
  for (const head of candidates) {
    const tail = {
      x: head.x - Math.cos(p.angle) * length,
      y: head.y - Math.sin(p.angle) * length
    }
    if (Math.hypot(head.x, head.y) <= radius && Math.hypot(tail.x, tail.y) <= radius && others.every(q => clear(head, q.body) && segmentDistance(q, head, tail) > 18)) {
      Object.assign(p, head, {
        body: Array.from({
          length: Math.ceil(length / step) + 1
        }, (_, i) => {
          const d = Math.min(i * step, length)
          return {
            x: head.x - Math.cos(p.angle) * d,
            y: head.y - Math.sin(p.angle) * d
          }
        }),
        boosting: false
      })
      return
    }
  }
  const spacing = c.return_grid_step,
    bound = Math.floor((c.arena_radius / Math.sqrt(2) - c.head_radius - 1) / spacing),
    key = (x: number, y: number) => `${x},${y}`
  const free = new Map<string, Point>()
  for (let y = -bound; y <= bound; y++) for (let x = -bound; x <= bound; x++) if (others.every(q => Math.hypot(x * spacing - q.x, y * spacing - q.y) > 34)) free.set(key(x, y), {
    x,
    y
  })
  const remaining = new Map(free),
    viable: Point[] = []
  while (remaining.size) {
    const first = remaining.values().next().value!,
      component: Point[] = [],
      stack = [first]
    remaining.delete(key(first.x, first.y))
    while (stack.length) {
      const p = stack.pop()!
      component.push(p)
      for (const [x, y] of [[p.x + 1, p.y], [p.x, p.y + 1], [p.x - 1, p.y], [p.x, p.y - 1]]) {
        const q = remaining.get(key(x, y))
        if (q) {
          remaining.delete(key(x, y))
          stack.push(q)
        }
      }
    }
    if (2 * (component.length - 1) * spacing >= length) viable.push(...component)
  }
  viable.sort((a, b) => a.x * a.x + a.y * a.y - b.x * b.x - b.y * b.y || a.y - b.y || a.x - b.x)
  const first = viable.find(q => others.every(o => clear({
    x: q.x * spacing,
    y: q.y * spacing
  }, o.body)))
  if (!first) throw Error('Practice return geometry exceeded bounds')
  const stack = [first],
    seen = new Set([key(first.x, first.y)]),
    path = [first]
  let edges = Math.ceil(length / spacing)
  while (edges > 0 && stack.length) {
    const p = stack.at(-1)!,
      direction = (p.y + bound) % 2 === 0 ? 1 : -1
    const next = [[p.x + direction, p.y], [p.x, p.y + 1], [p.x - direction, p.y], [p.x, p.y - 1]].map(([x, y]) => free.get(key(x, y))).find(q => q && !seen.has(key(q.x, q.y)))
    if (next) {
      seen.add(key(next.x, next.y))
      stack.push(next)
      path.push(next)
    } else {
      stack.pop()
      if (!stack.length) break
      path.push(stack.at(-1)!)
    }
    edges--
  }
  if (edges > 0) throw Error('Practice return path exceeded bounds')
  const body: Point[] = [{
    x: first.x * spacing,
    y: first.y * spacing
  }]
  let left = length
  for (let i = 1; i < path.length && left > 0; i++) {
    const a = body.at(-1)!,
      b = {
        x: path[i].x * spacing,
        y: path[i].y * spacing
      },
      d = Math.min(spacing, left)
    for (let j = 1; j <= Math.ceil(d / step); j++) {
      const t = Math.min(j * step, d) / spacing
      body.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t
      })
    }
    left -= d
  }
  Object.assign(p, body[0], {
    body,
    angle: Math.atan2(body[0].y - body[1].y, body[0].x - body[1].x),
    boosting: false
  })
}
function bot(s: Practice, at: number) {
  const p = s.players[1]
  let target: Point = {
    x: 0,
    y: 0
  }
  if (Math.hypot(p.x, p.y) < s.c.arena_radius - 100) {
    const food = s.food.filter(f => f.kind === 'natural' || f.value > 0).sort((a, b) => distance(p, a) - distance(p, b) || a.id - b.id)
    target = food[0] || target
  }
  p.target = Math.atan2(target.y - p.y, target.x - p.x)
  p.boost = p.score >= 5 && Math.hypot(p.x, p.y) < s.c.arena_radius - 100
  p.boost_until_ms = at + 300
}
function step(s: Practice, tick: number, bots: boolean) {
  const c = s.c,
    at = tick * c.tick_ms,
    previous = at - c.tick_ms
  if (bots) bot(s, previous)
  const before = s.players.map(p => ({
    ...p,
    body: p.body.slice()
  }))
  for (const p of s.players) {
    p.boosting = false
    if (!protectedAt(p, previous) && p.boost && at <= p.boost_until_ms) {
      if (p.boost_credit_ms >= c.tick_ms) {
        p.boosting = true
        p.boost_credit_ms -= c.tick_ms
      } else if (p.score >= c.boost_cost_mass) {
        p.boosting = true
        p.score -= c.boost_cost_mass
        p.boost_credit_ms += c.boost_quantum_ms - c.tick_ms
      }
    }
    const d = (p.boosting ? c.boost_speed_per_second : c.speed_per_second) * c.tick_ms / 1000,
      diff = Math.atan2(Math.sin(p.target - p.angle), Math.cos(p.target - p.angle)),
      ordinaryTurn = c.turn_milliradians_per_second * c.tick_ms / 1000000,
      radius = c.movement_version ? Math.min(c.arena_radius / c.turn_radius_arena_divisor,
        c.turn_radius_base + p.score * c.length_per_point / c.turn_radius_length_divisor) : 0,
      turn = c.movement_version ? Math.min(ordinaryTurn, d / radius) : ordinaryTurn
    p.angle += Math.max(-turn, Math.min(turn, diff))
    p.angle = Math.atan2(Math.sin(p.angle), Math.cos(p.angle))
    p.x += Math.cos(p.angle) * d
    p.y += Math.sin(p.angle) * d
    p.body = [{
      x: p.x,
      y: p.y
    }, ...p.body]
  }
  const opponent = contacts(before, s.players, c, previous),
    hits = new Set(opponent), boundary = new Set<number>(),
    radius = c.arena_radius - c.head_radius
  s.players.forEach((p, id) => {
    if (!protectedAt(before[id], previous) && Math.hypot(p.x, p.y) > radius) {hits.add(id); boundary.add(id)}
  })
  for (const id of [...hits].sort()) {
    const p = s.players[id],
      score = retained(p.score, at, c.duration_ms),
      loss = p.score - score,
      drop = Math.floor(loss / 2)
    Object.assign(p, {
      score,
      deaths: p.deaths + 1,
      last_loss: loss,
      last_drop: drop,
      last_collision_ms: at,
      protected_until_ms: at + c.protection_ms,
      boost: false,
      boosting: false
    })
    if (c.feedback_version === 'encounter-v1') {
      p.last_cause = boundary.has(id) ? opponent.has(id) ? 'boundary_and_opponent' : 'boundary' : 'opponent'
      p.last_retained = score
    }
    if (drop) {
      const scale = Math.min(1, (c.arena_radius - c.food_radius - 0.01) / Math.hypot(p.x, p.y))
      s.food.push({
        id: s.next_food++,
        x: p.x * scale,
        y: p.y * scale,
        kind: 'collision',
        value: drop
      })
    }
  }
  const skipped = new Set(hits)
  s.players.forEach((p, id) => {
    const was = protectedAt(before[id], previous),
      returning = hits.has(id)
    if (was || returning) {
      const others = s.players.filter((q, j) => j !== id && !hits.has(j) && !protectedAt(q, at)),
        exiting = was && !protectedAt(p, at)
      if ((returning || was && (Math.hypot(p.x, p.y) > radius || exiting && !safe(p, others, c))) && at < c.duration_ms) place(p, others, c)
      skipped.add(id)
    }
  })
  s.food = s.food.filter(f => {
    let best: number | null = null,
      nearest = Infinity
    s.players.forEach((p, id) => {
      if (skipped.has(id)) return
      const d = segmentDistance(f, before[id], p)
      if (d <= c.head_radius + c.food_radius && (d < nearest || d === nearest && (best === null || id < best))) {
        nearest = d
        best = id
      }
    })
    if (best === null) return true
    s.players[best].score += f.value
    return false
  })
  for (const p of s.players) p.body = trim(p.body, c.starter_length + p.score * c.length_per_point)
  if (Math.floor(at / 1000) > Math.floor(previous / 1000)) {
    const count = Math.min(2, 40 - s.food.filter(f => f.kind === 'natural').length)
    for (let i = 0; i < count; i++) randomFood(s)
  }
  s.tick = tick
}
export function advance(s: Practice, elapsed: number, bots = true) {
  if (!Number.isFinite(elapsed) || elapsed < s.elapsed_ms) return
  const end = Math.min(Math.floor(elapsed / canonicalTick), Math.floor(s.c.duration_ms / canonicalTick), s.tick + 200)
  while (s.tick < end) step(s, s.tick + 1, bots)
  s.elapsed_ms = Math.min(elapsed, s.c.duration_ms, s.tick * canonicalTick + 49)
}
const canonicalTick = 50
export function snapshot(s: Practice): Running {
  const round = (n: number) => Math.round(n * 1000) / 1000
  return {
    status: 'running',
    elapsed_ms: Math.floor(s.elapsed_ms),
    duration_ms: s.c.duration_ms,
    arena_radius: s.c.arena_radius,
    rules_version: s.c.rules_version,
    natural_introduced: s.natural_introduced,
    sequences: {
      1: 0,
      2: 0
    },
    boost_enabled: true,
    ...(['0.3.0','0.4.0','0.5.0','0.5.1','0.5.2'].includes(s.c.game_release) ? {impulso: ownImpulso(s)} : {}),
    ...(s.c.feedback_version === 'encounter-v1' ? {encounter: {user_id: 1, cause: s.players[0].last_cause, retained_mass: s.players[0].last_retained}} : {}),
    players: s.players.map((p, id) => ({
      user_id: id + 1,
      x: round(p.x),
      y: round(p.y),
      angle: round(p.angle),
      score: p.score,
      body: p.body.map(q => ({
        x: round(q.x),
        y: round(q.y)
      })),
      boosting: p.boosting,
      protected_ms: Math.max(0, p.protected_until_ms - Math.floor(s.elapsed_ms)),
      deaths: p.deaths,
      last_loss: p.last_loss,
      last_drop: p.last_drop,
      last_collision_ms: p.last_collision_ms
    })),
    food: s.food.map(f => ({
      ...f,
      x: round(f.x),
      y: round(f.y)
    }))
  }
}

function ownImpulso(s: Practice) {
  const p = s.players[0]
  const reason = p.protected_until_ms > s.elapsed_ms ? 'protected' : p.boost_credit_ms >= s.c.tick_ms ? 'prepaid' : p.score >= s.c.boost_cost_mass ? 'earned_mass' : 'no_resource'
  return {user_id: 1, available: reason === 'prepaid' || reason === 'earned_mass', reason, credit_ms: p.boost_credit_ms, boosting: p.boosting} as const
}
