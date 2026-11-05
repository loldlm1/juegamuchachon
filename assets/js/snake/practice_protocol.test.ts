import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parsePractice } from './practice_protocol.ts'
import { createPractice, snapshot } from './practice_engine.ts'
import { profile } from './practice_test_profile.ts'
const run = '00000000-0000-4000-8000-000000000056'
test('local protocol rejects stale, oversized, wrong duration and forged local scores', () => {
  const state = snapshot(createPractice(profile)),
    message = {
      v: 1,
      run_id: run,
      type: 'view_state',
      state
    }
  assert.equal(parsePractice(message, run, profile, 0)?.type, 'view_state')
  for (const data of [{
    ...message,
    v: 2
  }, {
    ...message,
    run_id: 'old'
  }, {
    ...message,
    extra: true
  }, {
    ...message,
    state: {
      ...state,
      elapsed_ms: 301000
    }
  }, {
    ...message,
    state: {
      ...state,
      duration_ms: 30000
    }
  }, {
    ...message,
    state: {
      ...state,
      players: [{
        ...state.players[0],
        score: 999999
      }, state.players[1]]
    }
  }]) assert.equal(parsePractice(data, run, profile, 0), null)
  assert.equal(parsePractice(message, run, profile, 1), null)
  assert.equal(parsePractice({
    v: 1,
    run_id: run,
    type: 'completion',
    state: {
      elapsed_ms: 300000,
      players: [{
        user_id: 1,
        score: 3
      }, {
        user_id: 2,
        score: 4
      }]
    }
  }, run, profile, 0)?.type, 'completion')
  assert.equal(parsePractice({
    v: 1,
    run_id: run,
    type: 'completion',
    state: {
      elapsed_ms: 300000,
      players: [{
        user_id: 1,
        score: -1
      }, {
        user_id: 2,
        score: 4
      }]
    }
  }, run, profile, 0), null)
})
