import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mountPractice, initSnakePractice } from './practice.ts'
import { profile } from './practice_test_profile.ts'
import {profile as coiling} from './coiling_test_profile.ts'
import { createPractice, snapshot } from './practice_engine.ts'
function fixture(selected = profile) {
  class Element extends EventTarget {
    dataset: Record<string, string> = {}
    textContent = ''
    disabled = false
    getContext() {
      return null
    }
    setAttribute() {}
    closest() {
      return null
    }
    querySelectorAll() {
      return []
    }
    getBoundingClientRect() {
      return {
        left: 0,
        top: 0,
        width: 100,
        height: 100
      }
    }
  }
  const selectors = ['#practice-status', '#practice-state', '#practice-time', '#practice-start', '#practice-reset', '#practice-exit', '#practice-canvas', '#snake-boost', '#snake-joystick', '#snake-controls-feedback', '#snake-controls-help', '#snake-control-settings', '[data-controls-status]', '[data-controls-reset]']
  const elements = Object.fromEntries(selectors.map(s => [s, new Element()]))
  const root = new Element() as any
  root.dataset.profile = JSON.stringify(selected)
  root.dataset.gameRelease = selected.game_release
  if (selected.game_release === '0.5.2') elements['#snake-performance'] = new Element()
  root.dataset.workerSrc = '/practica/serpientes/worker.js'
  root.querySelector = (s: string) => elements[s]
  ;(elements['#snake-control-settings'] as any).querySelector = (s: string) => elements[s]
  const window = new Element() as any
  window.localStorage = {
    getItem: () => null
  }
  const document = new Element()
  const originals = new Map<string, PropertyDescriptor | undefined>()
  const timers = new Map<number, () => void>()
  let timer = 0
  const workers: any[] = []
  let revoked = 0
  class Worker {
    onmessage: any
    onerror: any
    onmessageerror: any
    terminated = false
    sent: any[] = []
    constructor() {
      workers.push(this)
    }
    postMessage(data: any) {
      this.sent.push(data)
    }
    terminate() {
      this.terminated = true
    }
  }
  for (const [key, value] of Object.entries({
    window,
    document,
    HTMLElement: Element,
    Worker,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    setTimeout: (f: () => void) => {
      timers.set(++timer, f)
      return timer
    },
    clearTimeout: (id: number) => timers.delete(id),
    fetch: async () => ({
      ok: true,
      headers: {
        get: () => 'text/javascript'
      },
      text: async () => 'onmessage=()=>{}'
    }),
    URL: {
      createObjectURL: () => 'blob:owned',
      revokeObjectURL: () => {
        revoked++
      }
    }
  })) {
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value
    })
  }
  const cleanup = mountPractice(root)
  const click = (s: string) => elements[s].dispatchEvent(new Event('click'))
  const flush = async () => {
    for (let i = 0; i < 8; i++) await Promise.resolve()
  }
  return {
    root,
    window,
    document,
    unmount: cleanup,
    elements,
    workers,
    click,
    flush,
    timers,
    revoked: () => revoked,
    close() {
      cleanup()
      for (const [key, descriptor] of originals) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);else delete globalThis[key]
      }
    }
  }
}
test('practice owns one worker, rejects stale/malformed state, resets/exits/completes and removes resources', async () => {
  const f = fixture()
  try {
    f.click('#practice-start')
    await f.flush()
    assert.equal(f.root.dataset.status, 'running')
    let w = f.workers.at(-1),
      run = w.sent[0].run_id
    w.onmessage({
      data: {
        v: 1,
        run_id: 'stale',
        type: 'error',
        state: null
      }
    })
    assert.equal(f.root.dataset.status, 'running')
    w.onmessage({
      data: {
        v: 1,
        run_id: run,
        type: 'view_state',
        state: snapshot(createPractice(profile))
      }
    })
    assert.match(f.elements['#practice-state'].textContent, /Masa ganada: 0/)
    f.click('#practice-reset')
    await f.flush()
    assert.equal(w.terminated, true)
    w = f.workers.at(-1)
    run = w.sent[0].run_id
    w.onmessage({
      data: {
        v: 1,
        run_id: run,
        type: 'view_state',
        state: {}
      }
    })
    assert.equal(f.root.dataset.status, 'error')
    assert.equal(w.terminated, true)
    f.click('#practice-reset')
    await f.flush()
    w = f.workers.at(-1)
    run = w.sent[0].run_id
    w.onmessage({
      data: {
        v: 1,
        run_id: run,
        type: 'completion',
        state: {
          elapsed_ms: 300000,
          players: [{
            user_id: 1,
            score: 3
          }, {
            user_id: 2,
            score: 4
          }]
        }
      }
    })
    assert.equal(f.root.dataset.status, 'completed')
    assert.equal(w.terminated, true)
    f.click('#practice-reset')
    await f.flush()
    f.click('#practice-exit')
    assert.equal(f.root.dataset.status, 'disposed')
    assert.ok(f.workers.every(w => w.terminated))
    assert.equal(f.timers.size, 0)
    assert.equal(f.revoked(), 4)
  } finally {
    f.close()
  }
})
test('silent worker and ordinary worker errors fail locally with a usable reset', async () => {
  const f = fixture()
  try {
    f.click('#practice-start')
    await f.flush()
    ;[...f.timers.values()][0]()
    assert.equal(f.root.dataset.status, 'error')
    f.click('#practice-reset')
    await f.flush()
    f.workers.at(-1).onerror({
      preventDefault() {}
    })
    assert.equal(f.root.dataset.status, 'error')
    assert.equal(f.elements['#practice-start'].disabled, false)
  } finally {
    f.close()
  }
})


test('practice bootstrap is idempotent and page exit allows a fresh mounted document', async () => {
  const f = fixture()
  try {
    f.unmount()
    ;(f.document as any).getElementById = () => f.root
    initSnakePractice(); initSnakePractice()
    f.click('#practice-start'); await f.flush()
    assert.equal(f.workers.length, 1)
    assert.equal(f.root.dataset.initialized, 'true')
    f.window.dispatchEvent(new Event('pagehide'))
    assert.equal(f.workers[0].terminated, true)
    assert.equal(f.root.dataset.initialized, undefined)
    initSnakePractice()
    assert.equal(f.root.dataset.status, 'idle')
    f.click('#practice-start'); await f.flush()
    assert.equal(f.workers.length, 2)
    f.window.dispatchEvent(new Event('pagehide'))
    assert.ok(f.workers.every(w => w.terminated))
    assert.equal(f.timers.size, 0)
  } finally {f.close()}
})

test('an incomplete practice mount is reported safely without starting a worker', () => {
  const root = {dataset: {profile: JSON.stringify(profile)}, querySelector: () => null, querySelectorAll: () => []} as any
  assert.doesNotThrow(() => {const dispose = mountPractice(root); dispose()})
})


test('0.5.2 Práctica mounts precise local drawing labels and accepts its matching worker state', async () => {
  const selected = {...coiling, game_release: '0.5.2', rules_version: 'snake-configured-feedback-rules-v1', feedback_version: 'encounter-v1'}
  const f = fixture(selected)
  try {
    assert.equal(f.elements['#snake-performance'].textContent, '— dibujos/s · Local')
    f.click('#practice-start');await f.flush()
    assert.equal(f.root.dataset.status, 'running')
    const worker = f.workers.at(-1), run = worker.sent[0].run_id
    assert.equal(worker.sent[0].profile.game_release, '0.5.2')
    worker.onmessage({data: {v: 1, run_id: run, type: 'view_state', state: snapshot(createPractice(selected))}})
    assert.equal(f.root.dataset.status, 'running')
    assert.match(f.elements['#practice-state'].textContent, /Masa ganada: 0/)
    f.click('#practice-exit');assert.equal(worker.terminated, true);assert.equal(f.timers.size, 0)
  } finally {f.close()}
})
