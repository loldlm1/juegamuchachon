import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRunning, parseTerminal} from './protocol.ts'
import {draw, interpolate, remainingTime} from './render.ts'
import {normalizeAngle, pointerAngle, turnAngle} from './controls.ts'

export function snapshot() {
  return {status: 'running', elapsed_ms: 100, duration_ms: 300000, arena_radius: 400,
    natural_introduced: 40, sequences: {'1': 0, '2': 0}, food: [{id: 1, x: 0, y: 0, value: 1}],
    players: [1, 2].map(id => ({user_id: id, x: id * 10, y: 0, angle: 0, score: 0,
      body: [{x: id * 10, y: 0}, {x: id * 10 - 4.5, y: 0}]}))}
}

test('only bounded authoritative duel snapshots with whole earned mass are accepted', () => {
  assert.ok(parseRunning(snapshot(), ['1', '2']))
  for (const change of [
    {duration_ms: 10000}, {arena_radius: 401}, {elapsed_ms: -1}, {elapsed_ms: 300001},
    {natural_introduced: 641}, {food: Array(641).fill({id: 1, x: 0, y: 0, value: 1})},
    {food: [{id: 1, x: NaN, y: 0, value: 1}]}, {sequences: {'1': -1}},
    {players: [snapshot().players[0], snapshot().players[0]]},
    {players: snapshot().players.map(p => ({...p, score: 0.5}))},
    {players: snapshot().players.map(p => ({...p, x: Infinity}))},
    {players: snapshot().players.map(p => ({...p, body: Array(650).fill({x: 0, y: 0})}))},
  ]) assert.equal(parseRunning({...snapshot(), ...change}, ['1', '2']), null)
  assert.equal(parseRunning(snapshot(), ['1', '3']), null)
  assert.equal(parseRunning(null, ['1', '2']), null)
})

test('terminal scores and ranks must belong to the saved roster and deadline', () => {
  const outcome = {version: 1, elapsed_ms: 300000, rules_version: 'snake-preview-rules-v1',
    payout_version: 'snake-duel-v1', players: [{user_id: 1, score: 1, rank: 1}, {user_id: 2, score: 0, rank: 2}]}
  assert.ok(parseTerminal({status: 'pending_settlement', outcome}, ['1', '2']))
  assert.ok(parseTerminal({status: 'settled', outcome}, ['1', '2']))
  for (const change of [{elapsed_ms: 10000}, {players: [{user_id: 1, score: -1, rank: 1}]},
    {players: outcome.players.map(p => ({...p, rank: 1}))}, {payout_version: 'fixture-equal-v1'}]) {
    assert.equal(parseTerminal({status: 'settled', outcome: {...outcome, ...change}}, ['1', '2']), null)
  }
})

test('elapsed-time interpolation stays between server positions and never invents earned mass or time', () => {
  const before = snapshot(), after = snapshot()
  after.elapsed_ms = 200; after.players[0].x = 20; after.players[0].body[0].x = 20
  after.players[0].score = 1
  const halfway = interpolate(before, after, 0.5)
  assert.equal(halfway.players[0].x, 15)
  assert.equal(halfway.players[0].body[0].x, 15)
  assert.equal(halfway.players[0].score, 1)
  assert.equal(interpolate(before, after, 4).players[0].x, 20)
  assert.equal(interpolate(before, after, -1).players[0].x, 10)
  assert.equal(remainingTime(200), 'Tiempo restante: 299,8 s')
})

test('pointer and keyboard steering use head-relative angles and elapsed seconds', () => {
  assert.equal(pointerAngle({x: 100, y: 50}, {x: 100, y: 100}), -Math.PI / 2)
  assert.equal(pointerAngle({x: 0, y: 0}, {x: 0, y: 0}), null)
  assert.ok(Math.abs(turnAngle(0, 1, 0.1) - 0.3) < 1e-12)
  assert.ok(Math.abs(turnAngle(0, -1, 0.1) + 0.3) < 1e-12)
  assert.equal(normalizeAngle(3 * Math.PI), Math.PI)
})

test('Canvas shows authoritative boost activity at the followed head without changing mass', () => {
  const arcs: {x: number, y: number, radius: number}[] = []
  const context = Object.fromEntries(['clearRect', 'save', 'fillRect', 'translate', 'scale', 'beginPath',
    'fill', 'stroke', 'moveTo', 'lineTo', 'fillText', 'restore'].map(name => [name, () => {}]))
  context.arc = (x: number, y: number, radius: number) => {arcs.push({x, y, radius})}
  const canvas = {width: 880, dataset: {}, getContext: () => context}
  const ordinary = snapshot()
  draw(canvas as any, ordinary as any, '1', {'1': 'Uno', '2': 'Dos'})
  assert.equal(arcs.some(arc => arc.radius > 8 && arc.radius < 20), false)
  const active = {...ordinary, rules_version: 'snake-adaptive-boost-rules-v1',
    players: ordinary.players.map(player => ({...player, boosting: player.user_id === 1}))}
  arcs.length = 0
  draw(canvas as any, active as any, '1', {'1': 'Uno', '2': 'Dos'})
  assert.ok(arcs.some(arc => arc.x === 10 && arc.y === 0 && arc.radius > 8 && arc.radius < 20))
  assert.deepEqual(canvas.dataset, {cameraX: '10', cameraY: '0'})
  assert.equal(active.players[0].score, 0)
})

test('basic desktop and touch controls steer from the current head and remove listeners on cleanup', async () => {
  const {controls} = await import('./controls.ts')
  class Element extends EventTarget {
    dataset: Record<string, string> = {}
    editable = false
    closest() {return this.editable ? this : null}
  }
  const document = new Element(), window = new Element(), canvas = new Element()
  const north = new Element(); north.dataset.snakeAngle = String(-Math.PI / 2)
  const root = {querySelectorAll: () => [north]}
  const original = ['document', 'window', 'HTMLElement'].map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, {document, window, HTMLElement: Element})
  Object.assign(canvas, {getBoundingClientRect: () => ({left: 0, top: 0, width: 880, height: 880}), setPointerCapture: () => {}})
  const fire = (element: EventTarget, name: string, fields = {}) => element.dispatchEvent(Object.assign(new Event(name, {cancelable: true}), fields))
  const sent: number[] = []
  let head: any = {x: 100, y: 0, angle: 0}
  const control = controls(root as any, canvas as any, () => head, angle => sent.push(angle))
  try {
    control.step(0.016); assert.equal(sent.length, 0)
    fire(canvas, 'pointermove', {pointerType: 'touch', buttons: 0, clientX: 540, clientY: 340})
    control.step(0.016); assert.equal(sent.length, 0)
    fire(canvas, 'pointerdown', {pointerId: 1, clientX: 540, clientY: 340})
    control.step(0.016); assert.equal(sent.at(-1), -Math.PI / 2)
    head = {...head, x: 200}
    control.step(0.016); assert.equal(sent.at(-1), -3 * Math.PI / 4)
    fire(north, 'click'); assert.equal(sent.at(-1), -Math.PI / 2)
    fire(document, 'keydown', {key: 'ArrowRight'}); control.step(0.1)
    assert.ok(Math.abs(sent.at(-1)! - (-Math.PI / 2 + 0.3)) < 1e-12)
    fire(document, 'keyup', {key: 'ArrowRight'}); const heading = sent.at(-1)
    control.step(0.1); assert.equal(sent.at(-1), heading)
    fire(window, 'blur'); fire(canvas, 'pointermove', {pointerType: 'mouse', buttons: 0, clientX: 740, clientY: 440})
    control.step(0.1); assert.equal(sent.at(-1), 0)
    head = undefined; const count = sent.length; control.step(0.1); assert.equal(sent.length, count)
    control.dispose(); fire(north, 'click'); assert.equal(sent.length, count)
  } finally {
    control.dispose()
    for (const [i, key] of ['document', 'window', 'HTMLElement'].entries()) {
      if (original[i]) Object.defineProperty(globalThis, key, original[i]!); else delete globalThis[key]
    }
  }
})

test('space and touch boost release on keyup, pointer cancellation, blur and cleanup', async () => {
  const {controls} = await import('./controls.ts')
  class Element extends EventTarget {
    closest() {return null}
    setPointerCapture() {}
  }
  const document = new Element(), window = new Element(), canvas = new Element(), boost = new Element()
  const root = {querySelectorAll: () => [], querySelector: (selector: string) => selector === '#snake-boost' ? boost : null}
  const original = ['document', 'window', 'HTMLElement'].map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, {document, window, HTMLElement: Element})
  const fire = (element: EventTarget, name: string, fields = {}) => element.dispatchEvent(Object.assign(new Event(name, {cancelable: true}), fields))
  const sent: {angle: number, boost: boolean}[] = []
  // Snapshots round pi to 3.142; held input must normalize it before transport.
  const control = controls(root as any, canvas as any, () => ({x: 0, y: 0, angle: 3.142}) as any,
    (angle, boost = false) => sent.push({angle, boost}))
  try {
    fire(document, 'keydown', {key: ' '}); control.step(0.016)
    assert.equal(sent.at(-1)?.boost, true)
    assert.ok(Math.abs(sent.at(-1)!.angle) <= Math.PI)
    fire(document, 'keyup', {key: ' '}); assert.equal(sent.at(-1)?.boost, false)
    fire(boost, 'pointerdown', {pointerId: 1}); control.step(0.016)
    assert.equal(sent.at(-1)?.boost, true)
    fire(boost, 'pointercancel'); assert.equal(sent.at(-1)?.boost, false)
    fire(boost, 'pointerdown', {pointerId: 2}); fire(window, 'blur')
    assert.equal(sent.at(-1)?.boost, false)
    fire(document, 'keydown', {key: ' '}); control.step(0.016); control.reset()
    assert.equal(sent.at(-1)?.boost, false)
    control.dispose(); const count = sent.length
    fire(boost, 'pointerdown', {pointerId: 3}); control.step(0.016)
    assert.equal(sent.length, count)
  } finally {
    control.dispose()
    for (const [i, key] of ['document', 'window', 'HTMLElement'].entries()) {
      if (original[i]) Object.defineProperty(globalThis, key, original[i]!); else delete globalThis[key]
    }
  }
})
