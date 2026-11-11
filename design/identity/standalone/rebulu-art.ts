import {Container,Graphics,GraphicsContext} from 'pixi.js'
import {functionalCounter,type ScenePresentation} from '../../../assets/js/rebulu/scene.ts'
import type {Frame} from '../../../assets/js/rebulu/engine.ts'
import type {PresentationContext} from './contracts.ts'
import {customTypes,pieceShapes,type Palette,type Shape} from './rebulu-model.ts'
import {frameEvents} from './rebulu-events.ts'
function drawShapes(g:GraphicsContext,shapes:Shape[]){for(const s of shapes){if(s.rect)g.roundRect(...s.rect);else if(s.circle)g.circle(...s.circle);else g.poly(s.points!,!!s.fill);if(s.fill)g.fill({color:s.fill,alpha:s.alpha??1});if(s.stroke)g.stroke({color:s.stroke,width:s.width,alpha:s.alpha??1,cap:s.cap??'round',join:'round'})}return g}
export function rebuluPresentation(host:HTMLElement,context:PresentationContext):ScenePresentation{
  const style=getComputedStyle(host),p:Palette={}
  for(const role of ['field','well','rail','cut','side','rim','one','two','three','four','special','stamp','dark','light','warm','selection','error'])p[role]=style.getPropertyValue(`--rebulu-${role}`).trim()
  const patio=context.candidate==='patio',cache=new Map<number,GraphicsContext>()
  const functional=(name:string)=>({text:'#F7F9FF','action-ink':'#10132D',muted:'#B9C5E5',border:'#6077A6'}[name]??'#F7F9FF')
  return {background:p.field,focus:patio?'#FFFAEF':'#D9F86C',selectionInk:p.dark,selectionAccent:p.selection,
    select(g,cursor,selected){
      g.roundRect(cursor.column*50+1,cursor.row*50+1,48,48,patio?4:2).stroke({color:patio?p.light:'#D9F86C',width:1})
      if(selected)for(const [dx,dy,sx,sy] of [[3,3,1,1],[47,3,-1,1],[3,47,1,-1],[47,47,-1,-1]]){
        const x=selected.column*50+dx,y=selected.row*50+dy
        for(const [color,width] of [[p.dark,6],[p.selection,2.5]] as const)g.moveTo(x,y+sy*10).lineTo(x,y).lineTo(x+sx*10,y).stroke({color,width})
      }
    },
    action(accepted,action){
      if(accepted||action.kind!=='swap'||Math.abs(action.from.row-action.to.row)+Math.abs(action.from.column-action.to.column)!==1)return
      const g=new Graphics({label:'rejected-exchange-feedback'})
      for(const at of [action.from,action.to]){const x=at.column*50,y=at.row*50;g.moveTo(x+5,y+14).lineTo(x+5,y+5).lineTo(x+14,y+5).moveTo(x+36,y+45).lineTo(x+45,y+45).lineTo(x+45,y+36).stroke({color:p.error,width:3})}
      return g
    },
    counter(type){
      if(!customTypes.includes(type as typeof customTypes[number]))return functionalCounter(type,functional)
      let drawing=cache.get(type);if(!drawing){drawing=drawShapes(new GraphicsContext(),pieceShapes(context.candidate,type,p));cache.set(type,drawing)}
      return new Graphics({context:drawing,label:`${context.candidate}-tile-${type}`})
    },
    wells(){const wells=new Graphics({label:`${context.candidate}-wells`});for(let r=0;r<9;r++)for(let c=0;c<7;c++)wells.roundRect(c*50+2,r*50+2,46,46,patio?4:2).fill(p.well);return wells},
    frame(frame){for(const event of frameEvents(frame))context.emitAudio?.(event)},
    effect(frame:Frame){
      if(frame.kind!=='clear'||!frame.popped.length)return
      const layer=new Container({label:'confirmed-clear-feedback'}),g=new Graphics();layer.addChild(g)
      const rows=new Set(frame.popped.filter(pop=>pop.type===8).map(pop=>pop.position.row)),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
      for(const pop of frame.popped){const x=pop.position.column*50+25,y=pop.position.row*50+25
        if(reduced)g.roundRect(x-20,y-20,40,40,3).stroke({color:p.selection,width:1.5})
        g.moveTo(x-15,y-12).lineTo(x-6,y-16).stroke({color:p.selection,width:patio?3:1.5,alpha:.75})
          .moveTo(x+7,y+13).lineTo(x+16,y+9).stroke({color:p.selection,width:patio?3:1.5,alpha:.7})
        if(pop.type===7)for(const [dx,dy] of [[0,-15],[15,0],[0,15],[-15,0]])g.moveTo(x+dx*.45,y+dy*.45).lineTo(x+dx,y+dy).stroke({color:p.light,width:patio?3:2})
        if(rows.has(pop.position.row))g.moveTo(x-23,y).lineTo(x+23,y).stroke({color:p.light,width:patio?3:1.5})
      }return layer
    },
    dispose(){for(const drawing of cache.values())drawing.destroy();cache.clear()}
  }
}
