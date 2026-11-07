import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGameDiagnostics} from './game_diagnostics.ts'

const token = 'purpose-specific-private-context'
function root() {return {dataset: {diagnosticContext: token}, ownerDocument: {querySelector: () => ({content: 'csrf-private'})}} as any}
const tick = () => new Promise(resolve => setImmediate(resolve))
test('reports fixed observations and diagnostic IDs without raw errors, URLs or DOM', async () => {
  const sent: any[] = []
  const reporter = createGameDiagnostics(root(), {id: () => 'abcdefghijklmnopqrstuvwx', now: () => 20,
    fetch: async (path, options) => {sent.push({path, options, body: JSON.parse(options.body as string)}); return {ok: true} as Response}})
  const join = reporter.joinParams()
  reporter.observe('reply_received', {socket_id: 'zyxwvutsrqponmlkjihgfedcb'})
  reporter.observe('first_draw')
  await tick(); await tick()
  assert.equal(join.diagnostic.context, token)
  assert.equal(sent[0].path, '/juegos/incidencias')
  assert.equal(sent[0].options.credentials, 'same-origin')
  assert.equal(sent[0].options.keepalive, true)
  assert.equal(sent[0].options.headers['x-csrf-token'], 'csrf-private')
  assert.deepEqual(sent.map(item => item.body.phase), ['join_start', 'reply_received', 'first_draw'])
  assert.equal(sent[1].body.socket_id, 'zyxwvutsrqponmlkjihgfedcb')
  for (const {body} of sent) assert.deepEqual(Object.keys(body).sort(), ['connection_id', 'context', 'duration_ms', 'phase', ...(body.socket_id ? ['socket_id'] : [])].sort())
  reporter.dispose()
})
test('deduplicates frame failures, bounds events and keeps only one report in flight', async () => {
  const requests: any[] = []
  let finish: (value: any) => void = () => {}
  const reporter = createGameDiagnostics(root(), {id: () => 'abcdefghijklmnopqrstuvwx', fetch: (_path, options) => {
    requests.push(options); return new Promise(resolve => {finish = resolve})
  }})
  for (let i = 0; i < 1000; i++) reporter.observe('render_failed')
  assert.equal(requests.length, 1)
  for (let i = 0; i < 1000; i++) {reporter.joinParams(); reporter.observe('invalid_state')}
  assert.equal(requests.length, 1)
  reporter.dispose()
  assert.equal(requests[0].signal.aborted, false)
  finish({ok: true}); await tick()
  reporter.observe('recovered'); reporter.localRun()
  assert.deepEqual(reporter.joinParams(), {})
  assert.equal(requests.length, 1)
})
test('failed or disposed reporting is silent and cannot recursively report itself', async () => {
  let calls = 0
  const reporter = createGameDiagnostics(root(), {id: () => 'abcdefghijklmnopqrstuvwx', fetch: async () => {calls++; throw Error('secret raw URL')}})
  reporter.observe('worker_failed'); reporter.observe('first_draw'); await tick()
  assert.equal(calls, 1)
  reporter.dispose(); reporter.observe('worker_failed'); assert.equal(calls, 1)
  const missing = createGameDiagnostics({dataset: {}, ownerDocument: {querySelector: () => null}} as any, {fetch: async () => {throw Error('must not run')}})
  assert.deepEqual(missing.joinParams(), {})
  missing.observe('mount'); missing.dispose()
})

test('synchronous reporting failures and local-run resets stay bounded and disposable', () => {
  let calls = 0
  const reporter = createGameDiagnostics(root(), {id: () => 'abcdefghijklmnopqrstuvwx', fetch: (() => {calls++; throw Error('private')}) as any})
  assert.doesNotThrow(() => reporter.localRun())
  reporter.observe('render_failed')
  assert.equal(calls, 1)
  reporter.dispose(); reporter.localRun()
  assert.deepEqual(reporter.joinParams(), {})
})

for (const pendingBody of [false, true]) for (const disposed of [false, true]) test(`an unresponsive report keeps its deadline during body release=${pendingBody}, dispose=${disposed}`, async () => {
  const originalSet = globalThis.setTimeout, originalClear = globalThis.clearTimeout
  const timers = new Map<number, Function>()
  let signal: AbortSignal | undefined
  globalThis.setTimeout = ((callback: Function, delay: number) => {assert.equal(delay, 2000); timers.set(1, callback); return 1}) as any
  globalThis.clearTimeout = ((id: number) => timers.delete(id)) as any
  const reporter = createGameDiagnostics(root(), {id: () => 'abcdefghijklmnopqrstuvwx', fetch: (_path, options) => {
    signal = options.signal as AbortSignal
    const pending = new Promise((_resolve, reject) => signal!.addEventListener('abort', () => reject(Error('private'))))
    return pendingBody ? Promise.resolve({ok: true, body: {cancel: () => pending}} as Response) : pending
  }})
  try {
    reporter.observe('mount'); reporter.observe('first_draw'); await tick(); assert.equal(timers.size, 1)
    if (disposed) {
      reporter.dispose(); reporter.dispose()
      assert.equal(signal?.aborted, false)
      assert.equal(timers.size, 1)
    }
    timers.get(1)!(); await tick()
    assert.ok(signal?.aborted)
    assert.equal(timers.size, 0)
    reporter.observe('worker_failed'); assert.equal(timers.size, 0)
  } finally {reporter.dispose(); globalThis.setTimeout = originalSet; globalThis.clearTimeout = originalClear}
})

for (const failure of ['transport', 'http']) test(`a real connection recovery resumes observation after ${failure} failure without recursive retries`, async () => {
  const phases: string[] = []
  const reporter = createGameDiagnostics(root(), {id: () => 'abcdefghijklmnopqrstuvwx', fetch: async (_path, options) => {
    phases.push(JSON.parse(options.body as string).phase)
    if (phases.length === 1) {
      if (failure === 'transport') throw Error('private transport failure')
      return {ok: false} as Response
    }
    return {ok: true} as Response
  }})
  reporter.observe('disconnected'); await tick()
  assert.deepEqual(phases, ['disconnected'])
  reporter.observe('recovered'); await tick()
  assert.deepEqual(phases, ['disconnected', 'recovered'])
  reporter.dispose()
})

for (const ok of [true, false]) test(`response body release retains the single active request for ok=${ok}`, async () => {
  let release: () => void = () => {}, cancellations = 0, requests = 0
  const pending = new Promise<void>(resolve => {release = resolve})
  const reporter = createGameDiagnostics(root(), {id: () => 'abcdefghijklmnopqrstuvwx', fetch: async () => {
    requests++
    return {ok, body: {cancel: () => {cancellations++; return pending}}} as Response
  }})
  try {
    reporter.observe('mount'); reporter.observe('first_draw'); await tick()
    assert.equal(cancellations, 1)
    assert.equal(requests, 1)
    release(); await tick()
    assert.equal(requests, ok ? 2 : 1)
    assert.equal(cancellations, ok ? 2 : 1)
  } finally {release(); reporter.dispose()}
})

test('response body release failure is silent and drops queued observations', async () => {
  let requests = 0, cancellations = 0
  const reporter = createGameDiagnostics(root(), {id: () => 'abcdefghijklmnopqrstuvwx', fetch: async () => {
    requests++
    return {ok: true, body: {cancel: async () => {cancellations++; throw Error('private response failure')}}} as Response
  }})
  reporter.observe('mount'); reporter.observe('first_draw'); await tick()
  assert.equal(cancellations, 1)
  assert.equal(requests, 1)
  reporter.observe('render_failed'); await tick(); assert.equal(requests, 1)
  reporter.dispose()
})
