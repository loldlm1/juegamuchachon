import { parseRunning, type Running } from './protocol.ts'
type Completion = {
  elapsed_ms: number
  players: {
    user_id: number
    score: number
  }[]
}
type Message = {
  type: 'view_state'
  state: Running
} | {
  type: 'completion'
  state: Completion
} | {
  type: 'error'
  state: null
}
export function parsePractice(data: unknown, run: string, profile: {
  duration_ms: number
  rules_version: string
}, previous: number): Message | null {
  try {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null
    const m = data as Record<string, any>
    if (JSON.stringify(m).length > 180000 || Object.keys(m).sort().join(',') !== 'run_id,state,type,v' || m.v !== 1 || m.run_id !== run) return null
    if (m.type === 'error') return m.state === null ? {
      type: 'error',
      state: null
    } : null
    if (m.type === 'view_state') {
      const state = parseRunning(m.state, ['1', '2'], '1')
      return state && state.duration_ms === profile.duration_ms && state.rules_version === profile.rules_version && state.elapsed_ms >= previous ? {
        type: 'view_state',
        state
      } : null
    }
    if (m.type !== 'completion' || !m.state || Object.keys(m.state).sort().join(',') !== 'elapsed_ms,players' || m.state.elapsed_ms !== profile.duration_ms || !Array.isArray(m.state.players) || m.state.players.length !== 2) return null
    const supply = (20 + profile.duration_ms / 1000) * 2,
      players = m.state.players
    if (!players.every((p: any, i: number) => p && Object.keys(p).sort().join(',') === 'score,user_id' && p.user_id === i + 1 && Number.isSafeInteger(p.score) && p.score >= 0 && p.score <= supply) || players.reduce((n: number, p: any) => n + p.score, 0) > supply) return null
    return {
      type: 'completion',
      state: m.state
    }
  } catch {
    return null
  }
}
