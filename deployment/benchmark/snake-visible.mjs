// Private observer only. A paid false->true boost has a distinct rendered halo;
// heading changes, ACKs and snapshot arrival alone cannot establish a response.
export function createVisibleBoostProbe({state,user,record}){
 const cap={events:64,samples:16,readbacks:256,lifetime_ms:5000};
 const counts={attempts:0,samples:0,expired:0,cancelled:0,readbacks:0,readback_errors:0,readback_cpu_ms:0,readback_max_ms:0};
 const denied={bounded_or_pending:0,not_unboosted:0,not_accepted_false:0,no_draw:0,draw_not_caught_up:0,not_visible:0,baseline_pixels:0};
 const readinessReasons={...denied,not_eligible_mass_or_protection:0,already_measured:0,ready:0};
 let accepted=null,lastCommand=null,lastDraw=null,armed=null,candidate=null,stopped=false;
 const own=s=>s?.status==='running'?s.players.find(p=>String(p.user_id)===String(user())):null;
 function showing(canvas){
  if(document.visibilityState!=='visible'||!canvas?.isConnected)return false;
  const b=canvas.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
  const cssScale=Number(canvas.dataset.cameraCssScale);
  const rx=14.5*(canvas.dataset.viewport==='immersive'?cssScale:b.width/880),ry=14.5*(canvas.dataset.viewport==='immersive'?cssScale:b.height/880);
  if(!Number.isFinite(rx)||!Number.isFinite(ry)||rx<=0||ry<=0)return false;
  if(!b.width||!b.height||x-rx<0||y-ry<0||x+rx>=innerWidth||y+ry>=innerHeight)return false;
  for(let e=canvas;e;e=e.parentElement){const s=getComputedStyle(e);if(s.visibility!=='visible'||s.display==='none'||Number(s.opacity)!==1)return false;}
  return document.elementFromPoint(x,y)===canvas&&Array.from({length:16},(_,i)=>i*Math.PI/8).every(a=>document.elementFromPoint(x+Math.cos(a)*rx,y+Math.sin(a)*ry)===canvas);
 }
 function pixels(canvas){
  if(counts.readbacks>=cap.readbacks)return null;
  counts.readbacks++;const started=performance.now();
  try{
   const c=canvas.getContext('2d'),scale=canvas.dataset.viewport==='immersive'?Number(canvas.dataset.cameraScale):canvas.width/880;
   if(!Number.isFinite(scale)||scale<=0)return null;const radius=13*scale;
   return Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,p=c.getImageData(Math.round(canvas.width/2+Math.cos(a)*radius),Math.round(canvas.height/2+Math.sin(a)*radius),1,1).data;
    return p[0]>=245&&p[1]>=230&&p[2]>=140&&p[2]<=190&&p[3]>=240;});
  }catch{counts.readback_errors++;return null;}finally{const elapsed=performance.now()-started;counts.readback_cpu_ms+=elapsed;counts.readback_max_ms=Math.max(counts.readback_max_ms,elapsed);}
 }
 function cancel(){if(candidate){clearTimeout(candidate.timer);candidate=null;counts.cancelled++;}armed=null;}
 function baselineReason(){
  if(stopped||candidate||counts.attempts>=cap.events||counts.samples>=cap.samples)return 'bounded_or_pending';
  const s=state(),p=own(s),d=lastDraw;
  if(!p||p.boosting||p.protected_ms||p.score<1)return 'not_unboosted';
  if(!accepted||accepted.boost!==false||lastCommand?.boost!==false)return 'not_accepted_false';
  if(!d||!d.visible||d.boost||d.deaths!==p.deaths)return 'no_draw';
  if(d.sequence<accepted.seq||s.sequences[String(user())]<accepted.seq)return 'draw_not_caught_up';
  if(!showing(d.canvas))return 'not_visible';
  return null;
 }
 function event(at){
  armed=null;const reason=baselineReason();if(reason){denied[reason]++;return;}
  const s=state(),p=own(s),before=pixels(lastDraw.canvas);if(!before||before.some(Boolean)){denied.baseline_pixels++;return;}
  counts.attempts++;armed={event:at,before,baseline:p,elapsed:s.elapsed_ms,canvas:lastDraw.canvas};
 }
 function readiness(){
  const p=own(state()),eligible=counts.samples===0&&p?.score>=3&&!p.boosting&&!p.protected_ms;
  const reason=counts.samples>0?'already_measured':!eligible?'not_eligible_mass_or_protection':baselineReason();
  readinessReasons[reason||'ready']++;
  return {eligible,ready:reason===null,reason,samples:counts.samples,pending:candidate?1:0};
 }
 function sent(item){
  if(candidate&&(!item.requested_boost||item.seq<=candidate.seq))cancel();
  if(armed){
   const a=armed;armed=null;
   if(item.requested_boost&&lastCommand?.boost===false&&item.sent-a.event<=cap.lifetime_ms){
    candidate={...a,seq:item.seq,ref:item.ref,topic:item.topic,acked:false};
    candidate.timer=setTimeout(()=>{candidate=null;counts.expired++;},cap.lifetime_ms);
   }
  }
  lastCommand={seq:item.seq,boost:item.requested_boost};
 }
 function ack(item){accepted={seq:item.seq,boost:item.requested_boost};if(candidate&&candidate.seq===item.seq&&candidate.ref===item.ref&&candidate.topic===item.topic)candidate.acked=true;}
 function reject(item){if(candidate&&candidate.seq===item.seq)cancel();}
 function observe(s){
  const p=own(s);if(!p){cancel();return;}
  if(candidate&&(p.deaths!==candidate.baseline.deaths||p.protected_ms||!showing(candidate.canvas)))cancel();
 }
 function complete(canvas,draw,completedAt){
  const s=state(),p=own(s);if(!p)return;
  const visible=document.visibilityState==='visible';
  if(candidate&&!showing(canvas))cancel();
  if(draw.own)lastDraw={canvas,visible,boost:p.boosting,deaths:p.deaths,sequence:s.sequences[String(user())]};
  const c=candidate;
  if(!c||!c.acked||canvas!==c.canvas||!draw.own||!draw.halo||!p.boosting||p.score>=c.baseline.score||p.deaths!==c.baseline.deaths||p.protected_ms||s.elapsed_ms<=c.elapsed||s.sequences[String(user())]<c.seq)return;
  const after=pixels(canvas);if(!after)return;
  if(after.filter((yellow,i)=>yellow&&!c.before[i]).length<3)return;
  record(completedAt-c.event);counts.samples++;clearTimeout(c.timer);candidate=null;
 }
 return {event,sent,ack,reject,observe,complete,readiness,interrupt(){cancel();lastDraw=null;},reset(){cancel();accepted=null;lastCommand=null;lastDraw=null;},
  report:()=>({unavailable:counts.samples===0,...counts,denied:{...denied},readiness_reasons:{...readinessReasons},pending:candidate?1:0,caps:cap,qualification:'ordinary boost-on event; prior accepted and actually drawn false; matching topic/ref/sequence ACK; later own paid boost state without death/protection; actual own halo stroke and >=3 changed halo-color pixels on visible unobscured canvas; same browser clock; first observed JavaScript draw completion stamped before validation readback, not physical presentation; observer baseline readback and small Canvas classification wrappers can delay ordinary input/draw, and readback work is reported separately'}),
  stop(){stopped=true;cancel();lastDraw=null;},
 };
}
