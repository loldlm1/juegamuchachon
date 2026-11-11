import {advance,newRound,SPECIAL,type Frame} from '../../../assets/js/rebulu/engine.ts'
import type {AudioEvent} from './contracts.ts'
export function frameEvents(frame:Frame):AudioEvent[]{
  const events:AudioEvent[]=[]
  if(frame.kind==='clear'&&frame.popped.length){
    const kinds=new Set(frame.popped.filter(pop=>pop.type>=7).map(pop=>pop.type))
    if(kinds.size)events.push({type:'special',kind:[...kinds].map(kind=>({7:'blast',8:'row',9:'column',10:'colour'} as Record<number,string>)[kind]).join('+')})
    // count means actual removed cells, including any power victims; not inferred match groups.
    // Combo0 is a confirmed power clear, not proof of an ordinary match group.
    if(frame.combo<=1)events.push({type:'match',count:frame.popped.length})
    if(frame.combo>1)events.push({type:'cascade',depth:frame.combo})
  }
  if(frame.kind==='fall'){
    const count=(frame.moves?.length??0)+(frame.spawned?.length??0)
    if(count)events.push({type:'fall',count})
  }
  return events
}
export function reviewRound(id:string,seed:number){
  const round=newRound(seed)
  if(id==='specials'){
    // Existing engine-test recipe: a settled Latin board with two adjacent real powers.
    round.grid=Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>(r+c)%4+1))
    round.grid[4][3]=SPECIAL.blast;round.grid[4][4]=SPECIAL.row
  }else if(id==='ending')advance(round,179000)
  return round
}
