import {test} from 'node:test'
import assert from 'node:assert/strict'
import {liveViewLocalStorage} from './browser_storage.ts'

test('LiveView can boot with readable storage, a blocked getter or failing storage methods', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  try {
    Object.assign(globalThis, {window: Object.defineProperty({}, 'localStorage', {get() {throw new Error('blocked')}})})
    const missing = liveViewLocalStorage()
    assert.equal(missing.getItem('key'), null)
    missing.setItem('key', 'new'); assert.equal(missing.getItem('key'), 'new')
    missing.removeItem('key'); assert.equal(missing.getItem('key'), null)
    Object.assign(globalThis, {window: {localStorage: {getItem() {throw new Error('blocked')}, setItem() {throw new Error('quota')}, removeItem() {throw new Error('blocked')}}}})
    const blocked = liveViewLocalStorage()
    assert.equal(blocked.getItem('key'), null); blocked.setItem('key', 'new'); assert.equal(blocked.getItem('key'), 'new')
    blocked.removeItem('key'); assert.equal(blocked.getItem('key'), null)
    const values = new Map([['key', 'saved']])
    Object.assign(globalThis, {window: {localStorage: {getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key)}}})
    const available = liveViewLocalStorage()
    assert.equal(available.getItem('key'), 'saved')
    available.setItem('key', 'updated'); assert.equal(values.get('key'), 'updated')
    available.removeItem('key'); assert.equal(available.getItem('key'), null)
  } finally {if (original) Object.defineProperty(globalThis, 'window', original); else delete globalThis.window}
})
