import type {Frame, Position} from './engine.ts'

// Explicit, immutable local adoption. Never resolves latest or another checkout.
export const REBULU_RELEASE = '/games/rebulu/0.2.0'
export const REBULU_ASSETS = `${REBULU_RELEASE}/assets/`
export interface BoardView {
  draw(state:{grid:number[][]}):void
  animate(frames:Frame[], before:{grid:number[][]}):Promise<void>
  select(cursor:Position, selected:Position|null):void
  cancel?():void
  setAudioEnabled?(enabled:boolean):void
  destroy():void
}
export type SceneOptions={assetBase:string;signal:AbortSignal}
export type GamesRuntime={
  mountPractice(host:HTMLElement,options:{assetBase:string;onExit:()=>void}):{ready:Promise<void>;dispose():void}
  createBoardView(host:HTMLElement,callbacks:{choose:(at:Position)=>void;tick:()=>void},options:SceneOptions):Promise<BoardView>
}
export const loadGamesRuntime=async():Promise<GamesRuntime>=>import(`${REBULU_RELEASE}/runtime/rebulu.js`)
