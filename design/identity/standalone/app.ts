import {mountRebulu,type PracticeRoot} from '../../../assets/js/rebulu/practice.ts'
import {practiceFixtures,readPracticeFixture} from './fixtures.ts'
import {candidates,readCandidate,candidateAsset,type CandidateAsset} from './candidates.ts'
import {readArtworkFixture,readRoute,type PresentationRoute} from './contracts.ts'
import {mountUtility,type UtilityRoute} from './utility.ts'
import {readFinancialFixture,type FinancialFixture} from './utility-fixtures.ts'
import {mountArtwork} from './artwork.ts'
import {mountSoundControls} from './sound-controls.ts'
import {reviewRound} from './rebulu-events.ts'
import {mountBolas,type BolasRoot} from '../../../assets/js/bolas/practice.ts'
import {bolasFixtures,readBolasFixture,reviewBolasState} from './bolas-fixtures.ts'
import {bolasPage,bolasNames,updateBolasQueue,updateBolasDirection} from './bolas-page.ts'

const main=document.querySelector<HTMLElement>('#main')!
const selector=document.querySelector<HTMLSelectElement>('#practice-fixture')!
const candidateSelector=document.querySelector<HTMLSelectElement>('#identity-candidate')!
const artSelector=document.querySelector<HTMLSelectElement>('#art-fixture')!
const bolasSelector=document.querySelector<HTMLSelectElement>('#bolas-fixture')!
for(const [select,items] of [[selector,practiceFixtures],[candidateSelector,candidates],[bolasSelector,bolasFixtures]] as const){
  for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;select.append(option)}
}
const accessSelector=document.querySelector<HTMLSelectElement>('#access-fixture')!
const financialSelector=document.querySelector<HTMLSelectElement>('#financial-fixture')!
const stressSelector=document.querySelector<HTMLInputElement>('#utility-stress')!
const utilityMemory={identifier:''}
let knownFinancial:FinancialFixture='confirmed'
let utility:{dispose():void}|undefined
let active:(PracticeRoot&BolasRoot)|undefined
let currentRoute:PresentationRoute|undefined
let artworkDisposals:(()=>void)[]=[]
const soundSettings={muted:false,volume:.45}
function updateFixtureHelp(){document.querySelector<HTMLElement>('[data-practice-fixture-help]')!.textContent=readPracticeFixture(selector.value).help;document.querySelector<HTMLElement>('[data-bolas-fixture-help]')!.textContent=readBolasFixture(bolasSelector.value).help}
function dispose(){utility?.dispose();utility=undefined;active?.rebuluCleanup?.();active?.bolasCleanup?.();active=undefined;for(const cleanup of artworkDisposals)cleanup();artworkDisposals=[]}
function render(force=false,focus=true,hash=location.hash){
  updateFixtureHelp()
  const route=readRoute(hash,currentRoute)
  if(!force&&route===currentRoute)return
  const previous=currentRoute
  currentRoute=route
  dispose()
  const candidate=readCandidate(candidateSelector.value)
  document.documentElement.dataset.candidate=candidate.id
  document.querySelector<HTMLAnchorElement>('[data-sfx-sample]')!.href=`./exports/spec132/${candidate.id}-${route==='bolas-practice'?'bolas':'rebulu'}-sfx.wav`
  document.querySelector<HTMLElement>('[data-game-resource-note]')!.textContent=route==='bolas-practice'?'Seis identidades propias: cuatro bolas ordinarias, bomba y congelación. Super conserva el dibujo funcional.':'Muestra de piezas propias: rombo, hexágono, cuadrado, círculo, explosión y fila. Las otras cuatro conservan el dibujo funcional.'
  document.querySelector<HTMLElement>('[data-sfx-description]')!.textContent=route==='bolas-practice'?'Inicio, disparo aceptado, contacto, retirada, grupo suelto, bomba, limpiafila, congelación y final; 8 segundos. Sin música. Escucha subjetiva pendiente.':'Inicio, selección, intercambio válido, rechazo, combinación, cascadas ×2/×3, explosión, fila y final; 7 segundos. Sin música.'
  if(route==='bolas-practice')document.documentElement.dataset.activeGame='que-bolas';else delete document.documentElement.dataset.activeGame
  delete document.documentElement.dataset.gamePresentation
  document.querySelector<HTMLImageElement>('#platform-wordmark')!.src=candidateAsset(candidate.id,'wordmark')
  document.querySelector<HTMLLinkElement>('#platform-icon')!.href=candidateAsset(candidate.id,'favicon')
  for(const image of document.querySelectorAll<HTMLImageElement>('[data-compact-symbol]'))image.src=candidateAsset(candidate.id,'symbol')
  const utilityRoute=['account','recovery','financial','admin'].includes(route)
  const header=document.querySelector<HTMLElement>('.preview-header')!
  header.classList.toggle('utility-header',utilityRoute)
  if(utilityRoute)document.querySelector<HTMLImageElement>('#platform-wordmark')!.src=candidateAsset(candidate.id,'symbol')
  header.querySelector('p')!.textContent=utilityRoute?(route==='admin'?'Administración de muestra':'Mi cuenta · muestra local'):'Arcade para gente grande'
  const playing=route==='practice'||route==='bolas-practice'
  document.querySelector<HTMLElement>('.mark-proof')!.hidden=playing
  for(const control of [selector,bolasSelector,artSelector,accessSelector,financialSelector,stressSelector])control.disabled=playing
  candidateSelector.disabled=false
  if(utilityRoute){
    utility=mountUtility(main,route as UtilityRoute,{memory:utilityMemory,access:accessSelector.value==='submitting'?'submitting':'ready',financial:readFinancialFixture(financialSelector.value),stress:stressSelector.checked,recoverFinancial(){financialSelector.value=knownFinancial;render(true,true)}})
    if(focus&&previous)main.querySelector<HTMLElement>('h1')!.focus()
    return
  }
  if(route==='bolas-practice')main.innerHTML=bolasPage
  else{const template=document.querySelector<HTMLTemplateElement>(playing?'#practice-template':route==='culebreo'?'#culebreo-template':'#catalog-template')!;main.replaceChildren(template.content.cloneNode(true))}
  for(const [slot,value] of [['candidate-eyebrow',candidate.eyebrow],['candidate-invitation',candidate.invitation],['world=rebulu',candidate.rebuluWorld],['world=bolas',candidate.bolasWorld]]){
    const attribute=slot.startsWith('world=')?`[data-world="${slot.slice(6)}"]`:`[data-${slot}]`
    const element=main.querySelector<HTMLElement>(attribute);if(element)element.textContent=value
  }
  for(const frame of main.querySelectorAll<HTMLElement>('[data-art]')){
    const kind=frame.dataset.art as CandidateAsset
    if(kind==='culebreo')frame.querySelector<HTMLImageElement>('img')!.alt=candidate.culebreoAlt
    if(kind==='rebulu-cover')frame.querySelector<HTMLImageElement>('img')!.alt=candidate.id==='patio'?'Ilustración de Rebulú: dos baldosas se intercambian y abren una cascada sobre una mesa de patio.':'Ilustración de Rebulú: dos piezas de esmalte se intercambian y abren una cascada en una galería de luz.'
    if(kind==='bolas-cover')frame.querySelector<HTMLImageElement>('img')!.alt=candidate.id==='patio'?'Ilustración de ¡Qué Bolas!: un disparo une bolas de vidrio y suelta un grupo en un patio costero.':'Ilustración de ¡Qué Bolas!: un disparo une bolas de esmalte y suelta un grupo bajo un pabellón abierto.'
    artworkDisposals.push(mountArtwork(frame,candidateAsset(candidate.id,kind),readArtworkFixture(artSelector.value)))
  }
  if(!playing){
    if(focus&&previous){
      const target=route==='culebreo'?'h1':previous==='culebreo'?'a[href="#juego/culebreo"]':['account','recovery','financial','admin'].includes(previous)?'a[href="#cuenta"]':previous==='bolas-practice'?'a[href="#practica/que-bolas"]':'a[href="#practica/rebulu"]'
      main.querySelector<HTMLElement>(target)!.focus()
    }
    return
  }
  if(route==='bolas-practice'){
    const root=main.querySelector<BolasRoot>('#bolas-practice')!,fixture=readBolasFixture(bolasSelector.value)
    root.dataset.presentation=candidate.id
    root.querySelector<HTMLImageElement>('[data-bolas-title]')!.src=`./exports/spec132/${candidate.id}-bolas-title.svg`
    root.querySelector<HTMLImageElement>('[data-bolas-symbol]')!.src=candidateAsset(candidate.id,'symbol')
    root.querySelector<HTMLImageElement>('[data-bolas-frame]')!.src=`./exports/spec132/${candidate.id}-bolas-frame.svg`
    const sound=mountSoundControls(root,candidate.id,'que-bolas',soundSettings);artworkDisposals.push(()=>sound.dispose());active=root
    root.querySelector<HTMLElement>('h1')!.focus();let attempted=false
    void mountBolas(root,async()=>{
      if(fixture.id==='startup-error'&&!attempted){attempted=true;throw Error('Local startup fixture')}
      const renderer=await import('./bolas-renderer.ts');return renderer.candidateBolasView(sound.context)
    },{seed:fixture.id==='natural'?undefined:()=>17,createState:seed=>reviewBolasState(fixture.id,seed),observe:sound.context.emitAudio,gesture:sound.gesture,reset:sound.reset,names:bolasNames,change:state=>updateBolasQueue(root,candidate.id,state),aim:angle=>updateBolasDirection(root,angle)})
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
accessSelector.addEventListener('change',()=>render(true,false))
financialSelector.addEventListener('change',()=>{if(financialSelector.value!=='unknown')knownFinancial=readFinancialFixture(financialSelector.value);render(true,false)})
stressSelector.addEventListener('change',()=>render(true,false))
candidateSelector.addEventListener('change',()=>render(true,false))
selector.addEventListener('change',updateFixtureHelp)
bolasSelector.addEventListener('change',updateFixtureHelp)
artSelector.addEventListener('change',()=>render(true,false))
// A fast traversal may change location again before an earlier hashchange runs.
// Process each event's destination in order so the return/back views and focus are not collapsed.
window.addEventListener('hashchange',event=>render(false,true,new URL(event.newURL).hash))
window.addEventListener('pagehide',dispose)
window.addEventListener('pageshow',event=>{if(event.persisted)render(true)})
render()
