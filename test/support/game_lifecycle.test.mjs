import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {createContext, SourceTextModule, SyntheticModule} from 'node:vm'
import {Session} from 'node:inspector/promises'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

class Events {
  listeners = new Map()
  addEventListener(type, listener) {
    if(!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type).add(listener)
  }
  removeEventListener(type, listener) {this.listeners.get(type)?.delete(listener)}
  emit(type, event = {}) {for(const listener of this.listeners.get(type) || []) listener(event)}
  count(type) {return this.listeners.get(type)?.size || 0}
}
class Reply {
  callbacks = new Map()
  receive(type, callback) {this.callbacks.set(type, callback); return this}
  reply(type, value) {this.callbacks.get(type)?.(value)}
}

// Execute exactly the production ESM bytes. Only its Phoenix import is substituted.
// No source stripping, transpilation, browser, network or real timers are needed.
test('actual fixture module recovers, closes terminal states and disposes controls', async t => {
  const sourceURL = new URL('../../assets/js/game.js', import.meta.url)
  const source = await readFile(sourceURL, 'utf8')
  const inspector = new Session()
  inspector.connect()
  await inspector.post('Debugger.enable')
  await inspector.post('Profiler.enable')
  await inspector.post('Profiler.startPreciseCoverage', {callCount: true, detailed: true})
  try {
    let root = null, csrf = 'test-token'
    const document = Object.assign(new Events(), {
      getElementById: () => root,
      querySelector: () => csrf ? {content: csrf} : null,
      createElement: () => ({textContent: ''}),
    })
    const window = new Events(), sockets = []
    class Socket {
      constructor(url, options) {
        this.url = url; this.options = options; this.connected = false; this.disconnects = 0
        this.channelObject = {
          pushes: [], events: new Map(), joins: new Reply(), leaves: 0,
          on(type, callback) {this.events.set(type, callback)},
          onError(callback) {this.error = callback},
          onClose(callback) {this.close = callback},
          join() {return this.joins},
          leave() {this.leaves++},
          push(type, payload) {const reply = new Reply(); this.pushes.push({type, payload, reply}); return reply},
        }
        sockets.push(this)
      }
      channel(topic) {this.topic = topic; return this.channelObject}
      connect() {this.connected = true}
      disconnect() {this.connected = false; this.disconnects++}
    }
    const context = createContext({document, window})
    const phoenix = new SyntheticModule(['Socket'], function() {this.setExport('Socket', Socket)}, {context})
    const module = new SourceTextModule(source, {identifier: sourceURL.href, context})
    await module.link(specifier => {assert.equal(specifier, 'phoenix'); return phoenix})
    await module.evaluate()
    module.namespace.initGame()
    assert.equal(sockets.length, 0)
    assert.equal(window.count('pageshow'), 1)
    const nodes = () => {
      const elements = Object.fromEntries(['status', 'state', 'time', 'roster'].map(name => [name, {textContent: '', replaceChildren(...children) {this.children = children}}]))
      const buttons = ['left', 'right', 'stop'].map(action => Object.assign(new Events(), {id: `game-${action}`, disabled: false}))
      const drawn = []
      elements.canvas = {width: 1000, height: 400, getContext: () => ({clearRect() {}, fillRect(...args) {drawn.push(args)}})}
      const result = {dataset: {gameKey: 'internal-integration', gameAdapter: 'finite-fixture-v1', matchId: '12', userId: '1', playerNames: '{"1":"Ana","2":99}'},
        querySelectorAll: () => buttons, querySelector: selector => elements[selector.replace('#game-', '')], elements, buttons, drawn}
      return result
    }
    const mount = value => {if(root !== value) root?.gameCleanup?.(); root = value; window.emit('pageshow'); return sockets.at(-1)?.channelObject}
    const running = extra => ({status: 'running', duration_ms: 10000, elapsed_ms: 1000,
      players: [{user_id: 1, position: 30, score: 2}, {user_id: 2, position: 50, score: 0}], sequences: {'1': 4}, ...extra})
    const key = (type, key, repeat = false) => {
      let prevented = false
      document.emit(type, {key, repeat, preventDefault() {prevented = true}})
      return prevented
    }
    const cleanup = () => window.emit('pagehide')

    await t.test('unavailable, missing identity and duplicate mounts never connect', () => {
      root = nodes(); root.dataset.gameKey = 'snake-primitive'; mount(root)
      assert.equal(root.dataset.status, 'unavailable')
      assert.ok(root.buttons.every(button => button.disabled))
      root = nodes(); delete root.dataset.matchId; mount(root)
      root = nodes(); delete root.dataset.userId; mount(root)
      csrf = null; root = nodes(); mount(root); csrf = 'test-token'
      assert.equal(sockets.length, 0)
      root = nodes(); delete root.dataset.playerNames
      mount(root); mount(root)
      assert.equal(sockets.length, 1)
      assert.equal(sockets[0].options.reconnectAfterMs(1), 1000)
      assert.equal(sockets[0].options.reconnectAfterMs(9), 5000)
      cleanup()
    })

    await t.test('valid snapshots update real controls, roster and ordered input', () => {
      const channel = mount(nodes()), socket = sockets.at(-1)
      assert.equal(socket.topic, 'game:12')
      channel.joins.reply('ok', running())
      assert.equal(root.dataset.status, 'running')
      assert.match(root.elements.state.textContent, /Ana.*Posición: 30/)
      assert.match(root.elements.roster.children[1].textContent, /Jugador/)
      assert.equal(root.drawn.length, 2)
      assert.ok(root.buttons.every(button => !button.disabled))
      assert.equal(key('keydown', 'ArrowLeft'), true)
      assert.equal(key('keydown', 'ArrowRight', true), false)
      assert.equal(key('keydown', 'x'), false)
      key('keydown', 'ArrowRight'); key('keyup', 'ArrowRight')
      assert.equal(channel.pushes.length, 1)
      assert.equal(channel.pushes[0].payload.seq, 5)
      assert.equal(channel.pushes[0].payload.action, 'left')
      channel.pushes[0].reply.reply('ok', {seq: 5})
      assert.equal(channel.pushes.length, 2)
      assert.equal(channel.pushes[1].payload.action, 'stop', 'only most recent queued input is sent')
      channel.pushes[1].reply.reply('ok', {seq: 6})
      assert.equal(root.dataset.sequence, '6')
      assert.equal(key('keyup', 'x'), false)
      const before = root.dataset.elapsed
      for(const state of [null, 'bad', running({elapsed_ms: -1}), running({players: [{user_id: 1, position: 1001, score: 0}]})]) channel.events.get('state')(state)
      assert.equal(root.dataset.elapsed, before)
      root.elements.canvas.getContext = () => null
      channel.events.get('state')(running({players: [{user_id: 2, position: 0, score: 0}], sequences: {}}))
      assert.equal(root.elements.state.textContent, 'Estado no disponible.')
      cleanup()
    })

    await t.test('disconnect, rejected input, snapshot retry and timeout fail closed', () => {
      const channel = mount(nodes())
      channel.joins.reply('ok', running())
      root.buttons[0].emit('click'); root.buttons[1].emit('click')
      channel.error()
      assert.equal(root.dataset.status, 'connecting')
      assert.ok(root.buttons.every(button => button.disabled))
      const count = channel.pushes.length
      root.buttons[0].emit('click'); assert.equal(channel.pushes.length, count)
      channel.events.get('state')(running())
      root.buttons[0].emit('click')
      channel.pushes.at(-1).reply.reply('error', {})
      assert.equal(channel.pushes.at(-1).type, 'snapshot')
      channel.pushes.at(-1).reply.reply('error', {})
      assert.equal(root.dataset.status, 'connecting')
      channel.events.get('state')(running())
      root.buttons[0].emit('click'); channel.pushes.at(-1).reply.reply('error', {})
      channel.pushes.at(-1).reply.reply('ok', running())
      assert.equal(root.dataset.status, 'running')
      root.buttons[0].emit('click'); channel.pushes.at(-1).reply.reply('timeout')
      assert.equal(root.dataset.status, 'connecting')
      channel.close(); cleanup()
      const denied = mount(nodes())
      denied.joins.reply('error', {})
      assert.equal(root.dataset.status, 'denied')
      assert.match(root.elements.status.textContent, /Acceso no disponible/)
      denied.joins.reply('timeout')
      assert.equal(root.dataset.status, 'connecting')
      cleanup()
    })

    await t.test('every terminal status disconnects and cannot be overwritten by closure', () => {
      for(const status of ['pending_settlement', 'settled', 'refunded', 'interrupted']) {
        const channel = mount(nodes()), socket = sockets.at(-1)
        channel.joins.reply('ok', running())
        channel.events.get('state')({status, outcome: {players: [{user_id: 1, rank: 1, score: 2}]}})
        assert.equal(root.dataset.status, status)
        assert.ok(root.buttons.every(button => button.disabled))
        assert.equal(channel.leaves, 1); assert.equal(socket.disconnects, 1)
        channel.close(); assert.equal(root.dataset.status, status)
        const count = channel.pushes.length
        root.buttons[0].emit('click'); assert.equal(channel.pushes.length, count)
        cleanup()
      }
    })

    await t.test('pagehide removes inputs, ignores stale callbacks and permits one remount', () => {
      const channel = mount(nodes()), previousRoot = root
      channel.joins.reply('ok', running())
      key('keydown', 'ArrowRight'); const pending = channel.pushes.at(-1)
      cleanup(); cleanup()
      assert.equal(document.count('keydown'), 0); assert.equal(document.count('keyup'), 0)
      assert.ok(previousRoot.buttons.every(button => button.count('click') === 0 && button.disabled))
      assert.equal(previousRoot.gameCleanup, undefined)
      pending.reply.reply('ok', {seq: 99})
      channel.events.get('state')(running({elapsed_ms: 2000})); channel.error()
      assert.equal(previousRoot.dataset.sequence, '4')
      assert.equal(previousRoot.dataset.elapsed, '1000')
      const before = sockets.length
      window.emit('phx:page-loading-stop'); window.emit('pageshow')
      assert.equal(sockets.length, before + 1)
      assert.equal(document.count('keydown'), 1)
      cleanup(); root = null; cleanup()
    })

    const {result} = await inspector.post('Profiler.takePreciseCoverage')
    const entries = result.filter(entry => entry.url === sourceURL.href)
    assert.equal(entries.length, 1, 'one unchanged module gives one unambiguous source denominator')
    assert.equal((await inspector.post('Debugger.getScriptSource', {scriptId: entries[0].scriptId})).scriptSource, source, 'inspector source must equal unchanged production bytes')
    if(process.env.GAME_LIFECYCLE_COVERAGE_DIR) {
      const dir = process.env.GAME_LIFECYCLE_COVERAGE_DIR
      const requireTool = createRequire(join(process.env.COVERAGE_TOOL_ROOT, 'package.json'))
      assert.equal(requireTool('v8-to-istanbul/package.json').version, '9.3.0')
      const convert = requireTool('v8-to-istanbul'), {createCoverageMap} = requireTool('istanbul-lib-coverage')
      const converter = convert(fileURLToPath(sourceURL), 0, {source})
      await converter.load(); converter.applyCoverage(entries[0].functions)
      const coverage = createCoverageMap(converter.toIstanbul()).fileCoverageFor(fileURLToPath(sourceURL))
      const summary = {sourceSha256: createHash('sha256').update(source).digest('hex'), ...coverage.toSummary().toJSON(), uncoveredLines: coverage.getUncoveredLines(),
        uncoveredFunctions: Object.entries(coverage.data.f).filter(([, count]) => count === 0).map(([id]) => coverage.data.fnMap[id]),
        uncoveredBranches: Object.entries(coverage.data.b).filter(([, hits]) => hits.some(hit => hit === 0)).map(([id]) => coverage.data.branchMap[id])}
      await mkdir(dir, {recursive: true})
      await writeFile(join(dir, 'game-node.json'), JSON.stringify({source, entries}, null, 2))
      await writeFile(join(dir, 'game-node.istanbul.json'), JSON.stringify(coverage.toJSON(), null, 2))
      await writeFile(join(dir, 'game-node-summary.json'), JSON.stringify(summary, null, 2))
      console.log(JSON.stringify(summary))
      for(const metric of ['lines', 'branches', 'functions']) assert.ok(summary[metric].pct >= 80, `${metric}: ${summary[metric].pct}`)
    }
  } finally {
    await inspector.post('Profiler.stopPreciseCoverage')
    inspector.disconnect()
  }
})
