import {mountRebulu,type PracticeRoot} from '../../../assets/js/rebulu/practice.ts'
import {practiceFixtures,readPracticeFixture} from './fixtures.ts'
import {candidates,readCandidate,candidateAsset,type CandidateAsset} from './candidates.ts'
import {readArtworkFixture,readRoute,type PresentationRoute} from './contracts.ts'
import {mountArtwork} from './artwork.ts'
import {mountSoundControls} from './sound-controls.ts'
import {reviewRound} from './rebulu-events.ts'

const main=document.querySelector<HTMLElement>('#main')!
const selector=document.querySelector<HTMLSelectElement>('#practice-fixture')!
const candidateSelector=document.querySelector<HTMLSelectElement>('#identity-candidate')!
const artSelector=document.querySelector<HTMLSelectElement>('#art-fixture')!
for(const [select,items] of [[selector,practiceFixtures],[candidateSelector,candidates]] as const){
  for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;select.append(option)}
}
let active:PracticeRoot|undefined
let currentRoute:PresentationRoute|undefined
let artworkDisposals:(()=>void)[]=[]
const soundSettings={muted:false,volume:.45}
function updateFixtureHelp(){document.querySelector<HTMLElement>('[data-practice-fixture-help]')!.textContent=readPracticeFixture(selector.value).help}
function dispose(){active?.rebuluCleanup?.();active=undefined;for(const cleanup of artworkDisposals)cleanup();artworkDisposals=[]}
function render(force=false,focus=true,hash=location.hash){
  updateFixtureHelp()
  const route=readRoute(hash,currentRoute)
  if(!force&&route===currentRoute)return
  const previous=currentRoute
  currentRoute=route
  dispose()
  const candidate=readCandidate(candidateSelector.value)
  document.documentElement.dataset.candidate=candidate.id
  document.querySelector<HTMLAnchorElement>('[data-sfx-sample]')!.href=`./exports/spec132/${candidate.id}-rebulu-sfx.wav`
  delete document.documentElement.dataset.gamePresentation
  document.querySelector<HTMLImageElement>('#platform-wordmark')!.src=candidateAsset(candidate.id,'wordmark')
  document.querySelector<HTMLLinkElement>('#platform-icon')!.href=candidateAsset(candidate.id,'favicon')
  for(const image of document.querySelectorAll<HTMLImageElement>('[data-compact-symbol]'))image.src=candidateAsset(candidate.id,'symbol')
  const playing=route==='practice'
  document.querySelector<HTMLElement>('.mark-proof')!.hidden=playing
  const template=document.querySelector<HTMLTemplateElement>(playing?'#practice-template':route==='culebreo'?'#culebreo-template':'#catalog-template')!
  main.replaceChildren(template.content.cloneNode(true))
  selector.disabled=playing;candidateSelector.disabled=false;artSelector.disabled=playing
  for(const [slot,value] of [['candidate-eyebrow',candidate.eyebrow],['candidate-invitation',candidate.invitation],['world=rebulu',candidate.rebuluWorld],['world=bolas',candidate.bolasWorld]]){
    const attribute=slot.startsWith('world=')?`[data-world="${slot.slice(6)}"]`:`[data-${slot}]`
    const element=main.querySelector<HTMLElement>(attribute);if(element)element.textContent=value
  }
  for(const frame of main.querySelectorAll<HTMLElement>('[data-art]')){
    const kind=frame.dataset.art as CandidateAsset
    if(kind==='culebreo')frame.querySelector<HTMLImageElement>('img')!.alt=candidate.culebreoAlt
    if(kind==='rebulu-cover')frame.querySelector<HTMLImageElement>('img')!.alt=candidate.id==='patio'?'Ilustración de Rebulú: dos baldosas se intercambian y abren una cascada sobre una mesa de patio.':'Ilustración de Rebulú: dos piezas de esmalte se intercambian y abren una cascada en una galería de luz.'
    artworkDisposals.push(mountArtwork(frame,candidateAsset(candidate.id,kind),readArtworkFixture(artSelector.value)))
  }
  if(!playing){
    if(focus&&previous){
      const target=route==='culebreo'?'h1':previous==='culebreo'?'a[href="#juego/culebreo"]':'a[href="#practica/rebulu"]'
      main.querySelector<HTMLElement>(target)!.focus()
    }
    return
  }
  const fixture=readPracticeFixture(selector.value)
  const root=main.querySelector<PracticeRoot>('#rebulu-practice')!
  root.dataset.presentation=candidate.id
  root.querySelector<HTMLImageElement>('[data-rebulu-title]')!.src=`./exports/spec132/${candidate.id}-rebulu-title.svg`
  const sound=mountSoundControls(root,candidate.id,'rebulu',soundSettings);artworkDisposals.push(()=>sound.dispose())
  active=root
  root.querySelector<HTMLElement>('h1')!.focus()
  let attempted=false
  void mountRebulu(root,async()=>{
    if(fixture.failFirstStart&&!attempted){attempted=true;throw Error('Local startup fixture')}
    const renderer=await import('./renderer.ts')
    return {createBoardView:(host,callbacks)=>renderer.createCandidateBoard(host,callbacks,sound.context)}
  },{seed:fixture.seed===undefined?undefined:()=>fixture.seed!,createRound:seed=>reviewRound(fixture.id,seed),observe:sound.context.emitAudio,gesture:sound.gesture,reset:sound.reset})
}
candidateSelector.addEventListener('change',()=>render(true,false))
selector.addEventListener('change',updateFixtureHelp)
artSelector.addEventListener('change',()=>render(true,false))
// A fast traversal may change location again before an earlier hashchange runs.
// Process each event's destination in order so the return/back views and focus are not collapsed.
window.addEventListener('hashchange',event=>render(false,true,new URL(event.newURL).hash))
window.addEventListener('pagehide',dispose)
window.addEventListener('pageshow',event=>{if(event.persisted)render(true)})
render()
