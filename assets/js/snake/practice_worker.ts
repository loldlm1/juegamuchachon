import { createPractice, advance, input, snapshot, type Practice } from './practice_engine.ts'
type Scope = {
  now: () => number
  send: (message: unknown) => void
  every: (callback: () => void) => unknown
  cancel: (timer: unknown) => void
}
const object = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v)
export function createWorkerRuntime(scope: Scope) {
  let state: Practice | null = null,
    run: string | null = null,
    timer: unknown = null,
    stopped = false,
    started = 0,
    seq = 0,
    bucket = 0,
    count = 0
  const stop = () => {
    if (timer !== null) scope.cancel(timer)
    timer = null
    stopped = true
  }
  const send = (type: string, value: unknown) => scope.send({
    v: 1,
    run_id: run,
    type,
    state: value
  })
  const fail = () => {
    stop()
    send('error', null)
  }
  const tick = () => {
    try {
      if (!state || stopped) return
      advance(state, Math.max(0, Math.floor(scope.now() - started)))
      if (state.elapsed_ms >= state.c.duration_ms) {
        send('completion', {
          elapsed_ms: state.c.duration_ms,
          players: state.players.map((p, id) => ({
            user_id: id + 1,
            score: p.score
          }))
        })
        stop()
      } else send('view_state', snapshot(state))
    } catch {
      fail()
    }
  }
  return {
    receive(data: unknown) {
      if (stopped) return
      try {
        if (!object(data)) return
        if (!run) {
          if (data.type !== 'start' || typeof data.run_id !== 'string' || !/^[a-f0-9-]{36}$/.test(data.run_id)) return
          run = data.run_id
          if (JSON.stringify(data).length > 32768) return fail()
          if (data.v !== 1 || Object.keys(data).sort().join(',') !== 'profile,run_id,type,v') return fail()
          state = createPractice(data.profile)
          started = scope.now()
          send('view_state', snapshot(state))
          timer = scope.every(tick)
          return
        }
        if (data.run_id !== run) return
        if (data.v !== 1 || data.type !== 'input' || Object.keys(data).sort().join(',') !== 'angle,boost,run_id,seq,type,v' || !Number.isSafeInteger(data.seq) || data.seq <= seq || data.seq > 1000000 || !state) return fail()
        const second = Math.floor(scope.now() / 1000)
        if (second !== bucket) {
          bucket = second
          count = 0
        }
        if (++count > 40) return fail()
        if (!input(state, data.angle, data.boost)) return fail()
        seq = data.seq
      } catch {
        fail()
      }
    },
    dispose: stop
  }
}
// The entry is bundled as one private authenticated Blob source, with no imports at runtime.
if (typeof self !== 'undefined' && typeof document === 'undefined') {
  const runtime = createWorkerRuntime({
    now: () => performance.now(),
    send: m => self.postMessage(m),
    every: f => setInterval(f, 100),
    cancel: t => clearInterval(t as ReturnType<typeof setInterval>)
  })
  self.onmessage = event => runtime.receive(event.data)
  self.onmessageerror = () => runtime.dispose()
}
