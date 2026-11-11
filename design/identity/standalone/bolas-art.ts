import {Container,Graphics,GraphicsContext} from 'pixi.js'
import type {ScenePresentation,ShotStage} from '../../../assets/js/bolas/scene.ts'
import type {ShotAction} from '../../../assets/js/bolas/engine.ts'
import type {BubbleKey} from '../../../assets/js/bolas/boardConfig.ts'
import type {PresentationContext} from './contracts.ts'
import {ballShapes,launcherShapes,type Shape} from './bolas-model.ts'
function drawing(shapes:Shape[],context=new GraphicsContext()){
 for(const s of shapes){
  if(s.circle)context.circle(...s.circle);else if(s.rect)context.roundRect(...s.rect);else context.poly(s.points!,!!s.fill)
  if(s.fill)context.fill({color:s.fill,alpha:s.alpha??1})
  if(s.stroke)context.stroke({color:s.stroke,width:s.width,alpha:s.alpha??1,cap:s.cap??'round',join:'round'})
 }return context
}
export function bolasPresentation(host:HTMLElement,context:PresentationContext,onStage?:(stage:ShotStage,action:ShotAction)=>void):ScenePresentation{
 const style=getComputedStyle(host),role=(name:string)=>style.getPropertyValue(`--bolas-${name}`).trim(),patio=context.candidate==='patio'
 const cache=new Map<BubbleKey,GraphicsContext>(),owned:GraphicsContext[]=[]
 const make=(shapes:Shape[])=>{const value=drawing(shapes);owned.push(value);return new Graphics({context:value})}
 return {background:role('field'),danger:role('danger'),guide:role('guide'),contact:role('contact'),
  counter(key){let value=cache.get(key);if(!value){value=drawing(ballShapes(context.candidate,key));cache.set(key,value)}return new Graphics({context:value,label:`${context.candidate}-ball-${key}`})},
  launcher(){const shapes=launcherShapes(context.candidate);return {base:make(shapes.base),barrel:make(shapes.barrel)}},
  stage(stage,action){onStage?.(stage,action)},
  effect(action){
   if(!action.powers.length)return
   const layer=new Container({label:'confirmed-bolas-power-feedback'}),g=new Graphics(),{x,y}=action.attached,color=role('contact');layer.addChild(g)
   // Powers alone establishes activation. Removed special identities never create an accent.
   for(const power of new Set(action.powers)){
    if(power==='bomb')for(let i=0;i<8;i++){const a=i*Math.PI/4;g.moveTo(x+Math.cos(a)*25,y+Math.sin(a)*25).lineTo(x+Math.cos(a)*38,y+Math.sin(a)*38).stroke({color,width:patio?3:2})}
    if(power==='super'){
     // The action confirms cleared rows; it does not attribute individual victims to powers.
     const rows=new Map<number,ShotAction['matched']>()
     for(const ball of [...action.matched,...action.destroyed]){const row=rows.get(ball.j)??[];row.push(ball);rows.set(ball.j,row)}
     for(const affected of rows.values()){
      const rowY=affected[0].y,left=Math.min(...affected.map(b=>b.x))-13,right=Math.max(...affected.map(b=>b.x))+13
      g.moveTo(left,rowY).lineTo(right,rowY).stroke({color,width:patio?3:1.5})
      for(const [at,sign] of [[left,1],[right,-1]])g.moveTo(at+sign*8,rowY-6).lineTo(at,rowY).lineTo(at+sign*8,rowY+6).stroke({color,width:2})
     }
    }
    if(power==='timer')for(let i=0;i<6;i++){const a=i*Math.PI/3;g.moveTo(x+Math.cos(a)*20,y+Math.sin(a)*20).lineTo(x+Math.cos(a)*32,y+Math.sin(a)*32).stroke({color,width:2})}
   }
   return layer
  },
  dispose(){for(const value of cache.values())value.destroy();for(const value of owned)value.destroy();cache.clear();owned.length=0}
 }
}
