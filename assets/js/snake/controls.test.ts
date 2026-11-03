import {test} from 'node:test'
import assert from 'node:assert/strict'
import {controls} from './controls.ts'

function fixture() {
  class Element extends EventTarget {
    dataset: Record<string, string> = {}
    textContent = ''; disabled = false; editable = false
    closest() {return this.editable ? this : null}
    setPointerCapture() {}
    getBoundingClientRect() {return {left: 0, top: 0, width: 100, height: 100}}
  }
  const document = new Element(), window = new Element(), canvas = new Element(), boost = new Element(), joystick = new Element(), feedback = new Element()
  const root = new Element() as any
  root.querySelectorAll = () => []
  root.querySelector = (selector: string) => ({'#snake-boost': boost, '#snake-joystick': joystick, '#snake-controls-feedback': feedback}[selector])
  const original = ['document', 'window', 'HTMLElement'].map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, {document, window, HTMLElement: Element})
  const sent: {angle: number, boost: boolean}[] = []
  const preferences = {version: 1, left: 'KeyA', right: 'KeyD', boost: 'KeyW', mouseBoost: 2, joystick: 'right', boostPosition: 'upper'}
  const control = controls(root, canvas as any, () => ({x: 0, y: 0, angle: 0}) as any,
    (angle, boost = false) => sent.push({angle, boost}), preferences as any)
  const fire = (element: EventTarget, type: string, fields = {}) => element.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), fields))
  return {document, window, canvas, boost, joystick, feedback, root, control, sent, fire, close() {
    control.dispose()
    for (const [i, key] of ['document', 'window', 'HTMLElement'].entries()) {
      if (original[i]) Object.defineProperty(globalThis, key, original[i]!); else delete globalThis[key]
    }
  }}
}

test('remapped keyboard and mouse inputs release on reconfiguration, resize, blur and page exit', () => {
  const f = fixture()
  try {
    f.fire(f.document, 'keydown', {key: 'w', code: 'KeyW'}); f.control.step(0.1)
    assert.equal(f.sent.at(-1)?.boost, true)
    f.fire(f.document, 'keyup', {key: 'w', code: 'KeyW'}); assert.equal(f.sent.at(-1)?.boost, false)
    f.fire(f.document, 'keydown', {key: 'd', code: 'KeyD'}); f.control.step(0.1)
    assert.ok(Math.abs(f.sent.at(-1)!.angle - 0.3) < 1e-12)
    f.fire(f.window, 'blur'); const angle = f.sent.at(-1)!.angle; f.control.step(0.1)
    assert.equal(f.sent.at(-1)!.angle, angle)
    f.fire(f.canvas, 'pointerdown', {pointerId: 1, pointerType: 'mouse', button: 2, clientX: 50, clientY: 50})
    assert.equal(f.sent.at(-1)?.boost, true)
    f.fire(f.window, 'resize'); assert.equal(f.sent.at(-1)?.boost, false)
    f.fire(f.document, 'keydown', {key: 'w', code: 'KeyW'})
    f.control.configure({...f.control.preferences(), boost: 'KeyB'})
    assert.equal(f.sent.at(-1)?.boost, false)
    f.fire(f.document, 'keydown', {key: 'w', code: 'KeyW'}); assert.equal(f.sent.at(-1)?.boost, false)
    f.fire(f.document, 'keydown', {key: 'b', code: 'KeyB'}); assert.equal(f.sent.at(-1)?.boost, true)
    f.fire(f.window, 'pagehide'); assert.equal(f.sent.at(-1)?.boost, false)
  } finally {f.close()}
})

test('a real joystick follows its local vector, owns one pointer, and cancels without stuck boost', () => {
  const f = fixture()
  try {
    assert.equal(f.root.dataset.joystickHand, 'right')
    assert.equal(f.root.dataset.boostPosition, 'upper')
    f.fire(f.joystick, 'pointerdown', {pointerId: 1, clientX: 50, clientY: 0}); f.control.step(0.016)
    assert.equal(f.sent.at(-1)?.angle, -Math.PI / 2)
    f.fire(f.joystick, 'pointermove', {pointerId: 2, clientX: 100, clientY: 50}); f.control.step(0.016)
    assert.equal(f.sent.at(-1)?.angle, -Math.PI / 2)
    f.fire(f.joystick, 'pointermove', {pointerId: 1, clientX: 100, clientY: 50}); f.control.step(0.016)
    assert.equal(f.sent.at(-1)?.angle, 0)
    f.fire(f.boost, 'pointerdown', {pointerId: 3}); assert.equal(f.sent.at(-1)?.boost, true)
    f.fire(f.boost, 'pointerdown', {pointerId: 4})
    f.fire(f.boost, 'pointerup', {pointerId: 4}); assert.equal(f.sent.at(-1)?.boost, true)
    f.fire(f.joystick, 'pointercancel', {pointerId: 1})
    f.fire(f.boost, 'pointercancel', {pointerId: 3}); assert.equal(f.sent.at(-1)?.boost, false)
    assert.match(f.feedback.textContent, /Impulso suelto/)
  } finally {f.close()}
})
