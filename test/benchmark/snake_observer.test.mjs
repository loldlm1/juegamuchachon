import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {snakeObserverSource} from '../../deployment/benchmark/snake-source.mjs';
test('observer times actual game canvas draws and never calls an ACK a changed rendered state',async()=>{
 const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage();await page.goto('about:blank');
 await page.evaluate(()=>{window.WebSocket=class extends EventTarget{send(){};};});
 await page.evaluate(snakeObserverSource());
 const result=await page.evaluate(async()=>{
  document.body.innerHTML='<div id="authoritative-game" data-elapsed="0"><canvas id="game-canvas"></canvas><canvas id="other"></canvas><button id="control">go</button></div>';
  window.__snakeProbe.configure(1,['1','2'],'m');const socket=new WebSocket('https://example.test/game/websocket');
  const s={status:'running',rules_version:'snake-configured-contact-rules-v1',elapsed_ms:0,duration_ms:300000,arena_radius:400,natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(i=>({user_id:i,x:0,y:0,angle:0,score:0,body:[{x:0,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[]};
  const receive=f=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(f)}));
  receive(['1',null,'game:m','state',s]);document.querySelector('#game-canvas').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));
  socket.send(JSON.stringify(['1','2','game:m','input',{seq:1,angle:1,boost:false}]));receive(['1','2','phoenix','phx_reply',{status:'ok',response:{seq:1}}]);const wrongTopic=window.__snakeProbe.report();receive(['1','2','game:m','phx_reply',{status:'ok',response:{seq:1}}]);
  const other=document.querySelector('#other').getContext('2d');other.clearRect(0,0,10,10);other.save();other.restore();
  const c=document.querySelector('#game-canvas').getContext('2d');c.clearRect(0,0,10,10);c.save();c.restore();const before=window.__snakeProbe.report();
  s.elapsed_ms=50;s.sequences[1]=1;s.players[0].angle=.5;receive(['1',null,'game:m','state',s]);document.querySelector('#authoritative-game').dataset.elapsed='50';
  await new Promise(resolve=>setTimeout(resolve,10));c.clearRect(0,0,10,10);c.save();c.restore();// An unrelated root button and an unmapped key do not qualify a command.
  document.querySelector('#control').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));document.body.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,code:'KeyZ',key:'z'}));
  socket.send(JSON.stringify(['1','3','game:m','input',{seq:2,angle:1,boost:false}]));receive(['1','3','game:m','phx_reply',{status:'ok',response:{seq:2}}]);
  // Continued turning from the earlier command, paired with a no-op repeated
  // request, must never become a causal input-to-visible response sample.
  s.elapsed_ms=100;s.sequences[1]=2;s.players[0].angle=.6;receive(['1',null,'game:m','state',s]);document.querySelector('#authoritative-game').dataset.elapsed='100';
  c.clearRect(0,0,10,10);c.save();c.restore();const after=window.__snakeProbe.report();socket.send(JSON.stringify(['1','4','game:m','phx_leave',{}]));receive(['1','5','game:m','phx_reply',{status:'ok',response:{}}]);const unknownLeave=window.__snakeProbe.report();receive(['1','4','game:m','phx_reply',{status:'ok',response:{}}]);const knownLeave=window.__snakeProbe.report();receive(['1','4','game:m','phx_reply',{status:'ok',response:{}}]);const duplicateLeave=window.__snakeProbe.report();window.__snakeProbe.stop();return {wrongTopic,before,after,unknownLeave,knownLeave,duplicateLeave};
 });
 assert.equal(result.unknownLeave.invalid,1);assert.equal(result.knownLeave.invalid,1);assert.equal(result.knownLeave.control_leave_sends,1);assert.equal(result.knownLeave.control_leave_acks,1);assert.equal(result.duplicateLeave.invalid,2);assert.equal(result.wrongTopic.acked,0);assert.equal(result.before.draws,1);assert.equal(result.before.acked,1);assert.equal(result.before.histograms.matched_ack_rtt.count,1);assert.equal(result.before.state_to_render_response.unavailable,true);
 assert.equal(result.after.draws,3);assert.equal(result.after.histograms.control_event_to_matching_ack.count,1);assert.equal(result.after.input_to_visible_response.unavailable,true);assert.equal(result.after.histograms.draw_interval.count,2);assert.equal(result.after.histograms.event_to_send.count,1);assert.equal(result.after.histograms.matched_ack_rtt.count,2);
 }finally{await browser.close();}
});

test('native rejected snapshots and terminal-before-ACK are bounded and release all timers',async()=>{
 const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage();await page.route('https://example.test/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<body></body>'}));await page.goto('https://example.test/health');
 await page.evaluate(()=>{window.__sockets=[];window.WebSocket=class extends EventTarget{readyState=0;bufferedAmount=0;sent=[];constructor(){super();window.__sockets.push(this);queueMicrotask(()=>{this.readyState=1;this.dispatchEvent(new Event('open'));});}send(b){this.sent.push(JSON.parse(b));}close(){this.readyState=3;this.dispatchEvent(new Event('close'));}};});
 await page.evaluate(snakeObserverSource());
 const result=await page.evaluate(async()=>{
  const s={status:'running',rules_version:'snake-configured-contact-rules-v1',elapsed_ms:0,duration_ms:300000,arena_radius:400,natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(i=>({user_id:i,x:0,y:0,angle:0,score:0,body:[{x:0,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[]};
  const reply=(ws,frame,p)=>ws.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',frame[1],'game:m','phx_reply',p])}));
  window.__snakeProbe.startNative({user:1,roster:['1','2'],matchId:'m',csrf:'dummy',index:0});await new Promise(r=>setTimeout(r,10));let ws=window.__sockets[0];reply(ws,ws.sent[0],{status:'ok',response:s});await new Promise(r=>setTimeout(r,220));
  const input=ws.sent.find(f=>f[3]==='input');ws.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',input[1],'phoenix','phx_reply',{status:'ok',response:{seq:1}}])}));reply(ws,input,{status:'error',response:{reason:'unmatched topic'}});
  const snapshot=ws.sent.find(f=>f[3]==='snapshot');reply(ws,snapshot,{status:'error',response:{reason:'terminal'}});await new Promise(r=>setTimeout(r,10));
  const canonical=window.__sockets[1];reply(canonical,canonical.sent[0],{status:'error',response:{reason:'terminal'}});await new Promise(r=>setTimeout(r,20));
  const rejected={sockets:window.__sockets.length,snapshots:window.__sockets.flatMap(w=>w.sent).filter(f=>f[3]==='snapshot').length,stats:window.__snakeProbe.report()};window.__snakeProbe.stop();return rejected;
 });
 assert.equal(result.sockets,2);assert.equal(result.snapshots,1);assert.equal(result.stats.terminal_rejoins,1);assert.equal(result.stats.recovery_requests,1);assert.equal(result.stats.input_rejections.events[0].reason,'unmatched_topic');assert.equal(result.stats.input_rejections.reasons.unmatched_topic,1);assert.equal(result.stats.input_accounting.unresolved,0);
 await page.reload();await page.evaluate(()=>{window.__sockets=[];window.WebSocket=class extends EventTarget{readyState=0;bufferedAmount=0;sent=[];constructor(){super();window.__sockets.push(this);queueMicrotask(()=>{this.readyState=1;this.dispatchEvent(new Event('open'));});}send(b){this.sent.push(JSON.parse(b));}close(){this.readyState=3;this.dispatchEvent(new Event('close'));}};});await page.evaluate(snakeObserverSource());
 const terminal=await page.evaluate(async()=>{
  const s={status:'running',rules_version:'snake-configured-contact-rules-v1',elapsed_ms:299900,duration_ms:300000,arena_radius:400,natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(i=>({user_id:i,x:0,y:0,angle:0,score:0,body:[{x:0,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[]};
  window.__snakeProbe.startNative({user:1,roster:['1','2'],matchId:'m',csrf:'dummy',index:0});await new Promise(r=>setTimeout(r,10));const ws=window.__sockets[0],j=ws.sent[0];ws.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',j[1],'game:m','phx_reply',{status:'ok',response:s}])}));await new Promise(r=>setTimeout(r,220));
  ws.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',null,'game:m','state',{status:'pending_settlement',outcome:{version:1,elapsed_ms:300000,rules_version:'snake-configured-contact-rules-v1',payout_version:'snake-adaptive-v1',players:[{user_id:1,score:0,rank:1},{user_id:2,score:0,rank:1}]}}])}));
  await new Promise(r=>setTimeout(r,5100));const stats=window.__snakeProbe.report();window.__snakeProbe.stop();return stats;
 });
 assert.equal(terminal.interrupted_inputs,1);assert.equal(terminal.timeouts,0);assert.equal(terminal.native_errors,0);assert.equal(terminal.terminal_rejoins,0);assert.equal(terminal.terminal,'pending_settlement');
 }finally{await browser.close();}
});

test('feedback observer explicitly reads only the configured own candidate packet without widening the original observer',async()=>{
 const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage();await page.goto('about:blank');
 await page.evaluate(()=>{window.WebSocket=class extends EventTarget{send(){};};});
 await page.evaluate(snakeObserverSource({selection:'feedback-0.5.0'}));
 const result=await page.evaluate(()=>{
  window.__snakeProbe.configure(1,['1','2'],'m');const socket=new WebSocket('https://example.test/game/websocket');
  const state={status:'running',rules_version:'snake-configured-feedback-rules-v1',elapsed_ms:0,duration_ms:300000,arena_radius:400,
   natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(user_id=>({user_id,x:0,y:0,angle:0,score:0,
    body:[{x:0,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[],
   impulso:{user_id:1,available:false,reason:'no_resource',credit_ms:0,boosting:false},encounter:{user_id:1,cause:null,retained_mass:0}};
  const receive=s=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',null,'game:m','state',s])}));
  receive(state);const own=window.__snakeProbe.state();
  receive({...state,elapsed_ms:50,impulso:{...state.impulso,user_id:2},encounter:{...state.encounter,user_id:2}});
  const report=window.__snakeProbe.report();window.__snakeProbe.stop();return {own,report};
 });
 assert.equal(result.own?.rules_version,'snake-configured-feedback-rules-v1');
 assert.equal(result.own?.impulso.user_id,1);assert.equal(result.report.snapshots,1);assert.equal(result.report.invalid,1);
 }finally{await browser.close();}
});

test('bounded rejection provenance correlates both terminal orders without retaining payloads or changing ACK histograms',async()=>{
 const browser=await chromium.launch({headless:true});try{
  for(const selection of ['original-0.2.0','feedback-0.5.0','feedback-0.5.1','feedback-0.5.2'])for(const terminalFirst of [false,true])for(const rejectionReason of ['finished','unmatched topic']){
   const page=await browser.newPage();await page.goto('about:blank');
   await page.evaluate(()=>{window.WebSocket=class extends EventTarget{send(){};};});
   await page.evaluate(snakeObserverSource({selection}));
   const result=await page.evaluate(({selection,terminalFirst,rejectionReason})=>{
    window.__snakeProbe.configure(1,['1','2'],'m');const socket=new WebSocket('https://example.test/game/websocket');
    const rules=selection!=='original-0.2.0'?'snake-configured-feedback-rules-v1':'snake-configured-steering-rules-v1';
    const state={status:'running',rules_version:rules,elapsed_ms:299900,duration_ms:300000,arena_radius:400,natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(user_id=>({user_id,x:0,y:0,angle:0,score:0,body:[{x:0,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[],...(selection!=='original-0.2.0'?{impulso:{user_id:1,available:false,reason:'no_resource',credit_ms:0,boosting:false},encounter:{user_id:1,cause:null,retained_mass:0}}:{})};
    const receive=(ref,payload,event='phx_reply')=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',ref,'game:m',event,payload])}));
    receive(null,state,'state');socket.send(JSON.stringify(['1','2','game:m','input',{seq:1,angle:0,boost:false}]));
    socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify([null,'2','phoenix','phx_reply',{status:'error',response:{reason:rejectionReason}}])}));
    receive('foreign',{status:'error',response:{reason:rejectionReason}});
    const uncorrelated=window.__snakeProbe.report();
    const terminal={status:'pending_settlement',outcome:{version:1,elapsed_ms:300000,rules_version:rules,payout_version:'snake-adaptive-v1',players:[{user_id:1,score:0,rank:1},{user_id:2,score:0,rank:1}]}};
    if(terminalFirst)receive(null,terminal,'state');
    receive('2',{status:'error',response:{reason:rejectionReason,password:'must-never-survive'}});
    if(!terminalFirst)receive(null,terminal,'state');
    const first=window.__snakeProbe.report();
    // Duplicate and foreign replies cannot manufacture another correlated
    // rejection; the saved terminal timestamp remains the first observation.
    receive('2',{status:'error',response:{reason:rejectionReason}});
    receive('foreign',{status:'error',response:{reason:'private-untrusted-secret'}});
    receive(null,terminal,'state');const after=window.__snakeProbe.report();
    socket.send(JSON.stringify(['1','3','game:m','input',{seq:2,angle:0,boost:false}]));receive(null,terminal,'state');receive('3',{status:'ok',response:{seq:2}});const lateAck=window.__snakeProbe.report();
    for(let seq=3;seq<=22;seq++){socket.send(JSON.stringify(['1',String(seq+1),'game:m','input',{seq,angle:0,boost:false}]));receive(String(seq+1),{status:'error',response:{reason:'private-untrusted-secret'}});}
    const bounded=window.__snakeProbe.report();
    socket.send(JSON.stringify(['1','24','game:m','input',{seq:23,angle:0,boost:false}]));const newer=new WebSocket('https://example.test/game/websocket');receive('24',{status:'error',response:{reason:rejectionReason}});const staleEpoch=window.__snakeProbe.report();
    // Only this fake-socket unit advances an observer clock; it never drives a
    // game, native RAF or any quality workload.
    let fakeNow=performance.now()+100;Object.defineProperty(performance,'now',{value:()=>fakeNow});
    newer.send(JSON.stringify(['1','25','game:m','input',{seq:24,angle:0,boost:false}]));
    const nextReceive=(ref,payload,event='phx_reply')=>newer.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',ref,'game:m',event,payload])}));
    nextReceive(null,terminal,'state');fakeNow+=5001;nextReceive('25',{status:'error',response:{reason:rejectionReason}});const expired=window.__snakeProbe.report();
    const detachedSource=window.__snakeProbe.report();detachedSource.input_rejections.events[0].reason='detached';detachedSource.input_rejections.reasons.other=999;
    const detached=window.__snakeProbe.report();
    window.__snakeProbe.stop();return {uncorrelated,first,after,lateAck,bounded,staleEpoch,expired,detached};
   },{selection,terminalFirst,rejectionReason});
   const data=result.first.input_rejections;
   const safeReason=rejectionReason==='finished'?'finished':'unmatched_topic';
   assert.equal(result.uncorrelated.rejected,0);assert.equal(result.uncorrelated.input_accounting.pending,1);
   assert.equal(data.events.length,1);assert.equal(data.reasons[safeReason],1);
   assert.equal(data.events[0].sequence,1);assert.equal(data.events[0].reason,safeReason);
   assert.ok(data.events[0].sent_at_ms<=data.events[0].reply_at_ms);
   assert.equal(data.events[0].latest_public_status,terminalFirst?'pending_settlement':'running');
   assert.equal(data.events[0].after_terminal,terminalFirst);
   assert.ok(Number.isFinite(data.first_terminal_at_ms));
   assert.equal(result.after.input_rejections.first_terminal_at_ms,data.first_terminal_at_ms);
   assert.equal(result.after.input_rejections.events.length,1);
   assert.equal(JSON.stringify(data).includes('must-never-survive'),false);
   assert.equal(result.after.histograms.matched_ack_rtt.count,0);
   assert.equal(result.after.timeouts,0);
   assert.equal(result.lateAck.late_acked,1);assert.equal(result.lateAck.interrupted_inputs,0);assert.equal(result.lateAck.histograms.matched_ack_rtt.count,0);
   assert.equal(result.bounded.input_rejections.events.length,16);assert.equal(result.bounded.input_rejections.dropped,5);assert.equal(result.bounded.input_rejections.reasons.other,20);
   assert.equal(JSON.stringify(result.bounded.input_rejections).includes('private-untrusted-secret'),false);
   assert.equal(result.staleEpoch.rejected,21);assert.equal(result.staleEpoch.interrupted_inputs,1);
   assert.equal(result.expired.rejected,21);assert.equal(result.expired.interrupted_inputs,2);
   assert.equal(result.detached.input_rejections.events[0].reason,safeReason);assert.equal(result.detached.input_rejections.reasons.other,20);
   assert.equal(data.limit,16);assert.equal(data.terminal_pending_limit,4);assert.equal(data.terminal_pending_lifetime_ms,5000);
   for(const report of [result.first,result.after,result.lateAck,result.bounded,result.staleEpoch,result.expired])assert.equal(report.input_accounting.unresolved,0);
   await page.close();
  }
 }finally{await browser.close();}
});
