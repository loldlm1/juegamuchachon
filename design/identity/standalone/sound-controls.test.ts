import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountSoundControls,feedbackLabel} from './sound-controls.ts'
class Element extends EventTarget {textContent='';value='45';attributes:Record<string,string>={};setAttribute(k:string,v:string){this.attributes[k]=v}}
test('silent feedback preserves actual outcomes and shared controls detach on navigation',()=>{
  const previous={document:globalThis.document,matchMedia:globalThis.matchMedia,AudioContext:globalThis.AudioContext}
  const document=Object.assign(new EventTarget(),{hidden:false}),mute=new Element(),volume=new Element(),feedback=new Element()
  Object.assign(globalThis,{document,matchMedia:()=>({matches:true}),AudioContext:class{state='running';close(){return Promise.resolve()}suspend(){return Promise.resolve()}}})
  const root={querySelector:(selector:string)=>selector==='[data-sound-mute]'?mute:selector==='[data-sound-volume]'?volume:feedback}
  try{
    const sound=mountSoundControls(root as any,'patio','que-bolas')
    assert.equal(sound.context.game,'que-bolas');assert.equal(sound.context.reducedMotion,true)
    sound.context.emitAudio!({type:'round-start'});sound.context.emitAudio!({type:'select'})
    mute.dispatchEvent(new Event('click'));assert.equal(mute.attributes['aria-pressed'],'true')
    sound.context.emitAudio!({type:'swap-accepted'});sound.context.emitAudio!({type:'match',count:7});sound.context.emitAudio!({type:'cascade',depth:2})
    assert.match(feedback.textContent,/Retiradas 7 piezas · Cascada ×2/)
    sound.context.emitAudio!({type:'special',kind:'row'});sound.context.emitAudio!({type:'fall',count:8})
    assert.match(feedback.textContent,/Limpiafila/)
    volume.value='0';volume.dispatchEvent(new Event('input'));document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
    sound.reset();sound.gesture();sound.dispose();sound.dispose()
    const old=feedback.textContent;sound.context.emitAudio!({type:'round-end'});mute.dispatchEvent(new Event('click'))
    assert.equal(feedback.textContent,old);assert.equal(mute.attributes['aria-pressed'],'true')
    assert.equal(feedbackLabel({type:'special',kind:'unknown'}),'Poder activado')
    assert.equal(feedbackLabel({type:'phase',phase:3}),'Etapa 3 de 3')
  }finally{Object.assign(globalThis,previous)}
})
