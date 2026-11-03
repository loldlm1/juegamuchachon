import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRunning, parseTerminal} from './protocol.ts'
import {interpolate, draw} from './render.ts'

function state() {
  return {status: 'running', elapsed_ms: 150000, duration_ms: 300000, arena_radius: 400,
    rules_version: 'snake-comeback-rules-v1', boost_enabled: true, natural_introduced: 60,
    sequences: {'1': 10, '2': 10}, food: [{id: 61, x: 390, y: 0, value: 4, kind: 'collision'},
      {id: 2, x: 0, y: 50, value: 1, kind: 'natural'}],
    players: [1, 2].map(user_id => ({user_id, x: user_id * 20, y: 0, angle: 0, score: 2,
      body: [{x: user_id * 20, y: 0}, {x: user_id * 20 - 4.5, y: 0}], boosting: false,
      protected_ms: 2000, deaths: 1, last_loss: 7, last_drop: 3, last_collision_ms: 150000}))}
}
test('exact collision values and protected return validate within supply bounds', () => {
  assert.ok(parseRunning(state(), ['1', '2']))
  for (const change of [
    {food: [{id: 61, x: 0, y: 0, value: 0, kind: 'collision'}]},
    {food: [{id: 61, x: 0, y: 0, value: 2, kind: 'natural'}]},
    {food: [{id: 61, x: 398, y: 0, value: 4, kind: 'collision'}]},
    {food: [{id: 61, x: 0, y: 0, value: 61, kind: 'collision'}]},
    {food: [{id: 61, x: 0, y: 0, value: 29, kind: 'collision'}, {id: 2, x: 0, y: 50, value: 1, kind: 'natural'}]},
    {players: state().players.map(p => ({...p, protected_ms: 2001}))},
    {players: state().players.map(p => ({...p, last_drop: 4}))},
  ]) assert.equal(parseRunning({...state(), ...change}, ['1', '2']), null)
  const outcome = {version: 1, rules_version: 'snake-comeback-rules-v1', payout_version: 'snake-adaptive-v1', elapsed_ms: 300000,
    players: [1, 2].map(user_id => ({user_id, score: 0, rank: 1}))}
  assert.ok(parseTerminal({status: 'settled', outcome}, ['1', '2']))
})
test('return discontinuities do not interpolate a snake through the arena', () => {
  const before = state(), after = state()
  before.players[0].deaths = 0; before.players[0].x = 390
  after.players[0].x = 0
  assert.equal(interpolate(before as any, after as any, 0.5).players[0].x, 0)
})
test('Canvas distinguishes protected actors and exact multi-point collision food', () => {
  const labels: string[] = [], arcs: number[] = []
  const context = Object.fromEntries(['clearRect', 'save', 'fillRect', 'translate', 'scale', 'beginPath',
    'fill', 'stroke', 'moveTo', 'lineTo', 'restore', 'setLineDash'].map(name => [name, () => {}]))
  context.arc = (_x: number, _y: number, r: number) => arcs.push(r)
  context.fillText = (text: string) => labels.push(text)
  const canvas = {width: 880, dataset: {}, getContext: () => context}
  draw(canvas as any, state() as any, '1', {'1': 'Uno', '2': 'Dos'})
  assert.ok(labels.includes('4'))
  assert.ok(arcs.includes(17))
  assert.deepEqual(canvas.dataset, {cameraX: '20', cameraY: '0'})
})
