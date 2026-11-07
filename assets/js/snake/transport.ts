import {parseRunning, parseTerminal} from './protocol.ts'
import type {Running, Terminal} from './protocol.ts'
import type {IncidentPhase} from '../game_diagnostics.ts'

type Reply = {receive: (status: string, callback: (value?: any) => void) => Reply}
type Channel = {on: (event: string, callback: (value: unknown) => void) => void,
  onError: (callback: () => void) => void, onClose: (callback: () => void) => void,
  join: () => Reply, push: (event: string, payload: object) => Reply, leave: () => unknown}
type Socket = {connect: () => void, disconnect: () => void}
type Hooks = {running: (value: Running) => void, terminal: (value: Terminal | {status: string}) => void,
  sequence: (value: number) => void, connection: (value: 'connecting' | 'denied') => void,
  diagnostic?: (phase: IncidentPhase, attrs?: {socket_id?: string}) => void}

export function createTransport(channel: Channel, socket: Socket, ids: string[], ownId: string, hooks: Hooks) {
  let disposed = false, ended = false, running = false, inFlight = false, epoch = 0
  let closed = false, latestElapsed = -1, observations = 0
  let sequence = 0, lastSent = -Infinity, desired: number | null = null, acknowledged: number | null = null
  let boostEnabled = false, boost = false, acknowledgedBoost = false
  let recovering = false, validObserved = false, invalidObserved = false
  function observe(phase: IncidentPhase, attrs?: {socket_id?: string}) {
    try {hooks.diagnostic?.(phase, attrs)} catch { /* Reporting cannot alter transport. */ }
  }
  function close() {
    if (closed) return
    closed = true; channel.leave(); socket.disconnect()
  }
  function disconnected() {
    if (disposed || ended) return
    if (!recovering) {observe('disconnected'); observe('recovery_start')}
    recovering = true; validObserved = invalidObserved = false
    epoch++; running = false; inFlight = false; acknowledged = null; boost = false; hooks.connection('connecting')
  }
  function render(value: unknown) {
    if (disposed || ended) return
    const state = parseRunning(value, ids, ownId)
    if (state) {
      if (state.elapsed_ms < latestElapsed) return
      latestElapsed = state.elapsed_ms; observations++
      boostEnabled = state.boost_enabled === true
      if (!validObserved) {observe('valid_state'); validObserved = true}
      if (recovering) {observe('recovered'); recovering = false}
      sequence = Math.max(sequence, state.sequences[ownId]); hooks.sequence(sequence)
      running = true; hooks.running(state); return
    }
    const terminal = parseTerminal(value, ids)
    const status = value && typeof value === 'object' && 'status' in value ? value.status : null
    if (terminal || status === 'interrupted' || status === 'refunded') {
      ended = true; running = false; inFlight = false; epoch++
      hooks.terminal(terminal || {status: String(status)}); close()
    } else if (!invalidObserved) {
      invalidObserved = true; observe('invalid_state')
    }
  }
  function resync() {
    if (disposed || ended) return
    running = false
    // Rejoin or a newer streamed state supersedes this one snapshot request.
    const generation = ++epoch, observed = observations
    channel.push('snapshot', {}).receive('ok', value => {
      if (generation === epoch && observed === observations) render(value)
    }).receive('error', () => {if (generation === epoch && observed === observations) disconnected()})
      .receive('timeout', () => {if (generation === epoch && observed === observations) disconnected()})
  }
  channel.on('state', render); channel.onError(disconnected); channel.onClose(disconnected)
  channel.join().receive('ok', value => {
    if (disposed || ended) return
    const socketId = value?.diagnostic?.socket_id
    observe('reply_received', typeof socketId === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(socketId) ? {socket_id: socketId} : {})
    render(value)
  }).receive('error', () => {
    if (!disposed && !ended) {observe('join_rejected'); running = false; hooks.connection('denied')}
  }).receive('timeout', () => {if (!disposed && !ended) observe('join_timeout'); disconnected()})
  socket.connect()
  return {
    queue(angle: number, held = false) {
      if (!disposed && Number.isFinite(angle) && Math.abs(angle) <= Math.PI) {desired = angle; boost = boostEnabled && held}
    },
    flush(now: number) {
      if (disposed || ended || !running || inFlight || desired === null ||
          (desired === acknowledged && boost === acknowledgedBoost && !boost) || now - lastSent < 100 || sequence >= 1000000) return
      const angle = desired, held = boost, next = sequence + 1, generation = epoch
      inFlight = true; lastSent = now
      channel.push('input', boostEnabled ? {seq: next, angle, boost: held} : {seq: next, angle}).receive('ok', reply => {
        if (disposed || ended || generation !== epoch) return
        inFlight = false
        if (!reply || reply.seq !== next) {resync(); return}
        sequence = Math.max(sequence, next); acknowledged = angle; acknowledgedBoost = held; hooks.sequence(sequence)
      }).receive('error', () => {
        if (disposed || ended || generation !== epoch) return
        inFlight = false; acknowledged = null; resync()
      }).receive('timeout', () => {if (generation === epoch) disconnected()})
    },
    dispose() {
      if (disposed) return
      disposed = true; running = false; epoch++; close()
    },
  }
}
