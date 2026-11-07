// Game diagnostics carry observations only. Never pass raw exceptions, game
// traffic, DOM, URLs, account identities or authentication material to this API.
export type IncidentPhase = 'mount' | 'missing_mount' | 'join_start' | 'reply_received' | 'valid_state' |
  'first_draw' | 'invalid_state' | 'render_failed' | 'worker_failed' | 'worker_timeout' |
  'disconnected' | 'recovery_start' | 'recovered' | 'join_timeout' | 'join_rejected'
type Attributes = {socket_id?: string}
type Options = {fetch?: typeof fetch, now?: () => number, id?: () => string}
const phases = new Set<IncidentPhase>(['mount', 'missing_mount', 'join_start', 'reply_received', 'valid_state',
  'first_draw', 'invalid_state', 'render_failed', 'worker_failed', 'worker_timeout', 'disconnected',
  'recovery_start', 'recovered', 'join_timeout', 'join_rejected'])
const validId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(id)
function opaqueId() {
  const bytes = new Uint8Array(18); crypto.getRandomValues(bytes)
  return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('')
}
export function createGameDiagnostics(root: HTMLElement, options: Options = {}) {
  const context = root.dataset.diagnosticContext
  const csrf = root.ownerDocument?.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content
  const clock = options.now || (() => performance.now()), id = options.id || opaqueId
  const sender = options.fetch || globalThis.fetch
  let connection = '', socket: string | undefined, started = clock(), disposed = false, failed = false
  let remaining = 60, minute = started, inMinute = 0
  const seen = new Set<IncidentPhase>(), queue: string[] = []
  let active: AbortController | null = null, timer: ReturnType<typeof setTimeout> | null = null
  try {connection = id()} catch {failed = true}
  const enabled = typeof context === 'string' && context.length > 0 && context.length <= 2048 && Boolean(csrf) && validId(connection) && typeof sender === 'function'
  function drain() {
    if (disposed || failed || active || queue.length === 0) return
    const body = queue.shift()!, controller = new AbortController(); active = controller
    timer = setTimeout(() => {controller.abort(); failed = true; queue.length = 0}, 2000)
    try {
      void sender('/juegos/incidencias', {method: 'POST', credentials: 'same-origin', cache: 'no-store', keepalive: true,
        headers: {'content-type': 'application/json', 'x-csrf-token': csrf!}, body, signal: controller.signal})
        .then(async response => {
          if (!response.ok) {failed = true; queue.length = 0}
          // Only the acknowledgement matters; release its unread body before
          // draining another report so accepted streams cannot hold sockets.
          await response.body?.cancel()
        })
        .catch(() => {failed = true; queue.length = 0})
        .finally(() => {
          if (timer !== null) clearTimeout(timer)
          timer = null; active = null; drain()
        })
    } catch {
      if (timer !== null) clearTimeout(timer)
      timer = null; active = null; failed = true; queue.length = 0
    }
  }
  function observe(phase: IncidentPhase, attributes: Attributes = {}) {
    if (phase === 'recovered' && !disposed) failed = false
    if (!enabled || disposed || failed || remaining <= 0 || !phases.has(phase) || seen.has(phase)) return
    const at = clock()
    if (at - minute >= 60000) {minute = at; inMinute = 0}
    if (inMinute >= 20 || queue.length >= 16) return
    if (validId(attributes.socket_id)) socket = attributes.socket_id
    // elapsed is a local browser duration, never one-way transport latency.
    const duration = Math.max(0, Math.min(3600000, Math.round(at - started)))
    const body = JSON.stringify({context, phase, connection_id: connection, duration_ms: duration,
      ...(socket ? {socket_id: socket} : {})})
    if (body.length > 4096) return
    seen.add(phase); remaining--; inMinute++; queue.push(body); drain()
  }
  return {
    observe,
    localRun() {
      if (!enabled || disposed) return
      try {connection = id(); failed = false; seen.clear(); started = clock(); observe('mount')} catch { /* Optional diagnostics. */ }
    },
    joinParams() {
      if (!enabled || disposed) return {}
      try {
        const next = id(); if (!validId(next)) return {}
        connection = next; socket = undefined; failed = false; seen.clear(); started = clock(); observe('join_start')
        return {diagnostic: {context, connection_id: connection}}
      } catch {return {}}
    },
    dispose() {
      if (disposed) return
      disposed = true; queue.length = 0
      // Let only the issued request finish across navigation. Its existing
      // deadline still applies while this document can run timers; after
      // unload, keepalive is browser-owned and does not guarantee delivery.
    },
  }
}
