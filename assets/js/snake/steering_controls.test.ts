import {test} from 'node:test'
import assert from 'node:assert/strict'
import {controls, normalizeAngle} from './controls.ts'

for (const release of ['0.2.0', '0.3.0', '0.4.0', '0.5.0', '0.5.1', '0.5.2']) for (const direction of [-1, 1]) test(`grown${release} keyboard steering stays in held direction ${direction} and clears the queued lead on release`, () => {
  class Element extends EventTarget {dataset: Record<string, string> = {}; closest() {return null}}
  const document = new Element(), window = new Element(), canvas = new Element()
  const root = {dataset: {gameRelease: release}, querySelectorAll: () => []}
  const keys = ['document', 'window', 'HTMLElement'], originals = keys.map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, {document, window, HTMLElement: Element})
  const head: any = {x: 0, y: 0, angle: direction * 2.9}, sent: number[] = []
  const control = controls(root as any, canvas as any, () => head, angle => sent.push(angle))
  const key = direction === 1 ? 'ArrowRight' : 'ArrowLeft'
  try {
    document.dispatchEvent(Object.assign(new Event('keydown', {cancelable: true}), {key, code: key}))
    const offsets: number[] = []
    for (let frame = 0; frame < 80; frame++) {
      control.step(.1)
      offsets.push(direction * normalizeAngle(sent.at(-1)! - head.angle))
      // A large authoritative snake turns much more slowly than the raw key request.
      head.angle = normalizeAngle(head.angle + direction * .03)
    }
    assert.ok(offsets.every(offset => offset >= -1e-8), 'holding one key must never request the opposite turn')
    assert.ok(offsets.every(offset => offset <= (['0.4.0','0.5.0','0.5.1','0.5.2'].includes(release) ? 1 : .5) + 1e-8), 'a slow snake must not accumulate a large banked turn')
    assert.ok(offsets.some(offset => Math.abs(offset - (['0.4.0','0.5.0','0.5.1','0.5.2'].includes(release) ? 1 : .5)) < 1e-8), 'the saved heading lead is actually reached')
    document.dispatchEvent(Object.assign(new Event('keyup', {cancelable: true}), {key, code: key}))
    assert.ok(Math.abs(normalizeAngle(sent.at(-1)! - head.angle)) < 1e-8, 'release queues the current authoritative heading')
    const released = sent.at(-1); control.step(.1); assert.equal(sent.at(-1), released)
  } finally {
    control.dispose()
    for (const [i, name] of keys.entries()) {
      if (originals[i]) Object.defineProperty(globalThis, name, originals[i]!); else delete (globalThis as any)[name]
    }
  }
})
