import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newRound, act, advance, findMatches, specialTargets, SPECIAL, legalSwap} from '../src/rebulu/engine.ts'

const p = (row: number, column: number) => ({row, column})
const grid = () => Array.from({length: 9}, (_, r) => Array.from({length: 7}, (_, c) => (r + c) % 4 + 1))
const withGrid = (board: number[][]) => ({...newRound(17), grid: board})

test('a seeded local round has the source 9x7 board and no premade combinations', () => {
  const state = newRound(7)
  assert.equal(state.grid.length, 9)
  assert.ok(state.grid.every(row => row.length === 7 && row.every(type => type >= 1 && type <= 4)))
  assert.deepEqual(findMatches(state.grid), [])
  assert.deepEqual(state, newRound(7))
  assert.notDeepEqual(state.grid, newRound(8).grid)
  assert.equal(state.remainingMs, 180000)
})

test('out of bounds, malformed and nonadjacent swaps cannot change a board', () => {
  const state = newRound(1), before = structuredClone(state)
  for (const action of [null, {kind:'award',score:999}, {kind:'swap',from:p(0,0),to:p(2,0)}, {kind:'swap',from:p(-1,0),to:p(0,0)}, {kind:'swap',from:p(0.5,0),to:p(0,0)}]) {
    assert.equal(act(state, action).accepted, false)
    assert.deepEqual(state, before)
  }
})

test('an invalid adjacent swap returns, while a legal swap clears, falls, refills and cascades', () => {
  const board = grid()
  board[0] = [1,2,1,3,4,2,3]
  board[1][1] = 1
  const state = withGrid(board)
  assert.equal(legalSwap(state.grid, p(0,0), p(0,1)), false)
  const invalid = act(state, {kind:'swap',from:p(0,0),to:p(0,1)})
  assert.equal(invalid.accepted, false)
  assert.deepEqual(state.grid, board)
  assert.equal(legalSwap(state.grid,p(0,1),p(1,1)), true)
  const result = act(state, {kind:'swap',from:p(0,1),to:p(1,1)})
  assert.equal(result.accepted, true)
  assert.ok(state.score >= 7)
  assert.ok(result.frames.some(frame => frame.kind === 'clear'))
  assert.ok(result.frames.some(frame => frame.kind === 'fall'))
  assert.ok(state.grid.every(row => row.every(Boolean)))
  assert.deepEqual(findMatches(state.grid), [])
})

test('source clearer effects retain their actual direction, blast radius and most-common colour', () => {
  const board = grid(), center=p(4,3)
  assert.equal(specialTargets(board,SPECIAL.row,center).length, 7)
  assert.ok(specialTargets(board,SPECIAL.row,center).every(p => p.row===4))
  assert.equal(specialTargets(board,SPECIAL.column,center).length, 9)
  assert.ok(specialTargets(board,SPECIAL.column,center).every(p => p.column===3))
  assert.equal(specialTargets(board,SPECIAL.blast,center).length, 12)
  assert.equal(specialTargets(board,SPECIAL.blast,p(0,0)).length, 5)
  const colour = specialTargets(board,SPECIAL.colour,center)
  assert.ok(colour.length >= 15)
  assert.ok(colour.every(p => board[p.row][p.column] === board[colour[0].row][colour[0].column]))
  assert.deepEqual(specialTargets(board,1,center), [])
})

test('tapping specials activates, chains, refills and awards local points only', () => {
  for (const type of Object.values(SPECIAL)) {
    const board = grid(); board[4][3]=type; board[4][4]=SPECIAL.blast
    const state = withGrid(board)
    assert.equal(act(state,{kind:'tap',at:p(0,0)}).accepted,false)
    const result = act(state,{kind:'tap',at:p(4,3)})
    assert.equal(result.accepted,true)
    assert.ok(state.score > 0)
    assert.ok(result.frames[0].popped.some(p => p.type === type))
    assert.ok(state.grid.every(row => row.every(Boolean)))
  }
})

test('a four-match produces a column clearer for a horizontal match and row for vertical', () => {
  const board = grid(); board[0]=[1,1,2,1,3,4,2]; board[1][2]=1
  const state=withGrid(board)
  const result=act(state,{kind:'swap',from:p(0,2),to:p(1,2)})
  assert.equal(result.accepted,true)
  assert.ok(result.frames.some(frame => frame.grid.flat().includes(SPECIAL.column)))
  const vertical=grid()
  for(const [row,type] of [[0,1],[1,1],[2,2],[3,1],[4,3]])vertical[row][0]=type
  vertical[2][1]=1
  const verticalResult=act(withGrid(vertical),{kind:'swap',from:p(2,0),to:p(2,1)})
  assert.equal(verticalResult.accepted,true)
  assert.ok(verticalResult.frames.some(frame=>frame.grid.flat().includes(SPECIAL.row)))
})

test('finite ending freezes local input and clock until a fresh restart', () => {
  const state=newRound(42)
  advance(state,179999)
  assert.equal(state.status,'playing')
  advance(state,1)
  assert.equal(state.remainingMs,0)
  assert.equal(state.status,'ended')
  const frozen=structuredClone(state)
  advance(state,1000)
  assert.equal(act(state,{kind:'tap',at:p(0,0)}).accepted,false)
  assert.deepEqual(state,frozen)
  assert.equal(newRound(42).score,0)
  assert.equal(newRound(42).status,'playing')
})
