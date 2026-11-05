import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountSettings, SnakeControlSettings} from './settings.ts'
import {defaults, preferenceKey} from './preferences.ts'

function fixture(blocked = false, saved: string | null = null) {
  class Element extends EventTarget {
    dataset: Record<string, string> = {}; value = ''; textContent = ''
  }
  const status = new Element(), reset = new Element(), window = new Element()
  const inputs = ['left', 'right', 'boost'].map(key => {const input = new Element(); input.dataset.controlKey = key; return input})
  const selects = ['mouseBoost', 'joystick', 'boostPosition'].map(key => {const select = new Element(); select.dataset.controlOption = key; return select})
  const writes: string[] = [], changes: unknown[] = []
  Object.assign(window, {localStorage: {getItem: () => saved, setItem(key: string, value: string) {if (blocked) throw new Error('quota'); assert.equal(key, preferenceKey); writes.push(value)}}})
  const root = {querySelector: (selector: string) => selector === '[data-controls-status]' ? status : reset,
    querySelectorAll: (selector: string) => selector === '[data-control-key]' ? inputs : selects}
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.assign(globalThis, {window})
  window.addEventListener('snake:controls-changed', ((event: CustomEvent) => changes.push(event.detail)) as EventListener)
  const cleanup = mountSettings(root as any)
  const fire = (target: EventTarget, type: string, fields = {}) => target.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), fields))
  return {root, status, reset, inputs, selects, writes, changes, fire, close() {cleanup(); if (original) Object.defineProperty(globalThis, 'window', original); else delete globalThis.window}}
}

test('local editor rebinds physical keys and fixed touch options with conflict feedback', () => {
  const f = fixture()
  try {
    assert.equal(f.inputs[2].value, 'Espacio')
    f.fire(f.inputs[0], 'keydown', {key: 'a', code: 'KeyA'})
    assert.equal(f.inputs[0].value, 'A'); assert.equal(JSON.parse(f.writes.at(-1)!).left, 'KeyA')
    f.fire(f.inputs[1], 'keydown', {key: 'a', code: 'KeyA'})
    assert.equal(f.inputs[1].value, 'Flecha derecha'); assert.match(f.status.textContent, /distinta/)
    f.fire(f.inputs[1], 'keydown', {key: 'Tab', code: 'Tab'})
    f.fire(f.inputs[1], 'keydown', {key: 'd', code: 'KeyD', repeat: true})
    f.fire(f.inputs[1], 'keydown', {key: 'r', code: 'KeyR', ctrlKey: true})
    assert.match(f.status.textContent, /sin atajos/)
    f.selects[0].value = '2'; f.fire(f.selects[0], 'change')
    f.selects[1].value = 'right'; f.fire(f.selects[1], 'change')
    f.selects[2].value = 'upper'; f.fire(f.selects[2], 'change')
    assert.deepEqual(f.changes.at(-1), {...defaults(), left: 'KeyA', mouseBoost: 2, joystick: 'right', boostPosition: 'upper'})
    assert.match(f.status.textContent, /guardados/)
    f.fire(f.reset, 'click'); assert.deepEqual(f.changes.at(-1), defaults())
  } finally {f.close()}
})

test('editor shows fallback and restores usable defaults when storage cannot write', () => {
  const f = fixture(true, '{')
  try {
    assert.match(f.status.textContent, /predeterminados/)
    f.fire(f.inputs[2], 'keydown', {key: 'b', code: 'KeyB'})
    assert.equal(f.inputs[2].value, 'Espacio'); assert.deepEqual(f.changes.at(-1), defaults())
    assert.match(f.status.textContent, /No se pudo guardar/)
  } finally {f.close()}
})

test('hook destroys its listeners so a lobby navigation cannot retain stale settings', () => {
  const f = fixture()
  try {
    const hook = {el: f.root} as any
    SnakeControlSettings.mounted.call(hook)
    SnakeControlSettings.destroyed.call(hook)
    SnakeControlSettings.destroyed.call({})
    f.close()
    f.fire(f.reset, 'click'); assert.equal(f.writes.length, 0)
  } finally {f.close()}
})

test('a failed overwrite retains the valid persisted mapping that the next game will load', () => {
  const persisted = {...defaults(), left: 'KeyA', right: 'KeyD', boost: 'KeyW', mouseBoost: 2}
  const f = fixture(true, JSON.stringify(persisted))
  try {
    assert.equal(f.inputs[2].value, 'W')
    f.fire(f.inputs[2], 'keydown', {key: 'b', code: 'KeyB'})
    assert.equal(f.inputs[2].value, 'W')
    assert.equal(f.selects[0].value, '2')
    assert.deepEqual(f.changes.at(-1), persisted)
    assert.match(f.status.textContent, /controles anteriores/)
  } finally {f.close()}
})

test('Shift+Tab remains ordinary focus navigation and cannot silently rebind an action', () => {
  const f = fixture()
  try {
    const shift = new Event('keydown', {cancelable: true})
    Object.assign(shift, {key: 'Shift', code: 'ShiftLeft', shiftKey: true})
    f.inputs[0].dispatchEvent(shift)
    f.fire(f.inputs[0], 'keydown', {key: 'Tab', code: 'Tab', shiftKey: true})
    assert.equal(shift.defaultPrevented, false)
    assert.equal(f.inputs[0].value, 'Flecha izquierda')
    assert.equal(f.writes.length, 0)
    assert.equal(f.changes.length, 0)
  } finally {f.close()}
})
