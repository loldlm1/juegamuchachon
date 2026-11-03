import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaults, loadPreferences, savePreferences, validatePreferences, preferenceKey} from './preferences.ts'

test('device preferences accept only usable distinct bindings and fixed touch positions', () => {
  assert.deepEqual(validatePreferences(defaults()), defaults())
  const custom = {...defaults(), left: 'KeyA', right: 'KeyD', boost: 'KeyW', mouseBoost: 2, joystick: 'right', boostPosition: 'upper'}
  assert.deepEqual(validatePreferences(custom), custom)
  for (const change of [null, [], {}, {...custom, version: 2}, {...custom, left: 'KeyD'},
    {...custom, boost: 'KeyA'}, {...custom, right: 'Tab'}, {...custom, boost: 'Escape'}, {...custom, boost: 'ShiftLeft'},
    {...custom, mouseBoost: 3}, {...custom, joystick: 'center'}, {...custom, boostPosition: 'anywhere'},
    {...custom, speed: 1000}, {...custom, left: '<script>'}]) {
    assert.equal(validatePreferences(change), null)
  }
})

test('missing, malformed, conflicting, oversize and unavailable storage recover independent defaults', () => {
  const store = (value: string | null) => ({getItem: (key: string) => {assert.equal(key, preferenceKey); return value}})
  const unavailable = {getItem() {throw new Error('blocked')}}
  for (const storage of [undefined, unavailable, store(null), store('{'), store('null'), store('x'.repeat(5000)),
    store(JSON.stringify({...defaults(), left: 'Space'}))]) {
    assert.deepEqual(loadPreferences(storage).preferences, defaults())
  }
  const first = loadPreferences(store(null)).preferences; first.left = 'KeyA'
  assert.equal(loadPreferences(store(null)).preferences.left, 'ArrowLeft')
  const custom = {...defaults(), boost: 'KeyB'}
  assert.deepEqual(loadPreferences(store(JSON.stringify(custom))).preferences, custom)
})

test('saving never throws or persists invalid/authoritative fields and reports storage failure', () => {
  const writes: string[] = []
  const storage = {setItem(key: string, value: string) {assert.equal(key, preferenceKey); writes.push(value)}}
  assert.equal(savePreferences(defaults(), storage), true)
  assert.deepEqual(JSON.parse(writes[0]), defaults())
  assert.equal(savePreferences({...defaults(), boost: 'ArrowRight'}, storage), false)
  assert.equal(savePreferences({...defaults(), cost: 0}, storage), false)
  assert.equal(writes.length, 1)
  assert.equal(savePreferences(defaults(), {setItem() {throw new Error('quota')}}), false)
  assert.equal(savePreferences(defaults(), undefined), false)
})
