import {mountRebulu,type PracticeRoot} from '../../../assets/js/rebulu/practice.ts'
import {practiceFixtures,readPracticeFixture} from './fixtures.ts'

const main=document.querySelector<HTMLElement>('#main')!
const selector=document.querySelector<HTMLSelectElement>('#practice-fixture')!
for(const fixture of practiceFixtures){
  const option=document.createElement('option');option.value=fixture.id;option.textContent=fixture.label;selector.append(option)
}
let active:PracticeRoot|undefined
let currentRoute:'catalog'|'practice'|undefined
function dispose(){active?.rebuluCleanup?.();active=undefined}
function render(force=false){
  const route=location.hash==='#practica/rebulu'?'practice':
    location.hash==='#catalogo'||!location.hash?'catalog':currentRoute??'catalog'
  if(!force&&route===currentRoute)return
  const previous=currentRoute
  currentRoute=route
  dispose()
  const playing=route==='practice'
  const template=document.querySelector<HTMLTemplateElement>(playing?'#practice-template':'#catalog-template')!
  main.replaceChildren(template.content.cloneNode(true))
  selector.disabled=playing
  if(!playing){if(previous)main.querySelector<HTMLElement>('a')!.focus();return}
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
window.addEventListener('hashchange',()=>render())
window.addEventListener('pagehide',dispose)
window.addEventListener('pageshow',event=>{if(event.persisted)render(true)})
render()
