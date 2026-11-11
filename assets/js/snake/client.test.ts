import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRunning, parseTerminal} from './protocol.ts'
import {interpolate, remainingTime} from './state_helpers.ts'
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

test('pure saved interpolation keeps the compatible stale-pair repair without changing earlier releases', () => {
  const before = snapshot(), after = snapshot()
  after.elapsed_ms = before.elapsed_ms + 201
  after.players[0].x = 20
  for (const release of ['0.5.1', '0.5.2']) assert.equal(interpolate(before, after, .5, release), after)
  assert.equal(interpolate(before, after, .5, '0.5.0').players[0].x, 15)
  after.elapsed_ms = before.elapsed_ms + 200
  assert.equal(interpolate(before, after, .5, '0.5.2').players[0].x, 15)
})
