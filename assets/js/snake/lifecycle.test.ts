import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountSnake} from './index.ts'

for (const candidate of [false, true, 'feedback']) test(`a terminal result cancels animation and removes steering listeners before navigation cleanup (${candidate === 'feedback' ? 'feedback' : candidate ? 'candidate' : 'historical'})`, () => {
  class Element extends EventTarget {
    dataset: Record<string, string> = {}
    value = ''; writes = 0
    get textContent() {return this.value}
    set textContent(value: string) {this.value = value; this.writes++}
    listeners = new Map<string, Set<unknown>>()
    addEventListener(type: string, callback: any) {super.addEventListener(type, callback); const callbacks = this.listeners.get(type) || new Set(); callbacks.add(callback); this.listeners.set(type, callbacks)}
    removeEventListener(type: string, callback: any) {super.removeEventListener(type, callback); this.listeners.get(type)?.delete(callback)}
    count() {return [...this.listeners.values()].reduce((total, callbacks) => total + callbacks.size, 0)}
    closest() {return null}
    replaceChildren() {}
  }
  const document = new Element(), window = new Element(), canvas = new Element(), button = new Element()
  const context = Object.fromEntries(['clearRect', 'save', 'fillRect', 'translate', 'scale', 'beginPath', 'arc', 'fill', 'stroke', 'moveTo', 'lineTo', 'fillText', 'restore'].map(name => [name, () => {}]))
  Object.assign(canvas, {width: 880, height: 880, getContext: () => context})
  button.dataset.snakeAngle = '0'
  const nodes = Object.fromEntries(['game-status', 'game-time', 'game-state', 'game-roster'].map(id => [`#${id}`, new Element()]))
  nodes['#game-canvas'] = canvas
  if (candidate) nodes['#snake-impulso'] = new Element()
  if (candidate === 'feedback') nodes['#snake-encounter'] = new Element()
  Object.assign(document, {querySelector: () => ({content: 'synthetic-csrf'}), createElement: () => new Element()})
  const root: any = new Element()
  root.dataset = {matchId: 'synthetic-match', userId: '1', playerNames: '{"1":"Uno","2":"Dos"}'}
  root.querySelector = (selector: string) => nodes[selector]
  root.querySelectorAll = () => [button]
  const frames = new Map<number, Function>(), handlers: Record<string, Function> = {}, joins: Record<string, Function> = {}
  let frameId = 0, leaves = 0
  const reply = {receive(status, callback) {joins[status] = callback; return this}}
  class Socket {
    channel() {return {on(event, callback) {handlers[event] = callback}, onError(callback) {handlers.error = callback}, onClose() {},
      join: () => reply, push: () => reply, leave() {leaves++}}}
    connect() {}
    disconnect() {}
  }
  const globals = {document, window, HTMLElement: Element,
    requestAnimationFrame: (callback: Function) => {frames.set(++frameId, callback); return frameId},
    cancelAnimationFrame: (id: number) => frames.delete(id)}
  const originals = Object.keys(globals).map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, globals)
  try {
    mountSnake(root, Socket)
    assert.equal(frames.size, 1)
    assert.ok(document.count() > 0 && canvas.count() > 0 && button.count() > 0)
    const state = {status: 'running', elapsed_ms: 100, duration_ms: 300000, arena_radius: 400, natural_introduced: 40,
      sequences: {'1': 0, '2': 0}, food: [], players: [1, 2].map(user_id => ({user_id, x: 0, y: 0, angle: 0, score: 0, body: [{x: 0, y: 0}]}))}
    if (candidate) {
      Object.assign(state, {rules_version: 'snake-configured-impulso-rules-v1', boost_enabled: true,
        impulso: {user_id: 1, available: true, reason: 'earned_mass', credit_ms: 0, boosting: false}})
      state.players = state.players.map(p => ({...p, score: p.user_id === 1 ? 1 : 0, boosting: false, protected_ms: 0, deaths: 0, last_loss: 0, last_drop: 0, last_collision_ms: 0}))
    }
    if (candidate === 'feedback') {
      Object.assign(state, {rules_version: 'snake-configured-feedback-rules-v1', encounter: {user_id: 1, cause: 'opponent', retained_mass: 0},
        impulso: {user_id: 1, available: false, reason: 'protected', credit_ms: 0, boosting: false}})
      state.players = state.players.map(p => ({...p, score: 0, protected_ms: p.user_id === 1 ? 1950 : 0, deaths: p.user_id === 1 ? 1 : 0, last_loss: 0, last_drop: 0, last_collision_ms: p.user_id === 1 ? 50 : 0}))
    }
    joins.ok(state)
    assert.equal(root.dataset.status, 'running')
    if (candidate === 'feedback') {
      const region = nodes['#snake-encounter'], writes = region.writes
      state.elapsed_ms = 200
      state.players[0].protected_ms = 1850
      handlers.state({...state})
      assert.equal(region.writes, writes, 'a stable protected snapshot must preserve its live-region text node')
      state.elapsed_ms = 3000
      Object.assign(state.players[0], {deaths: 2, last_loss: 0, last_collision_ms: 3000, protected_ms: 2000})
      handlers.state({...state})
      assert.equal(region.writes, writes + 1, 'a new collision changes the live region once')
      state.elapsed_ms = 5000
      state.players[0].protected_ms = 0
      Object.assign((state as any).impulso, {reason: 'no_resource', available: false})
      handlers.state({...state})
      assert.equal(region.writes, writes + 2, 'protection expiry changes the live region once')
    }
    if (candidate) assert.match(nodes['#snake-impulso'].textContent, candidate === 'feedback' ? /sin masa ni tiempo pagado/ : /disponible/)

    const frame = [...frames.values()][0]; frames.clear(); frame(performance.now() + 16)
    assert.equal(frames.size, 1)
    handlers.error()
    assert.equal(root.dataset.status, 'connecting')
    if (candidate) assert.match(nodes['#snake-impulso'].textContent, /sin confirmar/)
    joins.ok(state)
    assert.equal(root.dataset.status, 'running')
    const outcome = {version: 1, elapsed_ms: 300000, rules_version: 'snake-preview-rules-v1', payout_version: 'snake-duel-v1',
      players: [1, 2].map(user_id => ({user_id, score: 0, rank: 1}))}
    if (candidate) Object.assign(outcome, {rules_version: candidate === 'feedback' ? 'snake-configured-feedback-rules-v1' : 'snake-configured-impulso-rules-v1', payout_version: 'snake-adaptive-v1'})
    handlers.state({status: 'pending_settlement', outcome})
    assert.equal(root.dataset.status, 'pending_settlement')
    assert.equal(nodes['#game-time'].textContent, 'Partida finalizada.')
    if (candidate) assert.equal(nodes['#snake-impulso'].textContent, 'Impulso no disponible. La partida no está en curso.')
    assert.equal(frames.size, 0)
    assert.equal(document.count() + window.count() + canvas.count() + button.count(), 0)
    const cleanup = root.gameCleanup
    cleanup(); cleanup()
    assert.equal(leaves, 1)
    assert.equal(root.gameCleanup, undefined)
  } finally {
    for (const [i, key] of Object.keys(globals).entries()) {
      if (originals[i]) Object.defineProperty(globalThis, key, originals[i]!); else delete globalThis[key]
    }
  }
})

// Real mount + transport/parser, with the owned DOM surface retaining actual child identity.
function displayMount(count: number, release = '0.5.2', optional = true) {
  class Element extends EventTarget {
    dataset: Record<string, string> = {}; value = ''; writes = 0; disabledWrites = 0; replaced = 0
    childNodes: any[] = []; attributes: any[] = []; tagName: string; nodeType = 1; open = false; private blocked = true
    constructor(tag = 'DIV') {super(); this.tagName = tag}
    get textContent() {return this.value}
    set textContent(value: string) {this.value = value; this.writes++; this.childNodes = value ? [{nodeType: 3, textContent: value}] : []}
    get disabled() {return this.blocked}
    set disabled(value: boolean) {this.blocked = value; this.disabledWrites++}
    get children() {return this.childNodes.filter(node => node.nodeType === 1)}
    replaceChildren(...nodes: any[]) {this.childNodes = nodes; this.replaced++}
    closest() {return null}
  }
  const document = new Element(), window = new Element(), canvas = new Element('CANVAS'), button = new Element('BUTTON')
  let created = 0, draws = 0
  const context = Object.fromEntries(['save','fillRect','translate','scale','beginPath','arc','fill','stroke','moveTo','lineTo','fillText','restore'].map(key => [key, () => {}]))
  Object.assign(context, {clearRect() {draws++}})
  Object.assign(canvas, {width: 880, height: 880, getContext: () => context})
  button.dataset.snakeAngle = '0'
  const ids = Array.from({length: count}, (_, i) => i + 1), names = Object.fromEntries(ids.map(id => [id, `Jugador ${id}`]))
  const nodes = Object.fromEntries(['game-status','game-time','game-state','game-roster','snake-game-menu', ...(optional ? ['snake-score','snake-impulso','snake-encounter'] : [])].map(id => [`#${id}`, new Element()]))
  nodes['#game-canvas'] = canvas
  nodes['#game-roster'].replaceChildren(...ids.map(id => {const row = new Element('LI'); row.textContent = names[id]; return row}))
  Object.assign(document, {querySelector: () => ({content: 'synthetic-csrf'}), createElement: (tag: string) => {created++; return new Element(tag.toUpperCase())}})
  const root: any = new Element()
  root.dataset = {matchId: 'synthetic-match', userId: '1', playerNames: JSON.stringify(names), gameRelease: release}
  root.querySelector = (selector: string) => nodes[selector] ?? null
  root.querySelectorAll = () => [button]
  const frames = new Map<number, Function>(), handlers: Record<string, Function> = {}, joins: Record<string, Function> = {}
  let frameId = 0
  const reply = {receive(status, callback) {joins[status] = callback; return this}}
  class Socket {
    channel() {return {on(event, callback) {handlers[event] = callback}, onError(callback) {handlers.error = callback}, onClose() {}, join: () => reply, push: () => reply, leave() {}}}
    connect() {} disconnect() {}
  }
  const globals = {document, window, HTMLElement: Element, requestAnimationFrame: (callback: Function) => {frames.set(++frameId, callback); return frameId}, cancelAnimationFrame: (id: number) => frames.delete(id)}
  const originals = Object.keys(globals).map(key => Object.getOwnPropertyDescriptor(globalThis, key))
  Object.assign(globalThis, globals)
  mountSnake(root, Socket)
  const state: any = {status:'running', elapsed_ms:100, duration_ms:300000, arena_radius:Math.round(400*Math.sqrt(count/2)*1000)/1000, natural_introduced:20*count,
    sequences:Object.fromEntries(ids.map(id => [id, 0])), food:[], rules_version:'snake-configured-feedback-rules-v1', boost_enabled:true,
    impulso:{user_id:1, available:true, reason:'earned_mass', credit_ms:0, boosting:false}, encounter:{user_id:1,cause:null,retained_mass:0},
    players:ids.map(user_id => ({user_id,x:0,y:0,angle:0,score:user_id===1?1:0,body:[{x:0,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0}))}
  return {root, nodes, button, state, handlers, joins, Element,
    counters: () => ({created, replaced:nodes['#game-roster'].replaced, writes:Object.values(nodes).reduce((sum,node) => sum+node.writes, 0), disabled:button.disabledWrites}),
    frame() {const callback = [...frames.values()][0]; frames.clear(); callback(performance.now()+1000); return draws},
    close() {root.gameCleanup?.(); for(const [i,key] of Object.keys(globals).entries()) {if(originals[i])Object.defineProperty(globalThis,key,originals[i]!);else delete (globalThis as any)[key]}}
  }
}

for (const count of [2,12]) test(`0.5.2 actual mount preserves display nodes on duplicate and geometry-only states (N${count})`, () => {
  const h=displayMount(count)
  try {
    h.joins.ok(h.state)
    const roster=h.nodes['#game-roster'], rows=[...roster.children]
    assert.equal(rows[0].textContent, 'Jugador 1: 1 puntos (tú)')
    assert.equal(h.nodes['#game-time'].textContent, 'Tiempo restante: 299,9 s')
    assert.equal(h.button.disabled,false)
    assert.equal(h.frame(),1,'a valid initial state actually draws')
    const texts=Object.fromEntries(Object.entries(h.nodes).map(([key,node])=>[key,{text:node.textContent,child:node.childNodes[0]}]))
    const before=h.counters()
    h.handlers.state(structuredClone(h.state))
    const next=structuredClone(h.state);next.elapsed_ms=101;next.sequences['1']=1;next.players[0].x=3;next.players[0].body[0].x=3
    h.handlers.state(next)
    assert.deepEqual(h.counters(),before,'stable output causes zero display mutations or roster allocations')
    assert.equal(h.root.dataset.elapsed,'101');assert.equal(h.root.dataset.sequence,'1')
    assert.equal(h.frame(),2);assert.equal(h.nodes['#game-canvas'].dataset.cameraX,'3','geometry still advances')
    for(const [key,node] of Object.entries(h.nodes)) {assert.equal(node.textContent,texts[key].text);assert.equal(node.childNodes[0],texts[key].child)}
    assert.deepEqual(roster.children,rows)
    next.elapsed_ms=200;h.handlers.state(next)
    assert.equal(h.nodes['#game-time'].textContent,'Tiempo restante: 299,8 s');assert.deepEqual(roster.children,rows)
  } finally {h.close()}
})

for(const count of [2,12]) test(`0.5.2 actual mount repairs changed visible state, reconnect and external DOM (N${count})`,()=>{
 const h=displayMount(count)
 try {
  h.joins.ok(h.state)
  const roster=h.nodes['#game-roster'], send=()=>h.handlers.state(structuredClone(h.state))
  h.state.players[1].score=2;send();assert.equal(roster.children[1].textContent,'Jugador 2: 2 puntos')
  h.state.players.reverse();send();assert.equal(roster.children.at(-1).textContent,'Jugador 1: 1 puntos (tú)')
  const own=h.state.players.find(p=>p.user_id===1);own.score=3;send();assert.equal(h.nodes['#snake-score'].textContent,'Masa ganada: 3 puntos')
  Object.assign(h.state.impulso,{reason:'prepaid',credit_ms:450});send();assert.match(h.nodes['#snake-impulso'].textContent,/450 ms ya pagados/)
  own.score=0;Object.assign(h.state.impulso,{reason:'no_resource',available:false,credit_ms:0});send();assert.match(h.nodes['#snake-impulso'].textContent,/sin masa ni tiempo pagado/)
  Object.assign(own,{deaths:1,last_loss:4,last_drop:2,last_collision_ms:50,protected_ms:1950});Object.assign(h.state.encounter,{cause:'boundary',retained_mass:0});h.state.impulso.reason='protected';send()
  assert.match(h.nodes['#game-state'].textContent,/Reaparición 1: perdiste 4 puntos; comida de colisión 2 · Protección: 1,9 s/)
  assert.match(h.nodes['#snake-encounter'].textContent,/Borde de la arena/)
  own.protected_ms=0;h.state.impulso.reason='no_resource';send();assert.match(h.nodes['#snake-encounter'].textContent,/Protección terminada/)
  const expected=Object.fromEntries(Object.entries(h.nodes).map(([key,node])=>[key,node.textContent]))
  h.handlers.error();assert.equal(h.button.disabled,true);assert.match(h.nodes['#game-status'].textContent,/Conexión interrumpida/)
  h.joins.ok(structuredClone(h.state));assert.equal(h.button.disabled,false)
  for(const [key,text]of Object.entries(expected))assert.equal(h.nodes[key].textContent,text,`same elapsed reconnect restores ${key}`)
  for(const selector of ['#game-status','#game-time','#game-state','#snake-score','#snake-impulso']) {h.nodes[selector].textContent='external';send();assert.equal(h.nodes[selector].textContent,expected[selector])}
  for(const selector of ['#game-status','#game-time','#game-state','#snake-score','#snake-impulso']) {const span=new h.Element('SPAN');span.textContent=expected[selector];h.nodes[selector].childNodes=[span];send();assert.equal(h.nodes[selector].textContent,expected[selector]);assert.equal(h.nodes[selector].childNodes[0].nodeType,3,'matching text inside external markup is restored to plain text')}
  const original=roster.children.map(row=>row.textContent)
  roster.children[0].textContent='external';send();assert.deepEqual(roster.children.map(row=>row.textContent),original)
  roster.children[0].attributes=[{name:'aria-hidden',value:'true'}];send();assert.equal(roster.children[0].attributes.length,0)
  roster.children[0].tagName='DIV';send();assert.ok(roster.children.every(row=>row.tagName==='LI'))
  roster.children[0].childNodes=[new h.Element('SPAN')];send();assert.equal(roster.children[0].childNodes[0].nodeType,3)
  roster.childNodes.push({nodeType:3,textContent:'external'});send();assert.equal(roster.childNodes.length,count)
  h.handlers.state({status:'pending_settlement',outcome:{version:1,elapsed_ms:300000,rules_version:h.state.rules_version,payout_version:'snake-adaptive-v1',players:h.state.players.map(p=>({user_id:p.user_id,score:0,rank:1}))}})
  assert.equal(h.root.dataset.status,'pending_settlement');assert.equal(h.nodes['#game-time'].textContent,'Partida finalizada.');assert.equal(h.button.disabled,true);assert.equal(h.nodes['#snake-game-menu'].open,true)
 }finally{h.close()}
})

test('0.5.2 mount accepts absent optional historical DOM fields and old releases retain their output path',()=>{
 for(const release of ['0.5.2','0.5.1','0.5.0']) {
  const h=displayMount(2,release,false)
  try{h.joins.ok(h.state);const before=h.counters();h.handlers.state(structuredClone(h.state));assert.equal(h.root.dataset.status,'running');assert.equal(h.frame(),1)
   if(release==='0.5.2')assert.deepEqual(h.counters(),before);else assert.equal(h.counters().created,before.created+2)
  }finally{h.close()}
 }
})
