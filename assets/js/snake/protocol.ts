export type Point = {x: number, y: number}
export type Player = Point & {user_id: number, angle: number, score: number, body: Point[], boosting?: boolean, protected_ms?: number, deaths?: number, last_loss?: number, last_drop?: number, last_collision_ms?: number}
export type Impulso = {user_id: number, available: boolean, reason: 'protected' | 'prepaid' | 'earned_mass' | 'no_resource', credit_ms: number, boosting: boolean}
export type Encounter = {user_id: number, cause: null | 'boundary' | 'opponent' | 'boundary_and_opponent', retained_mass: number}
export type Running = {status: 'running', elapsed_ms: number, duration_ms: number,
  arena_radius: number, rules_version?: string, natural_introduced: number, sequences: Record<string, number>,
  players: Player[], food: (Point & {id: number, value: number, kind?: 'natural' | 'collision'})[], boost_enabled?: boolean, impulso?: Impulso, encounter?: Encounter}
export type Terminal = {status: 'pending_settlement' | 'settled', outcome: {
  players: {user_id: number, score: number, rank: number}[]}}

const object = (value: unknown): value is Record<string, any> => value !== null && typeof value === 'object' && !Array.isArray(value)
const integer = (value: unknown, min: number, max: number) => Number.isInteger(value) && Number(value) >= min && Number(value) <= max
const finite = (value: unknown, max: number) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max
const point = (value: unknown): value is Point => object(value) && finite(value.x, 30000) && finite(value.y, 30000)
function roster(players: unknown, ids: string[]): players is Record<string, any>[] {
  return Array.isArray(players) && players.length === ids.length && ids.length >= 2 && ids.length <= 12 && new Set(ids).size === ids.length &&
    players.every(p => object(p) && integer(p.user_id, 1, Number.MAX_SAFE_INTEGER)) &&
    players.map(p => String(p.user_id)).sort().join(',') === [...ids].sort().join(',')
}

export function parseRunning(value: unknown, ids: string[], ownId?: string): Running | null {
  if (!object(value)) return null
  const configured = ['snake-configured-rules-v1', 'snake-configured-comeback-rules-v1', 'snake-configured-contact-rules-v1', 'snake-configured-steering-rules-v1', 'snake-configured-impulso-rules-v1', 'snake-configured-coiling-rules-v1', 'snake-configured-feedback-rules-v1'].includes(value.rules_version)
  const duration = configured && integer(value.duration_ms, 30000, 300000) && value.duration_ms % 1000 === 0 ? value.duration_ms : 300000
  const n = ids.length, comeback = ['snake-comeback-rules-v1', 'snake-contact-rules-v1', 'snake-configured-comeback-rules-v1', 'snake-configured-contact-rules-v1', 'snake-configured-steering-rules-v1', 'snake-configured-impulso-rules-v1', 'snake-configured-coiling-rules-v1', 'snake-configured-feedback-rules-v1'].includes(value.rules_version), adaptive = configured || comeback || value.rules_version === 'snake-adaptive-boost-rules-v1'
  const radius = adaptive ? Math.round(400 * Math.sqrt(n / 2) * 1000) / 1000 : 400
  const supply = (20 + duration / 1000) * n, initial = 20 * n
  const boundedPoint = (v: unknown) => comeback ? object(v) && finite(v.x, radius) && finite(v.y, radius) && v.x ** 2 + v.y ** 2 <= (radius - 7.99) ** 2 : adaptive ? object(v) && finite(v.x, 50000) && finite(v.y, 50000) : point(v)
  if ((!adaptive && (value.rules_version !== undefined || n !== 2)) || value.status !== 'running' || value.duration_ms !== duration || value.arena_radius !== radius ||
      (value.boost_enabled !== undefined && value.boost_enabled !== true) ||
      !integer(value.elapsed_ms, 0, duration) || !integer(value.natural_introduced, initial, initial + Math.floor(n * value.elapsed_ms / 1000)) ||
      !roster(value.players, ids) || !object(value.sequences) ||
      Object.keys(value.sequences).sort().join(',') !== [...ids].sort().join(',') ||
      !Object.values(value.sequences).every(seq => integer(seq, 0, 1000000)) ||
      !value.players.every(p => boundedPoint(p) && finite(p.angle, Math.PI + 0.001) && integer(p.score, 0, supply) &&
        (value.boost_enabled ? typeof p.boosting === 'boolean' : p.boosting === undefined) &&
        (!comeback || (integer(p.protected_ms, 0, 2000) && integer(p.deaths, 0, 6000) && integer(p.last_loss, 0, supply) && p.last_drop === Math.floor(p.last_loss / 2) && integer(p.last_collision_ms, 0, value.elapsed_ms))) &&
        Array.isArray(p.body) && p.body.length > 0 && p.body.length <= (adaptive ? Math.ceil((48 + 4 * p.score) / 4.5) + 2 : 640) && p.body.every(boundedPoint)) ||
      value.players.reduce((total, p) => total + p.score, 0) > value.natural_introduced ||
      !Array.isArray(value.food) || value.food.length > (comeback ? Math.floor((supply + initial) / 2) : initial) ||
      !value.food.every(f => point(f) && integer(f.id, 1, comeback ? 2 * supply : supply) && (comeback ? ((f.kind === 'natural' && f.value === 1) || (f.kind === 'collision' && integer(f.value, 1, supply))) : f.value === 1) && f.x ** 2 + f.y ** 2 <= (comeback ? radius - 2.99 : radius) ** 2) ||
      (comeback && (value.food.filter(f => f.kind === 'natural').length > initial || value.food.reduce((sum, f) => sum + f.value * (f.kind === 'collision' ? 2 : 1), 0) + value.players.reduce((sum, p) => sum + p.score, 0) > value.natural_introduced)) ||
      new Set(value.food.map(f => f.id)).size !== value.food.length) return null
  if (['snake-configured-impulso-rules-v1', 'snake-configured-coiling-rules-v1', 'snake-configured-feedback-rules-v1'].includes(value.rules_version) && !validImpulso(value, ownId)) return null
  if (value.rules_version === 'snake-configured-feedback-rules-v1' && !validEncounter(value)) return null
  return value as Running
}

export function parseTerminal(value: unknown, ids: string[]): Terminal | null {
  if (!object(value) || !['pending_settlement', 'settled'].includes(value.status) || !object(value.outcome)) return null
  const outcome = value.outcome
  const configured = ['snake-configured-rules-v1', 'snake-configured-comeback-rules-v1', 'snake-configured-contact-rules-v1', 'snake-configured-steering-rules-v1', 'snake-configured-impulso-rules-v1', 'snake-configured-coiling-rules-v1', 'snake-configured-feedback-rules-v1'].includes(outcome.rules_version)
  const duration = configured && integer(outcome.elapsed_ms, 30000, 300000) && outcome.elapsed_ms % 1000 === 0 ? outcome.elapsed_ms : 300000
  const adaptive = configured || ['snake-adaptive-boost-rules-v1', 'snake-comeback-rules-v1', 'snake-contact-rules-v1'].includes(outcome.rules_version), supply = (20 + duration / 1000) * ids.length
  if (outcome.version !== 1 || outcome.elapsed_ms !== duration || (!adaptive && (outcome.rules_version !== 'snake-preview-rules-v1' || ids.length !== 2)) ||
      outcome.payout_version !== (adaptive ? 'snake-adaptive-v1' : 'snake-duel-v1') || !roster(outcome.players, ids) ||
      !outcome.players.every(p => integer(p.score, 0, supply) && p.rank === 1 + outcome.players.filter(other => other.score > p.score).length) ||
      outcome.players.reduce((total, p) => total + p.score, 0) > supply) return null
  return value as Terminal
}

function validImpulso(value: Record<string, any>, ownId?: string) {
  const keys = ['status','elapsed_ms','duration_ms','arena_radius','rules_version','natural_introduced','sequences','players','food','boost_enabled','impulso','diagnostic', ...(value.rules_version === 'snake-configured-feedback-rules-v1' ? ['encounter'] : [])]
  const playerKeys = ['user_id','x','y','angle','score','body','boosting','protected_ms','deaths','last_loss','last_drop','last_collision_ms']
  if (Object.keys(value).some(k => !keys.includes(k)) || value.players.some((p: Player) => Object.keys(p).some(k => !playerKeys.includes(k)))) return false
  const v = value.impulso
  if (!object(v) || Object.keys(v).sort().join(',') !== 'available,boosting,credit_ms,reason,user_id' ||
      !integer(v.user_id, 1, Number.MAX_SAFE_INTEGER) || (ownId !== undefined && String(v.user_id) !== ownId) ||
      !integer(v.credit_ms, 0, 500) || v.credit_ms % 50 !== 0) return false
  const own = value.players.find((p: Player) => p.user_id === v.user_id)
  if (!own) return false
  const reason = own.protected_ms > 0 ? 'protected' : v.credit_ms >= 50 ? 'prepaid' : own.score >= 1 ? 'earned_mass' : 'no_resource'
  return v.reason === reason && v.available === (reason === 'prepaid' || reason === 'earned_mass') && v.boosting === own.boosting &&
    (!own.protected_ms || !v.boosting)
}

function validEncounter(value: Record<string, any>) {
  const v = value.encounter
  if (!object(v) || Object.keys(v).sort().join(',') !== 'cause,retained_mass,user_id' ||
      v.user_id !== value.impulso.user_id || !integer(v.retained_mass, 0, value.natural_introduced)) return false
  const own = value.players.find((p: Player) => p.user_id === v.user_id)
  if (own.deaths === 0) return v.cause === null && v.retained_mass === 0 && own.last_loss === 0 && own.last_collision_ms === 0
  return ['boundary', 'opponent', 'boundary_and_opponent'].includes(v.cause) && own.last_collision_ms > 0 &&
    v.retained_mass + own.last_loss <= value.natural_introduced
}
