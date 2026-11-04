import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createTransport} from './transport.ts'

function state(seq = 0) {
  return {status: 'running', elapsed_ms: 100, duration_ms: 300000, arena_radius: 400, natural_introduced: 40,
    sequences: {'1': seq, '2': 0}, food: [], players: [1, 2].map(user_id => ({user_id, x: 0, y: 0,
      angle: 0, score: 0, body: [{x: 0, y: 0}]}))}
}
function harness() {
  const handlers: Record<string, Function> = {}, replies: Record<string, Function>[] = []
  const sent: {event: string, payload: any}[] = [], events: string[] = []
  const chain = () => {const callbacks = {}; replies.push(callbacks); return {receive(name, callback) {callbacks[name] = callback; return this}}}
  const channel = {on(event, cb) {handlers[event] = cb}, onError(cb) {handlers.error = cb}, onClose(cb) {handlers.close = cb},
    join: chain, push(event, payload) {sent.push({event, payload}); return chain()}, leave() {events.push('leave')}}
  const socket = {connect() {events.push('connect')}, disconnect() {events.push('disconnect')}}
  const transport = createTransport(channel, socket, ['1', '2'], '1', {
    running: s => events.push(`running:${s.sequences['1']}`), terminal: s => events.push(s.status),
    connection: status => events.push(status), sequence: seq => events.push(`seq:${seq}`),
  })
  return {transport, handlers, replies, sent, events}
}
test('steering coalesces at <=10 Hz, one in flight, with exact server sequence acknowledgement', () => {
  const h = harness(); h.replies[0].ok(state())
  h.transport.queue(0); h.transport.flush(0)
  assert.deepEqual(h.sent, [{event: 'input', payload: {seq: 1, angle: 0}}])
  h.transport.queue(1); h.transport.flush(200)
  assert.equal(h.sent.length, 1)
  h.replies[1].ok({seq: 1}); h.transport.flush(50)
  assert.equal(h.sent.length, 1)
  h.transport.queue(2); h.transport.flush(100)
  assert.deepEqual(h.sent[1], {event: 'input', payload: {seq: 2, angle: 2}})
  h.replies[2].ok({seq: 2}); h.transport.flush(200)
  assert.equal(h.sent.length, 2)
  h.transport.queue(Infinity); h.transport.queue(4); h.transport.flush(300)
  assert.equal(h.sent.length, 2)
})
test('reconnect resynchronizes sequence and ignores stale replies, invalid snapshots and disposed callbacks', () => {
  const h = harness(); h.replies[0].ok(state(4)); h.transport.queue(0); h.transport.flush(0)
  h.handlers.error(); h.replies[1].ok({seq: 5})
  assert.ok(h.events.includes('connecting'))
  h.handlers.state({...state(7), duration_ms: 10000})
  assert.ok(!h.events.includes('running:7'))
  h.replies[0].ok(state(7)); h.transport.flush(100)
  assert.deepEqual(h.sent.at(-1), {event: 'input', payload: {seq: 8, angle: 0}})
  h.replies[2].error({reason: 'sequence'})
  assert.equal(h.sent.at(-1)?.event, 'snapshot')
  h.replies[3].ok(state(9)); h.transport.dispose(); const before = h.events.length
  h.handlers.state(state(10)); h.transport.queue(1); h.transport.flush(1000)
  assert.equal(h.events.length, before)
  assert.deepEqual(h.events.slice(-2), ['leave', 'disconnect'])
})
test('terminal authority closes play, join denial and transport timeout have readable states', () => {
  const h = harness(); h.replies[0].ok(state());
  const outcome = {version: 1, elapsed_ms: 300000, rules_version: 'snake-preview-rules-v1', payout_version: 'snake-duel-v1',
    players: [1, 2].map(user_id => ({user_id, score: 0, rank: 1}))}
  h.handlers.state({status: 'pending_settlement', outcome}); h.transport.queue(1); h.transport.flush(100)
  assert.equal(h.sent.length, 0)
  assert.deepEqual(h.events.slice(-3), ['pending_settlement', 'leave', 'disconnect'])
  const denied = harness(); denied.replies[0].error(); assert.ok(denied.events.includes('denied'))
  const timed = harness(); timed.replies[0].timeout(); assert.ok(timed.events.includes('connecting'))
})

test('a delayed acknowledgement cannot roll sequence behind a newer authoritative snapshot', () => {
  const h = harness(); h.replies[0].ok(state())
  h.transport.queue(0); h.transport.flush(0)
  h.handlers.state(state(2)); h.replies[1].ok({seq: 1})
  h.transport.queue(1); h.transport.flush(100)
  assert.deepEqual(h.sent.at(-1), {event: 'input', payload: {seq: 3, angle: 1}})
})

test('boost held action sends bounded heartbeats and releases through reconnect', () => {
  const h = harness()
  const boosted = {...state(), boost_enabled: true, players: state().players.map(p => ({...p, boosting: false}))}
  h.replies[0].ok(boosted)
  h.transport.queue(0, true); h.transport.flush(0)
  assert.deepEqual(h.sent.at(-1)?.payload, {seq: 1, angle: 0, boost: true})
  h.replies[1].ok({seq: 1}); h.transport.flush(99)
  assert.equal(h.sent.length, 1)
  h.transport.flush(100)
  assert.deepEqual(h.sent.at(-1)?.payload, {seq: 2, angle: 0, boost: true})
  h.replies[2].ok({seq: 2}); h.transport.queue(0, false); h.transport.flush(200)
  assert.deepEqual(h.sent.at(-1)?.payload, {seq: 3, angle: 0, boost: false})
  h.replies[3].ok({seq: 3}); h.transport.flush(300)
  assert.equal(h.sent.length, 3)
  h.transport.queue(0, true); h.handlers.error(); h.replies[0].ok(boosted)
  h.transport.flush(400)
  assert.equal(h.sent.at(-1)?.payload.boost, false)
})

for (const stale of ['ok', 'error', 'timeout']) test(`a stale snapshot ${stale} cannot replace rejoined input`, () => {
  const h = harness(); h.replies[0].ok(state())
  h.transport.queue(0); h.transport.flush(0); h.replies[1].error()
  assert.equal(h.sent.at(-1)?.event, 'snapshot')
  const pending = h.replies[2]
  h.handlers.close(); h.replies[0].ok({...state(4), elapsed_ms: 500})
  h.transport.queue(1); h.transport.flush(100)
  const before = h.events.length
  pending[stale](state(1))
  assert.equal(h.events.length, before)
  h.replies[3].ok({seq: 5}); h.transport.queue(2); h.transport.flush(200)
  assert.deepEqual(h.sent.at(-1), {event: 'input', payload: {seq: 6, angle: 2}})
})

for (const stale of ['ok', 'error', 'timeout']) test(`a snapshot ${stale} cannot interrupt a newer stream on the same connection`, () => {
  const h = harness(); h.replies[0].ok(state())
  h.transport.queue(0); h.transport.flush(0); h.replies[1].error()
  h.handlers.state({...state(4), elapsed_ms: 500})
  h.transport.queue(1); h.transport.flush(100)
  const before = h.events.length
  h.replies[2][stale](state(1))
  assert.equal(h.events.length, before)
  h.replies[3].ok({seq: 5}); h.transport.queue(2); h.transport.flush(200)
  assert.deepEqual(h.sent.at(-1)?.payload, {seq: 6, angle: 2})
})

test('older running snapshots cannot alter current transport controls', () => {
  const h = harness(); h.replies[0].ok({...state(4), elapsed_ms: 500, boost_enabled: true,
    players: state().players.map(player => ({...player, boosting: false}))})
  const before = h.events.length
  h.handlers.state({...state(3), elapsed_ms: 400})
  assert.equal(h.events.length, before)
  h.transport.queue(0, true); h.transport.flush(0)
  assert.deepEqual(h.sent.at(-1)?.payload, {seq: 5, angle: 0, boost: true})
})

test('terminal then page disposal closes the owned transport once and ignores late callbacks', () => {
  const h = harness(); h.replies[0].ok(state())
  h.transport.queue(0); h.transport.flush(0)
  h.handlers.state({status: 'interrupted'})
  h.transport.dispose(); h.transport.dispose()
  const before = h.events.length
  h.replies[1].ok({seq: 1}); h.handlers.close(); h.replies[0].ok(state(2))
  assert.equal(h.events.length, before)
  assert.equal(h.events.filter(event => event === 'leave').length, 1)
  assert.equal(h.events.filter(event => event === 'disconnect').length, 1)
})

for (const phase of ['terminal', 'disposed']) for (const stale of ['ok', 'error', 'timeout'])
  test(`a pending snapshot ${stale} cannot revive ${phase} transport`, () => {
    const h = harness(); h.replies[0].ok(state())
    h.transport.queue(0); h.transport.flush(0); h.replies[1].error()
    if (phase === 'terminal') h.handlers.state({status: 'interrupted'}); else h.transport.dispose()
    const before = h.events.length, sent = h.sent.length
    h.replies[2][stale](state(4)); h.transport.queue(1, true); h.transport.flush(1000)
    assert.equal(h.events.length, before)
    assert.equal(h.sent.length, sent)
  })

test('diagnostics distinguish reply arrival, valid state and recovery without recording raw payloads', () => {
  const handlers: Record<string, Function> = {}, callbacks: Record<string, Function> = {}, observed: any[] = []
  const reply = {receive(name, callback) {callbacks[name] = callback; return this}}
  const channel = {on(name, cb) {handlers[name] = cb}, onError(cb) {handlers.error = cb}, onClose(cb) {handlers.close = cb},
    join() {return reply}, push() {return reply}, leave() {}}
  const transport = createTransport(channel, {connect() {}, disconnect() {}}, ['1', '2'], '1', {
    running() {}, terminal() {}, sequence() {}, connection() {}, diagnostic: (phase, attrs) => observed.push({phase, attrs}),
  })
  callbacks.ok({cookie: 'secret', status: 'running'})
  assert.deepEqual(observed.map(item => item.phase), ['reply_received', 'invalid_state'])
  callbacks.ok({...state(), diagnostic: {socket_id: 'abcdefghijklmnopqrstuvwx'}})
  handlers.error(); callbacks.ok(state())
  assert.ok(observed.some(item => item.phase === 'valid_state'))
  assert.ok(observed.some(item => item.phase === 'disconnected'))
  assert.ok(observed.some(item => item.phase === 'recovered'))
  assert.ok(!JSON.stringify(observed).includes('secret'))
  transport.dispose(); const before = observed.length; callbacks.timeout(); assert.equal(observed.length, before)
})
