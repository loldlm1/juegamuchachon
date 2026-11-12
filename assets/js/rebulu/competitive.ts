import type {Frame,Position,Round} from './engine.ts'
import {loadGamesRuntime,REBULU_ASSETS,type BoardView,type SceneOptions} from './runtime.ts'
import {createStandingsView,validStandings,type Standings} from '../game/standings.ts'

type Reply={receive:(event:string,callback:(value:any)=>void)=>Reply}
type Channel={on:(event:string,callback:(value:any)=>void)=>void;onError:(callback:()=>void)=>void;onClose:(callback:()=>void)=>void;
  join:()=>Reply;push:(event:string,payload:unknown)=>Reply;leave:()=>unknown}
type Transport={channel:Channel;connect:()=>void;disconnect:()=>void;onDisconnect:(callback:()=>void)=>void;authorize:(signal:AbortSignal)=>Promise<boolean|undefined>}
type Root=HTMLElement&{gameCleanup?:()=>void}
type Own={status:'running';board:number[][];score:number;phase:1|2|3;elapsed_ms:number;duration_ms:number;sequences:Record<string,number>;revision:number;standings:Standings}
type Loader=()=>Promise<{createBoardView:(host:HTMLElement,callbacks:{choose:(p:Position)=>void;tick:()=>void},options:SceneOptions)=>Promise<BoardView>;
  createTransport:(match:string,csrf:string,user:string)=>Transport}>

const load:Loader=async()=>{
  const [{createBoardView},{Socket}]=await Promise.all([loadGamesRuntime(),import('phoenix')])
  return {createBoardView,createTransport:(match,csrf,user)=>{
    const socket=new Socket('/game',{params:{_csrf_token:csrf},reconnectAfterMs:(n:number)=>Math.min(n*1000,5000)})
    return {channel:socket.channel(`game:${match}`,{}),connect:()=>socket.connect(),disconnect:()=>socket.disconnect(),
      onDisconnect:callback=>{socket.onError(callback);socket.onClose(callback)},
      authorize:async signal=>{
        const response=await fetch(`/partidas/${encodeURIComponent(match)}/acceso?user=${encodeURIComponent(user)}`,
          {signal,credentials:'same-origin',cache:'no-store',redirect:'error'})
        return response.status===204?true:response.status===404?false:undefined
      }}
  }}
}
const pieceNames=['','dragón','rana','tritón','serpiente','araña','yeti','explosión','limpiafila','limpiacolumna','limpiacolor']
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
const exactKeys=(value:any,required:string[],optional:string[]=[])=>!!value&&typeof value==='object'&&!Array.isArray(value)&&
  required.every(k=>Object.hasOwn(value,k))&&Object.keys(value).every(k=>required.includes(k)||optional.includes(k))
const revision=(n:any)=>Number.isSafeInteger(n)&&n>=0
function ownState(value:any,user:string):value is Own {
  return exactKeys(value,['status','board','duration_ms','elapsed_ms','phase','score','sequences','revision','standings'])&&
    value.status==='running'&&value.duration_ms===180000&&Number.isInteger(value.elapsed_ms)&&value.elapsed_ms>=0&&value.elapsed_ms<=180000&&
    Number.isSafeInteger(value.score)&&value.score>=0&&value.score<=5760000000&&[1,2,3].includes(value.phase)&&revision(value.revision)&&
    Number.isInteger(value.sequences?.[user])&&value.sequences[user]>=0&&value.sequences[user]<=1000000&&
    Object.keys(value.sequences).length===1&&grid(value.board)&&validStandings(value.standings)&&
    value.standings.rows.find((r:any)=>r.own)?.score===value.score
}
function terminalState(value:any){
  if(['interrupted','refunded'].includes(value?.status))return exactKeys(value,['status'])
  if(!['pending_settlement','settled'].includes(value?.status))return false
  if(value.completed===false)return exactKeys(value,['status','completed'])
  return exactKeys(value,['status','completed','duration_ms','elapsed_ms','standings'],['revision'])&&value.completed===true&&
    value.duration_ms===180000&&value.elapsed_ms===180000&&validStandings(value.standings)&&
    (value.revision===undefined||revision(value.revision))
}
const deniedReply=(reply:any)=>['unauthorized','forbidden','expired','revoked','not_found'].includes(reply?.reason)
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
  const statusText=(value:string)=>{if(status.textContent!==value)status.textContent=value}
  const standingsView=createStandingsView(root)
  const startup=new AbortController()
  let denied=false,probeGeneration=0,nextProbeAt=0,probe:AbortController|undefined
  const cancelProbe=()=>{probeGeneration++;probe?.abort();probe=undefined}
  let disposed=false,terminal=false,busy=false,joined=false,epoch=0,connection=0,sequence=0,own:Own|undefined,view:BoardView|undefined,transport:Transport|undefined
  let cursor:Position={row:0,column:0},selected:Position|null=null
  const listeners:[EventTarget,string,EventListener][]=[]
  const on=(target:EventTarget,event:string,callback:EventListener)=>{target.addEventListener(event,callback);listeners.push([target,event,callback])}
  const disabled=()=>{host.setAttribute('aria-disabled',String(disposed||terminal||busy||root.dataset.status!=='running'))}
  const describe=()=>{cell.textContent=`Fila ${cursor.row+1}, columna ${cursor.column+1}${own?`: ${pieceNames[own.board[cursor.row][cursor.column]]}`:''}.`;view?.select(cursor,selected)}
  function cleanup(){
    if(disposed)return
    disposed=true;cancelProbe();epoch++;busy=false;listeners.forEach(([node,event,callback])=>node.removeEventListener(event,callback))
    own=undefined;startup.abort();standingsView.clear('disposed');view?.destroy();view=undefined;transport?.channel.leave();transport?.disconnect();root.dataset.status='disposed';disabled();delete root.gameCleanup
  }
  root.gameCleanup=cleanup
  on(window,'pagehide',cleanup);on(window,'phx:page-loading-start',cleanup)
  for(const [link,target] of [['#rebulu-see-standings','#rebulu-standings-heading'],['#rebulu-return-board','#rebulu-board']]){
    const control=root.querySelector<HTMLElement>(link),destination=root.querySelector<HTMLElement>(target)
    if(control&&destination)on(control,'click',event=>{event.preventDefault();destination.focus()})
  }
  disabled()
  function deny(){
    if(disposed||denied)return
    denied=true;cancelProbe();epoch++;connection++;joined=false;busy=false;selected=null;own=undefined;view?.cancel?.()
    startup.abort();view?.destroy();view=undefined
    delete root.dataset.sequence;delete root.dataset.revision;delete root.dataset.elapsed
    score.textContent='—';time.textContent='—';phase.textContent='—';cell.textContent=''
    standingsView.clear('denied');root.dataset.status='denied';statusText('Acceso no disponible. Confirma tu sesión y participación.')
    transport?.channel.leave();transport?.disconnect();disabled()
  }
  function render(state:any){
    if(disposed||terminal||denied)return
    if(deniedReply(state)){deny();return}
    if(ownState(state,user!)){
      if(state.sequences[user!]<sequence||(own&&(state.elapsed_ms<own.elapsed_ms||state.revision<own.revision)))return
      if(busy&&state.sequences[user!]>sequence){view?.cancel?.();view?.draw(round(state))}
      own=state;sequence=state.sequences[user!];root.dataset.status='running';root.dataset.sequence=String(sequence)
      root.dataset.revision=String(state.revision);standingsView.show(state.standings,state.elapsed_ms,'running')
      root.dataset.elapsed=String(state.elapsed_ms);score.textContent=String(state.score);phase.textContent=`${state.phase} de 3`
      const seconds=Math.ceil((180000-state.elapsed_ms)/1000);time.textContent=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`
      if(!busy){view?.draw(round(state));statusText('Partida en curso. Tu tablero es privado.')}
      describe();disabled()
    }else if(terminalState(state)){
      terminal=true;cancelProbe();epoch++;busy=false;selected=null;view?.cancel?.();root.dataset.status=state.status
      const complete=state.completed===true
      time.textContent=complete?'0:00':'Sin confirmar';phase.textContent=complete?'3 de 3':'Sin confirmar'
      const points=complete?state.standings.rows.find((row:any)=>row.own).score:undefined
      if(complete)standingsView.show(state.standings,180000,state.status)
      else standingsView.clear(state.status)
      if(complete&&Number.isSafeInteger(points)&&points>=0&&points<=5760000000)score.textContent=String(points)
      statusText(state.status==='pending_settlement'?'Resultado guardado. Liquidación pendiente.':
        state.status==='settled'?'Partida liquidada una vez. Consulta tu Premio y Neto.':
          state.status==='refunded'?'Partida anulada. Entrada reintegrada completa, sin comisión.':'Partida interrumpida. Revisión pendiente.')
      transport?.channel.leave();transport?.disconnect();disabled()
    }else standingsView.stale(false)
  }
  function disconnected(){
    if(disposed||terminal||denied)return
    epoch++;connection++;joined=false;busy=false;selected=null;view?.cancel?.();root.dataset.status='connecting'
    standingsView.stale(true);statusText('Conexión interrumpida. Recuperando tu tablero; el reloj sigue.');disabled()
  }
  // A refused socket handshake never reaches Channel.join. Recheck only after
  // transport failures, using an empty exact-room/current-owner authorization
  // response. Network failure is unknown and preserves the last complete read.
  function checkAccess(){
    if(disposed||terminal||denied||probe||root.dataset.matchId!==match||root.dataset.userId!==user||performance.now()<nextProbeAt)return
    nextProbeAt=performance.now()+1000
    const request=new AbortController(),generation=probeGeneration
    probe=request
    const timeout=setTimeout(()=>request.abort(),5000)
    void transport!.authorize(request.signal).then(allowed=>{
      if(!request.signal.aborted&&!disposed&&!terminal&&!denied&&generation===probeGeneration&&
        root.dataset.matchId===match&&root.dataset.userId===user&&allowed===false)deny()
    }).catch(()=>{}).finally(()=>{clearTimeout(timeout);if(probe===request)probe=undefined})
  }
  function resync(){
    if(!joined||disposed||terminal||denied)return
    const generation=epoch,birth=connection
    const current=()=>joined&&!disposed&&!terminal&&epoch===generation&&connection===birth
    root.dataset.status='connecting';standingsView.stale(false);disabled()
    transport?.channel.push('snapshot',{}).receive('ok',state=>{if(current())render(state)})
      .receive('error',reply=>{if(current()){if(deniedReply(reply))deny();else disconnected()}}).receive('timeout',()=>{if(current())disconnected()})
  }
  function input(action:unknown){
    if(disposed||terminal||busy||!joined||!own||root.dataset.status!=='running')return
    busy=true;const generation=++epoch,before=round(own),requested=sequence+1;disabled();statusText('Terminando la jugada…')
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
      render(own&&own.revision>=reply.snapshot.revision?own:reply.snapshot)
      statusText('Combinación resuelta.');disabled()
    }).receive('error',reply=>{
      if(disposed||terminal||generation!==epoch)return
      if(deniedReply(reply)){deny();return}
      busy=false;selected=null;describe();statusText(reply?.reason==='illegal_action'?'Ese intercambio no forma una combinación.':'La jugada no fue aceptada. Actualizando tablero…');disabled();resync()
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
    const next=await modules.createBoardView(host,{choose,tick:()=>{}},{assetBase:REBULU_ASSETS,signal:startup.signal})
    if(disposed||!root.isConnected){next.destroy();cleanup();return}
    view=next
    const audio=root.querySelector<HTMLButtonElement>('#rebulu-audio')
    if(audio){audio.disabled=false;on(audio,'click',()=>{const enabled=audio.getAttribute('aria-pressed')!=='true';view?.setAudioEnabled?.(enabled);audio.setAttribute('aria-pressed',String(enabled));audio.textContent=enabled?'Silenciar sonido':'Activar sonido'})}
    on(host,'keydown',((event:KeyboardEvent)=>{
      if(event.repeat)return
      const directions:Record<string,[number,number]>={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}
      if(directions[event.key]){event.preventDefault();const [r,c]=directions[event.key];cursor={row:Math.max(0,Math.min(8,cursor.row+r)),column:Math.max(0,Math.min(6,cursor.column+c))};describe()}
      else if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(cursor)}
      else if(event.key==='Escape'){event.preventDefault();selected=null;describe()}
    }) as EventListener)
    transport=modules.createTransport(match,csrf,user)
    transport.onDisconnect(()=>{disconnected();checkAccess()})
    transport.channel.on('access',value=>{if(value?.status==='denied')deny()});
    transport.channel.on('state',state=>{if(joined)render(state)});transport.channel.onError(disconnected);transport.channel.onClose(disconnected)
    transport.channel.join().receive('ok',state=>{if(!disposed&&!terminal&&!denied){cancelProbe();joined=true;render(state)}}).receive('error',deny).receive('timeout',disconnected)
    transport.connect()
  }catch{
    if(disposed)return
    view?.destroy();view=undefined;transport?.disconnect();standingsView.stale(false);root.dataset.status='error';statusText('No pudimos mostrar tu tablero. Vuelve a tu sala para reintentar; el reloj sigue.');disabled()
  }
}

export function initRebuluCompetition(){
  const mount=()=>{const root=document.getElementById('authoritative-game');if(root)void mountCompetitive(root)}
  mount();window.addEventListener('phx:page-loading-stop',mount);window.addEventListener('pageshow',mount)
}
