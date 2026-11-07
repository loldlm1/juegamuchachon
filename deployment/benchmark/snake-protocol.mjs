import {parseRunning, parseTerminal} from '../../assets/js/snake/protocol.ts';
// #52/#53 reachable-state geometry bound includes the 16KiB player/envelope
// allowance. This is an incoming complete-frame limit, never a write queue cap.
export const MAX_SNAKE_FRAME_BYTES=400*1024;
export function decodeSnakeFrame(bytes,match,ids,expectedLeaveRef=null,policy=undefined){
 const candidate=['feedback-0.5.0','feedback-0.5.1','feedback-0.5.2'].includes(policy?.selection)&&Object.keys(policy).sort().join(',')==='ownId,selection'&&typeof policy.ownId==='string'&&ids.includes(policy.ownId);
 if(policy!==undefined&&!candidate)return null;
 const rules=candidate?['snake-configured-feedback-rules-v1']:['snake-configured-contact-rules-v1','snake-configured-steering-rules-v1'];
 if(typeof bytes!=='string'||new TextEncoder().encode(bytes).byteLength>MAX_SNAKE_FRAME_BYTES)return null;
 let f;try{f=JSON.parse(bytes);}catch{return null;}
 if(!Array.isArray(f)||f.length!==5||![f[0],f[1]].every(v=>v===null||(typeof v==='string'&&v.length<=32))||![`game:${match}`,'phoenix'].includes(f[2])||typeof f[3]!=='string')return null;
 const [join,ref,topic,event,p]=f;if(!p||typeof p!=='object'||Array.isArray(p))return null;
 if(topic==='phoenix')return event==='phx_reply'&&p.status==='ok'&&p.response&&typeof p.response==='object'?{join,ref,topic,event,reply:p.response}:null;
 if(['phx_close','phx_error'].includes(event))return {join,ref,topic,event};
 const check=value=>{
  const s=parseRunning(value,ids,candidate?policy.ownId:undefined);if(s&&rules.includes(s.rules_version)&&s.duration_ms===300000)return s;
  const t=parseTerminal(value,ids);if(t&&rules.includes(t.outcome.rules_version)&&t.outcome.elapsed_ms===300000)return t;
  if(value?.status==='interrupted'||value?.status==='refunded')return value;
  return null;
 };
 if(event==='state'){const state=check(p);return state?{join,ref,topic,event,state}:null;}
 if(event!=='phx_reply'||!['ok','error'].includes(p.status)||!p.response||typeof p.response!=='object'||Array.isArray(p.response))return null;
 if(p.status==='error')return {join,ref,topic,event,rejected:true,rejected_reason:p.response.reason==='unmatched topic'?'unmatched_topic':['finished','sequence','invalid_input','rate_limited','unauthorized','unavailable'].includes(p.response.reason)?p.response.reason:'other'};
 if(typeof expectedLeaveRef==='string'&&expectedLeaveRef.length>0&&ref===expectedLeaveRef&&Object.keys(p.response).length===0)return {join,ref,topic,event,control_leave:true};
 if(Number.isInteger(p.response.seq)&&p.response.seq>0&&p.response.seq<=1000000&&Object.keys(p.response).length===1)return {join,ref,topic,event,reply:p.response};
 const state=check(p.response);return state?{join,ref,topic,event,state}:null;
}
export function steeringIntent(state,user,index=0){
 const own=state.players.find(p=>p.user_id===Number(user));if(!own)return null;
 const phase=Math.floor((state.elapsed_ms+index*1100)/1000)%100;
 // Pursue real observed food; use earned mass for boost; deliberately approach
 // the real edge periodically. No server initializer, clock or score overrides.
 let target=state.food.reduce((best,f)=>!best||(f.x-own.x)**2+(f.y-own.y)**2<(best.x-own.x)**2+(best.y-own.y)**2?f:best,null);
 if(phase>=85&&phase<96)target={x:own.x*2||state.arena_radius,y:own.y*2};
 target??={x:0,y:0};
 return {angle:Math.atan2(target.y-own.y,target.x-own.x),boost:own.score>=3&&phase>=40&&phase<70&&!own.protected_ms};
}
export function activity(){
 let previous=null;const counts={score_gain_observations:0,observed_net_score_gain:0,prepaid_boost_observations:0,boost_spend_observations:0,observed_boost_score_decrease:0,max_collision_loss:0,max_collision_drop:0,death_increments:0,protection_observations:0,collision_loss_observations:0,collision_food_observations:0,max_score:0,first_elapsed_ms:null,last_elapsed_ms:null};
 return {observe(s,user){const own=s.players.find(p=>p.user_id===Number(user));if(!own)return;
 counts.first_elapsed_ms??=s.elapsed_ms;counts.last_elapsed_ms=s.elapsed_ms;counts.max_score=Math.max(counts.max_score,own.score);
 if(previous&&own.score>previous.score&&own.deaths===previous.deaths){counts.score_gain_observations++;counts.observed_net_score_gain+=own.score-previous.score;}
 if(previous&&own.score<previous.score&&own.deaths===previous.deaths){counts.boost_spend_observations++;counts.observed_boost_score_decrease+=previous.score-own.score;}
 if(own.boosting)counts.prepaid_boost_observations++;
 if(previous&&own.deaths>previous.deaths){counts.death_increments+=own.deaths-previous.deaths;counts.max_collision_loss=Math.max(counts.max_collision_loss,own.last_loss);counts.max_collision_drop=Math.max(counts.max_collision_drop,own.last_drop);if(own.last_loss>0)counts.collision_loss_observations++;}
 if(own.protected_ms>0)counts.protection_observations++;
 if(s.food.some(f=>f.kind==='collision'))counts.collision_food_observations++;
 previous={score:own.score,deaths:own.deaths};},report(){return {...counts};}};
}
