import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorkerRuntime } from './practice_worker.ts'
import { profile } from './practice_test_profile.ts'
function worker() {
  let now = 0,
    timer: any = null
  const sent: any[] = []
  const runtime = createWorkerRuntime({
    now: () => now,
    send: m => sent.push(m),
    every: f => (timer = f, 1),
    cancel: () => {
      timer = null
    }
  })
  return {
    runtime,
    sent,
    tick(ms: number) {
      now = ms
      timer?.()
    },
    active: () => !!timer
  }
}
const run = '00000000-0000-4000-8000-000000000056'
const start = {
  v: 1,
  run_id: run,
  type: 'start',
  profile
}
test('worker emits only bounded local states, rejects invalid/replayed input and disposes its timer', () => {
  const w = worker()
  w.runtime.receive(start)
  assert.equal(w.sent[0].type, 'view_state')
  assert.equal(w.active(), true)
  w.runtime.receive({
    v: 1,
    run_id: 'stale',
    type: 'input',
    seq: 1,
    angle: 0,
    boost: true
  })
  w.tick(100)
  assert.equal(w.sent.at(-1).type, 'view_state')
  w.runtime.receive({
    v: 1,
    run_id: run,
    type: 'input',
    seq: 1,
    angle: 0,
    boost: false
  })
  w.runtime.receive({
    v: 1,
    run_id: run,
    type: 'input',
    seq: 1,
    angle: 0,
    boost: false
  })
  assert.equal(w.sent.at(-1).type, 'error')
  assert.equal(w.active(), false)
})
test('worker contains simulation failures and completes once at the selected deadline', () => {
  const w = worker()
  w.runtime.receive({
    ...start,
    profile: {
      ...profile,
      duration_ms: 30000
    }
  })
  for (let at = 100; at <= 30000; at += 100) w.tick(at)
  assert.equal(w.sent.at(-1).type, 'completion')
  assert.equal(w.sent.at(-1).state.elapsed_ms, 30000)
  assert.equal(w.active(), false)
  const count = w.sent.length
  w.tick(40000)
  assert.equal(w.sent.length, count)
  const bad = worker()
  bad.runtime.receive({
    ...start,
    profile: {}
  })
  assert.equal(bad.sent.at(-1).type, 'error')
})
test('worker limits current-run input and ignores messages after stop', () => {
  const w = worker()
  w.runtime.receive(start)
  for (let seq = 1; seq <= 41; seq++) w.runtime.receive({
    v: 1,
    run_id: run,
    type: 'input',
    seq,
    angle: 0,
    boost: false
  })
  assert.equal(w.sent.at(-1).type, 'error')
  const n = w.sent.length
  w.runtime.receive(start)
  assert.equal(w.sent.length, n)
})
test('worker rejects an oversized initial profile message before starting simulation', () => {
  const w = worker()
  w.runtime.receive({
    ...start,
    profile: {
      ...profile,
      untrusted: 'x'.repeat(40000)
    }
  })
  assert.equal(w.sent.at(-1).type, 'error')
  assert.equal(w.active(), false)
})
