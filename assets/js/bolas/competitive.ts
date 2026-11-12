import type {State,ShotAction} from './engine.ts'
import {loadGamesRuntime,BOLAS_ASSETS,type BoardView,type SceneOptions} from './runtime.ts'
import {boardConfig as C,REGULAR,SPECIAL} from './boardConfig.ts'
import {createStandingsView,validStandings,type Standings} from '../game/standings.ts'

type Reply={receive:(event:string,callback:(value:any)=>void)=>Reply}
type Channel={on:(event:string,callback:(value:any)=>void)=>void;onError:(callback:()=>void)=>void;onClose:(callback:()=>void)=>void;join:()=>Reply;push:(event:string,payload:unknown)=>Reply;leave:()=>unknown}
type Transport={channel:Channel;connect:()=>void;disconnect:()=>void;onDisconnect:(callback:()=>void)=>void;authorize:(signal:AbortSignal)=>Promise<boolean|undefined>}
type Root=HTMLElement&{gameCleanup?:()=>void}
type Own={status:'running';duration_ms:number;elapsed_ms:number;revision:number;sequences:Record<string,number>;standings:Standings;
 balls:State['balls'];queue:State['queue'];score:number;phase:1|2|3;elapsedMs:number;remainingMs:number;runStatus:'playing'|'lost'|'finished';freezeMs:number;
 rowPhase:number;rowDurationMs:number;rowElapsedMs:number;rowUrgent:boolean;lostAt:number|null;angle:number;pendingShot:any;lastAction:ShotAction|null}
type Loader=()=>Promise<{createBoardView:(host:HTMLElement,callbacks:{aim:(angle:number)=>void;fire:()=>void;tick:()=>void},options:SceneOptions)=>Promise<BoardView>;createTransport:(match:string,csrf:string,user:string)=>Transport}>
const load:Loader=async()=>{
 const [{createBoardView},{Socket}]=await Promise.all([loadGamesRuntime(),import('phoenix')])
 return {createBoardView,createTransport:(match,csrf,user)=>{
  const socket=new Socket('/game',{params:{_csrf_token:csrf},reconnectAfterMs:(n:number)=>Math.min(n*1000,5000)})
  return {channel:socket.channel(`game:${match}`,{}),connect:()=>socket.connect(),disconnect:()=>socket.disconnect(),onDisconnect:callback=>{socket.onError(callback);socket.onClose(callback)},authorize:async signal=>{
   const response=await fetch(`/partidas/${encodeURIComponent(match)}/acceso?user=${encodeURIComponent(user)}`,{signal,credentials:'same-origin',cache:'no-store',redirect:'error'})
   return response.status===204?true:response.status===404?false:undefined
  }}
 }}
}
const exact=(v:any,keys:string[],optional:string[]=[])=>!!v&&typeof v==='object'&&!Array.isArray(v)&&keys.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>keys.includes(k)||optional.includes(k))
const integer=(v:any,min=0,max=5760000000)=>Number.isSafeInteger(v)&&v>=min&&v<=max
const finite=(v:any,min:number,max:number)=>Number.isFinite(v)&&v>=min&&v<=max
const phase=(v:any)=>[1,2,3].includes(v)
const point=(p:any)=>exact(p,['x','y'])&&finite(p.x,-500,500)&&finite(p.y,-2000,1000)
const ball=(b:any)=>exact(b,['id','i','j','x','y','key'])&&integer(b.id,1,100000)&&integer(b.i,0,24)&&integer(b.j,0,30)&&finite(b.x,-500,500)&&finite(b.y,-2000,1000)&&[...REGULAR,...SPECIAL].includes(b.key)
const balls=(v:any)=>Array.isArray(v)&&v.length<=400&&v.every(ball)&&new Set(v.map(b=>b.id)).size===v.length
const angle=(v:any)=>finite(v,C.minAngle,C.maxAngle)
export function validShotAction(a:any):a is ShotAction{
 return exact(a,['key','path','attached','matched','detached','destroyed','powers','scoreDelta','group','phase','acceptedAt'])&&REGULAR.includes(a.key)&&
  Array.isArray(a.path)&&a.path.length<=514&&a.path.every(point)&&ball(a.attached)&&balls(a.matched)&&balls(a.detached)&&balls(a.destroyed)&&
  Array.isArray(a.powers)&&a.powers.length<=400&&a.powers.every((p:any)=>SPECIAL.includes(p))&&integer(a.scoreDelta)&&integer(a.group,0,720)&&phase(a.phase)&&integer(a.acceptedAt,0,179999)
}
const pending=(p:any)=>p===null||(exact(p,['id','angle','key','phase','accepted_at','due_at'])&&integer(p.id,1,721)&&angle(p.angle)&&REGULAR.includes(p.key)&&phase(p.phase)&&integer(p.accepted_at,0,179999)&&integer(p.due_at,p.accepted_at,180000)&&p.due_at===Math.min(180000,p.accepted_at+260))
export function validOwnState(s:any,user:string):s is Own{
 return exact(s,['status','duration_ms','elapsed_ms','revision','sequences','standings','balls','queue','score','phase','elapsedMs','remainingMs','runStatus','freezeMs','rowPhase','rowDurationMs','rowElapsedMs','rowUrgent','lostAt','angle','pendingShot','lastAction'])&&
  s.status==='running'&&s.duration_ms===180000&&integer(s.elapsed_ms,0,180000)&&integer(s.revision)&&exact(s.sequences,[user])&&integer(s.sequences[user],0,1000000)&&validStandings(s.standings)&&
  balls(s.balls)&&Array.isArray(s.queue)&&s.queue.length===3&&s.queue.every((k:any)=>REGULAR.includes(k))&&integer(s.score)&&phase(s.phase)&&s.elapsedMs===s.elapsed_ms&&s.remainingMs===180000-s.elapsed_ms&&
  ['playing','lost','finished'].includes(s.runStatus)&&integer(s.freezeMs,0,5000)&&phase(s.rowPhase)&&[150,2000,2500,3000].includes(s.rowDurationMs)&&integer(s.rowElapsedMs,0,s.rowDurationMs)&&typeof s.rowUrgent==='boolean'&&
  (s.lostAt===null||integer(s.lostAt,0,s.elapsed_ms))&&angle(s.angle)&&pending(s.pendingShot)&&(s.lastAction===null||validShotAction(s.lastAction))&&s.standings.rows.find((r:any)=>r.own)?.score===s.score
}
function terminalState(s:any){
 if(['interrupted','refunded'].includes(s?.status))return exact(s,['status'])
 if(!['pending_settlement','settled'].includes(s?.status))return false
 if(s.completed===false)return exact(s,['status','completed'])
 return exact(s,['status','completed','duration_ms','elapsed_ms','standings'],['revision'])&&s.completed===true&&s.duration_ms===180000&&s.elapsed_ms===180000&&validStandings(s.standings)&&(s.revision===undefined||integer(s.revision))
}
const deniedReply=(v:any)=>['unauthorized','forbidden','expired','revoked','not_found'].includes(v?.reason)
// The native scene reads only revealed balls and queue. No local reducer runs.
const drawing=(s:Own)=>({balls:s.balls,queue:s.queue,pendingShot:s.pendingShot})
const names:Record<string,string>={yellow:'amarilla',green:'verde',red:'roja',blue:'azul'}

export async function mountBolasCompetition(root:Root,loader:Loader=load){
 if(root.gameCleanup||root.dataset.gameKey!=='que-bolas'||root.dataset.gameAdapter!=='bolas-authoritative-v1')return
 const match=root.dataset.matchId,user=root.dataset.userId,csrf=root.ownerDocument.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content
 if(!match||!user||!csrf)return
 const get=<T extends HTMLElement>(id:string)=>root.querySelector<T>(`#bolas-${id}`)!
 const host=get('board'),status=get('status'),menu=get<HTMLDetailsElement>('menu'),controls=['left','right','fire'].map(id=>get<HTMLButtonElement>(id)),standings=createStandingsView(root)
 let disposed=false,terminal=false,denied=false,joined=false,requesting=false,animating=false,epoch=0,connection=0,visual=0,sequence=0,aim=-Math.PI/2,own:Own|undefined,view:BoardView|undefined,transport:Transport|undefined,lastAction=''
 const startup=new AbortController()
 let probe:AbortController|undefined,probeGeneration=0,nextProbeAt=0
 const listeners:[EventTarget,string,EventListener][]=[]
 const on=(n:EventTarget,t:string,f:EventListener)=>{n.addEventListener(t,f);listeners.push([n,t,f])}
 const message=(text:string)=>{if(status.textContent!==text)status.textContent=text}
 const canInput=()=>!disposed&&!terminal&&!denied&&joined&&!requesting&&root.dataset.status==='running'&&own?.runStatus==='playing'&&!own.pendingShot&&!menu.open
 function disabled(){const value=!canInput();for(const control of controls)control.disabled=value;host.setAttribute('aria-disabled',String(value));root.dataset.busy=String(requesting||!!own?.pendingShot)}
 const cancelProbe=()=>{probeGeneration++;probe?.abort();probe=undefined}
 function cleanup(){
  if(disposed)return
  disposed=true;cancelProbe();epoch++;visual++;own=undefined;listeners.forEach(([n,t,f])=>n.removeEventListener(t,f));standings.clear('disposed');startup.abort();view?.destroy();view=undefined;transport?.channel.leave();transport?.disconnect();root.dataset.status='disposed';disabled();delete root.gameCleanup
 }
 root.gameCleanup=cleanup
 on(window,'pagehide',cleanup);on(window,'phx:page-loading-start',cleanup)
 function deny(){
  if(disposed||denied)return
  denied=true;cancelProbe();epoch++;visual++;joined=false;requesting=false;own=undefined;startup.abort();view?.destroy();view=undefined;delete root.dataset.sequence;delete root.dataset.revision;delete root.dataset.elapsed;get<HTMLButtonElement>('audio').disabled=true;for(const id of ['score','time','phase','preview'])get(id).textContent='Sin confirmar';get('freeze').textContent='';get('pressure').textContent='';standings.clear('denied');root.dataset.status='denied';message('Acceso no disponible. Confirma tu sesión y participación.');transport?.channel.leave();transport?.disconnect();disabled()
 }
 function render(s:any){
  if(disposed||denied)return
  if(deniedReply(s)){deny();return}
  if(terminal)return
  if(validOwnState(s,user!)){
   if(s.sequences[user!]<sequence||(own&&(s.elapsed_ms<own.elapsed_ms||s.revision<own.revision)))return
   const before=own,action=s.lastAction,key=action?`${action.acceptedAt}:${action.attached.id}:${action.group}`:''
   own=s;sequence=s.sequences[user!];root.dataset.status='running';root.dataset.sequence=String(sequence);root.dataset.revision=String(s.revision);root.dataset.elapsed=String(s.elapsed_ms)
   get('score').textContent=String(s.score);const sec=Math.ceil(s.remainingMs/1000);get('time').textContent=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`
   get('phase').textContent=`Etapa ${s.phase} de 3 · descenso ${s.phase===1?'3':s.phase===2?'2,5':'2'} s`;get('pressure').textContent=s.rowUrgent?'Relleno urgente del tablero · 0,15 s por fila.':''
   get('preview').textContent=`Actual: ${names[s.queue[0]]}. Siguientes: 1, ${names[s.queue[1]]}; 2, ${names[s.queue[2]]}.`;get('freeze').textContent=s.freezeMs>0?`❄ Descenso congelado · ${Math.ceil(s.freezeMs/1000)} s. El reloj continúa.`:''
   standings.show(s.standings,s.elapsed_ms,'running')
   if(before&&action&&key!==lastAction){
    visual++;view?.cancel?.();const version=visual;animating=true;lastAction=key
    void view?.animate(action,drawing(before)).catch(()=>{if(!disposed&&!denied&&!terminal&&version===visual)view?.cancel?.()}).finally(()=>{if(!disposed&&!denied&&!terminal&&version===visual&&own){animating=false;view?.draw(drawing(own))}})
   }else{lastAction=key;if(s.runStatus==='lost'){visual++;animating=false;view?.cancel?.()}if(!animating)view?.draw(drawing(s))}
   message(s.runStatus==='lost'?`Tu juego terminó · ${s.score} puntos. Tu puntuación está fijada. La partida sigue. Puedes seguir la clasificación.`:
    s.pendingShot?'Disparo aceptado. El servidor resuelve la jugada…':s.freezeMs>0?'Descenso congelado. El reloj continúa.':action&&action.scoreDelta>0?`Jugada confirmada · +${action.scoreDelta} puntos.`:'Partida en curso. Apunta y dispara; tu tablero es privado.')
   disabled()
  }else if(terminalState(s)){
   terminal=true;cancelProbe();epoch++;visual++;requesting=false;animating=false;view?.cancel?.();root.dataset.status=s.status
   const complete=s.completed===true;get('time').textContent=complete?'0:00':'Sin confirmar';get('phase').textContent=complete?'Etapa 3 de 3':'Sin confirmar'
   if(complete){standings.show(s.standings,180000,s.status);get('score').textContent=String(s.standings.rows.find((r:any)=>r.own).score)}else standings.clear(s.status)
   message(s.status==='pending_settlement'?'Resultado guardado. Liquidación pendiente.':s.status==='settled'?'Partida liquidada una vez. Consulta tu Premio y Neto.':s.status==='refunded'?'Partida anulada. Entrada reintegrada completa, sin comisión.':'Partida interrumpida. Revisión pendiente.')
   transport?.channel.leave();transport?.disconnect();disabled()
  }else{epoch++;visual++;requesting=false;animating=false;view?.cancel?.();root.dataset.status='connecting';standings.stale(false);message('Tablero sin confirmar. Esperando un estado completo del servidor…');disabled()}
 }
 function disconnected(){
  if(disposed||terminal||denied)return
  epoch++;connection++;visual++;joined=false;requesting=false;animating=false;view?.cancel?.();root.dataset.status='connecting';standings.stale(true);message('Conexión interrumpida. Recuperando tu tablero; el reloj sigue.');disabled()
 }
 function checkAccess(){
  if(disposed||terminal||denied||probe||root.dataset.matchId!==match||root.dataset.userId!==user||performance.now()<nextProbeAt)return
  nextProbeAt=performance.now()+1000;const request=new AbortController(),generation=probeGeneration;probe=request;const timeout=setTimeout(()=>request.abort(),5000)
  void transport!.authorize(request.signal).then(allowed=>{if(!request.signal.aborted&&!disposed&&!terminal&&!denied&&generation===probeGeneration&&root.dataset.matchId===match&&root.dataset.userId===user&&allowed===false)deny()}).catch(()=>{}).finally(()=>{clearTimeout(timeout);if(probe===request)probe=undefined})
 }
 function resync(){
  if(!joined||disposed||terminal||denied)return
  const generation=epoch,birth=connection,current=()=>joined&&!disposed&&!terminal&&epoch===generation&&connection===birth
  root.dataset.status='connecting';standings.stale(false);disabled()
  transport?.channel.push('snapshot',{}).receive('ok',s=>{if(current())render(s)}).receive('error',r=>{if(current()){if(deniedReply(r))deny();else disconnected()}}).receive('timeout',()=>{if(current())disconnected()})
 }
 function fire(){
  if(!canInput())return
  requesting=true;const generation=++epoch,requested=sequence+1;disabled();message('Enviando disparo…')
  transport!.channel.push('input',{seq:requested,action:{kind:'shoot',angle:aim}}).receive('ok',reply=>{
   if(disposed||terminal||denied||generation!==epoch)return
   requesting=false
   if(reply?.seq!==requested||!validOwnState(reply.snapshot,user!)){resync();return}
   sequence=Math.max(sequence,reply.seq);render(own&&own.revision>=reply.snapshot.revision?own:reply.snapshot)
  }).receive('error',r=>{if(disposed||terminal||generation!==epoch)return;if(deniedReply(r)){deny();return}requesting=false;message('El disparo no fue aceptado. Actualizando tablero…');disabled();resync()}).receive('timeout',()=>{if(!disposed&&!terminal&&!denied&&generation===epoch)disconnected()})
 }
 function aimAt(value:number){if(!canInput()||!Number.isFinite(value))return;aim=Math.max(C.minAngle,Math.min(C.maxAngle,value));view?.aim(aim)}
 for(const [link,target] of [['#rebulu-see-standings','#rebulu-standings-heading'],['#rebulu-return-board','#bolas-board']]){const control=root.querySelector<HTMLElement>(link),destination=root.querySelector<HTMLElement>(target);if(control&&destination)on(control,'click',e=>{e.preventDefault();destination.focus()})}
 const resume=()=>{menu.open=false;host.focus();disabled()}
 on(get('resume'),'click',resume);on(menu,'toggle',disabled);on(menu,'keydown',((e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();resume()}}) as EventListener)
 on(get('left'),'click',()=>aimAt(aim-.07));on(get('right'),'click',()=>aimAt(aim+.07));on(get('fire'),'click',fire)
 on(host,'keydown',((e:KeyboardEvent)=>{if(e.repeat)return;if(e.key==='Escape'){e.preventDefault();resume()}else if(['ArrowLeft','ArrowRight','Enter',' '].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')aimAt(aim-.07);else if(e.key==='ArrowRight')aimAt(aim+.07);else fire()}}) as EventListener)
 disabled()
 try{
  const modules=await loader();if(disposed)return
  const next=await modules.createBoardView(host,{aim:aimAt,fire,tick:()=>{}},{assetBase:BOLAS_ASSETS,signal:startup.signal})
  if(disposed||!root.isConnected){next.destroy();cleanup();return}
  view=next;const audio=get<HTMLButtonElement>('audio');audio.disabled=false;on(audio,'click',()=>{const enabled=audio.getAttribute('aria-pressed')!=='true';view?.setAudioEnabled?.(enabled);audio.setAttribute('aria-pressed',String(enabled));audio.textContent=enabled?'Silenciar sonido':'Activar sonido'});transport=modules.createTransport(match,csrf,user)
  transport.onDisconnect(()=>{disconnected();checkAccess()});transport.channel.on('access',v=>{if(v?.status==='denied')deny()});transport.channel.on('state',s=>{if(joined)render(s)});transport.channel.onError(disconnected);transport.channel.onClose(disconnected)
  transport.channel.join().receive('ok',s=>{if(!disposed&&!terminal&&!denied){cancelProbe();joined=true;render(s)}}).receive('error',deny).receive('timeout',disconnected);transport.connect()
 }catch{if(disposed)return;view?.destroy();view=undefined;transport?.disconnect();root.dataset.status='error';message('No pudimos mostrar tu tablero. Vuelve a tu sala para reintentar; el reloj sigue.');disabled()}
}
export function initBolasCompetition(){
 const mount=()=>{const root=document.getElementById('authoritative-game');if(root)void mountBolasCompetition(root)}
 mount();window.addEventListener('phx:page-loading-stop',mount);window.addEventListener('pageshow',mount)
}
