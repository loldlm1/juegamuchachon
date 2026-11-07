import {encounterText, renderEncounter} from './feedback.ts'
import {impulsoText} from './impulso.ts'
import {controls} from './controls.ts'
import {draw, interpolate, remainingTime} from './render.ts'
import {createTransport} from './transport.ts'
import {createPerformanceHud} from './performance.ts'
import {createGameDiagnostics} from '../game_diagnostics.ts'
import type {Running, Terminal} from './protocol.ts'

type Root = HTMLElement & {gameCleanup?: () => void}
/** @deprecated Frozen Canvas mount; see docs/agents/game-clients.md. */
export function mountSnake(root: Root, Socket: any) {
  const diagnostics = createGameDiagnostics(root)
  diagnostics.observe('mount')
  const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content
  const {matchId, userId} = root.dataset
  const canvas = root.querySelector<HTMLCanvasElement>('#game-canvas')
  const status = root.querySelector<HTMLElement>('#game-status')
  const time = root.querySelector<HTMLElement>('#game-time')
  const stateText = root.querySelector<HTMLElement>('#game-state')
  const roster = root.querySelector<HTMLElement>('#game-roster')
  let names: Record<string, string>
  try {names = JSON.parse(root.dataset.playerNames || '{}')} catch {diagnostics.observe('missing_mount'); return}
  if (!csrf || !matchId || !userId || !canvas || !status || !time || !stateText || !roster ||
      !names || typeof names !== 'object' || Array.isArray(names) || (Object.keys(names).length < 2 || Object.keys(names).length > 12) ||
      !Object.values(names).every(name => typeof name === 'string' && name.length <= 100) || !Object.hasOwn(names, userId)) {diagnostics.observe('missing_mount'); return}
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-snake-angle], #snake-boost, #snake-joystick')]
  const idempotentDisplay = root.dataset.gameRelease === '0.5.2'
  const disable = (value: boolean, compare = false) => buttons.forEach(button => {
    if (!compare || button.disabled !== value) button.disabled = value
  })
  const displayText = (node: HTMLElement | null, value: string) => {
    if (node && (!idempotentDisplay || node.textContent !== value ||
      node.childNodes.length !== (value ? 1 : 0) || (value && node.childNodes[0].nodeType !== 3))) node.textContent = value
  }
  const name = (id: number) => names[id] || 'Jugador'
  const socket = new Socket('/game', {params: {_csrf_token: csrf}, reconnectAfterMs: (tries: number) => Math.min(tries * 1000, 5000)})
  const channel = socket.channel(`game:${matchId}`, () => diagnostics.joinParams())
  const hud = createPerformanceHud(root.querySelector('#snake-performance') || null, socket, () => performance.now(), ['0.5.0', '0.5.1', '0.5.2'].includes(root.dataset.gameRelease || ''))
  const score = root.querySelector<HTMLElement>('#snake-score')
  const impulso = root.querySelector<HTMLElement>('#snake-impulso')
  const encounter = root.querySelector<HTMLElement>('#snake-encounter')
  let previous: Running | null = null, current: Running | null = null, receivedAt = 0
  let frame = 0, lastFrame = performance.now(), disposed = false, active = false
  const transport = createTransport(channel, socket, Object.keys(names), userId, {
    diagnostic: diagnostics.observe,
    sequence(value) {root.dataset.sequence = String(value)},
    connection(value) {
      steering.reset(); hud.reset()
      active = false; disable(true); root.dataset.status = value
      stateText.textContent = 'Impulso sin confirmar. Espera la reconexión para conocer tu disponibilidad.'
      if (impulso) impulso.textContent = 'Impulso sin confirmar. Espera la reconexión.'
      renderEncounter(encounter, 'Retorno sin confirmar. Espera la reconexión.')
      status.textContent = value === 'denied' ? 'Acceso no disponible. Confirma tu sesión y tu participación.' : 'Conexión interrumpida. Recuperando tu partida…'
    },
    running(state) {
      if (current && state.elapsed_ms < current.elapsed_ms) return
      previous = current || state; current = state; receivedAt = performance.now(); active = true
      root.dataset.status = 'running'; root.dataset.elapsed = String(state.elapsed_ms)
      displayText(status, 'Partida en curso. Conectado al servidor.'); displayText(time, remainingTime(state.elapsed_ms, state.duration_ms))
      const own = state.players.find(player => String(player.user_id) === userId)!
      renderEncounter(encounter, encounterText(state, own))
      displayText(score, `Masa ganada: ${own.score} puntos`)
      displayText(impulso, impulsoText(state, own).slice(3))
      displayText(stateText, `${name(own.user_id)} · Masa ganada: ${own.score} puntos · Jugadores: ${state.players.length}${own.deaths ? ` · Reaparición ${own.deaths}: perdiste ${own.last_loss} puntos; comida de colisión ${own.last_drop}` : ''}${own.protected_ms ? ` · Protección: ${(own.protected_ms / 1000).toFixed(1).replace('.', ',')} s · Puedes dirigir; sin recoger, dañar ni bloquear` : ''}${impulsoText(state, own)}`)
      // Read the mounted DOM, including its shape, so reconnects or external edits
      // cannot leave stale output behind a cached previous state. The roster is <=12.
      if (idempotentDisplay) {
        const rows = state.players.map(player => `${name(player.user_id)}: ${player.score} puntos${String(player.user_id) === userId ? ' (tú)' : ''}`)
        const sameRoster = roster.childNodes.length === rows.length && rows.every((text, i) => {
          const row = roster.childNodes[i]
          return row.nodeType === 1 && (row as Element).tagName === 'LI' && (row as Element).attributes.length === 0 && row.childNodes.length === 1 &&
            row.childNodes[0].nodeType === 3 && row.textContent === text
        })
        if (!sameRoster) roster.replaceChildren(...rows.map(text => {
          const row = document.createElement('li'); row.textContent = text; return row
        }))
      } else roster.replaceChildren(...state.players.map(player => {
        const row = document.createElement('li')
        row.textContent = `${name(player.user_id)}: ${player.score} puntos${String(player.user_id) === userId ? ' (tú)' : ''}`
        return row
      }))
      disable(false, idempotentDisplay)
    },
    terminal(state) {
      renderEncounter(encounter, '')
      if (impulso) impulso.textContent = 'Impulso no disponible. La partida no está en curso.'
      active = false; disable(true); cancelAnimationFrame(frame); steering.dispose(); hud.dispose(); root.dataset.status = state.status
      const menu = root.querySelector<HTMLDetailsElement>('#snake-game-menu'); if (menu) menu.open = true
      if (state.status === 'pending_settlement' || state.status === 'settled') {
        time.textContent = 'Partida finalizada.'
        status.textContent = state.status === 'settled' ? 'Partida liquidada una vez. Consulta tu Premio y beneficio neto.' : 'Resultado guardado. Liquidación pendiente.'
        stateText.textContent = (state as Terminal).outcome.players.map(player => `${name(player.user_id)}: puesto ${player.rank}, puntos ${player.score}`).join(' · ')
      } else {
        status.textContent = state.status === 'refunded' ? 'Partida anulada. Reembolso completado. Consulta tu resultado.' : 'Partida interrumpida. Revisión pendiente; no se reanuda el estado parcial.'
      }
    },
  })
  const steering = controls(root, canvas, () => current?.players.find(player => String(player.user_id) === userId), (angle, boost) => transport.queue(angle, boost))
  function animate(now: number) {
    if (disposed) return
    let drawn = false
    if (current && previous) {
      try {
        drawn = draw(canvas!, interpolate(previous, current, (now - receivedAt) / 100, root.dataset.gameRelease), userId!, names)
        if (drawn) diagnostics.observe('first_draw')
      } catch {diagnostics.observe('render_failed')}
      if (active) {steering.step((now - lastFrame) / 1000); transport.flush(performance.now())}
    }
    hud.frame(now, drawn, document.visibilityState !== 'hidden')
    lastFrame = now; frame = requestAnimationFrame(animate)
  }
  frame = requestAnimationFrame(animate)
  root.gameCleanup = () => {
    if (disposed) return
    renderEncounter(encounter, '')
    disposed = true; active = false; disable(true); cancelAnimationFrame(frame)
    if (impulso) impulso.textContent = 'Impulso no disponible. La partida no está en curso.'
    steering.dispose(); hud.dispose(); transport.dispose(); diagnostics.dispose(); delete root.gameCleanup
  }
}
