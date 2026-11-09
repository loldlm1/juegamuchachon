// Native adaptation of Open Games Match3Board/Match3Piece/GameScreen foundations.
// Copyright 2025 PixiJS, MIT. New geometry follows the retained spec117 art direction.
import {Application,Container,Graphics} from 'pixi.js'
import type {Frame,Position,Round} from './engine.ts'
import type {BoardView} from './session.ts'
import {SPECIAL} from './engine.ts'

const CELL=50,WIDTH=350,HEIGHT=450
const token=(name:string)=>getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()
const ink=()=>token('action-ink')
const faces=['cyan','blue','danger','text','muted','border']
const polygon=(sides:number,r:number,angle:number)=>Array.from({length:sides},(_,i)=>{
  const a=angle+i*Math.PI*2/sides;return [Math.cos(a)*r,Math.sin(a)*r]
}).flat()
function counter(type:number):Container {
  const group=new Container(),g=new Graphics(),stamp=new Graphics()
  group.addChild(g,stamp)
  const dark=ink(),white=token('text'),special=type>=7
  const colour=special?dark:token(faces[type-1])
  if(type===1)g.poly([0,-21,21,0,0,21,-21,0],true)
  else if(type===2)g.poly(polygon(6,21,-Math.PI/2),true)
  else if(type===3)g.roundRect(-19,-19,38,38,7)
  else if(type===4)g.circle(0,0,20)
  else if(type===5)g.poly([0,-22,22,18,-22,18],true)
  else if(type===6)g.poly([-9,-20,9,-20,9,-9,20,-9,20,9,9,9,9,20,-9,20,-9,9,-20,9,-20,-9,-9,-9],true)
  else g.poly(polygon(8,21,Math.PI/8),true)
  g.fill(colour).stroke({color:white,width:1.5})
  // Small upper-left edge light; no raster, glow, particles or idle pulse.
  g.moveTo(-10,-12).lineTo(-5,-16).stroke({color:white,width:2,alpha:.8})
  const fg=type===2||type===6||special?white:dark
  if(type===1)stamp.poly([0,-7,7,0,0,7,-7,0],true).fill(fg)
  else if(type===2){for(const x of [-7,0,7])stamp.roundRect(x-1.5,-8,3,16,1).fill(fg)}
  else if(type===3)stamp.moveTo(-7,-7).lineTo(7,7).moveTo(7,-7).lineTo(-7,7).stroke({color:fg,width:3})
  else if(type===4)stamp.circle(0,0,9).stroke({color:fg,width:2.5}).circle(0,0,3).fill(fg)
  else if(type===5)stamp.moveTo(-8,5).lineTo(0,-4).lineTo(8,5).stroke({color:fg,width:3})
  else if(type===6)stamp.rect(-5,-5,10,10).fill(fg)
  else if(type===SPECIAL.row||type===SPECIAL.column){
    stamp.moveTo(-12,0).lineTo(12,0).moveTo(-7,-5).lineTo(-12,0).lineTo(-7,5)
      .moveTo(7,-5).lineTo(12,0).lineTo(7,5).stroke({color:fg,width:2.5})
    if(type===SPECIAL.column)stamp.rotation=Math.PI/2
  } else if(type===SPECIAL.blast){
    stamp.circle(0,0,3).fill(fg)
    for(let i=0;i<4;i++){const wedge=new Graphics().poly([-3,-8,0,-14,3,-8],true).fill(fg);wedge.rotation=i*Math.PI/2;group.addChild(wedge)}
  } else {
    stamp.circle(0,0,7).stroke({color:fg,width:2})
    for(const [x,y] of [[0,-13],[13,0],[0,13],[-13,0]])stamp.circle(x,y,2).fill(fg)
  }
  return group
}

export async function createBoardView(host:HTMLElement, callbacks:{choose:(p:Position)=>void;tick:()=>void}):Promise<BoardView> {
  const app=new Application()
  let ownedCanvas:HTMLCanvasElement|undefined
  try {
  await app.init({width:WIDTH,height:HEIGHT,background:token('canvas'),antialias:true,
    autoDensity:true,resolution:Math.min(devicePixelRatio||1,2),sharedTicker:false,preference:'webgl'})
  const canvas=app.canvas
  ownedCanvas=canvas
  canvas.setAttribute('aria-hidden','true')
  canvas.className='rebulu-canvas'
  // autoDensity writes fixed inline CSS pixels; keep logical geometry, scale display.
  canvas.style.width='100%'
  canvas.style.height='auto'
  host.append(canvas)
  const board=new Container({label:'rebulu-board'}),pieces=new Container({label:'rebulu-pieces'}),selection=new Graphics({label:'rebulu-selection'})
  app.stage.label='rebulu-practice-stage';app.stage.addChild(board)
  const wells=new Graphics({label:'rebulu-wells'})
  for(let r=0;r<9;r++)for(let c=0;c<7;c++)wells.roundRect(c*CELL+2,r*CELL+2,46,46,6).fill(token('surface'))
  board.addChild(wells,pieces,selection)
  let sprites:Container[][]=[],dead=false,epoch=0,selected:Position|null=null,cursor:Position={row:0,column:0}
  const pending=new Set<()=>void>(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function clearPieces(){pieces.removeChildren().forEach(child=>child.destroy({children:true}));sprites=[]}
  const locate=(sprite:Container,p:Position)=>sprite.position.set(p.column*CELL+25,p.row*CELL+25)
  function draw(state:Round){
    if(dead)return
    clearPieces()
    for(let r=0;r<9;r++){sprites[r]=[];for(let c=0;c<7;c++){
      const t=state.grid[r][c];if(!t)continue
      const piece=counter(t);piece.label=`piece-${r}-${c}`;locate(piece,{row:r,column:c});pieces.addChild(piece);sprites[r][c]=piece
    }}
  }
  function select(next:Position,current:Position|null){
    if(dead)return
    cursor=next;selected=current;selection.clear()
    // Thin cursor and persistent double selection remain distinct with motion disabled.
    selection.roundRect(cursor.column*CELL+1,cursor.row*CELL+1,48,48,5).stroke({color:token('focus'),width:1})
    if(selected){const x=selected.column*CELL,y=selected.row*CELL
      selection.roundRect(x+2,y+2,46,46,5).stroke({color:ink(),width:5})
        .roundRect(x+2,y+2,46,46,5).stroke({color:token('action'),width:2})
    }
  }
  // Source's thresholded pointer action is retained at board scale. Two taps also swap.
  let press:{position:Position;x:number;y:number;id:number}|null=null
  const cell=(e:PointerEvent)=>{
    const b=canvas.getBoundingClientRect();return {row:Math.floor((e.clientY-b.top)*HEIGHT/b.height/CELL),column:Math.floor((e.clientX-b.left)*WIDTH/b.width/CELL)}
  }
  const down=(e:PointerEvent)=>{
    if(dead||e.button!==0||press)return
    press={position:cell(e),x:e.clientX,y:e.clientY,id:e.pointerId};canvas.setPointerCapture(e.pointerId);host.focus({preventScroll:true})
  }
  const up=(e:PointerEvent)=>{
    if(!press||dead||e.pointerId!==press.id)return
    const start=press;press=null
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    if(Math.hypot(dx,dy)>10){
      const end={...start.position}
      if(Math.abs(dx)>Math.abs(dy))end.column+=Math.sign(dx);else end.row+=Math.sign(dy)
      // Selection followed by destination has the same path as tap/keyboard.
      callbacks.choose(start.position);callbacks.choose(end)
    }else callbacks.choose(start.position)
  }
  const cancelPress=(e:PointerEvent)=>{if(press?.id===e.pointerId)press=null}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancelPress)
  function tween(duration:number,update:(progress:number)=>void){
    if(dead)return Promise.resolve()
    if(reduced.matches){update(1);return Promise.resolve()}
    const start=performance.now()
    return new Promise<void>(resolve=>{
      const finish=()=>{app.ticker.remove(step);pending.delete(finish);resolve()}
      const step=()=>{if(dead){finish();return};const p=Math.min(1,(performance.now()-start)/duration);update(1-(1-p)*(1-p));if(p===1)finish()}
      pending.add(finish);app.ticker.add(step)
    })
  }
  function cancel(){epoch++;for(const finish of [...pending])finish();press=null}
  async function animate(frames:Frame[],before:Round){
    const version=++epoch;draw(before)
    for(const frame of frames){
      if(dead||version!==epoch)return
      if(frame.kind==='swap'&&frame.from&&frame.to){
        const a=sprites[frame.from.row]?.[frame.from.column],b=sprites[frame.to.row]?.[frame.to.column]
        const from=frame.from,to=frame.to
        await tween(160,p=>{
          if(a)a.position.set((from.column+(to.column-from.column)*p)*CELL+25,(from.row+(to.row-from.row)*p)*CELL+25)
          if(b)b.position.set((to.column+(from.column-to.column)*p)*CELL+25,(to.row+(from.row-to.row)*p)*CELL+25)
        })
      }else if(frame.kind==='clear'){
        await tween(100,p=>{for(const pop of frame.popped){const s=sprites[pop.position.row]?.[pop.position.column];if(s)s.alpha=1-p}})
      }else if(frame.kind==='fall'){
        const moving=(frame.moves||[]).map(([from,to])=>({sprite:sprites[from.row]?.[from.column],from,to})).filter(x=>x.sprite)
        // Retain source gravity/refill staging. New pieces enter above their destination.
        for(const at of frame.spawned||[]){const s=counter(frame.grid[at.row][at.column]);locate(s,{row:-1,column:at.column});pieces.addChild(s);moving.push({sprite:s,from:{row:-1,column:at.column},to:at})}
        await tween(220,p=>{for(const {sprite,from,to} of moving)if(sprite)sprite.position.set(to.column*CELL+25,(from.row+(to.row-from.row)*p)*CELL+25)})
      }
      if(dead||version!==epoch)return
      draw({...before,grid:frame.grid,score:frame.score})
    }
    select(cursor,selected)
  }
  app.ticker.maxFPS=60
  app.ticker.add(callbacks.tick)
  return {draw,select,animate,cancel,destroy(){
    if(dead)return
    cancel();dead=true
    canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',cancelPress)
    app.ticker.remove(callbacks.tick);app.stop();app.destroy(true,{children:true})
  }}
  } catch(error) {
    // init may fail before plugins or renderer exist; each owned part is best-effort.
    try { app.ticker?.stop();app.ticker?.destroy() } catch {}
    try { app.stage?.destroy({children:true}) } catch {}
    try { app.renderer?.destroy(true) } catch {}
    ownedCanvas?.remove()
    throw error
  }
}
