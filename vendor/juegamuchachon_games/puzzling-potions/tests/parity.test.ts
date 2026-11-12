import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newRound,act,beginAction,continueAction,advance,resolveMatchStage,popBatch,recoverBoard,
  hasLegalAction,specialTargets,findMatches,SPECIAL,LIMITS} from '../src/rebulu/engine.ts'
import {match3FillUp} from '../src/rebulu/Match3Utility.ts'

// Frozen source/manual oracles shared with T04, never produced by the candidate engine.
const fixtures=JSON.parse(readFileSync(new URL('./fixtures/rebulu-rules.json',import.meta.url),'utf8'))
const p=(row:number,column:number)=>({row,column})
const latin=()=>Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>(r+c)%4+1))
const withGrid=(grid:number[][])=>({...newRound(17),grid:structuredClone(grid)})

test('source-seeded opening, invalid swap and complete three-round ordinary cascade',()=>{
  const state=newRound(fixtures.opening.seed)
  assert.deepEqual(state.grid,fixtures.opening.grid);assert.equal(state.seed,fixtures.opening.nextSeed)
  const before=structuredClone(state),bad=fixtures.invalidSwap
  assert.equal(act(state,{kind:'swap',from:p(...bad.from_),to:p(...bad.to)}).accepted,false)
  assert.deepEqual(state,before)
  const oracle=fixtures.ordinaryCascade,result=act(state,{kind:'swap',from:p(...oracle.from_),to:p(...oracle.to)})
  assert.equal(result.accepted,true)
  assert.deepEqual(result.frames.filter(f=>f.kind==='clear').map(f=>f.score),oracle.stageScores)
  assert.equal(state.score,oracle.score);assert.equal(state.seed,oracle.nextSeed);assert.deepEqual(state.grid,oracle.grid)
})

test('source refill draws a whole temporary board for one hole, including exclusion rerolls',()=>{
  const board=structuredClone(fixtures.opening.grid),oracle=fixtures.singleHoleRefill
  board[0][0]=0;let seed=oracle.startSeed,draws=0
  const changed=match3FillUp(board,[1,2,3,4],()=>{
    draws++;let x=seed;x^=x<<13;x^=x>>>17;x^=x<<5;seed=x>>>0;return seed/4294967296
  })
  assert.equal(draws,oracle.draws);assert.equal(seed,oracle.nextSeed)
  assert.deepEqual(changed,[p(0,0)]);assert.equal(board[0][0],oracle.type)
  assert.deepEqual(board.slice(1),fixtures.opening.grid.slice(1))
})

for(const fixture of fixtures.stages)test(`independent source stage: ${fixture.name}`,()=>{
  const state=withGrid(fixture.grid),popped=resolveMatchStage(state,fixture.round)
  assert.equal(state.score,fixture.score)
  const powers:number[][]=[]
  state.grid.forEach((row,r)=>row.forEach((type,c)=>{if(type>=7)powers.push([r,c,type])}))
  assert.deepEqual(powers,fixture.powers)
  if(fixture.firstPopped)assert.deepEqual(popped[0].position,p(...fixture.firstPopped))
  assert.equal(new Set(popped.map(({position})=>`${position.row}:${position.column}`)).size,popped.length)
  if(fixture.name==='two-vertical-fours')assert.deepEqual(popped.slice(0,4).map(x=>x.position.column),[5,5,5,5])
  if(fixture.name==='two-horizontal-fours')assert.deepEqual(popped.slice(0,4).map(x=>x.position.row),[6,6,6,6])
  if(fixture.name==='two-horizontal-fives')assert.deepEqual(popped.slice(0,5).map(x=>x.position.row),[6,6,6,6,6])
})

test('embedded source sibling and colour stage fixtures freeze batch timing independently',()=>{
  const sibling=fixtures.sourceSiblingStage,state=withGrid(sibling.grid)
  assert.equal(resolveMatchStage(state,sibling.round).length,sibling.popped)
  assert.equal(state.score,sibling.scoreDelta);assert.deepEqual(state.grid[4],sibling.expectedRow)
  const colour=fixtures.sourceColourStage,k=withGrid(colour.grid)
  popBatch(k,[p(...colour.tap)]);assert.equal(k.score,colour.scoreDelta)
  const survivors:number[][]=[];k.grid.forEach((row,r)=>row.forEach((t,c)=>{if(t)survivors.push([r,c,t])}))
  assert.deepEqual(survivors,colour.survivors)
})

test('source tie-break uses last row-major occurrence; no ordinary target still allows colour activation',()=>{
  assert.deepEqual(specialTargets([[1,2],[2,1]],10,p(0,0)),[p(0,0),p(1,1)])
  assert.deepEqual(specialTargets([[2,1],[1,2]],10,p(0,0)),[p(0,0),p(1,1)])
  const state=withGrid(Array.from({length:9},()=>Array(7).fill(10)))
  assert.equal(hasLegalAction(state.grid),true)
  assert.deepEqual(specialTargets(state.grid,10,p(4,3)),[])
  assert.equal(popBatch(state,[p(4,3)]).length,1);assert.equal(state.score,1)
  for(const oracle of fixtures.specialExceptions){
    const board=structuredClone(fixtures.deadboard.grid);board[4][3]=oracle.type
    assert.equal(hasLegalAction(board),oracle.expectedLegal)
  }
})

test('source special geometry and origin-first else-if swaps retain the other uncaught power',()=>{
  for(const [type,at,points] of [[8,p(4,3),19],[9,p(4,3),25],[7,p(4,3),37],[7,p(0,0),16]] as const){
    const state=withGrid(latin());state.grid[at.row][at.column]=type
    assert.ok(beginAction(state,{kind:'tap',at}));assert.equal(state.score,points)
  }
  const columns=withGrid(latin());columns.grid[4][2]=9;columns.grid[4][3]=9
  beginAction(columns,{kind:'swap',from:p(4,2),to:p(4,3)})
  assert.equal(columns.score,25);assert.equal(columns.grid[4][3],9)
  const rows=withGrid(latin());rows.grid[4][2]=8;rows.grid[4][3]=8
  beginAction(rows,{kind:'swap',from:p(4,2),to:p(4,3)})
  assert.equal(rows.score,19);assert.deepEqual(rows.grid[4],[0,0,0,0,0,0,0])
})

for(const fixture of fixtures.boundaries)test(`phase/deadline oracle at ${fixture.elapsed}ms`,()=>{
  const state=withGrid(latin());state.grid[4][3]=8
  advance(state,fixture.elapsed)
  assert.equal(state.phase,fixture.phase);assert.equal(state.remainingMs,fixture.remaining)
  const pending=beginAction(state,{kind:'tap',at:p(4,3)})
  assert.equal(!!pending,fixture.accept)
  if(pending){
    assert.equal(pending.phase,fixture.phase);assert.equal(pending.ordinaryTypes.length,fixture.phase+3)
    while(!pending.done)continueAction(state,pending)
    assert.ok(pending.frames.every(f=>f.phase===fixture.phase))
  }else assert.equal(state.score,0)
})

test('one accepted action keeps captured refill types; the next accepted action uses the new minute',()=>{
  const state=withGrid(latin());state.grid[4][3]=8;advance(state,59999)
  const pending=beginAction(state,{kind:'tap',at:p(4,3)})!
  advance(state,1)
  while(!pending.done)continueAction(state,pending)
  assert.equal(state.phase,2);assert.equal(pending.ordinaryTypes.length,4)
  for(const frame of pending.frames.filter(f=>f.kind==='fall'))for(const at of frame.spawned!)assert.ok(frame.grid[at.row][at.column]<=4)
  state.grid[4][3]=8
  const next=beginAction(state,{kind:'tap',at:p(4,3)})!
  assert.equal(next.phase,2);assert.equal(next.ordinaryTypes.length,5)
})

test('deterministic reshuffle preserves pieces/points/time; fallback retains earned specials',()=>{
  const a=withGrid(latin()),b=structuredClone(a),pieces=a.grid.flat().sort()
  a.seed=b.seed=3
  a.score=b.score=29;advance(a,120000);advance(b,120000)
  assert.deepEqual(recoverBoard(a),recoverBoard(b));assert.deepEqual(a,b)
  assert.deepEqual(a.grid.flat().sort(),pieces);assert.equal(a.score,29);assert.equal(a.remainingMs,60000)
  assert.equal(hasLegalAction(a.grid),true);assert.deepEqual(findMatches(a.grid),[])
  const forced=withGrid(latin());forced.grid[8][6]=10
  forced.grid[0][0]=forced.grid[0][1]=forced.grid[0][2]=1
  assert.deepEqual(recoverBoard(forced,{force:true,random:()=>1-Number.EPSILON}),{kind:'fallback',attempts:32})
  assert.equal(forced.grid[8][6],10);assert.equal(forced.score,0)
  const impossible=withGrid(Array.from({length:9},()=>Array(7).fill(8))),before=structuredClone(impossible.grid)
  assert.deepEqual(recoverBoard(impossible,{force:true}),{kind:'blocked',attempts:32})
  assert.deepEqual(impossible.grid,before);assert.equal(impossible.score,0);assert.equal(impossible.endReason,'work-limit')
})

test('last permitted cascade continuation enters finite recovery instead of extending work',()=>{
  // Continuation-stage oracle: 63 earlier stages are preconditions, not replayed here.
  // The source fresh-board positions below make refill 1 at (0,0) match two survivors.
  const state=withGrid(latin());state.grid[0][0]=8
  const pending=beginAction(state,{kind:'tap',at:p(0,0)})!
  pending.round=LIMITS.cascadeRounds-1
  state.grid=latin();state.grid[0][0]=0;state.grid[1][0]=1;state.grid[2][0]=1
  continueAction(state,pending,()=>0)
  assert.equal(pending.round,64);assert.equal(pending.done,true)
  assert.notEqual(pending.recovery?.kind,'none');assert.equal(state.score,19)
  assert.equal(state.remainingMs,180000);assert.deepEqual(findMatches(state.grid),[])
})

test('invalid elapsed input preserves state, and the ordinary fallback matches the independent pattern',()=>{
  const state=newRound(0),before=structuredClone(state)
  for(const elapsed of [NaN,Infinity,-1,0]){advance(state,elapsed);assert.deepEqual(state,before)}
  assert.deepEqual(newRound(0),newRound(1))
  state.grid=structuredClone(fixtures.deadboard.grid);advance(state,60000)
  recoverBoard(state,{random:()=>1-Number.EPSILON})
  assert.deepEqual(state.grid,fixtures.boundedFallback.expectedGrid)
})
