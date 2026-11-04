// Off-host ordinary-control workload, never a server/bot authority seam.
export function createControlResponseProbe(){
 const limits={attempts:8,preparations:16,prepare_ms:1000,hold_ms:4000,release_ms:1000};
 let attempts=0,preparations=0,held=null,phase=null,until=0,next=0;
 return {
  intent(state,now){
   const ordinary=state.intent;
   if(state.status!=='running'||state.response_probe?.samples>0)return ordinary;
   if(phase==='boost'){
    if(now<until)return {angle:held,boost:true};
    phase=null;held=null;next=now+limits.release_ms;
   }
   if(phase==='prepare'){
    if(state.response_probe?.eligible&&state.response_probe.ready){attempts++;phase='boost';until=now+limits.hold_ms;return {angle:held,boost:true};}
    if(state.response_probe?.eligible&&now<until)return {angle:held,boost:false};
    phase=null;held=null;next=now+limits.release_ms;
   }
   if(attempts<limits.attempts&&preparations<limits.preparations&&now>=next&&state.response_probe?.eligible){
    preparations++;held=ordinary.angle;phase='prepare';until=now+limits.prepare_ms;
    if(state.response_probe.ready){attempts++;phase='boost';until=now+limits.hold_ms;return {angle:held,boost:true};}
    return {angle:held,boost:false};
   }
   return {...ordinary,boost:false};
  },
  preparing:()=>phase==='prepare',
  report:()=>({attempts,preparations,limits,scope:'up to16 fixed-heading false preparation windows of1s, then up to8 real boost-on controls after strict observer readiness; retain heading through4s held boost and release at least1s between attempts; normal control transport continues, no new latency threshold or game authority'}),
 };
}
