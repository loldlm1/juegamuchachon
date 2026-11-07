// Off-host, opt-in observer injected by the private acceptance driver only.
// No application route, telemetry flag, raw frame log or production hook.
import {createVisibleBoostProbe} from './snake-visible.mjs';
import {createDrawCostMeasurements} from './snake-draw-cost.mjs';
import {createDeathTransitionTrace} from './culebreo-death-trace.mjs';
export function installSnakeObserver(selection='original-0.2.0',deathTransitions=false,visibleTimeline=false,v6DrawCosts=false,producerConfig=null){
 const hist=()=>{const bounds=[.05,.1,.25,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,60000,Infinity];const bins=bounds.map(()=>0);let count=0,sum=0,max=0;return {add(n){if(!Number.isFinite(n)||n<0)return;const i=bounds.findIndex(b=>n<=b);bins[i<0?bins.length-1:i]++;count++;sum+=n;max=Math.max(max,n);},report(){const pct=p=>{let n=0;for(let i=0;i<bins.length;i++){n+=bins[i];if(n>=Math.ceil(count*p))return Number.isFinite(bounds[i])?bounds[i]:null;}return null;};return {count,mean_ms:count?sum/count:null,max_ms:count?max:null,p95_upper_ms:count?pct(.95):null,bucket_upper_ms:bounds.map(n=>Number.isFinite(n)?n:null),bucket_counts:[...bins]};}};};
 const producerCapture=producerConfig?createProducerCapture(producerConfig):null;
 const drawCosts=v6DrawCosts?createDrawCostMeasurements(hist):null;
 const h={draw_interval:hist(),draw_cpu:hist(),event_to_send:hist(),control_event_to_matching_ack:hist(),matched_ack_rtt:hist(),control_event_to_visible_response:hist()};
 let transportEpoch=0,lastTransportSent=null,transportAck=null,lastStateArrived=null;
 const pending=new Map();let lastEvent=null,lastDraw=null,drawing=null,current=null,ownId=null,ownName='Jugador',ids=[],match=null,activityState=null,native=null,activeLifecycle=null;
 const stats={boost_commands:0,draws:0,visible_draws:0,hidden_draws:0,sent:0,acked:0,rejected:0,invalid:0,timeouts:0,snapshots:0,first_acked_at_ms:null,last_acked_at_ms:null,first_acked_sequence:null,last_acked_sequence:null,first_state_elapsed_ms:null,last_state_elapsed_ms:null,eligible_control_events:0,matched_control_events:0,received_bytes:0,sent_bytes:0,max_pending:0,terminal_rejoins:0,native_errors:0,recovery_requests:0,interrupted_inputs:0,native_offers:0,native_coalesced:0,max_ack_gap_ms:0,terminal_observed_at_ms:null,control_leave_sends:0,control_leave_acks:0};
 stats.late_acked=0;
 const terminalPending=new Map(),rejectionEvents=[],rejectionReasons={finished:0,sequence:0,invalid_input:0,rate_limited:0,unauthorized:0,unavailable:0,unmatched_topic:0,other:0};
 let firstTerminalAt=null,rejectionsDropped=0;
 function pruneTerminal(){const at=performance.now();for(const [ref,item]of terminalPending)if(item.expires_at_ms<=at)terminalPending.delete(ref);}
 function rejected(item,decoded){const at=performance.now(),reason=Object.hasOwn(rejectionReasons,decoded.rejected_reason)?decoded.rejected_reason:'other';rejectionReasons[reason]++;
  if(rejectionEvents.length<16)rejectionEvents.push({reason,sequence:Number.isInteger(item.seq)&&item.seq>0&&item.seq<=1000000?item.seq:null,sent_at_ms:item.sent,reply_at_ms:at,latest_public_status:['running','pending_settlement','settled','interrupted','refunded'].includes(current?.status)?current.status:null,after_terminal:firstTerminalAt!==null&&at>=firstTerminalAt});else rejectionsDropped++;
 }
 function rejectionReport(){return {scope:'bounded correlated input replies; public terminal timing is an observation, not inferred cause',limit:16,terminal_pending_limit:4,terminal_pending_lifetime_ms:5000,first_terminal_at_ms:firstTerminalAt,reasons:{...rejectionReasons},events:rejectionEvents.map(value=>({...value})),dropped:rejectionsDropped};}
 function accounting(){return {sent:stats.sent,acked:stats.acked,late_acked:stats.late_acked,rejected:stats.rejected,timeouts:stats.timeouts,interrupted:stats.interrupted_inputs,pending:pending.size,unresolved:stats.sent-stats.acked-stats.late_acked-stats.rejected-stats.timeouts-stats.interrupted_inputs-pending.size};}
 const visible=createVisibleBoostProbe({state:()=>current,user:()=>ownId,record:n=>h.control_event_to_visible_response.add(n),visibleTimeline});
 const deathTrace=deathTransitions?createDeathTransitionTrace():null;
 function configure(user,roster,matchId){ownId=String(user);ids=roster.map(String);match=matchId;activityState=activity();try{ownName=JSON.parse(document.querySelector('#authoritative-game')?.dataset.playerNames||'{}')[ownId]||'Jugador';}catch{ownName='Jugador';}}
 function fromDOM(){if(match)return;const root=document.querySelector('#authoritative-game');if(root){try{configure(root.dataset.userId,Object.keys(JSON.parse(root.dataset.playerNames)),root.dataset.matchId);}catch{stats.invalid++;}}}
 const policy=()=>['feedback-0.5.0','feedback-0.5.1','feedback-0.5.2'].includes(selection)?{selection,ownId}:undefined;
 function receive(raw,lifecycle){fromDOM();if(!match||lifecycle!==activeLifecycle)return;const decoded=decodeSnakeFrame(raw,match,ids,lifecycle.leaveRef,policy());if(!decoded){stats.invalid++;return;}
 stats.received_bytes+=new TextEncoder().encode(raw).byteLength;
 if(['phx_close','phx_error'].includes(decoded.event))visible.interrupt();
 if(decoded.control_leave){lifecycle.leaveRef=null;stats.control_leave_acks++;return;}
 pruneTerminal();const late=decoded.ref&&!pending.has(decoded.ref)&&terminalPending.has(decoded.ref),correlated=decoded.ref?(pending.get(decoded.ref)||terminalPending.get(decoded.ref)):null;
 if(correlated&&correlated.topic===decoded.topic&&correlated.lifecycle===lifecycle){
  const item=correlated;pending.delete(decoded.ref);terminalPending.delete(decoded.ref);clearTimeout(item.timer);
  if(decoded.reply?.seq===item.seq){if(late){stats.interrupted_inputs--;stats.late_acked++;}else{visible.ack(item);deathTrace?.ack(item.seq);transportAck=item.seq;const now=performance.now();if(stats.last_acked_at_ms!==null)stats.max_ack_gap_ms=Math.max(stats.max_ack_gap_ms,now-stats.last_acked_at_ms);stats.acked++;h.matched_ack_rtt.add(now-item.sent);stats.first_acked_at_ms??=now;stats.last_acked_at_ms=now;stats.first_acked_sequence??=item.seq;stats.last_acked_sequence=item.seq;if(item.event!==null)h.control_event_to_matching_ack.add(now-item.event);if(visibleTimeline)visible.timelineAck(item,now);}}
  else {visible.reject(item);if(decoded.rejected){if(late)stats.interrupted_inputs--;stats.rejected++;rejected(item,decoded);}else if(!late)stats.interrupted_inputs++;}
 }
 const s=decoded.state;if(!s)return;
 if(producerCapture){try{producerCapture.decoded(s.elapsed_ms??s.outcome?.elapsed_ms,s.status!=='running');}catch{try{producerCapture.error();}catch{}}}
 if(s.status!=='running'){visible.interrupt();current=s;stats.terminal_observed_at_ms=performance.now();firstTerminalAt??=stats.terminal_observed_at_ms;for(const [ref,p]of pending){clearTimeout(p.timer);stats.interrupted_inputs++;terminalPending.set(ref,{...p,expires_at_ms:stats.terminal_observed_at_ms+5000});if(terminalPending.size>4)terminalPending.delete(terminalPending.keys().next().value);}pending.clear();return true;}
 if(current?.status==='running'&&s.elapsed_ms<current.elapsed_ms)return false;
 current=s;lastStateArrived=performance.now();stats.snapshots++;stats.first_state_elapsed_ms??=s.elapsed_ms;stats.last_state_elapsed_ms=s.elapsed_ms;activityState.observe(s,ownId);
 deathTrace?.observe(s,ownId);
 visible.observe(s,lastStateArrived);
 return true;

 }
 function sent(raw,lifecycle){fromDOM();if(!match||lifecycle!==activeLifecycle||typeof raw!=='string'||raw.length>4096)return;
 let f;try{f=JSON.parse(raw);}catch{return;}
 if(!Array.isArray(f)||f.length!==5||f[2]!==`game:${match}`)return;
 if(f[3]==='phx_leave'){if(typeof f[1]==='string'&&f[1].length>0&&f[1].length<=32&&f[4]&&typeof f[4]==='object'&&!Array.isArray(f[4])&&Object.keys(f[4]).length===0){lifecycle.leaveRef=f[1];stats.control_leave_sends++;}else stats.invalid++;return;}
 if(f[3]!=='input')return;
 const p=f[4];if(!p||Object.keys(p).sort().join(',')!=='angle,boost,seq'||!Number.isFinite(p.angle)||Math.abs(p.angle)>Math.PI||typeof p.boost!=='boolean'||!Number.isInteger(p.seq)) {stats.invalid++;return;}
 if(pending.size>=4){stats.invalid++;return;}
 const now=performance.now(),own=current?.players?.find(p=>String(p.user_id)===ownId);stats.sent++;stats.sent_bytes+=new TextEncoder().encode(raw).byteLength;
 lastTransportSent={angle:p.angle,boost:p.boost,seq:p.seq,at_elapsed_ms:current?.elapsed_ms??null,at:now};deathTrace?.sent(p);if(p.boost)stats.boost_commands++;
 const event=lastEvent&&now-lastEvent.at<=300?lastEvent.at:null,boostEvent=event!==null&&lastEvent.boost?event:null;lastEvent=null;if(event!==null){h.event_to_send.add(now-event);stats.matched_control_events++;}
 const item={lifecycle,ref:String(f[1]),topic:f[2],seq:p.seq,requested_angle:p.angle,requested_boost:p.boost,sent:now,event,boostEvent,angle:own?.angle,boost:own?.boosting,deaths:own?.deaths};visible.sent(item);item.timer=setTimeout(()=>{pending.delete(String(f[1]));visible.reject(item);stats.timeouts++;},5000);pending.set(String(f[1]),item);stats.max_pending=Math.max(stats.max_pending,pending.size);
 }
 for(const event of ['pointerdown','pointermove','pointerup','keydown','keyup','click'])document.addEventListener(event,e=>{
  const target=e.target,root=document.querySelector('#authoritative-game');if(!root||target?.closest?.('input,textarea,select,[contenteditable]'))return;
  let eligible=false,boost=false;
  if(event.startsWith('key')){
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
   const p=loadPreferences().preferences,code=e.code||(e.key===' '?'Space':e.key),native=target?.closest?.('button,summary,a[href],[role=button]');
   eligible=native?Boolean(target.closest('#snake-boost')&&[' ','Enter'].includes(e.key)||target.closest('#snake-joystick')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)):[p.left,p.right,p.boost].includes(code);
   boost=event==='keydown'&&(native?Boolean(target.closest('#snake-boost')&&[' ','Enter'].includes(e.key)):code===p.boost);
   if(event==='keyup'&&(code===p.boost||target?.closest?.('#snake-boost')))visible.interrupt();
  }else if(target?.closest?.('#game-canvas'))eligible=event==='pointerdown'||event==='pointerup'||event==='pointermove'&&(e.pointerType==='mouse'||e.buttons>0);
  else if(target?.closest?.('#snake-boost'))eligible=['pointerdown','pointerup'].includes(event);
  else if(target?.closest?.('#snake-joystick'))eligible=['pointerdown','pointermove'].includes(event)&&e.buttons>0;
  else if(target?.closest?.('[data-snake-angle]'))eligible=event==='click';
  if(event==='pointerdown')boost=Boolean(target?.closest?.('#snake-boost'))||Boolean(target?.closest?.('#game-canvas')&&e.pointerType==='mouse'&&e.button===loadPreferences().preferences.mouseBoost);
  if(event==='pointerup'&&target?.closest?.('#snake-boost,#game-canvas'))visible.interrupt();
  if(eligible){lastEvent={at:performance.now(),boost};stats.eligible_control_events++;if(boost)visible.event(lastEvent.at);}
 },true);
 for(const event of ['blur','pagehide'])window.addEventListener(event,()=>visible.interrupt());
 for(const event of ['visibilitychange','pointercancel','lostpointercapture'])document.addEventListener(event,()=>visible.interrupt(),true);
 const Original=WebSocket;window.WebSocket=new Proxy(Original,{construct(Target,args){const socket=Reflect.construct(Target,args);if(new URL(String(args[0]),location.href).pathname==='/game/websocket'){
 const lifecycle={leaveRef:null};
 function reset(clearState=true){for(const p of pending.values()){clearTimeout(p.timer);stats.interrupted_inputs++;}pending.clear();terminalPending.clear();visible.reset();lastEvent=null;if(clearState||current?.status==='running')current=null;}
 reset();transportEpoch++;lastTransportSent=null;transportAck=null;lastStateArrived=null;activeLifecycle=lifecycle;
 const send=socket.send;socket.send=function(raw){sent(raw,lifecycle);return send.call(this,raw);};if(producerCapture)socket.addEventListener('message',()=>{try{producerCapture.entry();}catch{try{producerCapture.error();}catch{}}});socket.addEventListener('message',e=>{if(typeof e.data==='string'){const accepted=receive(e.data,lifecycle);if(producerCapture){try{producerCapture.canonical(accepted);}catch{try{producerCapture.error();}catch{}}}}});
 for(const event of ['close','error'])socket.addEventListener(event,()=>{if(activeLifecycle===lifecycle)reset(false);});
 }return socket;}});
 const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,restore=proto.restore,begin=proto.beginPath,arc=proto.arc,stroke=proto.stroke,label=proto.fillText;
 let drawn={own:false,halo:false},path=null,playerHalo=false;
 proto.clearRect=function(...args){if(this.canvas?.id==='game-canvas'){drawn={own:false,halo:false};playerHalo=false;drawing=performance.now();if(document.visibilityState==='visible'){if(lastDraw!==null)h.draw_interval.add(drawing-lastDraw);lastDraw=drawing;}else stats.hidden_draws++;drawCosts?.begin(this.canvas);}return clear.apply(this,args);};
 proto.beginPath=function(...args){if(this.canvas?.id==='game-canvas')path=null;const result=begin.apply(this,args);drawCosts?.beginPath(this);return result;};
 proto.arc=function(x,y,r,...args){if(this.canvas?.id==='game-canvas'&&r===13&&x===Number(this.canvas.dataset.cameraX)&&y===Number(this.canvas.dataset.cameraY))path={x,y};const result=arc.call(this,x,y,r,...args);drawCosts?.arc(this,r);return result;};
 proto.stroke=function(...args){const result=stroke.apply(this,args);if(this.canvas?.id==='game-canvas'&&path&&this.strokeStyle==='#fff5a6'&&this.lineWidth===3&&this.globalAlpha===1)playerHalo=true;return result;};
 proto.fillText=function(text,x,y,...args){const result=label.call(this,text,x,y,...args);if(this.canvas?.id==='game-canvas'){if(text===`${ownName} (tú)`&&x===Number(this.canvas.dataset.cameraX)&&y===Number(this.canvas.dataset.cameraY)-18){drawn.own=true;drawn.halo=playerHalo;drawCosts?.ownLabel(this);}playerHalo=false;}drawCosts?.label(this);return result;};
 proto.restore=function(...args){const result=restore.apply(this,args);if(this.canvas?.id==='game-canvas'&&drawing!==null){const completedAt=performance.now(),costDuration=completedAt-drawing;stats.draws++;if(document.visibilityState==='visible')stats.visible_draws++;h.draw_cpu.add(completedAt-drawing);drawing=null;try{visible.complete(this.canvas,drawn,completedAt);}finally{drawCosts?.complete(this.canvas,costDuration,drawn.own);}}return result;};
 if(drawCosts){const line=proto.lineTo;proto.lineTo=function(...args){const result=line.apply(this,args);drawCosts.lineTo(this);return result;};}
 if(producerCapture)window.__producerCapture=producerCapture;
 window.__snakeProbe={
  configure,
  ...(drawCosts?{flushDrawCosts:()=>drawCosts.flush()}:{}),
  requested:value=>deathTrace?.requested(value),
  controllerDiagnostic:()=>deathTrace?.latest()??null,
  control:()=>({epoch:transportEpoch,latest_sent:lastTransportSent?{angle:lastTransportSent.angle,boost:lastTransportSent.boost,seq:lastTransportSent.seq,at_elapsed_ms:lastTransportSent.at_elapsed_ms,age_ms:performance.now()-lastTransportSent.at}:null,acknowledged_seq:transportAck,snapshot_elapsed_ms:current?.elapsed_ms??null,snapshot_arrival_age_ms:lastStateArrived===null?null:performance.now()-lastStateArrived}),
  state:()=>current,
  intent:index=>current?.status==='running'?{status:current.status,elapsed_ms:current.elapsed_ms,intent:steeringIntent(current,ownId,index),response_probe:visible.readiness()}:{status:current?.status},
  report:()=>{const measured={...stats,input_rejections:rejectionReport(),input_accounting:accounting(),last_ack_age_ms:stats.last_acked_at_ms===null?null:performance.now()-stats.last_acked_at_ms,visibility:document.visibilityState,configured_controls:loadPreferences().preferences,control_targets:['game-canvas','snake-joystick','snake-boost','data-snake-angle'],clock:'browser performance.now',draw_scope:'draw intervals require visible document; CPU times actual Canvas completion, including any separately counted hidden draws',canvas:'actual game-canvas clearRect to restore; JavaScript completion, not presentation',input_to_visible_response:visible.report(),...(visibleTimeline?{visible_response_timeline:visible.timelineReport()}:{}),state_to_render_response:{unavailable:true,reason:'general passive elapsed marker cannot prove exact draw incorporation of one accepted state'},control_event_association:'eligible configured key or actual canvas/joystick/boost event to next command within300ms; each event consumed once; matching ACK proves acceptance, not visible response',activity:activityState?.report(),death_transitions:deathTrace?.report(),histograms:Object.fromEntries(Object.entries(h).map(([k,v])=>[k,v.report()])),terminal:current?.status,terminal_outcome:current?.outcome};if(drawCosts)measured.draw_workload_costs=drawCosts.report(measured.histograms.draw_cpu);return measured;},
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
     const d=decodeSnakeFrame(e.data,matchId,ids,null,policy());if(!d){stats.native_errors++;return;}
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
  },stop(){native?.stop();visible.stop();for(const p of pending.values()){clearTimeout(p.timer);stats.interrupted_inputs++;}pending.clear();terminalPending.clear();},
 };
}
