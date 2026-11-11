import {practiceFixtures} from './fixtures.ts'
import {bolasFixtures} from './bolas-fixtures.ts'
import {candidates} from './candidates.ts'
import type {CandidateId,PresentationRoute} from './contracts.ts'

export type ReviewContext={candidate:CandidateId;route:PresentationRoute;fixture?:string;hash?:string}
export const routeHashes:Record<PresentationRoute,string>={catalog:'#catalogo',review:'#comparar',culebreo:'#juego/culebreo',practice:'#practica/rebulu','bolas-practice':'#practica/que-bolas',account:'#cuenta',recovery:'#recuperar',financial:'#chapitas-muestra',admin:'#administracion'}
export function readReviewContext(value:unknown):ReviewContext|undefined{
  if(!value||typeof value!=='object')return
  const {candidate,route,fixture,hash}=value as Record<string,unknown>
  if(!candidates.some(c=>c.id===candidate)||typeof route!=='string'||!Object.hasOwn(routeHashes,route))return
  if(hash!==undefined&&hash!==routeHashes[route as PresentationRoute]&&hash!=='#main'&&!(route==='review'&&['#resumen','#web','#rebulu','#bolas','#respuesta'].includes(hash as string))&&!(route==='catalog'&&hash===''))return
  const anchor=typeof hash==='string'?{hash}:{}
  if(route==='practice'||route==='bolas-practice'){
    const fixtures=route==='practice'?practiceFixtures:bolasFixtures
    if(!fixtures.some(f=>f.id===fixture))return
    return {candidate:candidate as CandidateId,route,fixture:fixture as string,...anchor}
  }
  return {candidate:candidate as CandidateId,route:route as PresentationRoute,...anchor}
}

// Review-only WAV playback. Runtime game effects retain their existing independent owner.
export function mountReviewAudio(root:HTMLElement){
  let disposed=false
  const cleanups:(()=>void)[]=[],clips:HTMLAudioElement[]=[]
  const stop=()=>{for(const audio of clips){audio.pause();audio.currentTime=0}}
  for(const sample of root.querySelectorAll<HTMLElement>('[data-review-clip]')){
    const audio=sample.querySelector<HTMLAudioElement>('audio')!,play=sample.querySelector<HTMLButtonElement>('[data-clip-play]')!,mute=sample.querySelector<HTMLButtonElement>('[data-clip-mute]')!,volume=sample.querySelector<HTMLInputElement>('[data-clip-volume]')!
    clips.push(audio);audio.volume=.45
    const show=()=>{play.textContent=audio.paused?'Escuchar muestra':'Pausar muestra'}
    const started=()=>{if(disposed){audio.pause();return}for(const other of clips)if(other!==audio)other.pause();show()}
    const toggle=()=>{if(disposed)return;if(!audio.paused){audio.pause();show();return}void audio.play().then(()=>{if(disposed){audio.pause();audio.currentTime=0}}).catch(()=>{if(!disposed)play.textContent='Reintentar escucha'})}
    const toggleMute=()=>{audio.muted=!audio.muted;mute.textContent=audio.muted?'Activar muestra':'Silenciar muestra';mute.setAttribute('aria-pressed',String(audio.muted))}
    const adjust=()=>{audio.volume=Math.max(0,Math.min(1,Number(volume.value)/100))}
    for(const [element,event,handler] of [[play,'click',toggle],[mute,'click',toggleMute],[volume,'input',adjust],[audio,'play',started],[audio,'pause',show],[audio,'ended',show]] as const){element.addEventListener(event,handler);cleanups.push(()=>element.removeEventListener(event,handler))}
  }
  const hidden=()=>{if(document.hidden)stop()};document.addEventListener('visibilitychange',hidden)
  return {dispose(){if(disposed)return;disposed=true;stop();for(const cleanup of cleanups)cleanup();document.removeEventListener('visibilitychange',hidden)}}
}
