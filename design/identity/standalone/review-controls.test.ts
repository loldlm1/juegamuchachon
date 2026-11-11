import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readReviewContext,mountReviewAudio} from './review-controls.ts'

test('history contexts accept only authored candidates routes and local fixtures',()=>{
  assert.equal(readReviewContext(null),undefined)
  assert.equal(readReviewContext({candidate:'../../private',route:'practice',fixture:'natural'}),undefined)
  assert.equal(readReviewContext({candidate:'patio',route:'https://private.invalid',fixture:'natural'}),undefined)
  assert.deepEqual(readReviewContext({candidate:'umbral',route:'practice',fixture:'specials'}),{candidate:'umbral',route:'practice',fixture:'specials'})
  assert.deepEqual(readReviewContext({candidate:'patio',route:'bolas-practice',fixture:'timer'}),{candidate:'patio',route:'bolas-practice',fixture:'timer'})
  assert.equal(readReviewContext({candidate:'patio',route:'practice',fixture:'timer'}),undefined)
  assert.deepEqual(readReviewContext({candidate:'patio',route:'account'}),{candidate:'patio',route:'account'})
  assert.deepEqual(readReviewContext({candidate:'umbral',route:'review',hash:'#rebulu'}),{candidate:'umbral',route:'review',hash:'#rebulu'})
  assert.equal(readReviewContext({candidate:'umbral',route:'practice',fixture:'natural',hash:'#cuenta'}),undefined)
})
class Control extends EventTarget {textContent='';value='45';attrs:Record<string,string>={};setAttribute(k:string,v:string){this.attrs[k]=v}}
class Media extends EventTarget {paused=true;muted=false;volume=1;currentTime=0;pause(){this.paused=true}play(){this.paused=false;this.dispatchEvent(new Event('play'));return Promise.resolve()}}
test('review clips start only by gesture, pause each other, mute/volume work and disposal cancels stale play',async()=>{
  const document=Object.assign(new EventTarget(),{hidden:false}),old=globalThis.document
  Object.assign(globalThis,{document})
  const media=[new Media(),new Media()],controls=media.map(audio=>{const play=new Control(),mute=new Control(),volume=new Control();return {audio,play,mute,volume,root:{querySelector:(s:string)=>s==='audio'?audio:s==='[data-clip-play]'?play:s==='[data-clip-mute]'?mute:volume}}})
  try{
    const mounted=mountReviewAudio({querySelectorAll:()=>controls.map(c=>c.root)} as any)
    assert.ok(media.every(m=>m.paused));controls[0].play.dispatchEvent(new Event('click'));await Promise.resolve();assert.equal(media[0].paused,false)
    controls[1].play.dispatchEvent(new Event('click'));await Promise.resolve();assert.equal(media[0].paused,true);assert.equal(media[1].paused,false)
    controls[1].play.dispatchEvent(new Event('click'));assert.equal(media[1].paused,true)
    controls[0].mute.dispatchEvent(new Event('click'));assert.equal(media[0].muted,true);assert.equal(controls[0].mute.attrs['aria-pressed'],'true')
    controls[0].volume.value='20';controls[0].volume.dispatchEvent(new Event('input'));assert.equal(media[0].volume,.2)
    controls[0].play.dispatchEvent(new Event('click'));document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));assert.equal(media[0].paused,true)
    mounted.dispose();mounted.dispose();controls[0].play.dispatchEvent(new Event('click'));media[1].dispatchEvent(new Event('play'));assert.ok(media.every(m=>m.paused));assert.ok(media.every(m=>m.currentTime===0))
  }finally{Object.assign(globalThis,{document:old})}
})
test('a delayed media start after disposal is stopped and a rejected start offers an honest retry',async()=>{
  const document=Object.assign(new EventTarget(),{hidden:false}),old=globalThis.document
  Object.assign(globalThis,{document})
  try{
    for(const reject of [false,true]){
      const audio=new Media(),play=new Control(),mute=new Control(),volume=new Control()
      let finish!:()=>void
      audio.play=()=>new Promise<void>((resolve,rejected)=>{finish=()=>{if(reject)rejected(Error('Unavailable local audio'));else{audio.paused=false;resolve()}}})
      const sample={querySelector:(s:string)=>s==='audio'?audio:s==='[data-clip-play]'?play:s==='[data-clip-mute]'?mute:volume}
      const mounted=mountReviewAudio({querySelectorAll:()=>[sample]} as any)
      play.dispatchEvent(new Event('click'));if(!reject)mounted.dispose();finish();await new Promise(resolve=>setImmediate(resolve))
      if(reject)assert.equal(play.textContent,'Reintentar escucha');else assert.equal(audio.paused,true)
      mounted.dispose()
    }
  }finally{Object.assign(globalThis,{document:old})}
})
