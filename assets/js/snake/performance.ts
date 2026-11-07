// A drawing/connection indicator only. It never changes game input or authority.
type Output = {textContent: string | null}
type PingSocket = {isConnected?: () => boolean, ping?: (callback: () => void) => boolean}
export function createPerformanceHud(output: Output | null, socket?: PingSocket, now = () => performance.now(), precise = false) {
  let disposed = false, start: number | null = null, lastFrame: number | null = null
  let draws = 0, fps: number | null = null, paintAt = -Infinity, pingAt = -Infinity
  let rtt: number | null = null, rttAt = -Infinity, connected = false, epoch = 0, sample = 0
  let pending: {start: number, epoch: number, sample: number} | null = null
  const page = typeof document === 'undefined' ? null : document
  let pageVisible = page?.visibilityState !== 'hidden'
  const text = (at: number) => `${fps === null ? '—' : fps} ${precise ? 'dibujos/s' : 'FPS'} · ${socket ? `${precise ? 'RTT ' : ''}${rtt !== null && at - rttAt <= 15000 ? rtt : '—'} ms` : 'Local'}`
  function paint(at: number) {if (output) output.textContent = text(at); paintAt = at}
  function reset() {
    sample++
    start = lastFrame = null; draws = 0; fps = null; rtt = null; paintAt = -Infinity
    paint(now())
  }
  const visibility = () => {pageVisible = page?.visibilityState !== 'hidden'; reset()}
  if (output) page?.addEventListener('visibilitychange', visibility)
  reset()
  return {
    frame(at: number, drawn: boolean, visible = pageVisible) {
      if (disposed || !output) return
      if (visible !== pageVisible) {pageVisible = visible; reset()}
      const live = Boolean(socket?.isConnected?.())
      if (socket && live !== connected) {
        connected = live; epoch++; pending = null; rtt = null; pingAt = -Infinity
      }
      if (!visible) {
        start = lastFrame = null; draws = 0; fps = null; rtt = null
        if (at - paintAt >= 1000) paint(at)
        return
      }
      if (start === null || lastFrame !== null && at - lastFrame > 1500 || at < start) {
        start = at; draws = 0; fps = null
      } else if (drawn) draws++
      lastFrame = at
      const elapsed = at - start
      if (elapsed >= 1000) {fps = draws > 0 ? Math.round(draws * 1000 / elapsed) : null; draws = 0; start = at}
      if (live && !pending && at - pingAt >= 5000 && typeof socket?.ping === 'function') {
        const attempt = {start: now(), epoch, sample}; pending = attempt; pingAt = at
        // One outstanding library heartbeat at most. An unanswered probe is not
        // retried on the same connection, so Phoenix's callback map stays bounded.
        try {
          if (!socket.ping(() => {
            if (disposed || pending !== attempt || attempt.epoch !== epoch) return
            // Hidden/reset intervals invalidate the sample, but the callback
            // still releases its occupied slot before another probe is sent.
            pending = null
            if (attempt.sample !== sample) return
            const observed = now(), duration = observed - attempt.start
            if (connected && pageVisible && duration >= 0 && duration <= 60000) {rtt = Math.round(duration); rttAt = observed}
          })) pending = null
        } catch {pending = attempt}
      }
      if (at - paintAt >= 1000) paint(at)
    },
    reset,
    dispose() {
      if (disposed) return
      disposed = true; epoch++; pending = null
      if (output) page?.removeEventListener('visibilitychange', visibility)
      reset()
    },
  }
}
