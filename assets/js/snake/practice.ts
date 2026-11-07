import {encounterText, renderEncounter} from './feedback.ts'
import {impulsoText} from './impulso.ts'
import {controls} from './controls.ts'
import {mountSettings} from './settings.ts'
import {draw, interpolate, remainingTime} from './render.ts'
import {parsePractice} from './practice_protocol.ts'
import {createPerformanceHud} from './performance.ts'
import type {Running} from './protocol.ts'
import {createGameDiagnostics} from '../game_diagnostics.ts'
import type {IncidentPhase} from '../game_diagnostics.ts'

/** @deprecated Frozen Canvas practice mount; the engine/worker remain supported. See docs/agents/game-clients.md. */
export function mountPractice(root: HTMLElement) {
  const diagnostics = createGameDiagnostics(root)
  diagnostics.observe('mount')
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const status = find('#practice-status'), stateText = find('#practice-state'), time = find('#practice-time')
  const canvas = find<HTMLCanvasElement>('#practice-canvas')
  const startButton = find<HTMLButtonElement>('#practice-start')
  const resetButton = find<HTMLButtonElement>('#practice-reset'), exitButton = find<HTMLButtonElement>('#practice-exit')
  let profile: {duration_ms: number, rules_version: string, game_release: string}
  try {profile = JSON.parse(root.dataset.profile || '')} catch {diagnostics.observe('missing_mount'); return () => diagnostics.dispose()}
  const settings = find('#snake-control-settings')
  if (!status || !stateText || !time || !canvas || !startButton || !resetButton || !exitButton || !settings || !root.dataset.workerSrc || !profile || typeof profile !== 'object') {
    diagnostics.observe('missing_mount'); return () => diagnostics.dispose()
  }
  const settingsCleanup = mountSettings(settings)
  const hud = createPerformanceHud(root.querySelector('#snake-performance') || null, undefined, () => performance.now(), ['0.5.0', '0.5.1', '0.5.2'].includes(root.dataset.gameRelease || ''))
  const score = root.querySelector<HTMLElement>('#snake-score')
  const impulso = root.querySelector<HTMLElement>('#snake-impulso')
  const encounter = root.querySelector<HTMLElement>('#snake-encounter')
  const names: Record<number, string> = {1: 'Tú', 2: 'Bot local'}
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-snake-angle],#snake-boost,#snake-joystick')]
  let worker: Worker | null = null, run: string | null = null, sourceUrl: string | null = null
  let pending: AbortController | null = null
  let deadline: ReturnType<typeof setTimeout> | null = null, lifetime: ReturnType<typeof setTimeout> | null = null
  let frame = 0, steering: ReturnType<typeof controls> | null = null
  let current: Running | null = null, previous: Running | null = null
  let received = 0, last = 0, lastSend = 0, seq = 0, disposed = false
  let queued: {angle: number, boost: boolean} | null = null

  function setStatus(value: string, text: string) {
    root.dataset.status = value
    if (value !== 'running') renderEncounter(encounter, '')
    status.textContent = text
    if (impulso && value !== 'running') impulso.textContent = value === 'loading' ? 'Impulso sin confirmar.' : 'Impulso no disponible. La práctica no está en curso.'
    startButton.disabled = ['loading', 'running'].includes(value)
    buttons.forEach(button => {button.disabled = value !== 'running'})
  }
  function dispose() {
    run = null; hud.reset()
    renderEncounter(encounter, '')
    if (deadline !== null) clearTimeout(deadline)
    if (lifetime !== null) clearTimeout(lifetime)
    deadline = lifetime = null
    pending?.abort(); pending = null
    cancelAnimationFrame(frame); frame = 0
    steering?.dispose(); steering = null
    if (worker) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null
      worker.terminate(); worker = null
    }
    if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    sourceUrl = null; current = previous = null; queued = null
    if (impulso) impulso.textContent = 'Impulso sin confirmar.'
  }
  function fail(phase: IncidentPhase = 'worker_failed') {
    diagnostics.observe(phase)
    dispose()
    setStatus('error', 'La práctica se detuvo por un error. Puedes reiniciar sin afectar tu saldo.')
  }
  function arm() {
    if (deadline !== null) clearTimeout(deadline)
    deadline = setTimeout(() => fail('worker_timeout'), 8000)
  }
  function exit() {
    dispose()
    setStatus('disposed', 'Práctica finalizada. No queda simulación activa.')
  }
  function animate(now: number) {
    if (disposed || !worker) return
    let drawn = false
    if (current && previous) {
      try {
        drawn = draw(canvas, interpolate(previous, current, (now - received) / 100, profile.game_release), '1', names)
        if (drawn) diagnostics.observe('first_draw')
      } catch {fail('render_failed'); return}
      steering?.step((now - last) / 1000)
      // Keep the latest command, including a quick release, until the bounded send slot.
      if (queued && run && now - lastSend >= 100) {
        lastSend = now
        worker.postMessage({v: 1, run_id: run, type: 'input', seq: ++seq, ...queued})
        queued = null
      }
    }
    hud.frame(now, drawn, document.visibilityState !== 'hidden')
    last = now; frame = requestAnimationFrame(animate)
  }
  async function start() {
    dispose()
    if (disposed) return
    diagnostics.localRun()
    let token: string | null = null
    try {
      token = crypto.randomUUID(); run = token
      pending = new AbortController(); arm()
      setStatus('loading', 'Preparando práctica local…')
      const menu = root.querySelector<HTMLDetailsElement>('#snake-game-menu'); if (menu) menu.open = false
      // Retain Plug's JavaScript GET guard: authenticated XHR, then one owned Blob.
      const response = await fetch(root.dataset.workerSrc!, {
        credentials: 'same-origin', cache: 'no-store', signal: pending.signal,
        headers: {'x-requested-with': 'XMLHttpRequest'},
      })
      if (!response.ok || !response.headers.get('content-type')?.startsWith('text/javascript')) throw Error('Source unavailable')
      const source = await response.text()
      if (run !== token) return
      if (source.length > 65536) throw Error('Source exceeds bound')
      sourceUrl = URL.createObjectURL(new Blob([source], {type: 'text/javascript'}))
      worker = new Worker(sourceUrl); seq = 0; lastSend = -Infinity
      steering = controls(root, canvas, () => current?.players[0], (angle, boost = false) => {
        if (worker && run) queued = {angle, boost}
      })
      worker.onmessage = ({data}) => {
        if (run !== token || data?.run_id !== token) return
        const message = parsePractice(data, token!, profile, current?.elapsed_ms || 0)
        if (!message || message.type === 'error') {fail(!message ? 'invalid_state' : 'worker_failed'); return}
        diagnostics.observe('valid_state')
        arm()
        if (message.type === 'completion') {
          const rows = message.state.players
          dispose(); time.textContent = 'Práctica finalizada.'
          stateText.textContent = rows.map(player => `${names[player.user_id]}: ${player.score} puntos`).join(' · ')
          setStatus('completed', 'Práctica terminada, sin premios ni movimientos de saldo.')
          return
        }
        previous = current || message.state; current = message.state; received = performance.now()
        root.dataset.elapsed = String(current.elapsed_ms)
        const player = current.players[0]
        renderEncounter(encounter, encounterText(current, player))
        if (score) score.textContent = `Masa ganada: ${player.score} puntos`
        if (impulso) impulso.textContent = impulsoText(current, player).slice(3)
        time.textContent = remainingTime(current.elapsed_ms, current.duration_ms)
        stateText.textContent = `Masa ganada: ${player.score} puntos · Bot local: ${current.players[1].score} puntos` +
          (player.deaths ? ` · Reaparición ${player.deaths}: perdiste ${player.last_loss}; comida de colisión ${player.last_drop}` : '') +
          (player.protected_ms ? ` · Protección: ${(player.protected_ms / 1000).toFixed(1).replace('.', ',')} s · Puedes dirigir; sin recoger, dañar ni bloquear` : '') +
          impulsoText(current, player)
      }
      worker.onerror = event => {event.preventDefault(); fail()}
      worker.onmessageerror = () => fail()
      lifetime = setTimeout(() => fail('worker_timeout'), profile.duration_ms + 16000)
      last = performance.now(); frame = requestAnimationFrame(animate)
      stateText.textContent = 'Masa ganada: 0 puntos · Bot local: 0 puntos'
      time.textContent = remainingTime(0, profile.duration_ms)
      setStatus('running', 'Práctica en curso en tu dispositivo. Sin entrada ni premios.')
      worker.postMessage({v: 1, run_id: token, type: 'start', profile})
    } catch {if (run === token) fail()}
  }
  startButton.addEventListener('click', start)
  resetButton.addEventListener('click', start); exitButton.addEventListener('click', exit)
  setStatus('idle', 'Práctica detenida.')
  return () => {
    if (disposed) return
    disposed = true; dispose(); hud.dispose(); settingsCleanup(); diagnostics.dispose()
    startButton.removeEventListener('click', start)
    resetButton.removeEventListener('click', start); exitButton.removeEventListener('click', exit)
  }
}

export function initSnakePractice() {
  const root = document.getElementById('snake-practice')
  if (!root || root.dataset.initialized) return
  root.dataset.initialized = 'true'
  const dispose = mountPractice(root)
  const cleanup = () => {dispose(); delete root.dataset.initialized; window.removeEventListener('pagehide', cleanup)}
  window.addEventListener('pagehide', cleanup)
}
if (typeof window !== 'undefined') window.addEventListener('pageshow', event => {if (event.persisted) initSnakePractice()})
