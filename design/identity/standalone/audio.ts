import type {AudioEvent,CandidateId,GameId} from './contracts.ts'
import {bolasCueRecipe} from './bolas-audio.ts'
export type Note={frequency:number;duration:number;gain:number;delay:number;wave:OscillatorType|'noise';end:number;filter?:BiquadFilterType}
// Original deterministic ceramic/enamel recipes. Separate noise seed never touches game RNG.
export function cueRecipe(candidate:CandidateId,event:AudioEvent,game:GameId='rebulu'):Note[]{
  if(game==='que-bolas')return bolasCueRecipe(candidate,event)
  const patio=candidate==='patio',wave:OscillatorType=patio?'triangle':'sine'
  const tone=(frequency:number,duration:number,gain=.1,end=frequency):Note=>({frequency,end,duration,gain,delay:0,wave})
  const grain=(duration:number,gain=.012):Note=>({frequency:patio?2000:3000,end:0,duration,gain,delay:0,wave:'noise',filter:patio?'lowpass':'bandpass'})
  const body=(frequency:number,partial:number,duration:number)=>[tone(frequency,duration),tone(partial,duration*.7,.025),grain(.012)]
  switch(event.type){
    case 'select':return body(patio?520:880,patio?1110:1910,patio?.06:.05)
    case 'swap-accepted':return [tone(patio?250:620,patio?.07:.06,.075,patio?210:540),grain(.02,.009)]
    case 'swap-rejected':return [tone(patio?150:260,patio?.085:.075,.065,patio?110:200),grain(.009,.006)]
    case 'match':return body(patio?740:1040,patio?1130:1610,patio?.12:.13)
    case 'cascade':{const factor=Math.min(1.25,1+Math.max(0,event.depth-1)*.07);return body((patio?740:1040)*factor,(patio?1130:1610)*factor,patio?.14:.15)}
    case 'special':
      if(event.kind.includes('blast'))return [tone(patio?220:300,.12,.09),patio?grain(.06,.018):tone(1280,.08,.025)]
      if(event.kind.includes('row'))return [grain(.09,.025),tone(patio?390:1440,.09,.045)]
      return [] // Unfinished power materials have no invented bespoke cue.
    case 'shot':return [tone(patio?250:620,.07,.075,patio?210:540),grain(.018)]
    case 'round-start':return body(patio?390:660,patio?810:1370,patio?.08:.07)
    case 'round-end':return body(patio?330:440,patio?710:970,patio?.16:.18)
    case 'fall':case 'phase':case 'placement':case 'drop':return [] // Confirmed visual labels remain; no tick/drop sound spam.
  }
}
export function noiseSamples(length:number):Float32Array<ArrayBuffer>{
  const data=new Float32Array(length);let seed=0x4a4d132
  for(let i=0;i<length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=(seed/4294967296)*2-1}return data
}
export function startNote(context:BaseAudioContext,note:Note,volume:number,ended:()=>void){
  const source=note.wave==='noise'?context.createBufferSource():context.createOscillator(),gain=context.createGain(),filter=note.wave==='noise'?context.createBiquadFilter():undefined,start=context.currentTime+note.delay
  if(note.wave==='noise'){
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*note.duration),context.sampleRate);buffer.copyToChannel(noiseSamples(buffer.length),0);(source as AudioBufferSourceNode).buffer=buffer
    filter!.type=note.filter!;filter!.frequency.setValueAtTime(note.frequency,start);filter!.Q.setValueAtTime(.65,start)
  }else{const osc=source as OscillatorNode;osc.type=note.wave;osc.frequency.setValueAtTime(note.frequency,start);osc.frequency.exponentialRampToValueAtTime(note.end,start+note.duration)}
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(Math.max(.0001,note.gain*volume),start+.004)
  gain.gain.exponentialRampToValueAtTime(.0001,start+note.duration)
  if(filter){source.connect(filter);filter.connect(gain)}else source.connect(gain)
  gain.connect(context.destination);source.onended=ended;source.start(start);source.stop(start+note.duration+.005)
  return {source,finish(){source.disconnect();filter?.disconnect();gain.disconnect()}}
}
export function createEffects(candidate:CandidateId,createContext:()=>AudioContext=()=>new AudioContext(),game:GameId='rebulu'){
  let context:AudioContext|undefined,disposed=false,hidden=false,muted=false,volume=.45
  const voices=new Set<{source:AudioScheduledSourceNode;finish:()=>void}>()
  const stopVoice=(voice:{source:AudioScheduledSourceNode;finish:()=>void})=>{try{voice.source.stop()}catch{}voice.finish()}
  const stop=()=>{for(const voice of [...voices])stopVoice(voice)}
  function unlock(){if(disposed||hidden)return;try{context??=createContext();if(context.state==='suspended')void context.resume().catch(()=>{})}catch{}}
  function emit(event:AudioEvent){
    if(disposed||hidden||muted||volume===0||!context||context.state!=='running')return
    try{for(const note of cueRecipe(candidate,event,game)){
      if(voices.size>=6)continue // Drop excess accents; never cut a sounding voice to steal it.
      let finished=false
      const owned=startNote(context,note,volume,()=>voice.finish()),voice={source:owned.source,finish:()=>{if(finished)return;finished=true;voices.delete(voice);owned.finish()}}
      voices.add(voice)
    }}catch{stop()}
  }
  return {unlock,emit,stop,
    setMuted(value:boolean){muted=value;if(value)stop()},
    setVolume(value:number){if(Number.isFinite(value)){volume=Math.max(0,Math.min(1,value));if(volume===0)stop()}},
    setHidden(value:boolean){hidden=value;if(value){stop();try{void context?.suspend().catch(()=>{})}catch{}}},
    dispose(){if(disposed)return;disposed=true;stop();try{void context?.close().catch(()=>{})}catch{}}
  }
}
