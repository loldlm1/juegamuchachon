// Off-host, opt-in observer injected by the private acceptance driver only.
// No application route, telemetry flag, raw frame log or production hook.
export function installSnakeObserver(){
 const hist=()=>{const bounds=[.05,.1,.25,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,60000,Infinity];const bins=bounds.map(()=>0);let count=0,sum=0,max=0;return {add(n){if(!Number.isFinite(n)||n<0)return;const i=bounds.findIndex(b=>n<=b);bins[i<0?bins.length-1:i]++;count++;sum+=n;max=Math.max(max,n);},report(){const pct=p=>{let n=0;for(let i=0;i<bins.length;i++){n+=bins[i];if(n>=Math.ceil(count*p))return Number.isFinite(bounds[i])?bounds[i]:null;}return null;};return {count,mean_ms:count?sum/count:null,max_ms:count?max:null,p95_upper_ms:count?pct(.95):null,bucket_upper_ms:bounds.map(n=>Number.isFinite(n)?n:null),bucket_counts:[...bins]};}};};
 const h={draw_interval:hist(),draw_cpu:hist(),event_to_send:hist(),control_event_to_matching_ack:hist(),matched_ack_rtt:hist()};
 const pending=new Map();let lastEvent=null,lastDraw=null,drawing=null,current=null,ownId=null,ids=[],match=null,activityState=null,native=null;
 const stats={draws:0,visible_draws:0,hidden_draws:0,sent:0,acked:0,rejected:0,invalid:0,timeouts:0,snapshots:0,first_acked_at_ms:null,last_acked_at_ms:null,first_acked_sequence:null,last_acked_sequence:null,first_state_elapsed_ms:null,last_state_elapsed_ms:null,eligible_control_events:0,matched_control_events:0,received_bytes:0,sent_bytes:0,max_pending:0,terminal_rejoins:0,native_errors:0,recovery_requests:0,interrupted_inputs:0,native_offers:0,native_coalesced:0,max_ack_gap_ms:0,terminal_observed_at_ms:null,control_leave_sends:0,control_leave_acks:0};
 function configure(user,roster,matchId){ownId=String(user);ids=roster.map(String);match=matchId;activityState=activity();}
 function fromDOM(){if(match)return;const root=document.querySelector('#authoritative-game');if(root){try{configure(root.dataset.userId,Object.keys(JSON.parse(root.dataset.playerNames)),root.dataset.matchId);}catch{stats.invalid++;}}}
 function receive(raw,lifecycle){fromDOM();if(!match)return;const decoded=decodeSnakeFrame(raw,match,ids,lifecycle.leaveRef);if(!decoded){stats.invalid++;return;}
 stats.received_bytes+=new TextEncoder().encode(raw).byteLength;
 if(decoded.control_leave){lifecycle.leaveRef=null;stats.control_leave_acks++;return;}
 if(decoded.ref&&pending.has(decoded.ref)&&pending.get(decoded.ref).topic===decoded.topic){
  const item=pending.get(decoded.ref);pending.delete(decoded.ref);clearTimeout(item.timer);
  if(decoded.reply?.seq===item.seq){const now=performance.now();if(stats.last_acked_at_ms!==null)stats.max_ack_gap_ms=Math.max(stats.max_ack_gap_ms,now-stats.last_acked_at_ms);stats.acked++;h.matched_ack_rtt.add(now-item.sent);stats.first_acked_at_ms??=now;stats.last_acked_at_ms=now;stats.first_acked_sequence??=item.seq;stats.last_acked_sequence=item.seq;if(item.event!==null)h.control_event_to_matching_ack.add(now-item.event);}
  else if(decoded.rejected)stats.rejected++;
 }
 const s=decoded.state;if(!s)return;
 if(s.status!=='running'){current=s;stats.terminal_observed_at_ms=performance.now();for(const p of pending.values()){clearTimeout(p.timer);stats.interrupted_inputs++;}pending.clear();return;}
 if(current?.status==='running'&&s.elapsed_ms<current.elapsed_ms)return;
 current=s;stats.snapshots++;stats.first_state_elapsed_ms??=s.elapsed_ms;stats.last_state_elapsed_ms=s.elapsed_ms;activityState.observe(s,ownId);

 }
 function sent(raw,lifecycle){fromDOM();if(!match||typeof raw!=='string'||raw.length>4096)return;
 let f;try{f=JSON.parse(raw);}catch{return;}
 if(!Array.isArray(f)||f.length!==5||f[2]!==`game:${match}`)return;
 if(f[3]==='phx_leave'){if(typeof f[1]==='string'&&f[1].length>0&&f[1].length<=32&&f[4]&&typeof f[4]==='object'&&!Array.isArray(f[4])&&Object.keys(f[4]).length===0){lifecycle.leaveRef=f[1];stats.control_leave_sends++;}else stats.invalid++;return;}
 if(f[3]!=='input')return;
 const p=f[4];if(!p||Object.keys(p).sort().join(',')!=='angle,boost,seq'||!Number.isFinite(p.angle)||Math.abs(p.angle)>Math.PI||typeof p.boost!=='boolean'||!Number.isInteger(p.seq)) {stats.invalid++;return;}
 if(pending.size>=4){stats.invalid++;return;}
 const now=performance.now(),own=current?.players?.find(p=>String(p.user_id)===ownId);stats.sent++;stats.sent_bytes+=new TextEncoder().encode(raw).byteLength;
 const event=lastEvent&&now-lastEvent.at<=300?lastEvent.at:null;lastEvent=null;if(event!==null){h.event_to_send.add(now-event);stats.matched_control_events++;}
 const item={topic:f[2],seq:p.seq,requested_angle:p.angle,requested_boost:p.boost,sent:now,event,angle:own?.angle,boost:own?.boosting,deaths:own?.deaths};item.timer=setTimeout(()=>{pending.delete(String(f[1]));stats.timeouts++;},5000);pending.set(String(f[1]),item);stats.max_pending=Math.max(stats.max_pending,pending.size);
 }
 for(const event of ['pointerdown','pointermove','pointerup','keydown','keyup','click'])document.addEventListener(event,e=>{
  const target=e.target,root=document.querySelector('#authoritative-game');if(!root||target?.closest?.('input,textarea,select,[contenteditable]'))return;
  let eligible=false;
  if(event.startsWith('key')){
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   const p=loadPreferences().preferences,code=e.code||(e.key===' '?'Space':e.key),native=target?.closest?.('button,summary,a[href],[role=button]');
   eligible=native?Boolean(target.closest('#snake-boost')&&[' ','Enter'].includes(e.key)||target.closest('#snake-joystick')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)):[p.left,p.right,p.boost].includes(code);
  }else if(target?.closest?.('#game-canvas'))eligible=event==='pointerdown'||event==='pointerup'||event==='pointermove'&&(e.pointerType==='mouse'||e.buttons>0);
  else if(target?.closest?.('#snake-boost'))eligible=['pointerdown','pointerup'].includes(event);
  else if(target?.closest?.('#snake-joystick'))eligible=['pointerdown','pointermove'].includes(event)&&e.buttons>0;
  else if(target?.closest?.('[data-snake-angle]'))eligible=event==='click';
  if(eligible){lastEvent={at:performance.now()};stats.eligible_control_events++;}
 },true);
 const Original=WebSocket;window.WebSocket=new Proxy(Original,{construct(Target,args){const socket=Reflect.construct(Target,args);if(new URL(String(args[0]),location.href).pathname==='/game/websocket'){
 const lifecycle={leaveRef:null};const send=socket.send;socket.send=function(raw){sent(raw,lifecycle);return send.call(this,raw);};socket.addEventListener('message',e=>{if(typeof e.data==='string')receive(e.data,lifecycle);});
 }return socket;}});
 const clear=CanvasRenderingContext2D.prototype.clearRect,restore=CanvasRenderingContext2D.prototype.restore;
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas?.id==='game-canvas'){drawing=performance.now();if(document.visibilityState==='visible'){if(lastDraw!==null)h.draw_interval.add(drawing-lastDraw);lastDraw=drawing;}else stats.hidden_draws++;}return clear.apply(this,args);};
 CanvasRenderingContext2D.prototype.restore=function(...args){const result=restore.apply(this,args);if(this.canvas?.id==='game-canvas'&&drawing!==null){stats.draws++;if(document.visibilityState==='visible')stats.visible_draws++;h.draw_cpu.add(performance.now()-drawing);drawing=null;}return result;};
 window.__snakeProbe={
  configure,
  state:()=>current,
  intent:index=>current?.status==='running'?{status:current.status,elapsed_ms:current.elapsed_ms,intent:steeringIntent(current,ownId,index)}:{status:current?.status},
  report:()=>({...stats,last_ack_age_ms:stats.last_acked_at_ms===null?null:performance.now()-stats.last_acked_at_ms,visibility:document.visibilityState,configured_controls:loadPreferences().preferences,control_targets:['game-canvas','snake-joystick','snake-boost','data-snake-angle'],clock:'browser performance.now',draw_scope:'draw intervals require visible document; CPU times actual Canvas completion, including any separately counted hidden draws',canvas:'actual game-canvas clearRect to restore; JavaScript completion, not presentation',input_to_visible_response:{unavailable:true,reason:'passive ACK/state/draw observation cannot isolate new-command motion from earlier turning, no-ops and interpolation'},state_to_render_response:{unavailable:true,reason:'passive elapsed marker cannot prove exact draw incorporation of one accepted state'},control_event_association:'eligible configured key or actual canvas/joystick/boost event to next command within300ms; each event consumed once; matching ACK proves acceptance, not visible response',activity:activityState?.report(),histograms:Object.fromEntries(Object.entries(h).map(([k,v])=>[k,v.report()])),terminal:current?.status,terminal_outcome:current?.outcome}),
  startNative({user,roster,matchId,csrf,index}){
   configure(user,roster,matchId);
   let ref=0,inflight=false,seq=0,reads=0,ended=false,socket=null;
   const calls=new Map();
   const url=`${location.protocol==='https:'?'wss:':'ws:'}//${location.host}/game/websocket?vsn=2.0.0&_csrf_token=${encodeURIComponent(csrf)}`;
   function clearCalls(){for(const c of calls.values())clearTimeout(c.timer);calls.clear();inflight=false;}
   function rpc(event,payload,topic=`game:${matchId}`){
    if(ended||socket?.readyState!==1||socket.bufferedAmount>65536||calls.size>=4)return false;
    const id=String(++ref),timer=setTimeout(()=>{calls.delete(id);if(event==='input')inflight=false;stats.native_errors++;canonicalRead();},5000);
    calls.set(id,{event,topic,seq:payload.seq,timer});socket.send(JSON.stringify([topic==='phoenix'?null:'1',id,topic,event,payload]));return true;
   }
   function canonicalRead(){
    if(ended)return;
    if(reads>=1){stats.native_errors++;ended=true;clearCalls();socket?.close();return;}
    reads++;stats.terminal_rejoins++;for(const p of pending.values()){clearTimeout(p.timer);stats.interrupted_inputs++;}pending.clear();clearCalls();const old=socket;socket=null;old?.close();connect(true);
   }
   function connect(canonical=false){
    const ws=new window.WebSocket(url);socket=ws;
    ws.addEventListener('open',()=>{if(socket===ws)rpc('phx_join',{});});
    ws.addEventListener('message',e=>{
     if(socket!==ws||ended)return;
     const d=decodeSnakeFrame(e.data,matchId,ids);if(!d){stats.native_errors++;return;}
     const candidate=d.ref?calls.get(d.ref):null;const call=candidate?.topic===d.topic?candidate:null;
     if(call){calls.delete(d.ref);clearTimeout(call.timer);if(call.event==='input')inflight=false;}
     if(d.state){
      if(d.state.status==='running'){
       seq=Math.max(seq,d.state.sequences[String(user)]);
       if(canonical){stats.native_errors++;ended=true;clearCalls();ws.close();}
      }else{ended=true;clearCalls();ws.close();}
     }
     if(d.reply?.seq&&call?.event==='input'){if(d.reply.seq===call.seq)seq=Math.max(seq,d.reply.seq);else{stats.native_errors++;canonicalRead();}}
     if(d.rejected&&call){
      if(call.event==='input'&&stats.recovery_requests<1){stats.recovery_requests++;rpc('snapshot',{});}
      else canonicalRead();
     }
     if(['phx_close','phx_error'].includes(d.event))canonicalRead();
    });
    ws.addEventListener('close',()=>{if(socket===ws&&!ended)canonicalRead();});
   }
   connect();
   const timer=setInterval(()=>{
    if(ended||current?.status!=='running')return;
    stats.native_offers++;
    if(inflight){stats.native_coalesced++;return;}
    if(seq>=1000000){stats.native_errors++;return;}
    const p=steeringIntent(current,user,index);if(rpc('input',{seq:seq+1,...p}))inflight=true;
   },200);
   const heartbeat=setInterval(()=>{if(!ended)rpc('heartbeat',{},'phoenix');},10000);
   native={stop(){ended=true;clearInterval(timer);clearInterval(heartbeat);clearCalls();socket?.close();}};
  },stop(){native?.stop();for(const p of pending.values())clearTimeout(p.timer);pending.clear();},
 };
}
