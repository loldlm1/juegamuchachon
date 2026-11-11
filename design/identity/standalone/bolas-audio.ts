import type {AudioEvent,CandidateId} from './contracts.ts'
import type {Note} from './audio.ts'
// Original finite glass/wood or enamel/metal synthesis. No recorded or imported audio.
export function bolasCueRecipe(candidate:CandidateId,event:AudioEvent):Note[]{
 const patio=candidate==='patio'
 const tone=(frequency:number,duration:number,gain:number,end=frequency,wave:OscillatorType='sine',delay=0):Note=>({frequency,duration,gain,end,wave,delay})
 const grain=(frequency:number,duration:number,gain:number):Note=>({frequency,duration,gain,end:0,wave:'noise',filter:'lowpass',delay:0})
 switch(event.type){
  case 'shot':return [grain(patio?900:1800,patio?.06:.045,.012),tone(patio?620:830,patio?.11:.085,patio?.048:.043)]
  case 'placement':return [tone(patio?1046:1174,patio?.065:.055,patio?.035:.03),tone(patio?523:2349,.045,.01)]
  case 'match':return [tone(patio?784:988,patio?.12:.095,.04),tone(patio?1174:1480,patio?.10:.075,.025),tone(patio?1568:1976,.06,patio?.015:.01)]
  case 'drop':return [tone(patio?392:440,patio?.15:.13,patio?.04:.035,patio?196:220,'triangle'),grain(patio?600:1100,.035,.005)]
  case 'special':{
   const notes:Note[]=[]
   for(const kind of new Set(event.kind.split('+'))){
    if(kind==='bomb')notes.push(tone(patio?110:147,patio?.12:.10,patio?.065:.055,patio?55:73),grain(patio?600:700,patio?.16:.13,.02))
    if(kind==='super')notes.push(tone(patio?1174:1480,patio?.13:.11,patio?.055:.05,patio?587:740))
    if(kind==='timer')notes.push(tone(patio?1568:1760,.06,.025),tone(patio?2093:2349,.06,patio?.025:.02,patio?2093:2349,'sine',patio?.045:.035))
   }return notes
  }
  case 'round-start':return [tone(patio?523:660,.09,.035),tone(patio?784:988,patio?.12:.10,.025,patio?784:988,'sine',patio?.09:.075)]
  case 'round-end':return [tone(patio?660:784,.09,.03),tone(patio?392:440,patio?.12:.10,.025,patio?392:440,'sine',patio?.09:.075)]
  default:return []
 }
}
