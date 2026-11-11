// Keep the strict-CSP-compatible Pixi implementation inside the lazy renderer boundary.
import 'pixi.js/unsafe-eval'
import {createBoardView as createNativeView} from '../../../assets/js/bolas/scene.ts'
import type {ShotStage} from '../../../assets/js/bolas/scene.ts'
import type {ShotAction} from '../../../assets/js/bolas/engine.ts'
import type {PresentationContext} from './contracts.ts'
import {bolasPresentation} from './bolas-art.ts'
import {shotEvents} from './bolas-events.ts'
export function candidateBolasView(context:PresentationContext,stage?:(stage:ShotStage,action:ShotAction)=>void){
 return {createBoardView:(host:HTMLElement,callbacks:Parameters<typeof createNativeView>[1])=>createNativeView(host,callbacks,bolasPresentation(host,context,(at,action)=>{for(const event of shotEvents(at,action))context.emitAudio?.(event);stage?.(at,action)}))}
}
