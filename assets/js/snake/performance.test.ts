import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPerformanceHud} from './performance.ts'

function fixture(local = false) {
  let clock = 0, connected = true
  const replies: (() => void)[] = [], output = {textContent: ''}
  const socket = {isConnected: () => connected, ping: (callback: () => void) => {replies.push(callback); return true}}
  const hud = createPerformanceHud(output, local ? undefined : socket, () => clock)
  return {hud, output, replies, at(value: number, drawn = true, visible = true) {clock = value; hud.frame(value, drawn, visible)},
    clock(value: number) {clock = value}, disconnect() {connected = false}, connect() {connected = true}}
}

test('HUD counts successful visible draws at a gentle cadence and measures server round trips monotonically', () => {
  const f = fixture(); f.at(0, false)
  assert.equal(f.output.textContent, '— FPS · — ms')
  assert.equal(f.replies.length, 1)
  f.clock(85); f.replies[0]()
  for (let i = 1; i <= 60; i++) f.at(i * 1000 / 60)
  assert.equal(f.output.textContent, '60 FPS · 85 ms')
  f.at(1100, false); assert.equal(f.output.textContent, '60 FPS · 85 ms')
  f.at(2000, false); assert.equal(f.output.textContent, '— FPS · 85 ms')
  f.at(5000); assert.equal(f.replies.length, 2)
  f.clock(5063); f.replies[1](); f.at(6000)
  assert.match(f.output.textContent, /FPS · 63 ms$/)
})

test('no successful draw, a hidden page and a long scheduling gap cannot invent an FPS rate', () => {
  const f = fixture(true)
  f.at(0, false); f.at(1000, false)
  assert.equal(f.output.textContent, '— FPS · Local')
  f.at(1500, true, false); f.at(2000)
  assert.equal(f.output.textContent, '— FPS · Local')
  f.at(4000)
  assert.equal(f.output.textContent, '— FPS · Local')
  assert.equal(f.replies.length, 0)
})

test('an unacknowledged probe stays bounded and stale network information is explicit', () => {
  const f = fixture(); f.at(0)
  for (let i = 1; i <= 60; i++) f.at(i * 1000)
  assert.equal(f.replies.length, 1, 'only one heartbeat probe can remain in flight')
  assert.match(f.output.textContent, /· — ms$/)
  f.clock(60050); f.replies[0](); f.at(61000)
  assert.match(f.output.textContent, /· — ms$/, 'excessively delayed replies are not fresh latency')
})

test('disconnect and disposal discard late measurements and release the HUD lifecycle', () => {
  const f = fixture(); f.at(0); const old = f.replies[0]
  f.disconnect(); f.at(1000)
  assert.match(f.output.textContent, /· — ms$/)
  f.connect(); f.at(2000); assert.equal(f.replies.length, 2)
  f.clock(2010); old(); f.replies[1](); f.at(3000)
  assert.match(f.output.textContent, /· 10 ms$/)
  f.hud.dispose(); f.clock(4000); f.replies[1](); f.at(9000)
  assert.equal(f.output.textContent, '— FPS · — ms')
  assert.equal(f.replies.length, 2)
  f.hud.dispose()
})

test('a reset allows a new local run without retaining its previous FPS', () => {
  const f = fixture(true); f.at(0); f.at(1000)
  assert.match(f.output.textContent, /^1 FPS/)
  f.hud.reset(); assert.equal(f.output.textContent, '— FPS · Local')
  f.at(2000); f.at(3000)
  assert.equal(f.output.textContent, '1 FPS · Local')
})

test('missing output and unsupported ping are harmless, and failed probes do not create a tight retry loop', () => {
  const empty = createPerformanceHud(null); empty.frame(0, true); empty.reset(); empty.dispose()
  const output = {textContent: ''}; let sent = 0
  const hud = createPerformanceHud(output, {isConnected: () => true, ping: () => {sent++; return false}}, () => 0)
  hud.frame(0, true); hud.frame(1, true); assert.equal(sent, 1)
  hud.frame(5000, true); assert.equal(sent, 2); hud.dispose()
  const unsupported = createPerformanceHud(output, {} as any)
  unsupported.frame(0, false); assert.match(output.textContent, /— ms/); unsupported.dispose()
})

test('brief hidden intervals reset the sample and the visibility listener is removed on disposal', () => {
  class Doc extends EventTarget {
    visibilityState = 'visible'; listeners = new Set<unknown>()
    addEventListener(type: string, callback: any) {super.addEventListener(type, callback); this.listeners.add(callback)}
    removeEventListener(type: string, callback: any) {super.removeEventListener(type, callback); this.listeners.delete(callback)}
  }
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document'), document = new Doc()
  Object.assign(globalThis, {document})
  let clock = 0; const output = {textContent: ''}, hud = createPerformanceHud(output, undefined, () => clock)
  try {
    hud.frame(0, true); clock = 500; hud.frame(500, true)
    document.visibilityState = 'hidden'; document.dispatchEvent(new Event('visibilitychange'))
    clock = 1000; document.visibilityState = 'visible'; document.dispatchEvent(new Event('visibilitychange'))
    hud.frame(1000, true)
    assert.equal(output.textContent, '— FPS · Local')
    assert.equal(document.listeners.size, 1)
    hud.dispose(); assert.equal(document.listeners.size, 0)
  } finally {
    hud.dispose()
    if (old) Object.defineProperty(globalThis, 'document', old); else delete (globalThis as any).document
  }
})

test('a throwing ping cannot interrupt drawing or accumulate pending library callbacks', () => {
  const output = {textContent: ''}; let probes = 0
  const hud = createPerformanceHud(output, {isConnected: () => true, ping() {probes++; throw new Error('owned transport failure')}}, () => 0)
  hud.frame(0, true); hud.frame(1000, true); hud.frame(5000, true)
  assert.equal(probes, 1)
  assert.match(output.textContent, /· — ms$/)
  hud.dispose()
})

function visibilityFixture() {
  class Doc extends EventTarget {visibilityState = 'visible'}
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document'), document = new Doc()
  Object.assign(globalThis, {document})
  const f = fixture()
  return {...f,
    visibility(state: string, at: number) {
      f.clock(at); document.visibilityState = state; document.dispatchEvent(new Event('visibilitychange'))
    },
    dispose() {
      f.hud.dispose()
      if (old) Object.defineProperty(globalThis, 'document', old); else delete (globalThis as any).document
    },
  }
}

for (const replyWhen of ['hidden', 'resumed']) test(`a probe answered while ${replyWhen} cannot report a latency spanning hidden time`, () => {
  const f = visibilityFixture()
  try {
    f.at(0); f.visibility('hidden', 10)
    if (replyWhen === 'hidden') {f.clock(29900); f.replies[0]()}
    f.visibility('visible', 30000)
    if (replyWhen === 'resumed') {f.at(30000); f.clock(30085); f.replies[0]()}
    f.at(31000)
    assert.match(f.output.textContent, /· — ms$/, 'hidden time must not be shown as a fresh round trip')
    assert.equal(f.replies.length, 2, 'the answered obsolete probe releases its slot')
    f.clock(31070); f.replies[1](); f.at(32000)
    assert.match(f.output.textContent, /· 70 ms$/, 'a new wholly visible probe still measures latency')
  } finally {f.dispose()}
})

test('visibility transitions and explicit resets retain the slot of an unanswered library probe', () => {
  const f = visibilityFixture()
  try {
    f.at(0)
    for (let i = 1; i <= 4; i++) {
      f.visibility('hidden', i * 10000 - 10)
      f.visibility('visible', i * 10000); f.hud.reset(); f.at(i * 10000)
      assert.equal(f.replies.length, 1, 'a lost callback cannot accumulate probes after resuming')
    }
    f.clock(40085); f.replies[0](); f.at(41000)
    assert.match(f.output.textContent, /· — ms$/, 'a reset invalidates the old sample without losing its slot')
    assert.equal(f.replies.length, 2)
    f.hud.dispose(); f.clock(41090); f.replies[1](); f.at(42000)
    assert.equal(f.output.textContent, '— FPS · — ms')
    assert.equal(f.replies.length, 2)
  } finally {f.dispose()}
})

test('an explicit reset rejects a pending old-run measurement and permits a fresh probe only after reply', () => {
  const f = fixture()
  f.at(0); f.clock(10); f.hud.reset(); f.at(5000)
  assert.equal(f.replies.length, 1)
  f.clock(5085); f.replies[0](); f.at(6000)
  assert.match(f.output.textContent, /· — ms$/)
  assert.equal(f.replies.length, 2)
  f.clock(6055); f.replies[1](); f.at(7000)
  assert.match(f.output.textContent, /· 55 ms$/)
  f.hud.dispose()
})
