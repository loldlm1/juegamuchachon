import {test} from 'node:test'
import assert from 'node:assert/strict'
import {draw, worldPoint} from './render.ts'

function fixture(width = 1200, height = 600, ratio = 2) {
  const transforms: [string, ...number[]][] = []
  const ctx = Object.fromEntries(['clearRect', 'save', 'fillRect', 'translate', 'scale', 'beginPath',
    'fill', 'stroke', 'moveTo', 'lineTo', 'fillText', 'restore', 'arc'].map(name => [name,
      (...args: number[]) => transforms.push([name, ...args])]))
  const canvas: any = {width: 880, height: 880, dataset: {viewport: 'immersive', cameraSpan: '520'},
    getContext: () => ctx, getBoundingClientRect: () => ({left: 10, top: 20, width, height})}
  const state: any = {rules_version: 'snake-configured-contact-rules-v1', arena_radius: 400, food: [],
    players: [{user_id: 1, x: 100, y: 200, angle: 0, score: 0, body: [{x: 100, y: 200}]}]}
  return {canvas, state, transforms, ratio}
}

test('immersive landscape and portrait keep equal world scale and head-relative aim', () => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  try {
    Object.assign(globalThis, {window: {devicePixelRatio: 2}})
    for (const [width, height] of [[1200, 600], [390, 844]]) {
      const {canvas, state, transforms} = fixture(width, height)
      assert.equal(draw(canvas, state, '1', {}), true)
      assert.ok(Math.abs(canvas.width / canvas.height - width / height) < 0.002)
      const scale = transforms.find(t => t[0] === 'scale')!
      assert.equal(scale[1], scale[2], 'circles and snake thickness must not stretch')
      assert.ok(transforms.some(t => t[0] === 'translate' && t[1] === canvas.width / 2 && t[2] === canvas.height / 2))
      assert.deepEqual(worldPoint(canvas, 10 + width / 2, 20 + height / 2), {x: 100, y: 200})
      const right = worldPoint(canvas, 10 + width / 2 + 40, 20 + height / 2)
      const down = worldPoint(canvas, 10 + width / 2, 20 + height / 2 + 40)
      assert.ok(Math.abs(right.x - 100 - (down.y - 200)) < 1e-8)
      assert.ok(right.x - 100 < 880 * 40 / Math.min(width, height), 'new view is closer than the old 880-unit view')
    }
  } finally {
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow); else delete (globalThis as any).window
  }
})

test('viewport resize and DPR changes resize the backing store within a finite pixel budget', () => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  try {
    Object.assign(globalThis, {window: {devicePixelRatio: 4}})
    const {canvas, state} = fixture(3840, 2160)
    draw(canvas, state, '1', {})
    assert.ok(canvas.width * canvas.height <= 2_000_000)
    canvas.getBoundingClientRect = () => ({left: 0, top: 0, width: 844, height: 390})
    ;(globalThis as any).window.devicePixelRatio = 1
    draw(canvas, state, '1', {})
    assert.equal(canvas.width, 844)
    assert.equal(canvas.height, 390)
    assert.deepEqual(worldPoint(canvas, 422, 195), {x: 100, y: 200})
  } finally {
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow); else delete (globalThis as any).window
  }
})

test('missing Canvas context is not counted as a successful game draw', () => {
  const {canvas, state} = fixture()
  canvas.getContext = () => null
  assert.equal(draw(canvas, state, '1', {}), false)
})

test('a stationary immersive mouse aim stays screen-relative as the followed head moves', async () => {
  const {controls} = await import('./controls.ts')
  class Element extends EventTarget {dataset: Record<string, string> = {}; closest() {return null}}
  const document = new Element(), window = new Element(), canvas: any = new Element()
  Object.assign(canvas, {getBoundingClientRect: () => ({left: 0, top: 0, width: 1200, height: 600}), setPointerCapture() {}})
  canvas.dataset = {viewport: 'immersive', cameraSpan: '520', cameraX: '0', cameraY: '0'}
  const root = {querySelectorAll: () => []}, sent: number[] = []
  let head: any = {x: 0, y: 0, angle: 0}
  const keys = ['document', 'window', 'HTMLElement'], originals = keys.map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, {document, window, HTMLElement: Element})
  const control = controls(root as any, canvas, () => head, angle => sent.push(angle))
  try {
    canvas.dispatchEvent(Object.assign(new Event('pointermove'), {pointerType: 'mouse', clientX: 700, clientY: 300}))
    control.step(0.016); assert.equal(sent.at(-1), 0)
    head = {...head, x: 200}; control.step(0.016)
    assert.equal(sent.at(-1), 0, 'moving towards an old world point must not turn the camera-following snake back on itself')
  } finally {
    control.dispose()
    for (const [i, key] of keys.entries()) {
      if (originals[i]) Object.defineProperty(globalThis, key, originals[i]!); else delete (globalThis as any)[key]
    }
  }
})

test('earlier saved camera conditions keep the 880-unit horizontal span', () => {
  const {canvas, state, transforms} = fixture(1200, 600)
  canvas.dataset.cameraSpan = '880'
  draw(canvas, state, '1', {})
  assert.deepEqual(worldPoint(canvas, 10 + 1200, 20 + 300), {x: 540, y: 200})
  assert.deepEqual(worldPoint(canvas, 10 + 600, 20 + 600), {x: 100, y: 420})
  const scale = transforms.find(t => t[0] === 'scale')!
  assert.equal(scale[1], scale[2])
  assert.equal(Number(canvas.dataset.cameraScale), scale[1])
  assert.equal(Number(canvas.dataset.cameraCssScale), 1200 / 880)
})
