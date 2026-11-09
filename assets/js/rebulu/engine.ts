/*!
Rebulú contains adapted PixiJS Open Games code.
Copyright 2025 PixiJS

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// Adapted from PixiJS Open Games Match3{Actions,Process,Stats,Special} and specials.
// Copyright 2025 PixiJS, MIT; see NOTICE and THIRD_PARTY.md.
import {
  match3CreateGrid, match3CloneGrid, match3SwapPieces, match3GetMatches,
  match3ApplyGravity, match3FillUp, match3ForEach, match3GetPieceType,
  match3IncludesPosition, match3PositionToString,
} from './Match3Utility.ts'
import type {Match3Grid, Match3Position} from './Match3Utility.ts'

export type Position = Match3Position
export const ROWS = 9, COLUMNS = 7
// Fixed identities: future ordinary refills must never renumber earned specials.
export const SPECIAL = {blast:7, row:8, column:9, colour:10} as const
export const isSpecial = (type: number) => Object.values(SPECIAL).includes(type as 7)
export type Round = {
  grid: Match3Grid; seed: number; score: number; remainingMs: number;
  status: 'playing' | 'ended'; ordinaryTypes: number[]
}
export type Action = {kind:'swap'; from:Position; to:Position} | {kind:'tap'; at:Position}
export type Frame = {
  kind:'swap'|'clear'|'fall'; grid:Match3Grid; combo:number; score:number;
  popped:{position:Position;type:number}[];
  moves?:Position[][]; spawned?:Position[]; from?:Position; to?:Position
}
export const findMatches = match3GetMatches
const copy = match3CloneGrid
const positions = (grid:Match3Grid) => {
  const list:Position[]=[]; match3ForEach(grid,p=>list.push(p)); return list
}
const valid = (p:unknown):p is Position => !!p && typeof p==='object' &&
  Number.isInteger((p as Position).row) && Number.isInteger((p as Position).column) &&
  (p as Position).row>=0 && (p as Position).row<ROWS && (p as Position).column>=0 && (p as Position).column<COLUMNS

// Serializable xorshift32 state, local only. Future competition owns its own private seed.
function random(state:Round) {
  let x=state.seed; x^=x<<13; x^=x>>>17; x^=x<<5
  state.seed=x>>>0; return state.seed/4294967296
}
export function newRound(seed:number):Round {
  const state:Round={grid:[],seed:(seed>>>0)||1,score:0,remainingMs:180000,status:'playing',ordinaryTypes:[1,2,3,4]}
  state.grid=match3CreateGrid(ROWS,COLUMNS,state.ordinaryTypes,()=>random(state))
  return state
}
export function advance(state:Round, elapsedMs:number) {
  if(state.status!=='playing' || !Number.isFinite(elapsedMs) || elapsedMs<=0) return
  state.remainingMs=Math.max(0,state.remainingMs-elapsedMs)
  if(state.remainingMs===0) state.status='ended'
}
export function legalSwap(grid:Match3Grid, from:Position, to:Position) {
  if(!valid(from)||!valid(to)||Math.abs(from.row-to.row)+Math.abs(from.column-to.column)!==1) return false
  if(isSpecial(grid[from.row][from.column])||isSpecial(grid[to.row][to.column])) return true
  const temp=copy(grid); match3SwapPieces(temp,from,to)
  return match3GetMatches(temp,[from,to]).length>0
}

/** Source effects: row, column, 12-neighbour diamond, or most numerous ordinary type. */
export function specialTargets(grid:Match3Grid,type:number,at:Position):Position[] {
  const all=positions(grid)
  if(type===SPECIAL.row) return all.filter(p=>p.row===at.row)
  if(type===SPECIAL.column) return all.filter(p=>p.column===at.column)
  if(type===SPECIAL.blast) return all.filter(p=>{
    const distance=Math.abs(p.row-at.row)+Math.abs(p.column-at.column)
    return distance>0 && distance<=2
  })
  if(type===SPECIAL.colour) {
    const counts:Record<number,number>={}; let selected=0,max=0
    match3ForEach(grid,(_,t)=>{
      if(t<1||t>6) return
      counts[t]=(counts[t]||0)+1
      if(counts[t]>=max){max=counts[t];selected=t}
    })
    return all.filter(p=>grid[p.row][p.column]===selected && selected!==0)
  }
  return []
}

/** Resolve logical effects before animation. No transport, storage or financial result. */
export function act(state:Round, input:unknown):{accepted:boolean;frames:Frame[]} {
  const frames:Frame[]=[]
  if(state.status!=='playing'||!input||typeof input!=='object') return {accepted:false,frames}
  const action=input as Action
  const snapshot=(kind:Frame['kind'],combo:number,popped:Frame['popped']=[],extra:Partial<Frame>={})=>{
    frames.push({kind,combo,popped,grid:copy(state.grid),score:state.score,...extra})
  }
  let popped:Frame['popped']=[]
  const pop=(list:Position[],special=false)=>{
    for(const position of list){
      const type=match3GetPieceType(state.grid,position)
      if(!type) continue
      state.grid[position.row][position.column]=0
      popped.push({position:{...position},type})
      state.score+=special?3:1
      if(isSpecial(type)) pop(specialTargets(state.grid,type,position),true)
    }
  }
  if(action.kind==='swap') {
    if(!legalSwap(state.grid,action.from,action.to)) return {accepted:false,frames}
    match3SwapPieces(state.grid,action.from,action.to)
    snapshot('swap',0,[],{from:action.from,to:action.to})
    // Source triggers the special now at the origin first, then destination.
    const at=[action.from,action.to].find(p=>isSpecial(state.grid[p.row][p.column]))
    if(at) pop([at])
  } else if(action.kind==='tap') {
    if(!valid(action.at)||!isSpecial(state.grid[action.at.row][action.at.column])) return {accepted:false,frames}
    pop([action.at])
  } else return {accepted:false,frames}
  if(popped.length) snapshot('clear',0,popped)
  // Bounded local work avoids an adversarial random cascade blocking the browser.
  for(let combo=1;combo<=64;combo++) {
    popped=[]
    const matches=match3GetMatches(state.grid)
    for(const match of matches) state.score+=match.length+matches.length*combo
    // Retain source special processing order; each handler observes the updated grid.
    for(const type of [SPECIAL.blast,SPECIAL.row,SPECIAL.column,SPECIAL.colour]) {
      const current=match3GetMatches(state.grid)
      if(type===SPECIAL.blast) {
        const seen=new Set<string>(),crosses:Position[]=[]
        for(const match of current) for(const p of match){
          const key=match3PositionToString(p)
          if(seen.has(key)) crosses.push(p); else seen.add(key)
        }
        for(const p of crosses) for(const match of current) if(match3IncludesPosition(match,p)) pop(match)
        for(const p of crosses) state.grid[p.row][p.column]=type
      } else {
        for(const match of current.slice().reverse()) {
          const horizontal=match[0].row===match[1].row
          const creates=(type===SPECIAL.row && match.length===4 && !horizontal)||
            (type===SPECIAL.column && match.length===4 && horizontal)||(type===SPECIAL.colour && match.length>=5)
          if(!creates) continue
          pop(match)
          const middle=match[Math.floor(match.length/2)]
          state.grid[middle.row][middle.column]=type
        }
      }
    }
    for(const match of match3GetMatches(state.grid)) pop(match)
    if(popped.length) snapshot('clear',combo,popped)
    const moves=match3ApplyGravity(state.grid)
    const spawned=match3FillUp(state.grid,state.ordinaryTypes,()=>random(state))
    if(moves.length||spawned.length) snapshot('fall',combo,[],{moves,spawned})
    if(!match3GetMatches(state.grid).length) return {accepted:true,frames}
  }
  // A bounded failure ends this local round; it cannot award a platform result.
  state.status='ended'
  return {accepted:true,frames}
}
