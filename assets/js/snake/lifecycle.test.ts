import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountSnake} from './index.ts'

for (const candidate of [false, true]) test(`a terminal result cancels animation and removes steering listeners before navigation cleanup (${candidate ? 'candidate' : 'historical'})`, () => {
  class Element extends EventTarget {
    dataset: Record<string, string> = {}
    textContent = ''
    listeners = new Map<string, Set<unknown>>()
    addEventListener(type: string, callback: any) {super.addEventListener(type, callback); const callbacks = this.listeners.get(type) || new Set(); callbacks.add(callback); this.listeners.set(type, callbacks)}
    removeEventListener(type: string, callback: any) {super.removeEventListener(type, callback); this.listeners.get(type)?.delete(callback)}
    count() {return [...this.listeners.values()].reduce((total, callbacks) => total + callbacks.size, 0)}
    closest() {return null}
    replaceChildren() {}
  }
  const document = new Element(), window = new Element(), canvas = new Element(), button = new Element()
  const context = Object.fromEntries(['clearRect', 'save', 'fillRect', 'translate', 'scale', 'beginPath', 'arc', 'fill', 'stroke', 'moveTo', 'lineTo', 'fillText', 'restore'].map(name => [name, () => {}]))
  Object.assign(canvas, {width: 880, height: 880, getContext: () => context})
  button.dataset.snakeAngle = '0'
  const nodes = Object.fromEntries(['game-status', 'game-time', 'game-state', 'game-roster'].map(id => [`#${id}`, new Element()]))
  nodes['#game-canvas'] = canvas
  if (candidate) nodes['#snake-impulso'] = new Element()
  Object.assign(document, {querySelector: () => ({content: 'synthetic-csrf'}), createElement: () => new Element()})
  const root: any = new Element()
  root.dataset = {matchId: 'synthetic-match', userId: '1', playerNames: '{"1":"Uno","2":"Dos"}'}
  root.querySelector = (selector: string) => nodes[selector]
  root.querySelectorAll = () => [button]
  const frames = new Map<number, Function>(), handlers: Record<string, Function> = {}, joins: Record<string, Function> = {}
  let frameId = 0, leaves = 0
  const reply = {receive(status, callback) {joins[status] = callback; return this}}
  class Socket {
    channel() {return {on(event, callback) {handlers[event] = callback}, onError(callback) {handlers.error = callback}, onClose() {},
      join: () => reply, push: () => reply, leave() {leaves++}}}
    connect() {}
    disconnect() {}
  }
  const globals = {document, window, HTMLElement: Element,
    requestAnimationFrame: (callback: Function) => {frames.set(++frameId, callback); return frameId},
    cancelAnimationFrame: (id: number) => frames.delete(id)}
  const originals = Object.keys(globals).map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, globals)
  try {
    mountSnake(root, Socket)
    assert.equal(frames.size, 1)
    assert.ok(document.count() > 0 && canvas.count() > 0 && button.count() > 0)
    const state = {status: 'running', elapsed_ms: 100, duration_ms: 300000, arena_radius: 400, natural_introduced: 40,
      sequences: {'1': 0, '2': 0}, food: [], players: [1, 2].map(user_id => ({user_id, x: 0, y: 0, angle: 0, score: 0, body: [{x: 0, y: 0}]}))}
    if (candidate) {
      Object.assign(state, {rules_version: 'snake-configured-impulso-rules-v1', boost_enabled: true,
        impulso: {user_id: 1, available: true, reason: 'earned_mass', credit_ms: 0, boosting: false}})
      state.players = state.players.map(p => ({...p, score: p.user_id === 1 ? 1 : 0, boosting: false, protected_ms: 0, deaths: 0, last_loss: 0, last_drop: 0, last_collision_ms: 0}))
    }
    joins.ok(state)
    assert.equal(root.dataset.status, 'running')
    if (candidate) assert.match(nodes['#snake-impulso'].textContent, /disponible/)

    const frame = [...frames.values()][0]; frames.clear(); frame(performance.now() + 16)
    assert.equal(frames.size, 1)
    handlers.error()
    assert.equal(root.dataset.status, 'connecting')
    if (candidate) assert.match(nodes['#snake-impulso'].textContent, /sin confirmar/)
    joins.ok(state)
    assert.equal(root.dataset.status, 'running')
    const outcome = {version: 1, elapsed_ms: 300000, rules_version: 'snake-preview-rules-v1', payout_version: 'snake-duel-v1',
      players: [1, 2].map(user_id => ({user_id, score: 0, rank: 1}))}
    if (candidate) Object.assign(outcome, {rules_version: 'snake-configured-impulso-rules-v1', payout_version: 'snake-adaptive-v1'})
    handlers.state({status: 'pending_settlement', outcome})
    assert.equal(root.dataset.status, 'pending_settlement')
    assert.equal(nodes['#game-time'].textContent, 'Partida finalizada.')
    if (candidate) assert.equal(nodes['#snake-impulso'].textContent, 'Impulso no disponible. La partida no está en curso.')
    assert.equal(frames.size, 0)
    assert.equal(document.count() + window.count() + canvas.count() + button.count(), 0)
    const cleanup = root.gameCleanup
    cleanup(); cleanup()
    assert.equal(leaves, 1)
    assert.equal(root.gameCleanup, undefined)
  } finally {
    for (const [i, key] of Object.keys(globals).entries()) {
      if (originals[i]) Object.defineProperty(globalThis, key, originals[i]!); else delete globalThis[key]
    }
  }
})
