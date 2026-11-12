import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createState, shoot, attach, advance, position, clampAngle} from '../src/bolas/engine.ts'
import {boardConfig, isSpecialType} from '../src/bolas/boardConfig.ts'
import type {Ball, BubbleKey, State} from '../src/bolas/engine.ts'

const fixture = (cells: [number, number, BubbleKey][], overrides: Partial<State> = {}): State => {
  const state = {...createState(17), balls: [], topParity: 0, pressureStarted: false, ...overrides}
  state.balls = cells.map(([i, j, key], index) => ({id: index + 1, i, j, key, ...position(state, i, j)}))
  state.nextId = cells.length + 1
  return state
}
const ids = (balls: Ball[]) => balls.map(b => [b.i, b.j, b.key])

test('seeded source foundation has ten alternating 12/13 rows, exact geometry and current plus two reserves', () => {
  const a = createState(4), b = createState(4)
  assert.deepEqual(a, b)
  assert.notDeepEqual(a.balls, createState(5).balls)
  assert.equal(a.balls.length, 125)
  assert.deepEqual(Array.from({length:10}, (_, j) => a.balls.filter(b => b.j === j).length), [12,13,12,13,12,13,12,13,12,13])
  assert.ok(a.balls.every(b => b.x === -214 + (b.i + 1) * boardConfig.diameter / 2 && b.y === -925 + b.j * boardConfig.diameter))
  assert.equal(a.queue.length, 3)
  assert.ok(a.queue.every(k => ['yellow','green','red','blue'].includes(k)))
  assert.equal(a.remainingMs, 180000)
  assert.equal(a.score, 0)
  assert.equal(a.angle, -Math.PI / 2)
})

test('same-color patch clears first, its unsupported component detaches, and one source group scores 150', () => {
  const before = fixture([[2,0,'red'],[4,0,'red'],[10,0,'green'],[1,1,'blue'],[0,2,'blue']], {queue:['red','green','blue']})
  const original = structuredClone(before)
  const {state, action} = attach(before,3,1,'red')
  assert.ok(action)
  assert.equal(action.matched.length,3)
  assert.deepEqual(ids(action.detached), [[1,1,'blue'],[0,2,'blue']])
  assert.equal(action.scoreDelta,150)
  assert.equal(state.score,150)
  assert.equal(state.dropGroup,1)
  assert.deepEqual(before,original)
  assert.ok(state.balls.some(b => b.i === 10 && b.key === 'green'))
})

test('undersized ordinary attachment stays; malformed and occupied locations reject without mutation', () => {
  const before = fixture([[2,0,'red'],[10,0,'green']], {queue:['blue','red','green']})
  const result = attach(before,3,1,'blue')
  assert.ok(result.action)
  assert.equal(result.action.matched.length,0)
  assert.equal(result.state.score,0)
  assert.equal(result.state.dropGroup,0)
  for (const [i,j] of [[2,0],[-2,0],[2,-1],[3,0],[0.5,0],[2,99]]) assert.equal(attach(before,i,j,'red').action,null)
})

test('timer special does not expand traversal, does not earn destruction credit and retains group continuity', () => {
  const before = fixture([[2,0,'timer'],[10,0,'green']], {score:30, groupCounts:{0:2}, queue:['red','green','blue']})
  const {state,action} = attach(before,3,1,'red')
  assert.ok(action)
  assert.deepEqual(action.powers,['timer'])
  assert.equal(action.destroyed.length,1)
  assert.equal(action.detached.length,1)
  assert.equal(action.scoreDelta,30)
  assert.equal(state.dropGroup,0)
  assert.equal(state.score,60)
  assert.equal(state.freezeMs,5000)
  const frozen = advance(state,2000)
  assert.equal(frozen.freezeMs,3000)
  assert.equal(frozen.remainingMs,178000)
  assert.deepEqual(frozen.balls.map(b=>b.y),state.balls.map(b=>b.y))
  assert.notDeepEqual(advance(frozen,3500).balls.map(b=>b.y),state.balls.map(b=>b.y))
})

test('row-clearer clears one row; row-destroyed special neither scores nor chains', () => {
  const before = fixture([[2,0,'super'],[4,0,'bomb'],[8,0,'blue'],[16,0,'green'],[17,1,'red']], {queue:['yellow','green','blue']})
  const {state,action} = attach(before,1,1,'yellow')
  assert.ok(action)
  assert.deepEqual(action.powers,['super'])
  assert.ok(action.destroyed.some(b=>b.key==='bomb'))
  assert.equal(action.scoreDelta,100)
  assert.equal(state.score,100)
  assert.equal(state.freezeMs,0)
  assert.equal(action.detached.length,2)
})

test('bomb bounded radius drops nearby specials for credit without activating them', () => {
  const before = fixture([[2,0,'bomb'],[4,0,'timer'],[10,0,'green'],[3,1,'blue']], {queue:['red','green','blue']})
  const {state,action} = attach(before,1,1,'red')
  assert.ok(action)
  assert.deepEqual(action.powers,['bomb'])
  assert.ok(action.matched.some(b=>b.key==='timer'))
  assert.equal(action.destroyed.length,1)
  assert.equal(action.scoreDelta,60)
  assert.equal(state.freezeMs,0)
  assert.ok(state.balls.some(b=>b.key==='green'))
})

test('a special beside a deeper matching ordinary does not join/expand the initial cluster', () => {
  const before = fixture([[2,0,'red'],[4,0,'timer'],[10,0,'green']], {queue:['red','blue','green']})
  const {action} = attach(before,1,1,'red')
  assert.ok(action)
  assert.deepEqual(action.powers,[])
  assert.equal(action.scoreDelta,0)
  assert.equal(action.matched.length,0)
})

test('bounded upright and rebound solver attaches one visible queued ball and consumes exactly one shot', () => {
  const before = createState(17)
  const {state,action} = shoot(before,-Math.PI/2)
  assert.ok(action)
  assert.ok(action.path.length>2 && action.path.length<=514)
  assert.equal(action.key,before.queue[0])
  assert.deepEqual(state.queue.slice(0,2),before.queue.slice(1))
  const rebound = shoot(createState(18),-2.8)
  assert.ok(rebound.action)
  assert.ok(rebound.action.path.some((p,index,path)=>index>1 && (p.x-path[index-1].x)*(path[index-1].x-path[index-2].x)<0))
  assert.ok(rebound.action.path.every(p=>p.x>=-214+boardConfig.radius && p.x<=214-boardConfig.radius))
  assert.deepEqual(shoot(before,NaN),{state:before,action:null})
  assert.equal(clampAngle(-99),boardConfig.minAngle)
  assert.equal(clampAngle(99),boardConfig.maxAngle)
  assert.equal(clampAngle(NaN),-Math.PI/2)
})

test('empty roof shot has a bounded landing and pressure starts only after accepted first shot', () => {
  const before = fixture([])
  assert.deepEqual(advance(before,3000).balls,[])
  const {state,action} = shoot(before,-Math.PI/2)
  assert.ok(action)
  assert.equal(action.attached.j,0)
  assert.equal(state.pressureStarted,true)
  assert.ok(advance(state,3000).balls.length>state.balls.length)
})

test('attached lower edge equality is safe; crossing freezes score/input while local deadline continues', () => {
  const equal = fixture([[2,0,'red']])
  equal.balls[0].y = boardConfig.dangerY-boardConfig.radius
  assert.equal(advance(equal,0).status,'playing')
  const crossed = structuredClone(equal)
  crossed.balls[0].y+=0.01
  const lost = advance(crossed,1)
  assert.equal(lost.status,'lost')
  assert.equal(shoot(lost,-Math.PI/2).action,null)
  assert.equal(attach(lost,3,1,'blue').action,null)
  assert.equal(advance(lost,1000).score,lost.score)
  assert.equal(advance(lost,1000).remainingMs,178999)
  const finished = advance(lost,180000)
  assert.equal(finished.status,'finished')
  assert.equal(finished.remainingMs,0)
})

test('deadline closes new shots and further pressure, invalid advances cannot corrupt clock', () => {
  const before = shoot(createState(24),-Math.PI/2).state
  const end = advance(before,180000)
  assert.equal(end.status,'finished')
  assert.equal(end.elapsedMs,180000)
  assert.equal(end.remainingMs,0)
  assert.equal(shoot(end,-Math.PI/2).action,null)
  assert.deepEqual(advance(end,1000),end)
  assert.deepEqual(advance(before,-1),before)
  assert.deepEqual(advance(before,NaN),before)
  assert.ok(isSpecialType('bomb'))
  assert.ok(!isSpecialType('blue'))
})
