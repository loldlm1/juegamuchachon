import type {ShotAction,Ball,BubbleKey} from './engine.ts'

// Exact local adoption; no runtime download or sibling-checkout resolution.
export const BOLAS_RELEASE='/games/que-bolas/0.2.0'
export const BOLAS_ASSETS=`${BOLAS_RELEASE}/assets/`
export type BoardSnapshot={balls:Pick<Ball,'id'|'x'|'y'|'key'>[];queue:readonly BubbleKey[];pendingShot?:unknown}
export interface BoardView {
 draw(state:BoardSnapshot):void
 aim(angle:number):void
 animate(action:ShotAction,before:BoardSnapshot):Promise<void>
 cancel?():void
 setAudioEnabled?(enabled:boolean):void
 destroy():void
}
export type SceneOptions={assetBase:string;signal:AbortSignal}
export type GamesRuntime={
 mountPractice(host:HTMLElement,options:{assetBase:string;onExit:()=>void}):{ready:Promise<void>;dispose():void}
 createBoardView(host:HTMLElement,callbacks:{aim:(angle:number)=>void;fire:()=>void;tick:()=>void},options:SceneOptions):Promise<BoardView>
}
export const loadGamesRuntime=async():Promise<GamesRuntime>=>import(`${BOLAS_RELEASE}/runtime/bolas.js`)
