import {Socket} from 'phoenix'

// Render only server snapshots. No client-owned simulation, winner, clock or prize.
function mountGame() {
  const root = document.getElementById('authoritative-game')
  if (!root || root.gameCleanup) return
  if (root.dataset.gameKey === 'rebulu' && root.dataset.gameAdapter === 'rebulu-authoritative-v1') return
  if (root.dataset.gameKey !== 'internal-integration' || root.dataset.gameAdapter !== 'finite-fixture-v1') {
    root.dataset.status = 'unavailable'
    root.querySelectorAll('button').forEach(button => {button.disabled = true})
    const status = root.querySelector('#game-status')
    if (status) status.textContent = 'Juego no disponible. Consulta el resultado de tu partida.'
    return
  }
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content
  const match = root.dataset.matchId
  const user = root.dataset.userId
  const playerNames = JSON.parse(root.dataset.playerNames || '{}')
  const playerName = id => typeof playerNames[id] === 'string' ? playerNames[id] : 'Jugador'
  if (!csrf || !match || !user) return
  const status = root.querySelector('#game-status')
  const stateText = root.querySelector('#game-state')
  const time = root.querySelector('#game-time')
  const canvas = root.querySelector('#game-canvas')
  const buttons = [...root.querySelectorAll('button')]
  const socket = new Socket('/game', {params: {_csrf_token: csrf}, reconnectAfterMs: tries => Math.min(tries * 1000, 5000)})
  const channel = socket.channel(`game:${match}`, {})
  let disposed = false, sequence = 0, inFlight = false, queued = null, running = false
  const disable = value => buttons.forEach(button => {button.disabled = value})
  function disconnected() {
    if(disposed || ['pending_settlement', 'settled', 'interrupted', 'refunded'].includes(root.dataset.status)) return
    running = false; inFlight = false; queued = null; disable(true)
    root.dataset.status = 'connecting'
    status.textContent = 'Conexión interrumpida. Recuperando tu partida…'
  }
  function draw(players) {
    const context = canvas.getContext('2d')
    if(!context) return
    context.clearRect(0, 0, canvas.width, canvas.height)
    players.forEach((player, index) => {
      context.fillStyle = String(player.user_id) === user ? '#176b4a' : '#555'
      context.fillRect(player.position, 15 + index * 18, 8, 12)
    })
  }
  function render(state) {
    if(disposed || !state || typeof state !== 'object') return
    if(state.status === 'running' && Array.isArray(state.players) && state.players.length <= 12 &&
        [10000, 90000].includes(state.duration_ms) && Number.isInteger(state.elapsed_ms) && state.elapsed_ms >= 0 && state.elapsed_ms <= state.duration_ms &&
        state.players.every(p => p && typeof p === 'object' && Number.isInteger(p.user_id) && Number.isInteger(p.position) && p.position >= 0 && p.position <= 1000 && Number.isInteger(p.score) && p.score >= 0)) {
      const ownSequence = state.sequences?.[user]
      if(Number.isInteger(ownSequence) && ownSequence >= 0 && ownSequence <= 1000000) sequence = Math.max(sequence, ownSequence)
      running = true; root.dataset.status = 'running'; root.dataset.sequence = String(sequence)
      root.dataset.elapsed = String(state.elapsed_ms)
      status.textContent = 'Partida en curso.'
      time.textContent = `Tiempo restante: ${((state.duration_ms - state.elapsed_ms) / 1000).toFixed(1)} s`
      const own = state.players.find(p => String(p.user_id) === user)
      stateText.textContent = own ? `${playerName(own.user_id)} · Posición: ${own.position} · Puntos: ${own.score} · Jugadores: ${state.players.length}` : 'Estado no disponible.'
      const roster = root.querySelector('#game-roster')
      roster.replaceChildren(...state.players.map(player => {
        const row = document.createElement('li')
        row.textContent = `${playerName(player.user_id)}: ${player.score} puntos${String(player.user_id) === user ? ' (tú, marcador verde)' : ''}`
        return row
      }))
      draw(state.players); disable(false)
    } else if(['pending_settlement', 'settled'].includes(state.status) && Array.isArray(state.outcome?.players) && state.outcome.players.length <= 12 && state.outcome.players.every(p => p && Number.isInteger(p.user_id) && Number.isInteger(p.rank) && Number.isInteger(p.score))) {
      running = false; queued = null; disable(true); root.dataset.status = state.status
      time.textContent = 'Partida finalizada.'
      status.textContent = state.status === 'settled' ? 'Partida liquidada una vez. Consulta tu Premio y beneficio neto.' : 'Resultado guardado. Liquidación pendiente.'
      stateText.textContent = state.outcome.players.map(p => `${playerName(p.user_id)}: puesto ${p.rank}, puntos ${p.score}`).join(' · ')
      channel.leave(); socket.disconnect()
    } else if(state.status === 'refunded') {
      running = false; queued = null; disable(true); root.dataset.status = 'refunded'
      status.textContent = 'Partida anulada. Reembolso completado. Consulta tu resultado.'
      stateText.textContent = 'La Entrada se reintegró completa. No se reanuda la partida parcial.'
      channel.leave(); socket.disconnect()
    } else if(state.status === 'interrupted') {
      running = false; disable(true); root.dataset.status = 'interrupted'
      status.textContent = 'Partida interrumpida. Revisión pendiente; no se reanuda el estado parcial.'
      channel.leave(); socket.disconnect()
    }
  }
  function resync() {
    channel.push('snapshot', {}).receive('ok', render).receive('error', disconnected)
  }
  function input(action) {
    if(disposed || !running) return
    if(inFlight) { queued = action; return }
    inFlight = true
    channel.push('input', {seq: sequence + 1, action}).receive('ok', reply => {
      if(disposed) return
      sequence = reply.seq; root.dataset.sequence = String(sequence); inFlight = false
      const next = queued; queued = null; if(next) input(next)
    }).receive('error', () => {inFlight = false; queued = null; resync()})
      .receive('timeout', () => {inFlight = false; queued = null; disconnected()})
  }
  const listeners = buttons.map(button => {
    const action = button.id.replace('game-', '')
    const listener = () => input(action)
    button.addEventListener('click', listener)
    return [button, listener]
  })
  function keydown(event) {
    if(event.repeat || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault(); input(event.key === 'ArrowLeft' ? 'left' : 'right')
  }
  function keyup(event) {if(['ArrowLeft', 'ArrowRight'].includes(event.key)) {event.preventDefault(); input('stop')}}
  document.addEventListener('keydown', keydown); document.addEventListener('keyup', keyup)
  channel.on('state', render); channel.onError(disconnected); channel.onClose(disconnected)
  channel.join().receive('ok', render).receive('error', () => {
    disable(true); root.dataset.status = 'denied'; status.textContent = 'Acceso no disponible. Confirma tu sesión y tu participación.'
  }).receive('timeout', disconnected)
  socket.connect()
  root.gameCleanup = () => {
    disposed = true; running = false; disable(true)
    listeners.forEach(([button, listener]) => button.removeEventListener('click', listener))
    document.removeEventListener('keydown', keydown); document.removeEventListener('keyup', keyup)
    channel.leave(); socket.disconnect(); delete root.gameCleanup
  }
}
export function initGame() {
  mountGame()
  window.addEventListener('phx:page-loading-stop', mountGame)
  window.addEventListener('pageshow', mountGame)
  window.addEventListener('pagehide', () => document.getElementById('authoritative-game')?.gameCleanup?.())
}
