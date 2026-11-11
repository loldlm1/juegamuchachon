// Original editable native geometry; source world/shot protocol is in engine.ts.
import {Application,Container,Graphics} from 'pixi.js'
import {boardConfig as C,isSpecialType} from './boardConfig.ts'
import type {BubbleKey} from './boardConfig.ts'
import type {State,ShotAction,Point} from './engine.ts'
import type {BoardView} from './session.ts'
const WIDTH=428,HEIGHT=955,TOP=-945
const token=(name:string)=>getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()
const face:Record<string,string>={yellow:'text',green:'cyan',red:'danger',blue:'blue'}
export type ShotStage='contact'|'clear'|'drop'
export interface ScenePresentation {
 background:string;danger:string;guide:string;contact:string
 counter(key:BubbleKey):Container
 launcher():{base:Container;barrel:Container}
 stage?(stage:ShotStage,action:ShotAction):void
 effect?(action:ShotAction):Container|undefined
 dispose():void
}
// Registered effect roots contain unique drawing contexts; projectile contexts may be cached.
export function clearPresentationEffects(layer:Container,unique:Set<Container>){
 const destroyOwned=(node:Container)=>{
  for(const child of node.removeChildren())destroyOwned(child)
  if(node instanceof Graphics)node.destroy({context:true});else node.destroy()
 }
 for(const child of layer.removeChildren())if(unique.has(child))destroyOwned(child);else child.destroy({children:true})
 unique.clear()
}
function counter(key:BubbleKey){
 const group=new Container(),g=new Graphics(),stamp=new Graphics(),r=C.radius-1,special=isSpecialType(key)
 const white=token('text'),dark=token('action-ink'),fg=key==='blue'||special?white:dark
 group.addChild(g,stamp)
 g.circle(0,0,r).fill(special?dark:token(face[key])).stroke({color:key==='blue'?token('focus'):white,width:1.5})
 if(special)g.circle(0,0,r-3).stroke({color:white,width:1})
 g.moveTo(-r*.6,-r*.6).lineTo(-r*.3,-r*.8).stroke({color:white,width:1.5,alpha:.8})
 g.arc(0,0,r-3,.3,1.3).stroke({color:dark,width:2,alpha:.2})
 const a=r*.42
 if(key==='yellow')stamp.circle(0,0,a).stroke({color:fg,width:2.2}).circle(0,0,2).fill(fg)
 else if(key==='green')stamp.poly([0,-a,a,0,0,a,-a,0],true).fill(fg)
 else if(key==='red')stamp.moveTo(-a,-a).lineTo(a,a).moveTo(a,-a).lineTo(-a,a).stroke({color:fg,width:2.8})
 else if(key==='blue')for(const x of [-a,0,a])stamp.rect(x-1.2,-a,2.4,a*2).fill(fg)
 else if(key==='super')stamp.moveTo(-9,0).lineTo(9,0).moveTo(-5,-4).lineTo(-9,0).lineTo(-5,4).moveTo(5,-4).lineTo(9,0).lineTo(5,4).stroke({color:fg,width:2})
 else if(key==='timer')for(let i=0;i<6;i++){const t=i*Math.PI/3;stamp.moveTo(0,0).lineTo(Math.cos(t)*8,Math.sin(t)*8).stroke({color:fg,width:2})}
 else{
  stamp.circle(0,1,4).fill(fg).moveTo(2,-3).lineTo(5,-7).lineTo(8,-7).stroke({color:fg,width:2})
  for(let i=0;i<5;i++){const t=i*Math.PI*2/5;stamp.moveTo(Math.cos(t)*6,1+Math.sin(t)*6).lineTo(Math.cos(t)*9,1+Math.sin(t)*9).stroke({color:fg,width:1.5})}
 }
 return group
}
export async function createBoardView(host:HTMLElement,callbacks:{aim:(angle:number)=>void;fire:()=>void;tick:()=>void},presentation?:ScenePresentation):Promise<BoardView>{
 const app=new Application();let canvas:HTMLCanvasElement|undefined
 try{
  await app.init({width:WIDTH,height:HEIGHT,background:presentation?.background??token('canvas'),antialias:true,autoDensity:true,resolution:Math.min(devicePixelRatio||1,2),sharedTicker:false,preference:'webgl'})
  canvas=app.canvas;canvas.className='bolas-canvas';canvas.setAttribute('aria-hidden','true');canvas.style.width='100%';canvas.style.height='auto';host.append(canvas)
  app.stage.label='bolas-practice-stage'
  const world=new Container({label:'bolas-world'});world.position.set(WIDTH/2,-TOP);app.stage.addChild(world)
  const field=new Container({label:'bolas-field'}),effects=new Container({label:'bolas-effects'}),axis=new Graphics({label:'bolas-aim'}),danger=new Graphics({label:'bolas-danger'}),cannon=new Container({label:'bolas-cannon'}),previews=new Container({label:'bolas-previews'})
  world.addChild(field,danger,axis,effects,cannon,previews)
  const piece=(key:BubbleKey)=>presentation?.counter(key)??counter(key),dangerColor=presentation?.danger??token('danger')
  const stage=(stage:ShotStage,action:ShotAction)=>{try{presentation?.stage?.(stage,action)}catch{/* Effects never own mechanics. */}}
  for(let x=-210;x<214;x+=16)danger.moveTo(x,C.dangerY).lineTo(Math.min(x+8,210),C.dangerY).stroke({color:dangerColor,width:2})
  danger.moveTo(-210,C.dangerY-5).lineTo(-210,C.dangerY+5).moveTo(210,C.dangerY-5).lineTo(210,C.dangerY+5).stroke({color:dangerColor,width:2})
  const launcher=presentation?.launcher()
  const base=launcher?.base??new Graphics().roundRect(-26,-12,52,36,9).fill(token('action-ink')).stroke({color:token('text'),width:2})
  const barrel=launcher?.barrel??new Graphics().roundRect(0,-8,47,16,4).fill(token('blue')).stroke({color:token('text'),width:1.5})
  cannon.position.set(0,C.cannonY);cannon.addChild(base,barrel)
  const loaded=new Container();cannon.addChild(loaded)
  let dead=false,epoch=0,lastQueue='',angle=-Math.PI/2,press:{id:number;x:number;y:number}|null=null
  const sprites=new Map<number,{sprite:Container;key:BubbleKey}>(),pending=new Set<()=>void>(),uniqueEffects=new Set<Container>(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const clear=(container:Container)=>container.removeChildren().forEach(child=>child.destroy({children:true}))
  function aim(next:number){
   if(dead)return
   angle=next;barrel.rotation=angle;axis.clear()
   for(let d=62;d<190;d+=18)axis.moveTo(Math.cos(angle)*d,C.cannonY+Math.sin(angle)*d).lineTo(Math.cos(angle)*(d+8),C.cannonY+Math.sin(angle)*(d+8)).stroke({color:presentation?.guide??token('cyan'),width:1.5})
  }
  function draw(state:State){
   if(dead)return
   const ids=new Set(state.balls.map(b=>b.id))
   for(const [id,item]of sprites)if(!ids.has(id)){item.sprite.destroy({children:true});sprites.delete(id)}
   for(const b of state.balls){let item=sprites.get(b.id)
    if(!item||item.key!==b.key){item?.sprite.destroy({children:true});item={sprite:piece(b.key),key:b.key};item.sprite.label=`ball-${b.id}-${b.key}`;sprites.set(b.id,item);field.addChild(item.sprite)}
    item.sprite.position.set(b.x,b.y);item.sprite.alpha=1
   }
   const q=state.queue.join(',')
   if(q!==lastQueue){lastQueue=q;clear(loaded);loaded.addChild(piece(state.queue[0]));clear(previews)
    state.queue.slice(1).forEach((key,index)=>{const sprite=piece(key);sprite.position.set(-135+index*46,C.cannonY+10);sprite.label=`preview-${index+1}-${key}`;previews.addChild(sprite)})
   }
   danger.alpha=1;aim(angle)
  }
  function tween(duration:number,update:(p:number)=>void){
   if(dead)return Promise.resolve()
   const start=performance.now()
   return new Promise<void>(resolve=>{
    const finish=()=>{app.ticker.remove(step);pending.delete(finish);resolve()}
    const step=()=>{if(dead){finish();return}const p=Math.min(1,(performance.now()-start)/duration);update(reduced.matches?1:p);if(p===1)finish()}
    pending.add(finish);app.ticker.add(step)
   })
  }
  function cancelPress(){press=null}
  function cancel(){epoch++;for(const finish of [...pending])finish();clearPresentationEffects(effects,uniqueEffects);cancelPress()}
  async function animate(action:ShotAction,before:State){
   const version=++epoch;draw(before)
   const projectile=piece(action.key);effects.addChild(projectile);if(!presentation)uniqueEffects.add(projectile)
   const path=action.path.length?action.path:[{x:0,y:C.cannonY},action.attached]
   await tween(260,p=>{const v=p*(path.length-1),i=Math.min(path.length-2,Math.floor(v)),a=path[Math.max(0,i)],b=path[Math.min(path.length-1,i+1)],f=v-Math.max(0,i);projectile.position.set(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f)})
   if(dead||version!==epoch)return
   projectile.position.set(action.attached.x,action.attached.y)
   stage('contact',action)
   const hit=new Graphics().circle(action.attached.x,action.attached.y,C.radius+3).stroke({color:presentation?.contact??token('focus'),width:2});effects.addChild(hit);uniqueEffects.add(hit)
   await tween(90,p=>{hit.alpha=1-p})
   if(dead||version!==epoch)return
   const clears=[...action.matched,...action.destroyed]
   stage('clear',action)
   const feedback=presentation?.effect?.(action);if(feedback){effects.addChild(feedback);uniqueEffects.add(feedback)}
   await tween(100,p=>{for(const ball of clears){const sprite=ball.id===action.attached.id?projectile:sprites.get(ball.id)?.sprite;if(sprite)sprite.alpha=1-p}})
   if(dead||version!==epoch)return
   for(const ball of clears){const sprite=ball.id===action.attached.id?projectile:sprites.get(ball.id)?.sprite;if(sprite)sprite.alpha=0}
   stage('drop',action)
   await tween(220,p=>{for(const ball of action.detached){const sprite=ball.id===action.attached.id?projectile:sprites.get(ball.id)?.sprite;if(sprite){sprite.y=ball.y+p*80;sprite.alpha=1-p}}})
   if(dead||version!==epoch)return
   clearPresentationEffects(effects,uniqueEffects)
  }
  function point(e:PointerEvent):Point{const b=canvas!.getBoundingClientRect();return {x:(e.clientX-b.left)*WIDTH/b.width-WIDTH/2,y:(e.clientY-b.top)*HEIGHT/b.height+TOP}}
  const target=(e:PointerEvent)=>{const p=point(e);callbacks.aim(Math.atan2(p.y-C.cannonY,p.x))}
  const down=(e:PointerEvent)=>{if(dead||e.button!==0||press)return;press={id:e.pointerId,x:e.clientX,y:e.clientY};target(e);host.focus({preventScroll:true})}
  const move=(e:PointerEvent)=>{if(dead)return;if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10){cancelPress();return}if(e.pointerType!=='touch')target(e)}
  const up=(e:PointerEvent)=>{if(dead||!press||press.id!==e.pointerId)return;const start=press;cancelPress();if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)return;target(e);callbacks.fire()}
  const on=(node:EventTarget,type:string,handler:EventListener)=>node.addEventListener(type,handler)
  const listeners:[EventTarget,string,EventListener][]=[[canvas,'pointerdown',down as EventListener],[canvas,'pointermove',move as EventListener],[canvas,'pointerup',up as EventListener],[canvas,'pointercancel',cancelPress],[canvas,'pointerleave',cancelPress],[window,'blur',cancelPress],[window,'scroll',cancelPress],[host,'blur',cancelPress]]
  listeners.forEach(([n,t,h])=>on(n,t,h));app.ticker.maxFPS=60;app.ticker.add(callbacks.tick)
  return {draw,aim,animate,cancel,destroy(){if(dead)return;cancel();dead=true;listeners.forEach(([n,t,h])=>n.removeEventListener(t,h));app.ticker.remove(callbacks.tick);app.stop();app.destroy(true,{children:true});sprites.clear();presentation?.dispose()}}
 }catch(error){
  try{app.ticker?.stop();app.ticker?.destroy()}catch{}
  try{app.stage?.destroy({children:true})}catch{}
  try{app.renderer?.destroy(true)}catch{}
  canvas?.remove();presentation?.dispose();throw error
 }
}
