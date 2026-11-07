// Private observer only. A paid false->true boost has a distinct rendered halo;
// heading changes, ACKs and snapshot arrival alone cannot establish a response.
export function createVisibleBoostProbe({state,user,record,recordPaid=()=>{},visibleTimeline=false}){
 const cap={events:64,samples:16,readbacks:256,lifetime_ms:5000};
 const counts={attempts:0,samples:0,expired:0,cancelled:0,readbacks:0,readback_errors:0,readback_cpu_ms:0,readback_max_ms:0};
 const paidCounts={samples:0,cancelled:0,expired:0,readbacks:0,readback_errors:0,readback_cpu_ms:0,readback_max_ms:0,reused_strict_readbacks:0};
 const denied={bounded_or_pending:0,not_unboosted:0,not_accepted_false:0,no_draw:0,draw_not_caught_up:0,not_visible:0,baseline_pixels:0};
 const readinessReasons={...denied,not_eligible_mass_or_protection:0,already_measured:0,ready:0};
 let accepted=null,lastCommand=null,lastDraw=null,armed=null,candidate=null,stopped=false;
 const timelines=[];let timelinesDropped=0;
 const relative=(c,at)=>Number.isFinite(at)?at-c.event:null;
 function ended(c,outcome,at){if(c?.timeline&&c.timeline.outcome==='pending'){c.timeline.outcome=outcome;c.timeline.end_ms=relative(c,at);}}
 function newer(c,p,s){return p.deaths===c.baseline.deaths&&!p.protected_ms&&s.elapsed_ms>c.elapsed&&s.sequences[String(user())]>=c.seq&&p.boosting;}
 function stages(s,p,at){const c=candidate,t=c?.timeline;if(!t||!newer(c,p,s))return;
  if(t.boost_state_ms===null){t.boost_state_ms=relative(c,at);t.boost_score_delta=p.score-c.baseline.score;}
  if(p.score<c.baseline.score&&t.paid_state_ms===null){t.paid_state_ms=relative(c,at);t.paid_score_delta=p.score-c.baseline.score;}
 }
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
 function pixels(canvas,cost=counts){
  if(cost.readbacks>=cap.readbacks)return null;
  cost.readbacks++;const started=performance.now();
  try{
   const c=canvas.getContext('2d'),scale=canvas.dataset.viewport==='immersive'?Number(canvas.dataset.cameraScale):canvas.width/880;
   if(!Number.isFinite(scale)||scale<=0)return null;const radius=13*scale;
   return Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,p=c.getImageData(Math.round(canvas.width/2+Math.cos(a)*radius),Math.round(canvas.height/2+Math.sin(a)*radius),1,1).data;
    return p[0]>=245&&p[1]>=230&&p[2]>=140&&p[2]<=190&&p[3]>=240;});
  }catch{cost.readback_errors++;return null;}finally{const elapsed=performance.now()-started;cost.readback_cpu_ms+=elapsed;cost.readback_max_ms=Math.max(cost.readback_max_ms,elapsed);}
 }
 function invalidatePaid(c,reason){if(c&&!c.paidDone&&!c.paidInvalid){c.paidInvalid=true;c.paidProof=null;paidCounts[reason]++;}}
 function finishPaid(c){
  if(!c.acked||c.paidProof===null||c.paidDone||c.paidInvalid||paidCounts.samples>=cap.samples)return;
  if(!showing(c.canvas)){invalidatePaid(c,'cancelled');return;}
  recordPaid(c.paidProof-c.event);paidCounts.samples++;c.paidDone=true;
 }
 function cancel(){invalidatePaid(candidate,'cancelled');if(visibleTimeline&&(candidate?.timeline||armed?.timeline)){const at=performance.now();ended(candidate,'cancelled',at);ended(armed,'discarded',at);}if(candidate){clearTimeout(candidate.timer);candidate=null;counts.cancelled++;}armed=null;}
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
  if(visibleTimeline)ended(armed,'discarded',at);armed=null;const reason=baselineReason();if(reason){denied[reason]++;return;}
  const s=state(),p=own(s),before=pixels(lastDraw.canvas);if(!before||before.some(Boolean)){denied.baseline_pixels++;return;}
  counts.attempts++;armed={event:at,before,baseline:p,elapsed:s.elapsed_ms,canvas:lastDraw.canvas};
  if(visibleTimeline){
   if(timelines.length<cap.events){const timeline={attempt:counts.attempts,event_ms:0,baseline_score:p.score,baseline_elapsed_ms:s.elapsed_ms,baseline_deaths:p.deaths,baseline_protected_ms:p.protected_ms,send_ms:null,generic_event_ms:null,generic_boost_event:false,ack_ms:null,boost_state_ms:null,boost_score_delta:null,paid_state_ms:null,paid_score_delta:null,halo_draw_ms:null,halo_score_delta:null,halo_acked:null,strict_completion_ms:null,send_plus_lifetime_ms:null,end_ms:null,outcome:'pending'};timelines.push(timeline);armed.timeline=timeline;}else timelinesDropped++;
  }
 }
 function readiness(paid=false){
  const measured=paid?paidCounts:counts;
  const p=own(state()),eligible=measured.samples===0&&p?.score>=3&&!p.boosting&&!p.protected_ms;
  const reason=measured.samples>0?'already_measured':!eligible?'not_eligible_mass_or_protection':baselineReason();
  readinessReasons[reason||'ready']++;
  return {eligible,ready:reason===null,reason,samples:measured.samples,pending:candidate&&(!paid||!candidate.paidDone&&!candidate.paidInvalid)?1:0};
 }
 function sent(item){
  if(candidate&&(!item.requested_boost||item.seq<=candidate.seq))cancel();
  if(armed){
   const a=armed;armed=null;
   if(item.requested_boost&&lastCommand?.boost===false&&item.sent-a.event<=cap.lifetime_ms){
    candidate={...a,seq:item.seq,ref:item.ref,topic:item.topic,acked:false,paidProof:null,paidDone:false,paidInvalid:false};
    if(candidate.timeline){candidate.timeline.send_ms=relative(candidate,item.sent);candidate.timeline.generic_event_ms=relative(candidate,item.event);candidate.timeline.generic_boost_event=item.boostEvent!==null&&item.boostEvent!==undefined;candidate.timeline.send_plus_lifetime_ms=relative(candidate,item.sent)+cap.lifetime_ms;}
    candidate.timer=setTimeout(()=>{invalidatePaid(candidate,'expired');if(visibleTimeline)ended(candidate,'expired',performance.now());candidate=null;counts.expired++;},cap.lifetime_ms);
   }else if(visibleTimeline)ended(a,'discarded',item.sent);
  }
  lastCommand={seq:item.seq,boost:item.requested_boost};
 }
 function ack(item){accepted={seq:item.seq,boost:item.requested_boost};if(candidate&&candidate.seq===item.seq&&candidate.ref===item.ref&&candidate.topic===item.topic){candidate.acked=true;finishPaid(candidate);}}
 function reject(item){if(candidate&&candidate.seq===item.seq)cancel();}
 function observe(s,arrivedAt){
  const p=own(s);if(!p){cancel();return;}
  if(candidate&&(p.deaths!==candidate.baseline.deaths||p.protected_ms||!showing(candidate.canvas)))cancel();
  if(visibleTimeline&&candidate)stages(s,p,arrivedAt);
 }
 function complete(canvas,draw,completedAt){
  const s=state(),p=own(s);if(!p)return;
  const visible=document.visibilityState==='visible';
  if(candidate&&!showing(canvas))cancel();
  if(draw.own)lastDraw={canvas,visible,boost:p.boosting,deaths:p.deaths,sequence:s.sequences[String(user())]};
  const c=candidate;
  if(c?.timeline&&c.timeline.halo_draw_ms===null&&canvas===c.canvas&&draw.own&&draw.halo&&newer(c,p,s)){c.timeline.halo_draw_ms=relative(c,completedAt);c.timeline.halo_score_delta=p.score-c.baseline.score;c.timeline.halo_acked=c.acked;}
  if(!c||canvas!==c.canvas||!draw.own||!draw.halo||!newer(c,p,s))return;
  const strict=c.acked&&p.score<c.baseline.score;
  const paid=!c.paidDone&&!c.paidInvalid&&c.paidProof===null&&paidCounts.samples<cap.samples;
  if(!strict&&!paid)return;
  // Reuse the unchanged strict validation read. Additional reads have their
  // own finite budget/cost counters and never alter historical strict output.
  const strictReads=counts.readbacks,after=pixels(canvas,strict?counts:paidCounts);
  if(paid&&strict&&counts.readbacks>strictReads)paidCounts.reused_strict_readbacks++;
  if(!after||after.filter((yellow,i)=>yellow&&!c.before[i]).length<3)return;
  if(paid){c.paidProof=completedAt;finishPaid(c);}
  if(strict){record(completedAt-c.event);counts.samples++;clearTimeout(c.timer);candidate=null;
   if(c.timeline){c.timeline.strict_completion_ms=completedAt-c.event;ended(c,'completed',completedAt);}
  }
 }
 return {event,sent,ack,reject,observe,complete,readiness,
  timelineAck(item,at){if(visibleTimeline&&candidate?.timeline&&candidate.seq===item.seq&&candidate.ref===item.ref&&candidate.topic===item.topic&&candidate.timeline.ack_ms===null)candidate.timeline.ack_ms=relative(candidate,at);},
  timelineReport:()=>visibleTimeline?{limit:cap.events,retained:timelines.length,dropped:timelinesDropped,unknown_outcomes:timelines.filter(t=>t.outcome==='pending').length,clock:'event-relative browser performance.now; original observer send boundary, not wire time; state arrival and JavaScript draw completion observations',state_scope:'later elapsed and own accepted-command ordinal or newer, boosting, unchanged deaths and no protection; paid stage additionally requires net score below baseline',halo_scope:'first classified own halo stroke, not first pixel-proved visibility; existing strict completion alone retains original paid pixel qualification',records:timelines.map(t=>({...t}))}:null,
  interrupt(){cancel();lastDraw=null;},reset(){cancel();accepted=null;lastCommand=null;lastDraw=null;},
  paidReport:()=>({unavailable:paidCounts.samples===0,...paidCounts,attempts:counts.attempts,pending:candidate&&!candidate.paidDone&&!candidate.paidInvalid&&paidCounts.samples<cap.samples?1:0,provisional:candidate&&!candidate.paidDone&&!candidate.paidInvalid&&candidate.paidProof!==null?1:0,reused_baseline_readbacks:counts.attempts,caps:{...cap},qualification:'first pixel-proved authoritative paid Impulso response, including retained credit and food-offset score; prior accepted/drawn false; matching socket/topic/ref/sequence ACK; later own boosting state with unchanged deaths and no protection; actual own halo and >=3 changed halo-color pixels on visible unobscured canvas; first eligible JavaScript draw completion retained provisionally until matching ACK, invalidated by rejection/release/expiry/lifecycle/visibility; not physical presentation; additional readback cost reported here, baseline and strict reads reused'}),
  report:()=>({unavailable:counts.samples===0,...counts,denied:{...denied},readiness_reasons:{...readinessReasons},pending:candidate?1:0,caps:cap,qualification:'ordinary boost-on event; prior accepted and actually drawn false; matching topic/ref/sequence ACK; later own paid boost state without death/protection; actual own halo stroke and >=3 changed halo-color pixels on visible unobscured canvas; same browser clock; first observed JavaScript draw completion stamped before validation readback, not physical presentation; observer baseline readback and small Canvas classification wrappers can delay ordinary input/draw, and readback work is reported separately'}),
  stop(){stopped=true;cancel();lastDraw=null;},
 };
}
