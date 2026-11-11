// Standalone presentation inputs. These never confer admission, score or money authority.
export type CandidateId='patio'|'umbral'
export type GameId='rebulu'|'que-bolas'|'culebreo'
export type ArtworkFixture='natural'|'loading'|'failure'
export type PresentationRoute='catalog'|'review'|'culebreo'|'practice'|'bolas-practice'|'account'|'recovery'|'financial'|'admin'
export type AudioEvent=
  |{type:'select'|'swap-accepted'|'swap-rejected'|'shot'|'placement'|'round-start'|'round-end'}
  |{type:'match';count:number}
  |{type:'cascade';depth:number}
  |{type:'special';kind:string}
  |{type:'phase';phase:number}
  |{type:'fall';count:number}
  |{type:'drop';count:number}
export interface PresentationContext {
  readonly candidate:CandidateId
  readonly game:GameId
  readonly reducedMotion:boolean
  // Optional effects-only sink. Call only for an observed local event, never every frame.
  readonly emitAudio?:(event:AudioEvent)=>void
}
export interface PresentationLifetime {
  // Stop all owned animation, listeners and effects, including pending asynchronous startup.
  dispose():void
}
export function readRoute(hash:string,current:PresentationRoute='catalog'):PresentationRoute {
  if(hash==='#comparar')return 'review'
  if(hash==='#cuenta')return 'account'
  if(hash==='#recuperar')return 'recovery'
  if(hash==='#chapitas-muestra')return 'financial'
  if(hash==='#administracion')return 'admin'
  if(hash==='#practica/rebulu')return 'practice'
  if(hash==='#practica/que-bolas')return 'bolas-practice'
  if(hash==='#juego/culebreo')return 'culebreo'
  if(hash==='#catalogo'||hash==='')return 'catalog'
  return current // In-page anchors preserve the mounted view and native skip-link focus.
}
export function readArtworkFixture(value:string):ArtworkFixture {
  return value==='loading'||value==='failure'?value:'natural'
}
