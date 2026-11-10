import type {Frame,Position,Round} from './engine.ts'
import type {BoardView} from './session.ts'

type Reply={receive:(event:string,callback:(value:any)=>void)=>Reply}
type Channel={on:(event:string,callback:(value:any)=>void)=>void;onError:(callback:()=>void)=>void;onClose:(callback:()=>void)=>void;
  join:()=>Reply;push:(event:string,payload:unknown)=>Reply;leave:()=>unknown}
type Transport={channel:Channel;connect:()=>void;disconnect:()=>void}
type Root=HTMLElement&{gameCleanup?:()=>void}
type Own={status:'running';board:number[][];score:number;phase:1|2|3;elapsed_ms:number;duration_ms:number;sequences:Record<string,number>}
type Loader=()=>Promise<{createBoardView:(host:HTMLElement,callbacks:{choose:(p:Position)=>void;tick:()=>void})=>Promise<BoardView>;
  createTransport:(match:string,csrf:string)=>Transport}>

const load:Loader=async()=>{
  const [{createBoardView},{Socket}]=await Promise.all([import('./scene.ts'),import('phoenix')])
  return {createBoardView,createTransport:(match,csrf)=>{
    const socket=new Socket('/game',{params:{_csrf_token:csrf},reconnectAfterMs:(n:number)=>Math.min(n*1000,5000)})
    return {channel:socket.channel(`game:${match}`,{}),connect:()=>socket.connect(),disconnect:()=>socket.disconnect()}
  }}
}
const pieceNames=['','diamante','hexágono','cuadrado con equis','círculo','triángulo','cruz','explosión','limpiafila','limpiacolumna','limpiacolor']
const validPosition=(p:Position)=>!!p&&typeof p==='object'&&Object.keys(p).length===2&&Number.isInteger(p?.row)&&p.row>=0&&p.row<9&&Number.isInteger(p?.column)&&p.column>=0&&p.column<7
const grid=(value:any,zero=false)=>Array.isArray(value)&&value.length===9&&value.every((row:any)=>Array.isArray(row)&&row.length===7&&row.every((t:any)=>Number.isInteger(t)&&t>=(zero?0:1)&&t<=10))
export function validPresentationFrames(frames:any):frames is Frame[]{
  if(!Array.isArray(frames)||frames.length>194)return false
  const keys=['kind','grid','score','phase','ordinaryTypes','combo','popped','from','to','moves','spawned']
  return frames.every(f=>f&&typeof f==='object'&&Object.keys(f).every(k=>keys.includes(k))&&
    ['swap','clear','fall','reshuffle'].includes(f.kind)&&grid(f.grid,true)&&Number.isSafeInteger(f.score)&&f.score>=0&&f.score<=5760000000&&
    [1,2,3].includes(f.phase)&&Number.isInteger(f.combo)&&f.combo>=0&&f.combo<=64&&Array.isArray(f.ordinaryTypes)&&
    f.ordinaryTypes.length===f.phase+3&&f.ordinaryTypes.every((t:any,i:number)=>t===i+1)&&
    Array.isArray(f.popped)&&f.popped.length<=315&&f.popped.every((p:any)=>p&&validPosition(p.position)&&Number.isInteger(p.type)&&p.type>=1&&p.type<=10)&&
    (f.from===undefined||validPosition(f.from))&&(f.to===undefined||validPosition(f.to))&&
    (f.moves===undefined||(Array.isArray(f.moves)&&f.moves.length<=63&&f.moves.every((m:any)=>Array.isArray(m)&&m.length===2&&m.every(validPosition))))&&
    (f.spawned===undefined||(Array.isArray(f.spawned)&&f.spawned.length<=63&&f.spawned.every(validPosition))))&&JSON.stringify(frames).length<=2000000
}
function ownState(value:any,user:string):value is Own {
  return value?.status==='running'&&value.duration_ms===180000&&Number.isInteger(value.elapsed_ms)&&value.elapsed_ms>=0&&value.elapsed_ms<=180000&&
    Number.isSafeInteger(value.score)&&value.score>=0&&[1,2,3].includes(value.phase)&&
    Number.isInteger(value.sequences?.[user])&&value.sequences[user]>=0&&value.sequences[user]<=1000000&&
    Object.keys(value.sequences).length===1&&grid(value.board)
}
const round=(s:Own):Round=>({grid:s.board,score:s.score,phase:s.phase,remainingMs:180000-s.elapsed_ms,
  ordinaryTypes:Array.from({length:s.phase+3},(_,i)=>i+1),status:'playing',seed:0})

// No local simulation, random draw, clock advancement, scoring or money estimate.
export async function mountCompetitive(root:Root,loader:Loader=load){
  if(root.gameCleanup||root.dataset.gameKey!=='rebulu'||root.dataset.gameAdapter!=='rebulu-authoritative-v1')return
  const match=root.dataset.matchId,user=root.dataset.userId,csrf=root.ownerDocument.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content
  if(!match||!user||!csrf)return
  const host=root.querySelector<HTMLElement>('#rebulu-board')!,status=root.querySelector<HTMLElement>('#rebulu-status')!
  const score=root.querySelector<HTMLElement>('#rebulu-score')!,time=root.querySelector<HTMLElement>('#rebulu-time')!
  const phase=root.querySelector<HTMLElement>('#rebulu-phase')!,cell=root.querySelector<HTMLElement>('#rebulu-cell')!
  let disposed=false,terminal=false,busy=false,joined=false,epoch=0,connection=0,sequence=0,own:Own|undefined,view:BoardView|undefined,transport:Transport|undefined
  let cursor:Position={row:0,column:0},selected:Position|null=null
  const listeners:[EventTarget,string,EventListener][]=[]
  const on=(target:EventTarget,event:string,callback:EventListener)=>{target.addEventListener(event,callback);listeners.push([target,event,callback])}
  const disabled=()=>{host.setAttribute('aria-disabled',String(disposed||terminal||busy||root.dataset.status!=='running'))}
  const describe=()=>{cell.textContent=`Fila ${cursor.row+1}, columna ${cursor.column+1}${own?`: ${pieceNames[own.board[cursor.row][cursor.column]]}`:''}.`;view?.select(cursor,selected)}
  function cleanup(){
    if(disposed)return
    disposed=true;epoch++;busy=false;listeners.forEach(([node,event,callback])=>node.removeEventListener(event,callback))
    view?.destroy();transport?.channel.leave();transport?.disconnect();root.dataset.status='disposed';disabled();delete root.gameCleanup
  }
  root.gameCleanup=cleanup
  on(window,'pagehide',cleanup);on(window,'phx:page-loading-start',cleanup)
  disabled()
  function render(state:any){
    if(disposed||terminal)return
    if(ownState(state,user!)){
      if(state.sequences[user!]<sequence||(own&&state.elapsed_ms<own.elapsed_ms))return
      if(busy&&state.sequences[user!]>sequence){view?.cancel?.();view?.draw(round(state))}
      own=state;sequence=state.sequences[user!];root.dataset.status='running';root.dataset.sequence=String(sequence)
      root.dataset.elapsed=String(state.elapsed_ms);score.textContent=String(state.score);phase.textContent=`${state.phase} de 3`
      const seconds=Math.ceil((180000-state.elapsed_ms)/1000);time.textContent=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`
      if(!busy){view?.draw(round(state));status.textContent='Partida en curso. Tu tablero es privado.'}
      describe();disabled()
    }else if(['pending_settlement','settled','refunded','interrupted'].includes(state?.status)){
      terminal=true;epoch++;busy=false;selected=null;view?.cancel?.();root.dataset.status=state.status
      const complete=['pending_settlement','settled'].includes(state.status)&&state.outcome?.elapsed_ms===180000
      time.textContent=complete?'0:00':'Sin confirmar';phase.textContent=complete?'3 de 3':'Sin confirmar'
      const points=Array.isArray(state.outcome?.players)?state.outcome.players.find((p:any)=>String(p?.user_id)===user)?.score:undefined
      if(complete&&Number.isSafeInteger(points)&&points>=0&&points<=5760000000)score.textContent=String(points)
      status.textContent=state.status==='pending_settlement'?'Resultado guardado. Liquidación pendiente.':
        state.status==='settled'?'Partida liquidada una vez. Consulta tu Premio y Neto.':
          state.status==='refunded'?'Partida anulada. Entrada reintegrada completa, sin comisión.':'Partida interrumpida. Revisión pendiente.'
      transport?.channel.leave();transport?.disconnect();disabled()
    }
  }
  function disconnected(){
    if(disposed||terminal)return
    epoch++;connection++;joined=false;busy=false;selected=null;view?.cancel?.();root.dataset.status='connecting'
    status.textContent='Conexión interrumpida. Recuperando tu tablero; el reloj sigue.';disabled()
  }
  function resync(){
    if(!joined||disposed||terminal)return
    const generation=epoch,birth=connection
    const current=()=>joined&&!disposed&&!terminal&&epoch===generation&&connection===birth
    root.dataset.status='connecting';disabled()
    transport?.channel.push('snapshot',{}).receive('ok',state=>{if(current())render(state)})
      .receive('error',()=>{if(current())disconnected()}).receive('timeout',()=>{if(current())disconnected()})
  }
  function input(action:unknown){
    if(disposed||terminal||busy||!joined||!own||root.dataset.status!=='running')return
    busy=true;const generation=++epoch,before=round(own),requested=sequence+1;disabled();status.textContent='Terminando la jugada…'
    transport!.channel.push('input',{seq:requested,action}).receive('ok',async reply=>{
      if(disposed||terminal||generation!==epoch)return
      if(!Number.isInteger(reply?.seq)||reply.seq!==requested||!ownState(reply.snapshot,user!)||!validPresentationFrames(reply.frames)){busy=false;resync();return}
      sequence=Math.max(sequence,reply.seq)
      try{
        // Frames contain only already resolved own cells, never generation state.
        await view?.animate(reply.frames,before)
      }catch{view?.cancel?.()}
      if(disposed||terminal||generation!==epoch)return
      busy=false
      render(own&&(own.sequences[user!]>=reply.seq||own.elapsed_ms>reply.snapshot.elapsed_ms)?own:reply.snapshot)
      status.textContent='Combinación resuelta.';disabled()
    }).receive('error',reply=>{
      if(disposed||terminal||generation!==epoch)return
      busy=false;selected=null;describe();status.textContent=reply?.reason==='illegal_action'?'Ese intercambio no forma una combinación.':'La jugada no fue aceptada. Actualizando tablero…';disabled();resync()
    }).receive('timeout',disconnected)
  }
  function choose(p:Position){
    if(disposed||terminal||busy||root.dataset.status!=='running'||!own||!validPosition(p))return
    cursor={...p}
    if(own.board[p.row][p.column]>=7){selected=null;describe();input({kind:'tap',at:p});return}
    if(selected){const from=selected;selected=null;describe();if(from.row!==p.row||from.column!==p.column)input({kind:'swap',from,to:p})}
    else{selected={...p};describe()}
  }
  try{
    const modules=await loader();if(disposed)return
    const next=await modules.createBoardView(host,{choose,tick:()=>{}})
    if(disposed||!root.isConnected){next.destroy();cleanup();return}
    view=next
    on(host,'keydown',((event:KeyboardEvent)=>{
      if(event.repeat)return
      const directions:Record<string,[number,number]>={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}
      if(directions[event.key]){event.preventDefault();const [r,c]=directions[event.key];cursor={row:Math.max(0,Math.min(8,cursor.row+r)),column:Math.max(0,Math.min(6,cursor.column+c))};describe()}
      else if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(cursor)}
      else if(event.key==='Escape'){event.preventDefault();selected=null;describe()}
    }) as EventListener)
    transport=modules.createTransport(match,csrf)
    transport.channel.on('state',state=>{if(joined)render(state)});transport.channel.onError(disconnected);transport.channel.onClose(disconnected)
    transport.channel.join().receive('ok',state=>{if(!disposed&&!terminal){joined=true;render(state)}}).receive('error',()=>{if(!disposed){joined=false;root.dataset.status='denied';status.textContent='Acceso no disponible. Confirma tu sesión y participación.';disabled()}}).receive('timeout',disconnected)
    transport.connect()
  }catch{
    if(disposed)return
    view?.destroy();view=undefined;transport?.disconnect();root.dataset.status='error';status.textContent='No pudimos mostrar tu tablero. Vuelve a tu sala para reintentar; el reloj sigue.';disabled()
  }
}

export function initRebuluCompetition(){
  const mount=()=>{const root=document.getElementById('authoritative-game');if(root)void mountCompetitive(root)}
  mount();window.addEventListener('phx:page-loading-stop',mount);window.addEventListener('pageshow',mount)
}
