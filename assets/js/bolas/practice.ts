import {createSession} from './session.ts'
import type {LocalState,PresentationEvent} from './session.ts'
import type {State} from './engine.ts'
const names:Record<string,string>={yellow:'anillo claro',green:'diamante cian',red:'cruz coral',blue:'barras azules'}
export type BolasRoot=HTMLElement&{bolasCleanup?:()=>void}
export type PracticeOptions={seed?:()=>number;createState?:(seed:number)=>State;observe?:(event:PresentationEvent)=>void;gesture?:()=>void;reset?:()=>void;change?:(state:LocalState)=>void;aim?:(angle:number)=>void;names?:Record<string,string>}
export async function mountBolas(root:BolasRoot,loadScene:()=>Promise<Pick<typeof import('./scene.ts'),'createBoardView'>>=()=>import('./scene.ts'),options:PracticeOptions={}){
 if(root.bolasCleanup)return
 const get=<T extends HTMLElement>(id:string)=>root.querySelector<T>(`#bolas-${id}`)!
 const host=get('board'),start=get<HTMLButtonElement>('start'),restart=get<HTMLButtonElement>('restart'),exit=get('exit'),status=get('status')
 const menu=get<HTMLDetailsElement>('menu'),left=get<HTMLButtonElement>('left'),right=get<HTMLButtonElement>('right'),fire=get<HTMLButtonElement>('fire')
 let dead=false,session:ReturnType<typeof createSession>|undefined
 const listeners:[EventTarget,string,EventListener][]=[]
 const on=(node:EventTarget,type:string,fn:EventListener)=>{node.addEventListener(type,fn);listeners.push([node,type,fn])}
 function update(s:LocalState){
  if(dead)return
  root.dataset.status=s.status;root.dataset.busy=String(s.busy);get('score').textContent=String(s.score)
  const sec=Math.ceil(s.remainingMs/1000);get('time').textContent=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`
  get('phase').textContent=`Etapa ${s.phase} de 3 · descenso ${s.phase===1?'3':s.phase===2?'2,5':'2'} s`
  get('pressure').textContent=s.rowUrgent?'Relleno urgente del tablero · 0,15 s por fila.':''
  if(status.textContent!==s.message)status.textContent=s.message
  const labels=options.names??names
  get('preview').textContent=`Actual: ${labels[s.queue[0]]}. Siguientes: 1, ${labels[s.queue[1]]}; 2, ${labels[s.queue[2]]}.`
  get('freeze').textContent=s.freezeMs>0?`❄ Descenso congelado · ${Math.ceil(s.freezeMs/1000)} s. El reloj continúa.`:''
  start.hidden=!['idle','error'].includes(s.status);restart.disabled=s.status==='idle'
  const disabled=s.status!=='playing'||s.busy||menu.open
  for(const control of [left,right,fire])control.disabled=disabled
  host.setAttribute('aria-disabled',String(disabled));get('end').hidden=!['ended','lost','error'].includes(s.status)
  try{options.change?.(s)}catch{/* Optional presentation cannot interrupt local play. */}
 }
 function cleanup(){
  if(dead)return
  dead=true;listeners.forEach(([n,t,f])=>n.removeEventListener(t,f));session?.dispose();root.dataset.status='disposed';delete root.bolasCleanup
 }
 root.bolasCleanup=cleanup
 on(exit,'click',cleanup);on(window,'pagehide',cleanup);on(window,'phx:page-loading-start',cleanup)
 const shoot=()=>{if(!menu.open){options.gesture?.();void session?.fire()}}
 const showAim=()=>{if(dead||!session)return;try{options.aim?.(session.currentAngle())}catch{/* Effects cannot reject an accepted local angle. */}}
 const aim=(value:number)=>{if(!dead&&session&&!menu.open){session.aim(value);showAim()}}
 const adjust=(delta:number)=>{if(session)aim(session.currentAngle()+delta)}
 try{
  const {createBoardView}=await loadScene();if(dead)return
  const view=await createBoardView(host,{aim,fire:shoot,tick:()=>session?.tick()})
  if(dead||!root.isConnected){view.destroy();cleanup();return}
  session=createSession(view,{now:()=>performance.now(),seed:options.seed??(()=>crypto.getRandomValues(new Uint32Array(1))[0]),change:update,createState:options.createState,observe:options.observe})
  view.draw(session.snapshot());showAim()
  const resume=()=>{menu.open=false;host.focus()}
  on(get('resume'),'click',resume)
  on(menu,'keydown',((e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();resume()}}) as EventListener)
  const begin=()=>{if(dead)return;menu.open=false;options.reset?.();options.gesture?.();session?.start();showAim();host.focus()}
  on(start,'click',begin);on(restart,'click',begin);on(left,'click',()=>adjust(-.07));on(right,'click',()=>adjust(.07));on(fire,'click',shoot)
  on(menu,'toggle',()=>{if(session)update({...session.snapshot(),status:root.dataset.status as LocalState['status'],busy:root.dataset.busy==='true',message:status.textContent||''})})
  on(host,'keydown',((e:KeyboardEvent)=>{
   if(e.repeat)return
   if(e.key==='Escape'){e.preventDefault();menu.open=false;host.focus()}
   else if(!menu.open&&['ArrowLeft','ArrowRight','Enter',' '].includes(e.key)){
    e.preventDefault();if(e.key==='ArrowLeft')adjust(-.07);else if(e.key==='ArrowRight')adjust(.07);else shoot()
   }
  }) as EventListener)
  start.disabled=false;start.textContent='Empezar práctica'
 }catch{
  if(dead)return
  session?.dispose();root.dataset.status='error';status.textContent='No pudimos iniciar la práctica.'
  start.disabled=false;start.hidden=false;start.textContent='Volver a intentar'
  on(start,'click',()=>{cleanup();void mountBolas(root,loadScene,options)})
 }
}
export function initBolasPractice(){
 const mount=()=>{const root=document.getElementById('bolas-practice');if(root)void mountBolas(root)}
 mount();window.addEventListener('phx:page-loading-stop',mount);window.addEventListener('pageshow',mount)
}
