import {mountRebulu,type PracticeRoot} from '../../../assets/js/rebulu/practice.ts'
import {practiceFixtures,readPracticeFixture} from './fixtures.ts'
import {candidates,readCandidate,candidateAsset,type CandidateAsset} from './candidates.ts'
import {readArtworkFixture,readRoute,type PresentationRoute} from './contracts.ts'
import {mountUtility,type UtilityRoute} from './utility.ts'
import {readFinancialFixture,type FinancialFixture} from './utility-fixtures.ts'
import {mountArtwork} from './artwork.ts'

const main=document.querySelector<HTMLElement>('#main')!
const selector=document.querySelector<HTMLSelectElement>('#practice-fixture')!
const candidateSelector=document.querySelector<HTMLSelectElement>('#identity-candidate')!
const artSelector=document.querySelector<HTMLSelectElement>('#art-fixture')!
for(const [select,items] of [[selector,practiceFixtures],[candidateSelector,candidates]] as const){
  for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;select.append(option)}
}
const accessSelector=document.querySelector<HTMLSelectElement>('#access-fixture')!
const financialSelector=document.querySelector<HTMLSelectElement>('#financial-fixture')!
const stressSelector=document.querySelector<HTMLInputElement>('#utility-stress')!
const utilityMemory={identifier:''}
let knownFinancial:FinancialFixture='confirmed'
let utility:{dispose():void}|undefined
let active:PracticeRoot|undefined
let currentRoute:PresentationRoute|undefined
let artworkDisposals:(()=>void)[]=[]
function dispose(){utility?.dispose();utility=undefined;active?.rebuluCleanup?.();active=undefined;for(const cleanup of artworkDisposals)cleanup();artworkDisposals=[]}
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
  const utilityRoute=['account','recovery','financial','admin'].includes(route)
  const header=document.querySelector<HTMLElement>('.preview-header')!
  header.classList.toggle('utility-header',utilityRoute)
  if(utilityRoute)document.querySelector<HTMLImageElement>('#platform-wordmark')!.src=candidateAsset(candidate.id,'symbol')
  header.querySelector('p')!.textContent=utilityRoute?(route==='admin'?'Administración de muestra':'Mi cuenta · muestra local'):'Arcade para gente grande'
  const playing=route==='practice'
  document.querySelector<HTMLElement>('.mark-proof')!.hidden=playing
  for(const control of [selector,candidateSelector,artSelector,accessSelector,financialSelector,stressSelector])control.disabled=playing
  if(utilityRoute){
    utility=mountUtility(main,route as UtilityRoute,{memory:utilityMemory,access:accessSelector.value==='submitting'?'submitting':'ready',financial:readFinancialFixture(financialSelector.value),stress:stressSelector.checked,recoverFinancial(){financialSelector.value=knownFinancial;render(true,true)}})
    if(focus&&previous)main.querySelector<HTMLElement>('h1')!.focus()
    return
  }
  const template=document.querySelector<HTMLTemplateElement>(playing?'#practice-template':route==='culebreo'?'#culebreo-template':'#catalog-template')!
  main.replaceChildren(template.content.cloneNode(true))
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
      const target=route==='culebreo'?'h1':previous==='culebreo'?'a[href="#juego/culebreo"]':['account','recovery','financial','admin'].includes(previous)?'a[href="#cuenta"]':'a[href="#practica/rebulu"]'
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
accessSelector.addEventListener('change',()=>render(true,false))
financialSelector.addEventListener('change',()=>{if(financialSelector.value!=='unknown')knownFinancial=readFinancialFixture(financialSelector.value);render(true,false)})
stressSelector.addEventListener('change',()=>render(true,false))
candidateSelector.addEventListener('change',()=>render(true,false))
artSelector.addEventListener('change',()=>render(true,false))
// A fast traversal may change location again before an earlier hashchange runs.
// Process each event's destination in order so the return/back views and focus are not collapsed.
window.addEventListener('hashchange',event=>render(false,true,new URL(event.newURL).hash))
window.addEventListener('pagehide',dispose)
window.addEventListener('pageshow',event=>{if(event.persisted)render(true)})
render()
