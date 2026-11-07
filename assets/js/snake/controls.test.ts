import {test} from 'node:test'
import assert from 'node:assert/strict'
import {controls} from './controls.ts'

function fixture(release = '') {
  class Element extends EventTarget {
    dataset: Record<string, string> = {}
    textContent = ''; disabled = false; editable = false; nativeAction = false
    parent: Element | null = null
    dispatchEvent(event: Event) {
      // Node EventTarget has no DOM tree; preserve the original target while
      // exercising native Event listeners and propagation through this tree.
      if (!event.target) Object.defineProperty(event, 'target', {value: this})
      super.dispatchEvent(event)
      if (event.bubbles && !event.cancelBubble) this.parent?.dispatchEvent(event)
      return !event.defaultPrevented
    }
    closest(selector: string) {return this.editable || (this.nativeAction && selector.includes('button')) ? this : null}
    setPointerCapture() {}
    getBoundingClientRect() {return {left: 0, top: 0, width: 100, height: 100}}
  }
  const document = new Element(), window = new Element(), canvas = new Element(), boost = new Element(), joystick = new Element(), feedback = new Element()
  boost.parent = document; joystick.parent = document; canvas.parent = document
  const action = new Element(); action.nativeAction = true; action.parent = document
  const root = new Element() as any
  root.dataset.gameRelease = release
  root.querySelectorAll = () => []
  root.querySelector = (selector: string) => ({'#snake-boost': boost, '#snake-joystick': joystick, '#snake-controls-feedback': feedback}[selector])
  const original = ['document', 'window', 'HTMLElement'].map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, {document, window, HTMLElement: Element})
  const sent: {angle: number, boost: boolean}[] = []
  const preferences = {version: 1, left: 'KeyA', right: 'KeyD', boost: 'KeyW', mouseBoost: 2, joystick: 'right', boostPosition: 'upper'}
  const control = controls(root, canvas as any, () => ({x: 0, y: 0, angle: 0}) as any,
    (angle, boost = false) => sent.push({angle, boost}), preferences as any)
  const fire = (element: EventTarget, type: string, fields = {}) => element.dispatchEvent(Object.assign(new Event(type, {cancelable: true, bubbles: true}), fields))
  return {document, window, canvas, boost, joystick, feedback, root, action, control, sent, fire, close() {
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

test('desktop and native boost keys keep independent ownership in either release order', () => {
  for (const releaseDesktopFirst of [false, true]) {
    const f = fixture()
    try {
      f.fire(f.document, 'keydown', {key: 'w', code: 'KeyW'})
      f.fire(f.boost, 'keydown', {key: 'Enter', code: 'Enter'})
      if (releaseDesktopFirst) f.fire(f.boost, 'keyup', {key: 'w', code: 'KeyW'})
      else f.fire(f.boost, 'keyup', {key: 'Enter', code: 'Enter'})
      f.control.step(0.1)
      assert.equal(f.sent.at(-1)?.boost, true, `remaining ${releaseDesktopFirst ? 'native' : 'desktop'} key stays held`)
      if (releaseDesktopFirst) f.fire(f.boost, 'keyup', {key: 'Enter', code: 'Enter'})
      else f.fire(f.document, 'keyup', {key: 'w', code: 'KeyW'})
      assert.equal(f.sent.at(-1)?.boost, false)
    } finally {f.close()}
  }
})

test('native Space and Enter overlap without releasing another native or pointer hold', () => {
  for (const first of ['Space', 'Enter']) {
    const f = fixture(), fields = (code: string) => ({code, key: code === 'Space' ? ' ' : code})
    try {
      f.fire(f.boost, 'pointerdown', {pointerId: 1})
      f.fire(f.boost, 'keydown', fields('Space')); f.fire(f.boost, 'keydown', fields('Enter'))
      f.fire(f.boost, 'keyup', fields(first))
      assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.boost, 'pointerup', {pointerId: 1})
      f.control.step(0.1)
      assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.boost, 'keyup', fields(first === 'Space' ? 'Enter' : 'Space'))
      assert.equal(f.sent.at(-1)?.boost, false)
    } finally {f.close()}
  }
})

test('native numpad Enter activates and retains its hold independently of main Enter', () => {
  for (const first of ['Enter', 'NumpadEnter']) {
    const f = fixture(), fields = (code: string) => ({code, key: 'Enter'})
    try {
      f.fire(f.boost, 'keydown', fields('NumpadEnter'))
      assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.boost, 'keydown', fields('Enter'))
      f.fire(f.boost, 'keyup', fields(first)); f.control.step(0.1)
      assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.boost, 'keyup', fields(first === 'Enter' ? 'NumpadEnter' : 'Enter'))
      assert.equal(f.sent.at(-1)?.boost, false)
    } finally {f.close()}
  }
})

test('native Space owns activation even when the desktop maps Space to steering or boost', () => {
  for (const mapping of ['left', 'right', 'boost']) {
    const f = fixture()
    try {
      f.control.configure({...f.control.preferences(), [mapping]: 'Space'})
      assert.equal(f.fire(f.boost, 'keydown', {key: ' ', code: 'Space'}), false)
      f.control.step(0.1)
      assert.equal(f.sent.at(-1)?.boost, true)
      assert.equal(f.sent.at(-1)?.angle, 0, `native Space cannot steer via ${mapping}`)
      f.fire(f.boost, 'keyup', {key: ' ', code: 'Space'})
      assert.equal(f.sent.at(-1)?.boost, false)
    } finally {f.close()}
  }
})

test('keyup inside the native button releases steering that began outside it', () => {
  const f = fixture()
  try {
    f.control.configure({...f.control.preferences(), left: 'Space'})
    f.fire(f.document, 'keydown', {key: ' ', code: 'Space'}); f.control.step(0.1)
    const turned = f.sent.at(-1)!.angle
    assert.ok(Math.abs(turned + 0.3) < 1e-12)
    f.fire(f.boost, 'keyup', {key: ' ', code: 'Space'}); f.control.step(0.1)
    assert.equal(f.sent.at(-1)?.angle, turned)
    assert.equal(f.sent.at(-1)?.boost, false)
  } finally {f.close()}
})

test('all held sources release on button blur, reset, reconfiguration and disposal', () => {
  for (const boundary of ['blur', 'reset', 'configure', 'dispose']) {
    const f = fixture()
    try {
      f.fire(f.document, 'keydown', {key: 'w', code: 'KeyW'})
      f.fire(f.boost, 'keydown', {key: ' ', code: 'Space'})
      f.fire(f.boost, 'keydown', {key: 'Enter', code: 'Enter'})
      f.fire(f.boost, 'pointerdown', {pointerId: 1})
      f.fire(f.canvas, 'pointerdown', {pointerId: 2, pointerType: 'mouse', button: 2, clientX: 50, clientY: 50})
      assert.equal(f.sent.at(-1)?.boost, true)
      if (boundary === 'blur') f.fire(f.boost, 'blur')
      else if (boundary === 'configure') f.control.configure(f.control.preferences())
      else f.control[boundary]()
      assert.equal(f.sent.at(-1)?.boost, false, boundary)
      f.fire(f.boost, 'keyup', {key: ' ', code: 'Space'})
      f.fire(f.boost, 'keyup', {key: 'Enter', code: 'Enter'})
      f.control.step(0.1)
      assert.equal(f.sent.at(-1)?.boost, false)
    } finally {f.close()}
  }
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

test('native action buttons retain Space activation without acquiring a desktop game hold', () => {
  for (const binding of ['boost', 'left', 'right']) {
    const f = fixture()
    try {
      f.control.configure({...f.control.preferences(), [binding]: 'Space'})
      f.sent.length = 0
      assert.equal(f.fire(f.action, 'keydown', {key: ' ', code: 'Space'}), true)
      f.control.step(0.1)
      assert.equal(f.sent.length, 0)
      f.fire(f.action, 'keyup', {key: ' ', code: 'Space'})
      f.sent.length = 0
      for (const code of ['Enter', 'NumpadEnter']) {
        assert.equal(f.fire(f.action, 'keydown', {key: 'Enter', code}), true)
        assert.equal(f.sent.length, 0)
      }
    } finally {f.close()}
  }
})


test('prepared0.5.2 follows configured mouse bits during native-style chords in either order', () => {
  for (const [binding, bit, otherBit, otherButton] of [[0, 1, 2, 2], [1, 4, 2, 2], [2, 2, 1, 0]]) {
    const f = fixture('0.5.2')
    const mouse = (type: string, button: number, buttons: number) => f.fire(f.canvas, type, {pointerId: 1, pointerType: 'mouse', button, buttons, clientX: 50, clientY: 50})
    try {
      f.control.configure({...f.control.preferences(), mouseBoost: binding})
      mouse('pointerdown', binding, bit); assert.equal(f.sent.at(-1)?.boost, true)
      mouse('pointermove', otherButton, bit | otherBit); assert.equal(f.sent.at(-1)?.boost, true)
      mouse('pointermove', binding, otherBit); assert.equal(f.sent.at(-1)?.boost, false)
      mouse('pointerup', otherButton, 0)
      mouse('pointerdown', otherButton, otherBit); assert.equal(f.sent.at(-1)?.boost, false)
      mouse('pointermove', binding, bit | otherBit); assert.equal(f.sent.at(-1)?.boost, true)
      mouse('pointermove', otherButton, bit); assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.document, 'keydown', {key: 'w', code: 'KeyW'})
      mouse('pointerup', binding, 0); assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.document, 'keyup', {key: 'w', code: 'KeyW'}); assert.equal(f.sent.at(-1)?.boost, false)
    } finally {f.close()}
  }
})

test('prepared0.5.2 mouse ownership requires an arena start and clears across reset boundaries', () => {
  for (const boundary of ['reset', 'configure', 'dispose', 'pointercancel', 'lostpointercapture']) {
    const f = fixture('0.5.2')
    const fields = {pointerId: 7, pointerType: 'mouse', button: 2, buttons: 2, clientX: 50, clientY: 50}
    try {
      f.fire(f.canvas, 'pointermove', fields); f.control.step(.016)
      assert.equal(f.sent.at(-1)?.boost ?? false, false, 'an outside hold cannot acquire mouse ownership')
      f.fire(f.canvas, 'pointerdown', fields); assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.canvas, 'pointermove', {...fields, pointerId: 8, buttons: 0}); assert.equal(f.sent.at(-1)?.boost, true, 'another pointer cannot release the mouse')
      if (boundary === 'configure') f.control.configure(f.control.preferences())
      else if (boundary === 'pointercancel' || boundary === 'lostpointercapture') f.fire(f.canvas, boundary, fields)
      else f.control[boundary]()
      assert.equal(f.sent.at(-1)?.boost, false, boundary)
      f.fire(f.canvas, 'pointermove', fields); f.control.step(.016)
      assert.equal(f.sent.at(-1)?.boost, false, 'old held movement cannot reacquire after reset')
    } finally {f.close()}
  }
})

test('prepared0.5.2 disabled mouse binding stays inactive through chords', () => {
  const f = fixture('0.5.2')
  try {
    f.control.configure({...f.control.preferences(), mouseBoost: -1})
    f.fire(f.canvas, 'pointerdown', {pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: 50, clientY: 50})
    f.fire(f.canvas, 'pointermove', {pointerId: 1, pointerType: 'mouse', button: 2, buttons: 3, clientX: 50, clientY: 50})
    f.control.step(.016); assert.equal(f.sent.at(-1)?.boost, false)
  } finally {f.close()}
})

test('saved releases retain their original pointerdown and final-release interpretation', () => {
  for (const release of ['', '0.1.0', '0.2.0', '0.3.0', '0.4.0', '0.5.0', '0.5.1']) {
    const f = fixture(release)
    try {
      f.fire(f.canvas, 'pointerdown', {pointerId: 1, pointerType: 'mouse', button: 2, buttons: 2, clientX: 50, clientY: 50})
      assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.canvas, 'pointermove', {pointerId: 1, pointerType: 'mouse', button: 2, buttons: 1, clientX: 50, clientY: 50})
      assert.equal(f.sent.at(-1)?.boost, true)
      f.fire(f.canvas, 'pointerup', {pointerId: 1}); assert.equal(f.sent.at(-1)?.boost, false)
    } finally {f.close()}
  }
})

test('prepared 0.5.2 follows native mouse button masks and ignores touch for mouse ownership', () => {
  for (const [mouseBoost, mask] of [[0, 1], [1, 4], [2, 2], [-1, 0]]) {
    const f = fixture('0.5.2')
    try {
      f.control.configure({...f.control.preferences(), mouseBoost})
      f.fire(f.canvas, 'pointerdown', {pointerId: 1, pointerType: 'mouse', button: mouseBoost, buttons: mask, clientX: 50, clientY: 50})
      assert.equal(f.sent.at(-1)?.boost, mask !== 0)
      f.fire(f.canvas, 'pointermove', {pointerId: 1, pointerType: 'touch', buttons: 0, clientX: 50, clientY: 50})
      f.control.step(.016); assert.equal(f.sent.at(-1)?.boost, mask !== 0)
      f.fire(f.canvas, 'pointermove', {pointerId: 1, pointerType: 'mouse', button: mouseBoost, buttons: 0, clientX: 50, clientY: 50})
      f.control.step(.016); assert.equal(f.sent.at(-1)?.boost, false)
      f.fire(f.canvas, 'pointermove', {pointerId: 1, pointerType: 'mouse', button: mouseBoost, buttons: mask, clientX: 50, clientY: 50})
      f.control.step(.016); assert.equal(f.sent.at(-1)?.boost, false)
      f.fire(f.canvas, 'pointerdown', {pointerId: 1, pointerType: 'mouse', button: mouseBoost, buttons: mask, clientX: 50, clientY: 50})
      f.control.step(.016); assert.equal(f.sent.at(-1)?.boost, mask !== 0)
      f.fire(f.canvas, 'pointercancel', {pointerId: 1}); assert.equal(f.sent.at(-1)?.boost, false)
    } finally {f.close()}
  }
})

test('prepared 0.5.2 requires a fresh arena mouse gesture after outside entry or reset', () => {
  for (const boundary of ['reset', 'configure']) {
    const f = fixture('0.5.2')
    const move = () => f.fire(f.canvas, 'pointermove', {pointerId: 1, pointerType: 'mouse', buttons: 2, clientX: 50, clientY: 50})
    const press = () => f.fire(f.canvas, 'pointerdown', {pointerId: 1, pointerType: 'mouse', button: 2, buttons: 2, clientX: 50, clientY: 50})
    try {
      f.control.reset(); move(); f.control.step(.016)
      assert.equal(f.sent.at(-1)?.boost, false, 'outside entry does not own a gesture')
      press(); assert.equal(f.sent.at(-1)?.boost, true)
      if (boundary === 'reset') f.control.reset()
      else f.control.configure(f.control.preferences())
      move(); f.control.step(.016)
      assert.equal(f.sent.at(-1)?.boost, false, `${boundary} invalidates old held motion`)
      f.fire(f.canvas, 'pointerup', {pointerId: 1, pointerType: 'mouse', button: 2, buttons: 0})
      press(); assert.equal(f.sent.at(-1)?.boost, true, 'fresh arena press acquires')
    } finally {f.close()}
  }
})

test('saved earlier releases retain their original mouse transition interpretation', () => {
  for (const release of ['', '0.1.0', '0.2.0', '0.3.0', '0.4.0', '0.5.0', '0.5.1']) {
    const f = fixture(release)
    try {
      f.control.configure({...f.control.preferences(), mouseBoost: 0})
      f.fire(f.canvas, 'pointerdown', {pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: 50, clientY: 50})
      f.fire(f.canvas, 'pointermove', {pointerId: 1, pointerType: 'mouse', button: 0, buttons: 2, clientX: 50, clientY: 50})
      f.control.step(.016); assert.equal(f.sent.at(-1)?.boost, true, release)
      f.fire(f.canvas, 'pointerup', {pointerId: 1, pointerType: 'mouse', button: 2, buttons: 0})
      assert.equal(f.sent.at(-1)?.boost, false, release)
    } finally {f.close()}
  }
})
