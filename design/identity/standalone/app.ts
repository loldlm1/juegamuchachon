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
import {reviewPage} from './review.ts'
import {mountReviewAudio,readReviewContext,routeHashes,type ReviewContext} from './review-controls.ts'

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
let currentContext:ReviewContext|undefined
let currentHash=location.hash
let artworkDisposals:(()=>void)[]=[]
const soundSettings={muted:false,volume:.45}
function updateFixtureHelp(){document.querySelector<HTMLElement>('[data-practice-fixture-help]')!.textContent=readPracticeFixture(selector.value).help;document.querySelector<HTMLElement>('[data-bolas-fixture-help]')!.textContent=readBolasFixture(bolasSelector.value).help}
function dispose(){utility?.dispose();utility=undefined;active?.rebuluCleanup?.();active?.bolasCleanup?.();active=undefined;for(const cleanup of artworkDisposals)cleanup();artworkDisposals=[]}
function render(force=false,focus=true,hash=location.hash,context?:ReviewContext){
  currentHash=hash
  if(context){
    force=force||context.candidate!==currentContext?.candidate||context.fixture!==currentContext?.fixture
    candidateSelector.value=context.candidate
    if(context.route==='practice')selector.value=context.fixture!
    if(context.route==='bolas-practice')bolasSelector.value=context.fixture!
  }
  updateFixtureHelp()
  const route=context?.route??readRoute(hash,currentRoute)
  if(!force&&route===currentRoute)return
  const previous=currentRoute
  currentRoute=route
  currentContext={candidate:readCandidate(candidateSelector.value).id,route,...(route==='practice'?{fixture:selector.value}:route==='bolas-practice'?{fixture:bolasSelector.value}:{})}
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
  if(route==='review'){
    main.innerHTML=reviewPage()
    const audio=mountReviewAudio(main);artworkDisposals.push(()=>audio.dispose())
    for(const code of main.querySelectorAll<HTMLElement>('[data-color-role]'))code.textContent=getComputedStyle(code).getPropertyValue(`--color-${code.dataset.colorRole}`).trim()
    for(const figure of main.querySelectorAll<HTMLElement>('.review-capture')){
      const image=figure.querySelector<HTMLImageElement>('img')!,label=figure.querySelector<HTMLElement>('[data-capture-size]')!
      const dimensions=()=>{label.textContent=`página completa ${image.naturalWidth} × ${image.naturalHeight} px`}
      image.addEventListener('load',dimensions);if(image.complete&&image.naturalWidth)dimensions()
      artworkDisposals.push(()=>image.removeEventListener('load',dimensions))
    }
    if(focus&&previous)main.querySelector<HTMLElement>('h1')!.focus()
    return
  }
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
      const target=route==='culebreo'?'h1':previous==='review'?'h1':previous==='culebreo'?'a[href="#juego/culebreo"]':['account','recovery','financial','admin'].includes(previous)?'a[href="#cuenta"]':previous==='bolas-practice'?'a[href="#practica/que-bolas"]':'a[href="#practica/rebulu"]'
      main.querySelector<HTMLElement>('h1')?.setAttribute('tabindex','-1')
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
function remember(){if(currentContext){const snapshot=readReviewContext({...currentContext,hash:location.hash});if(snapshot)history.replaceState({standaloneReview:snapshot},'',location.href)}}
candidateSelector.addEventListener('change',()=>{render(true,false);remember()})
selector.addEventListener('change',updateFixtureHelp)
bolasSelector.addEventListener('change',updateFixtureHelp)
artSelector.addEventListener('change',()=>render(true,false))
// A fast traversal may change location again before an earlier hashchange runs.
// Process each event's destination in order so the return/back views and focus are not collapsed.
// Authored internal routes carry only presentation inputs. No form/game/financial state enters history.
document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  const link=(event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
  if(!link||link.target||link.hasAttribute('download'))return
  const hash=link.getAttribute('href')!,route=readRoute(hash,currentRoute)
  if(!Object.values(routeHashes).includes(hash))return // Native skip/section anchors keep their focus/scroll semantics.
  const context=readReviewContext({candidate:link.dataset.reviewCandidate??candidateSelector.value,route,fixture:link.dataset.reviewFixture??(route==='practice'?selector.value:bolasSelector.value)})
  if(!context)return
  event.preventDefault()
  remember()
  history.pushState({standaloneReview:context},'',hash)
  render(false,true,hash,context)
})
const traversalSnapshots:{hash:string;context:ReviewContext}[]=[]
function restoreReviewSectionFocus(context?:ReviewContext){
  if(context?.route!=='review'||!context.hash||context.hash===routeHashes.review||context.hash==='#main')return
  // The context is allowlisted from this traversal's event, never a later location/history value.
  const target=document.getElementById(context.hash.slice(1))
  if(target&&main.contains(target))target.focus()
}
window.addEventListener('popstate',event=>{
  const context=readReviewContext(event.state?.standaloneReview)
  if(!context)return
  const hash=context.hash??routeHashes[context.route]
  if(hash!==currentHash)traversalSnapshots.push({hash,context})
  render(false,true,hash,context)
  restoreReviewSectionFocus(context)
})
window.addEventListener('hashchange',event=>{
  const hash=new URL(event.newURL).hash,index=traversalSnapshots.findIndex(snapshot=>snapshot.hash===hash)
  const context=index<0?undefined:traversalSnapshots.splice(index,1)[0].context
  render(false,true,hash,context)
  restoreReviewSectionFocus(context)
})
window.addEventListener('pagehide',dispose)
window.addEventListener('pageshow',event=>{if(event.persisted)render(true)})
render()
remember()
