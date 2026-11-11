import {createEffects} from './audio.ts'
import type {AudioEvent,CandidateId,GameId,PresentationContext} from './contracts.ts'
const labels:Record<string,string>={select:'Pieza elegida', 'swap-accepted':'Intercambio válido','swap-rejected':'Intercambio devuelto','round-start':'Nueva práctica','round-end':'Práctica terminada'}
export function feedbackLabel(event:AudioEvent):string|undefined{
  if(event.type==='match')return `Retiradas ${event.count} piezas`
  if(event.type==='cascade')return `Cascada ×${event.depth}`
  if(event.type==='special')return event.kind.split('+').map(kind=>({blast:'Explosión',row:'Limpiafila',column:'Limpiacolumna',colour:'Limpiacolor'} as Record<string,string>)[kind]??'Poder activado').join(' + ')
  if(event.type==='phase')return `Etapa ${event.phase} de 3`
  return labels[event.type]
}
export type SoundSettings={muted:boolean;volume:number}
export function mountSoundControls(root:HTMLElement,candidate:CandidateId,game:GameId='rebulu',settings:SoundSettings={muted:false,volume:.45}){
  const effects=createEffects(candidate),mute=root.querySelector<HTMLButtonElement>('[data-sound-mute]')!,volume=root.querySelector<HTMLInputElement>('[data-sound-volume]')!
  const feedback=root.querySelector<HTMLElement>('[data-game-feedback]')!
  let muted=settings.muted,disposed=false,summary:string[]=[]
  const showMute=()=>{mute.textContent=muted?'Activar sonido':'Silenciar sonido';mute.setAttribute('aria-pressed',String(muted))}
  effects.setMuted(muted);effects.setVolume(settings.volume);volume.value=String(settings.volume*100);showMute()
  const toggle=()=>{muted=!muted;settings.muted=muted;effects.setMuted(muted);effects.unlock();showMute()}
  const adjust=()=>{settings.volume=Number(volume.value)/100;effects.setVolume(settings.volume);effects.unlock()}
  const hidden=()=>effects.setHidden(document.hidden)
  mute.addEventListener('click',toggle);volume.addEventListener('input',adjust);document.addEventListener('visibilitychange',hidden)
  hidden()
  const context:PresentationContext={candidate,game,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,emitAudio(event){
    if(disposed)return
    effects.emit(event)
    if(event.type==='round-start'||event.type==='swap-accepted'||event.type==='swap-rejected')summary=[]
    const label=feedbackLabel(event)
    if(label){if(!summary.includes(label))summary.push(label);summary=summary.slice(-6);feedback.textContent=summary.join(' · ')}
  }}
  return {context,gesture:effects.unlock,reset:effects.stop,dispose(){if(disposed)return;disposed=true;mute.removeEventListener('click',toggle);volume.removeEventListener('input',adjust);document.removeEventListener('visibilitychange',hidden);effects.dispose()}}
}
