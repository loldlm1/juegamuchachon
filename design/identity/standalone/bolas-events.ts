import type {AudioEvent} from './contracts.ts'
import type {ShotStage} from '../../../assets/js/bolas/scene.ts'
import type {ShotAction} from '../../../assets/js/bolas/engine.ts'
export function shotEvents(stage:ShotStage,action:ShotAction):AudioEvent[]{
 if(stage==='contact')return [{type:'placement'}]
 if(stage==='drop')return action.detached.length?[{type:'drop',count:action.detached.length}]:[]
 const events:AudioEvent[]=[]
 // Merely removed/destroyed/detached special keys are never activation evidence.
 if(action.powers.length)events.push({type:'special',kind:[...new Set(action.powers)].join('+')})
 const count=action.matched.length+action.destroyed.length
 if(count)events.push({type:'match',count}) // Actual cleared body, including powers; no ordinary-group assertion.
 return events
}
