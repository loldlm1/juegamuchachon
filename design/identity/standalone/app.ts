import {mountRebulu,type PracticeRoot} from '../../../assets/js/rebulu/practice.ts'
import {practiceFixtures,readPracticeFixture} from './fixtures.ts'
import {candidates,readCandidate,candidateAsset,type CandidateAsset} from './candidates.ts'
import {readArtworkFixture,readRoute,type PresentationRoute} from './contracts.ts'
import {mountArtwork} from './artwork.ts'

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
function dispose(){active?.rebuluCleanup?.();active=undefined;for(const cleanup of artworkDisposals)cleanup();artworkDisposals=[]}
function render(force=false,focus=true,hash=location.hash){
  const route=readRoute(hash,currentRoute)
  if(!force&&route===currentRoute)return
  const previous=currentRoute
  currentRoute=route
  dispose()
  const candidate=readCandidate(candidateSelector.value)
  // The unchanged native scenes read document-root roles once during creation.
  // Candidate changes are disabled while mounted; selecting later remounts with the chosen roles.
  document.documentElement.dataset.candidate=candidate.id
  if(route==='practice')document.documentElement.dataset.gamePresentation='functional'
  else delete document.documentElement.dataset.gamePresentation
  document.querySelector<HTMLImageElement>('#platform-wordmark')!.src=candidateAsset(candidate.id,route==='practice'?'wordmark-inverse':'wordmark')
  document.querySelector<HTMLLinkElement>('#platform-icon')!.href=candidateAsset(candidate.id,'favicon')
  for(const image of document.querySelectorAll<HTMLImageElement>('[data-compact-symbol]'))image.src=candidateAsset(candidate.id,'symbol')
  const playing=route==='practice'
  document.querySelector<HTMLElement>('.mark-proof')!.hidden=playing
  const template=document.querySelector<HTMLTemplateElement>(playing?'#practice-template':route==='culebreo'?'#culebreo-template':'#catalog-template')!
  main.replaceChildren(template.content.cloneNode(true))
  selector.disabled=playing;candidateSelector.disabled=playing;artSelector.disabled=playing
  for(const [slot,value] of [['candidate-eyebrow',candidate.eyebrow],['candidate-invitation',candidate.invitation],['world=rebulu',candidate.rebuluWorld],['world=bolas',candidate.bolasWorld]]){
    const attribute=slot.startsWith('world=')?`[data-world="${slot.slice(6)}"]`:`[data-${slot}]`
    const element=main.querySelector<HTMLElement>(attribute);if(element)element.textContent=value
  }
  for(const frame of main.querySelectorAll<HTMLElement>('[data-art]')){
    const kind=frame.dataset.art as CandidateAsset
    if(kind==='culebreo')frame.querySelector<HTMLImageElement>('img')!.alt=candidate.culebreoAlt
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
  active=root
  root.querySelector<HTMLElement>('h1')!.focus()
  let attempted=false
  void mountRebulu(root,async()=>{
    if(fixture.failFirstStart&&!attempted){attempted=true;throw Error('Local startup fixture')}
    return import('./renderer.ts')
  },{seed:fixture.seed===undefined?undefined:()=>fixture.seed!})
}
candidateSelector.addEventListener('change',()=>render(true,false))
artSelector.addEventListener('change',()=>render(true,false))
// A fast traversal may change location again before an earlier hashchange runs.
// Process each event's destination in order so the return/back views and focus are not collapsed.
window.addEventListener('hashchange',event=>render(false,true,new URL(event.newURL).hash))
window.addEventListener('pagehide',dispose)
window.addEventListener('pageshow',event=>{if(event.persisted)render(true)})
render()
