import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPractice, advance, input, snapshot, retained, place, contacts } from './practice_engine.ts'
import { profile } from './practice_test_profile.ts'
test('a finite local run starts with the selected profile and one bounded bot, zero score, 20N food and no initial replacement credit', () => {
  const s = createPractice(profile, () => 0.25)
  assert.equal(s.players.length, 2)
  assert.equal(s.food.length, 40)
  assert.ok(s.players.every(p => p.score === 0))
  advance(s, 999, false)
  assert.equal(s.natural_introduced, 40)
  assert.equal(snapshot(s).arena_radius, 400)
  assert.equal(s.elapsed_ms, 999)
})
test('relative retention is integral at checkpoints and interpolation boundaries', () => {
  for (const [time, score] of [[0, 0], [60000, 0], [120000, 20], [180000, 40], [240000, 60], [300000, 70]]) assert.equal(retained(100, time, 300000), score)
  assert.equal(retained(101, 240001, 300000), 60)
  assert.equal(retained(99, 30000, 30000), 69)
})
test('boost prepays, retains credit across taps, expires stale holds and never spends starter mass', () => {
  const s = createPractice(profile)
  let p = s.players[0]
  p.score = 2
  s.food = []
  input(s, 0, true)
  advance(s, 50, false)
  assert.equal(p.score, 1)
  assert.equal(p.boost_credit_ms, 200)
  assert.equal(p.x, -142.5)
  input(s, 0, false)
  advance(s, 100, false)
  assert.equal(p.x, -138)
  input(s, 0, true)
  advance(s, 150, false)
  assert.equal(p.score, 1)
  assert.equal(p.boost_credit_ms, 150)
  advance(s, 500, false)
  assert.equal(p.boosting, false)
})
test('swept natural pickup is single, integer and the zero-start supply budget does not bank unused replacements', () => {
  const s = createPractice(profile)
  s.food = [{
    id: 1,
    x: -140,
    y: 0,
    value: 1,
    kind: 'natural'
  }]
  input(s, 0, false)
  advance(s, 50, false)
  assert.equal(s.players[0].score, 1)
  assert.equal(s.food.length, 0)
  advance(s, 1000, false)
  assert.equal(s.natural_introduced, 42)
  assert.equal(s.food.length, 2)
})
test('boundary loss precedes pickup, drops half actual loss, preserves value and returns with exact body and finite protection', () => {
  const s = createPractice(profile)
  const p = s.players[0]
  p.score = 11
  p.x = 391
  p.y = 0
  p.angle = p.target = 0
  p.body = [{
    x: 391,
    y: 0
  }, {
    x: 343,
    y: 0
  }]
  s.food = []
  advance(s, 50, false)
  assert.equal(p.score, 0)
  assert.equal(p.deaths, 1)
  assert.equal(p.last_drop, 5)
  assert.equal(p.protected_until_ms, 2050)
  assert.equal(s.food.find(f => f.kind === 'collision')?.value, 5)
  assert.ok(Math.hypot(p.x, p.y) < 392)
  assert.equal(p.body.reduce((n, q, i, b) => i ? n + Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y) : 0, 0), 48)
  advance(s, 2050, false)
  assert.equal(p.protected_until_ms, 2050)
})
test('head crossing is symmetric, own body harmless, protected rivals are transparent', () => {
  const s = createPractice(profile)
  const [a, b] = s.players
  a.x = -10
  a.y = 0
  a.body = [{
    x: -10,
    y: 0
  }, {
    x: -58,
    y: 0
  }]
  b.x = 10
  b.y = 0
  b.angle = b.target = Math.PI
  b.body = [{
    x: 10,
    y: 0
  }, {
    x: 58,
    y: 0
  }]
  advance(s, 50, false)
  assert.equal(a.deaths, 1)
  assert.equal(b.deaths, 1)
  const t = createPractice(profile)
  t.players[1].protected_until_ms = 2000
  t.players[1].x = -145
  t.players[1].y = 0
  advance(t, 50, false)
  assert.equal(t.players[0].deaths, 0)
})
test('continuous old-tail occupancy and new-trail creation preserve time domains', () => {
  const a = {
    x: 0,
    y: 0,
    body: [{
      x: 0,
      y: 0
    }, {
      x: -4.5,
      y: 0
    }],
    score: 0,
    protected_until_ms: 0
  }
  const b = {
    x: 40,
    y: 0,
    body: [{
      x: 40,
      y: 0
    }, {
      x: 0,
      y: 0
    }],
    score: 0,
    protected_until_ms: 0
  }
  assert.deepEqual([...contacts([a, b] as any, [{
    ...a,
    x: 7.5
  }, {
    ...b,
    x: 47.5
  }] as any, profile, 0)], [0])
  b.protected_until_ms = 1
  assert.equal(contacts([a, b] as any, [{
    ...a,
    x: 7.5
  }, {
    ...b,
    x: 47.5
  }] as any, profile, 0).size, 0)
})
test('long safe return uses a bounded lattice with in-bounds exact retained length', () => {
  const s = createPractice(profile)
  const p = s.players[0]
  p.score = 640
  place(p, [], profile)
  assert.ok(p.body.every(q => Math.hypot(q.x, q.y) <= 392))
  const length = p.body.reduce((n, q, i, b) => i ? n + Math.hypot(q.x - b[i - 1].x, q.y - b[i - 1].y) : 0, 0)
  assert.ok(Math.abs(length - 2608) < 1e-7)
})
test('finite stepping is bounded, frozen at deadline and malformed inputs/profile rejected', () => {
  assert.throws(() => createPractice({
    ...profile,
    duration_ms: 1
  }))
  const s = createPractice({
    ...profile,
    duration_ms: 30000
  })
  assert.equal(input(s, Infinity, true), false)
  assert.equal(input(s, 0, 'yes' as any), false)
  for (let t = 100; t <= 30000; t += 100) advance(s, t)
  const final = JSON.stringify(snapshot(s))
  advance(s, 40000)
  assert.equal(JSON.stringify(snapshot(s)), final)
  assert.equal(s.elapsed_ms, 30000)
  assert.ok(s.natural_introduced <= 100)
})
test('continuous contacts distinguish future trail from created trail and retracting-tail lifetime', () => {
  const actor = (x: number, y: number, body: {
    x: number
    y: number
  }[]) => ({
    ...createPractice(profile).players[0],
    x,
    y,
    body
  })
  const c = {
    ...profile,
    contact_radius: 0.001,
    head_contact_radius: 0.001
  }
  const a = actor(-1, 0, [{
      x: -1,
      y: 0
    }, {
      x: -2,
      y: 0
    }]),
    b = actor(0, -9, [{
      x: 0,
      y: -9
    }, {
      x: 0,
      y: -10
    }])
  assert.deepEqual([...contacts([a, b], [{
    ...a,
    x: 9
  }, {
    ...b,
    y: 1
  }], c, 0)], [1])
  const early = actor(-1, -40, [{
      x: -1,
      y: -40
    }, {
      x: -2,
      y: -40
    }]),
    tail = actor(0, 0, [{
      x: 0,
      y: 0
    }, {
      x: 0,
      y: -48
    }])
  assert.deepEqual([...contacts([early, tail], [{
    ...early,
    x: 9
  }, {
    ...tail,
    y: 20
  }], c, 0)], [0])
  const late = {
    ...early,
    x: -9
  }
  assert.equal(contacts([late, tail], [{
    ...late,
    x: 1
  }, {
    ...tail,
    y: 20
  }], c, 0).size, 0)
})
test('protected expiry relocates safely without extending protection and a zero-distance collision drop remains finite', () => {
  const s = createPractice(profile)
  s.tick = 39
  s.elapsed_ms = 1950
  for (const p of s.players) Object.assign(p, {
    x: 0,
    y: 0,
    angle: 0,
    target: 0,
    body: [{
      x: 0,
      y: 0
    }, {
      x: -4.5,
      y: 0
    }],
    protected_until_ms: 2000
  })
  advance(s, 2000, false)
  assert.ok(s.players.every(p => p.protected_until_ms === 2000 && p.deaths === 0))
  advance(s, 2050, false)
  assert.ok(s.players.every(p => p.deaths === 0))
  const t = createPractice(profile)
  for (const [i, p] of t.players.entries()) {
    const x = i === 0 ? -4.5 : 4.5,
      angle = i === 0 ? 0 : Math.PI
    Object.assign(p, {
      x,
      y: 0,
      angle,
      target: angle,
      score: 9,
      body: [{
        x,
        y: 0
      }, {
        x: x - Math.cos(angle) * 4.5,
        y: 0
      }]
    })
  }
  t.food = []
  advance(t, 50, false)
  assert.ok(t.food.every(f => Number.isFinite(f.x) && f.value === 4))
})
test('local mechanics match forty saved Elixir frames for growth, turning prepaid boost, simultaneous contact and late retained return', async () => {
  const {
    readFileSync
  } = await import('node:fs')
  const data = JSON.parse(readFileSync(new URL('../../../test/support/snake_practice_parity.json', import.meta.url), 'utf8'))
  for (const scenario of data.cases) {
    const s = createPractice(data.profile)
    s.tick = scenario.tick
    s.elapsed_ms = scenario.tick * 50
    s.food = scenario.food
    for (const [id, patch] of Object.entries(scenario.patches)) Object.assign(s.players[Number(id) - 1], patch)
    for (const command of scenario.inputs) {
      if (command.id === 1) input(s, command.angle, command.boost);else Object.assign(s.players[command.id - 1], {
        target: command.angle,
        boost: command.boost,
        boost_until_ms: s.elapsed_ms + 300
      })
    }
    for (const [i, expected] of scenario.frames.entries()) {
      advance(s, (scenario.tick + i + 1) * 50, false)
      const actual = JSON.parse(JSON.stringify(snapshot(s)))
      delete actual.status
      delete actual.sequences
      const normalized = JSON.parse(JSON.stringify(expected))
      normalized.food = normalized.food.map(id => scenario.food_items[id])
      actual.food.sort((a, b) => a.id - b.id)
      normalized.food.sort((a, b) => a.id - b.id)
      assert.deepEqual(actual, normalized, `${scenario.name} frame ${i}`)
    }
  }
})


test('a full selected run keeps supply, body, state and catch-up work inside their declared bounds', async () => {
  const {parseRunning} = await import('./protocol.ts')
  let seed = 56
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296)
  const state = createPractice(profile, random)
  advance(state, 300000)
  assert.equal(state.tick, 200)
  assert.ok(state.elapsed_ms < profile.duration_ms)
  for (let at = 10100; at < 300000; at += 100) {
    advance(state, at)
    const view = snapshot(state)
    assert.ok(parseRunning(view, ['1', '2']))
    assert.ok(state.natural_introduced <= 40 + 2 * Math.floor(at / 1000))
    assert.ok(view.food.filter(f => f.kind === 'natural').length <= 40)
    assert.ok(view.players.reduce((n, p) => n + p.body.length, 0) <= 595)
    assert.ok(JSON.stringify(view).length < 180000)
  }
  advance(state, 300000)
  assert.equal(state.elapsed_ms, 300000)
  assert.ok(state.natural_introduced <= 640)
})

test('deadline contact retains current mass before the immutable local completion and protected steering cannot collect or boost', () => {
  const state = createPractice(profile)
  state.tick = 5999; state.elapsed_ms = 299950
  const player = state.players[0]
  Object.assign(player, {x: 391, y: 0, angle: 0, target: 0, score: 101, body: [{x: 391, y: 0}, {x: 343, y: 0}]})
  state.food = []
  advance(state, 300000, false)
  assert.equal(player.score, 70)
  assert.equal(player.last_loss, 31)
  assert.equal(player.last_drop, 15)
  assert.ok(player.x > 392)
  assert.equal(input(state, 0, true), false)
  const final = JSON.stringify(snapshot(state))
  advance(state, 300100, false)
  assert.equal(JSON.stringify(snapshot(state)), final)

  const protectedRun = createPractice(profile)
  const own = protectedRun.players[0]
  own.protected_until_ms = 2000; own.score = 3
  protectedRun.food = [{id: 1, x: -145, y: 0, kind: 'natural', value: 1}]
  input(protectedRun, 1, true)
  advance(protectedRun, 50, false)
  assert.equal(own.score, 3)
  assert.equal(own.boosting, false)
  assert.equal(protectedRun.food.length, 1)
  assert.ok(own.angle > 0)
})
