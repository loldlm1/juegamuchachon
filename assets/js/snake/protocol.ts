export type Point = {x: number, y: number}
export type Player = Point & {user_id: number, angle: number, score: number, body: Point[], boosting?: boolean}
export type Running = {status: 'running', elapsed_ms: number, duration_ms: number,
  arena_radius: number, natural_introduced: number, sequences: Record<string, number>,
  players: Player[], food: (Point & {id: number, value: 1})[], boost_enabled?: boolean}
export type Terminal = {status: 'pending_settlement' | 'settled', outcome: {
  players: {user_id: number, score: number, rank: number}[]}}

const object = (value: unknown): value is Record<string, any> => value !== null && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max: number) => Number.isInteger(value) && Number(value) >= min && Number(value) <= max
const finite = (value: unknown, max: number) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max
const point = (value: unknown): value is Point => object(value) && finite(value.x, 30000) && finite(value.y, 30000)
function roster(players: unknown, ids: string[]): players is Record<string, any>[] {
  return Array.isArray(players) && players.length === 2 && ids.length === 2 &&
    players.every(p => object(p) && integer(p.user_id, 1, Number.MAX_SAFE_INTEGER)) &&
    players.map(p => String(p.user_id)).sort().join(',') === [...ids].sort().join(',')
}

export function parseRunning(value: unknown, ids: string[]): Running | null {
  if (!object(value) || value.status !== 'running' || value.duration_ms !== 300000 || value.arena_radius !== 400 ||
      (value.boost_enabled !== undefined && value.boost_enabled !== true) ||
      !integer(value.elapsed_ms, 0, 300000) || !integer(value.natural_introduced, 40, 640) ||
      !roster(value.players, ids) || !object(value.sequences) ||
      Object.keys(value.sequences).sort().join(',') !== [...ids].sort().join(',') ||
      !Object.values(value.sequences).every(seq => integer(seq, 0, 1000000)) ||
      !value.players.every(p => point(p) && finite(p.angle, Math.PI + 0.001) && integer(p.score, 0, 640) &&
        (value.boost_enabled ? typeof p.boosting === 'boolean' : p.boosting === undefined) &&
        Array.isArray(p.body) && p.body.length > 0 && p.body.length <= 640 && p.body.every(point)) ||
      value.players.reduce((total, p) => total + p.score, 0) > value.natural_introduced ||
      !Array.isArray(value.food) || value.food.length > 40 ||
      !value.food.every(f => point(f) && integer(f.id, 1, 640) && f.value === 1 && f.x ** 2 + f.y ** 2 <= 400 ** 2) ||
      new Set(value.food.map(f => f.id)).size !== value.food.length) return null
  return value as Running
}

export function parseTerminal(value: unknown, ids: string[]): Terminal | null {
  if (!object(value) || !['pending_settlement', 'settled'].includes(value.status) || !object(value.outcome)) return null
  const outcome = value.outcome
  if (outcome.version !== 1 || outcome.elapsed_ms !== 300000 || outcome.rules_version !== 'snake-preview-rules-v1' ||
      outcome.payout_version !== 'snake-duel-v1' || !roster(outcome.players, ids) ||
      !outcome.players.every(p => integer(p.score, 0, 640) && p.rank === 1 + outcome.players.filter(other => other.score > p.score).length) ||
      outcome.players.reduce((total, p) => total + p.score, 0) > 640) return null
  return value as Terminal
}
