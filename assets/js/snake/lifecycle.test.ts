import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountSnake} from './index.ts'

test('a terminal result cancels animation and removes steering listeners before navigation cleanup', () => {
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
  button.dataset.snakeAngle = '0'
  const nodes = Object.fromEntries(['game-status', 'game-time', 'game-state', 'game-roster'].map(id => [`#${id}`, new Element()]))
  nodes['#game-canvas'] = canvas
  Object.assign(document, {querySelector: () => ({content: 'synthetic-csrf'}), createElement: () => new Element()})
  const root: any = new Element()
  root.dataset = {matchId: 'synthetic-match', userId: '1', playerNames: '{"1":"Uno","2":"Dos"}'}
  root.querySelector = (selector: string) => nodes[selector]
  root.querySelectorAll = () => [button]
  const frames = new Map<number, Function>(), handlers: Record<string, Function> = {}, joins: Record<string, Function> = {}
  let frameId = 0, leaves = 0
  const reply = {receive(status, callback) {joins[status] = callback; return this}}
  class Socket {
    channel() {return {on(event, callback) {handlers[event] = callback}, onError() {}, onClose() {},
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
    const outcome = {version: 1, elapsed_ms: 300000, rules_version: 'snake-preview-rules-v1', payout_version: 'snake-duel-v1',
      players: [1, 2].map(user_id => ({user_id, score: 0, rank: 1}))}
    handlers.state({status: 'pending_settlement', outcome})
    assert.equal(root.dataset.status, 'pending_settlement')
    assert.equal(nodes['#game-time'].textContent, 'Partida finalizada.')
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
