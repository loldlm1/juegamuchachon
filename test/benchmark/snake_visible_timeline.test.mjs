import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium} from '@playwright/test';
import {snakeObserverSource} from '../../deployment/benchmark/snake-source.mjs';

const renderer=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/render.ts',import.meta.url),'utf8')).replace(/^import .*\n/gm,'').replace(/\bexport /g,'');
const selections=process.env.SNAKE_TIMELINE_ORIGINAL_ONLY?['original-0.2.0']:['original-0.2.0','feedback-0.5.0','feedback-0.5.1','feedback-0.5.2'];
const covered=new Set();
let environmentWritten=false;
async function launchBrowser(){
 const browser=await chromium.launch({headless:true});
 if(process.env.SNAKE_TIMELINE_ENVIRONMENT&&!environmentWritten){
  const session=await browser.newBrowserCDPSession();let graphics={unavailable:true};
  try{const {gpu}=await session.send('SystemInfo.getInfo');graphics={devices:gpu.devices.map(({vendorString,deviceString,driverVersion})=>({vendor:vendorString,device:deviceString,driver_version:driverVersion})),backend:Object.fromEntries(['glRenderer','glImplementationParts','displayType'].map(key=>[key,gpu.auxAttributes?.[key]??null]))};}catch{}finally{await session.detach();}
  writeFileSync(process.env.SNAKE_TIMELINE_ENVIRONMENT,JSON.stringify({node:process.version,chromium:browser.version(),headless:true,graphics},null,2)+'\n',{mode:0o600});environmentWritten=true;
 }
 return browser;
}
test.after(()=>{
 if(!process.env.SNAKE_TIMELINE_COVERAGE)return;
 const body=readFileSync(new URL('../../deployment/benchmark/snake-visible.mjs',import.meta.url),'utf8').replace(/\bexport /g,''),source=snakeObserverSource(),start=source.indexOf(body);assert.ok(start>=0);let offset=start,lines=0,hit=0;
 for(const line of body.split('\n')){if(line.trim()&&!/^\s*(\/\/|[{}();]+$)/.test(line)){lines++;const begin=offset+line.search(/\S/),end=offset+line.trimEnd().length;if(Array.from({length:end-begin},(_,i)=>begin+i).every(pos=>covered.has(pos)))hit++;}offset+=line.length+1;}
 writeFileSync(process.env.SNAKE_TIMELINE_COVERAGE,JSON.stringify({source:'deployment/benchmark/snake-visible.mjs',measurement:'Chromium V8 executed ranges from isolated unit-clock real-Canvas diagnostic cases; code lines require every non-indentation character covered; not whole-client coverage',covered_lines:hit,code_lines:lines,percent:100*hit/lines},null,2)+'\n',{mode:0o600});
});

async function scenario(browser,selection,visibleTimeline,kind){
 const context=await browser.newContext({viewport:{width:1000,height:1000},deviceScaleFactor:1});
 try{
  const page=await context.newPage();await page.goto('about:blank');
  if(process.env.SNAKE_TIMELINE_COVERAGE)await page.coverage.startJSCoverage({reportAnonymousScripts:true});
  await page.evaluate(kind=>{window.__clock=0;Object.defineProperty(performance,'now',{value:()=>window.__clock});window.WebSocket=class extends EventTarget{send(){}};if(kind==='expired'){window.__timers=new Map();let next=0;window.setTimeout=callback=>{window.__timers.set(++next,callback);return next;};window.clearTimeout=id=>window.__timers.delete(id);}},kind);
  await page.evaluate(snakeObserverSource({selection,visibleTimeline})+'\n//# sourceURL=private-snake-timeline-observer.js');
  await page.evaluate(`${renderer}\nwindow.__draw=draw;`);
  const result=await page.evaluate(({selection,kind})=>{
   document.body.style.margin='0';document.body.innerHTML='<div id="authoritative-game"><canvas id="game-canvas" width="880" height="880" style="width:320px;height:320px"></canvas></div>';
   document.querySelector('#authoritative-game').dataset.playerNames=JSON.stringify({1:'Uno',2:'Dos'});
   const socket=new WebSocket('https://example.test/game/websocket'),canvas=document.querySelector('canvas');window.__snakeProbe.configure(1,['1','2'],'m');
   const state={status:'running',rules_version:selection!=='original-0.2.0'?'snake-configured-feedback-rules-v1':'snake-configured-steering-rules-v1',elapsed_ms:0,duration_ms:300000,arena_radius:400,natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(user_id=>({user_id,x:(user_id-1)*100,y:0,angle:0,score:5,body:[{x:(user_id-1)*100,y:0},{x:(user_id-1)*100-10,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[],...(selection!=='original-0.2.0'?{impulso:{user_id:1,available:true,reason:'earned_mass',credit_ms:0,boosting:false},encounter:{user_id:1,cause:null,retained_mass:0}}:{})};
   const at=n=>{window.__clock=n;},send=(seq,boost)=>socket.send(JSON.stringify(['1',String(seq),'game:m','input',{seq,angle:0,boost}]));
   const ack=(seq,topic='game:m',ref=String(seq))=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',ref,topic,'phx_reply',{status:'ok',response:{seq}}])}));
   const publish=(time,score,boost,seq=2)=>{at(time);state.elapsed_ms=time;state.sequences[1]=seq;state.players[0].score=score;state.players[0].boosting=boost;if(state.impulso)state.impulso.boosting=boost;socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',null,'game:m','state',state])}));};
   const paint=time=>{at(time);window.__draw(canvas,state,'1',{1:'Uno',2:'Dos'});};
   publish(0,5,false,0);at(10);send(1,false);at(20);ack(1);publish(40,5,false,1);paint(50);
   if(kind==='cap'){
    let seq=1;
    for(let i=0;i<65;i++){
     const base=100+i*100;at(base);document.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,code:'Space',key:' '}));
     at(base+10);send(++seq,true);at(base+20);ack(seq);at(base+30);document.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true,code:'Space',key:' '}));
     at(base+40);send(++seq,false);at(base+50);ack(seq);publish(base+60,5,false,seq);paint(base+70);
    }
    const result=window.__snakeProbe.report();window.__snakeProbe.stop();return {first:result,result};
   }
   at(100);document.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,code:'Space',key:' '}));
   if(kind==='overwrite'){at(850);canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse'}));}
   at(['overwrite','missing'].includes(kind)?900:110);send(2,kind!=='discarded');
   if(!['beforeack','foreign'].includes(kind)){at(['overwrite','missing'].includes(kind)?1000:130);ack(2);}
   if(kind==='foreign'){at(130);ack(2,'phoenix');ack(2,'game:m','unknown');}
   const early=['early','cancelled','expired','reset'].includes(kind),beforeAck=['beforeack','foreign'].includes(kind);publish(early||beforeAck?150:1050,early?5:4,true);paint(early||beforeAck?160:1100);
   const first=window.__snakeProbe.report();
   if(kind==='early'){publish(300,6,true);paint(310);publish(500,5,true);paint(510);publish(900,4,true);paint(910);}
   if(beforeAck){at(180);ack(2);paint(190);}
   if(kind==='cancelled'){at(200);document.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true,code:'Space',key:' '}));}
   if(kind==='reset'){at(200);socket.dispatchEvent(new CloseEvent('close'));}
   if(kind==='expired'){at(5300);const callback=window.__timers.values().next().value;callback();}
   const result=window.__snakeProbe.report();window.__snakeProbe.stop();return {first,result};
  },{selection,kind});
  if(process.env.SNAKE_TIMELINE_COVERAGE){const entries=await page.coverage.stopJSCoverage(),body=readFileSync(new URL('../../deployment/benchmark/snake-visible.mjs',import.meta.url),'utf8').replace(/\bexport /g,'');for(const entry of entries)if(entry.url==='private-snake-timeline-observer.js'){const start=entry.source.indexOf(body),ranges=entry.functions.flatMap(f=>f.ranges);assert.ok(start>=0);for(let pos=start;pos<start+body.length;pos++)if(!covered.has(pos)){let specific=null;for(const r of ranges)if(r.startOffset<=pos&&r.endOffset>pos&&(!specific||r.endOffset-r.startOffset<specific.endOffset-specific.startOffset))specific=r;if(specific?.count>0)covered.add(pos);}}}
  return result;
 }finally{await context.close();}
}

test('bounded visible stages retain earlier classified halo without changing strict paid pixels or old measurements',async()=>{
 const browser=await launchBrowser();try{
  for(const selection of selections)for(const kind of ['early','beforeack','foreign','overwrite','missing']){
   const off=await scenario(browser,selection,false,kind),on=await scenario(browser,selection,true,kind);
   assert.ok(on.result.visible_response_timeline,`${selection}/${kind}: missing supplemental stages`);
   const {visible_response_timeline:timeline,...old}=on.result;
   const {visible_response_timeline:earlyTimeline,...firstOld}=on.first;
   assert.deepEqual(old,off.result,'all pre-existing report fields must remain exactly equal under this isolated unit clock');
   assert.deepEqual(firstOld,off.first);
   assert.equal(timeline.limit,64);assert.equal(timeline.retained,1);assert.equal(timeline.dropped,0);
   const row=timeline.records[0];assert.equal(row.attempt,1);assert.equal(row.outcome,'completed');
   assert.equal(row.strict_completion_ms,on.result.histograms.control_event_to_visible_response.mean_ms);
   assert.equal(on.result.input_to_visible_response.readbacks,2,'baseline and original strict validation only');
   assert.equal(on.result.input_to_visible_response.samples,1);
   assert.ok(!JSON.stringify(timeline).match(/user_id|match|topic|ref|sequence|canvas|body|food/));
   if(kind==='early'){
    assert.equal(on.first.input_to_visible_response.samples,0);assert.equal(on.first.input_to_visible_response.readbacks,1);
    assert.equal(row.send_ms,10);assert.equal(row.ack_ms,30);assert.equal(row.boost_state_ms,50);assert.equal(row.boost_score_delta,0);
    assert.equal(row.halo_draw_ms,60);assert.equal(row.halo_score_delta,0);assert.equal(row.paid_state_ms,800);assert.equal(row.strict_completion_ms,810);
    assert.equal(earlyTimeline.records[0].strict_completion_ms,null,'earlier detached snapshot cannot mutate');
   }else if(['beforeack','foreign'].includes(kind)){
    assert.equal(on.first.input_to_visible_response.samples,0);assert.equal(row.boost_state_ms,50);assert.equal(row.paid_state_ms,50);assert.equal(row.halo_draw_ms,60);assert.equal(row.halo_acked,false);assert.equal(row.ack_ms,80);assert.equal(row.strict_completion_ms,90);
    assert.equal(earlyTimeline.records[0].ack_ms,null,'foreign topic/ref cannot fill the matching ACK stage');
   }else{
    assert.equal(row.send_ms,800);assert.equal(row.ack_ms,900);assert.equal(row.strict_completion_ms,1000);
    assert.equal(row.generic_event_ms,kind==='overwrite'?750:null);assert.equal(row.generic_boost_event,false);
    assert.equal(on.result.histograms.event_to_send.count,kind==='overwrite'?1:0);
    if(kind==='overwrite'){assert.equal(on.result.histograms.event_to_send.mean_ms,50);assert.equal(on.result.histograms.control_event_to_matching_ack.mean_ms,150);}
   }
  }
 }finally{await browser.close();}
});

test('visible timeline source option is explicit and boolean',()=>{
 assert.throws(()=>snakeObserverSource({visibleTimeline:'yes'}),/boolean_visible_timeline_opt_in_required/);
});

test('partial visible timelines remain bounded, detached and distinct from old cancellation/expiry counters',async()=>{
 const browser=await launchBrowser();try{
  for(const selection of selections)for(const kind of ['cancelled','expired','discarded','reset','cap']){
   const off=await scenario(browser,selection,false,kind),on=await scenario(browser,selection,true,kind),{visible_response_timeline:timeline,...old}=on.result;
   assert.deepEqual(old,off.result);assert.equal(on.result.input_to_visible_response.samples,0);assert.equal(timeline.dropped,0);
   if(kind==='cap'){
    assert.equal(timeline.retained,64);assert.equal(timeline.records.length,64);assert.equal(timeline.unknown_outcomes,0);
    assert.equal(on.result.input_to_visible_response.attempts,64);assert.equal(on.result.input_to_visible_response.cancelled,64);assert.equal(on.result.input_to_visible_response.readbacks,64);
    assert.ok(timeline.records.every(t=>t.outcome==='cancelled'&&t.strict_completion_ms===null));
   }else{
    const row=timeline.records[0];assert.equal(timeline.retained,1);assert.equal(row.strict_completion_ms,null);
    assert.equal(row.outcome,kind==='reset'?'cancelled':kind);
    assert.equal(row.end_ms,kind==='expired'?5200:kind==='discarded'?10:100);
    if(kind==='expired'){assert.equal(row.send_plus_lifetime_ms,5010);assert.equal(on.result.input_to_visible_response.expired,1);}
    if(kind==='discarded'){assert.equal(on.result.input_to_visible_response.cancelled,0);assert.equal(row.send_ms,null);}
    else{assert.equal(row.halo_draw_ms,60);assert.equal(row.paid_state_ms,null);}
    assert.equal(on.first.visible_response_timeline.records[0].outcome,kind==='discarded'?'discarded':'pending');
   }
  }
 }finally{await browser.close();}
});

// Frozen amendment cases: the real renderer is the pixel oracle; authoritatively
// paid boosting is established separately by the PostgreSQL/runtime bridge.
async function paidScenario(browser,selection,kind){
 const context=await browser.newContext({viewport:{width:1000,height:1000},deviceScaleFactor:1});
 try{
  const page=await context.newPage();await page.goto('about:blank');
  if(process.env.SNAKE_TIMELINE_COVERAGE)await page.coverage.startJSCoverage({reportAnonymousScripts:true});
  await page.evaluate(()=>{window.__clock=0;Object.defineProperty(performance,'now',{value:()=>window.__clock});window.WebSocket=class extends EventTarget{send(){}};window.__timers=new Map();let next=0;window.setTimeout=callback=>{window.__timers.set(++next,callback);return next;};window.clearTimeout=id=>window.__timers.delete(id);});
  await page.evaluate(snakeObserverSource({selection,visibleTimeline:true})+'\n//# sourceURL=private-snake-timeline-observer.js');
  await page.evaluate(`${renderer}\nwindow.__draw=draw;`);
  const result=await page.evaluate(({selection,kind})=>{
   document.body.style.margin='0';document.body.innerHTML='<div id="authoritative-game"><canvas id="game-canvas" width="880" height="880" style="width:320px;height:320px"></canvas></div>';
   document.querySelector('#authoritative-game').dataset.playerNames=JSON.stringify({1:'Uno',2:'Dos'});
   const socket=new WebSocket('https://example.test/game/websocket'),canvas=document.querySelector('canvas');window.__snakeProbe.configure(1,['1','2'],'m');
   const state={status:'running',rules_version:selection!=='original-0.2.0'?'snake-configured-feedback-rules-v1':'snake-configured-steering-rules-v1',elapsed_ms:0,duration_ms:300000,arena_radius:400,natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(user_id=>({user_id,x:(user_id-1)*100,y:0,angle:0,score:5,body:[{x:(user_id-1)*100,y:0},{x:(user_id-1)*100-10,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[],...(selection!=='original-0.2.0'?{impulso:{user_id:1,available:true,reason:'earned_mass',credit_ms:0,boosting:false},encounter:{user_id:1,cause:null,retained_mass:0}}:{})};
   const at=n=>{window.__clock=n;},send=(seq,boost)=>socket.send(JSON.stringify(['1',String(seq),'game:m','input',{seq,angle:0,boost}]));
   const reply=(status='ok',topic='game:m',ref='2')=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',ref,topic,'phx_reply',{status,response:status==='ok'?{seq:2}:{reason:'unavailable'}}])}));
   const publish=()=>{
    const own=state.players[0];
    if(own.protected_ms)own.boosting=false;
    if(state.impulso){state.impulso.boosting=own.boosting;state.impulso.reason=own.protected_ms?'protected':'earned_mass';state.impulso.available=!own.protected_ms;}
    if(own.deaths){own.last_collision_ms=state.elapsed_ms;if(state.encounter){state.encounter.cause='boundary';state.encounter.retained_mass=own.score;}}
    socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',null,'game:m','state',state])}));
   };
   const paint=()=>window.__draw(canvas,state,'1',{1:'Uno',2:'Dos'});
   publish();at(10);send(1,false);at(20);socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1','1','game:m','phx_reply',{status:'ok',response:{seq:1}}])}));state.elapsed_ms=40;state.sequences[1]=1;at(40);publish();at(50);paint();
   at(100);document.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,code:'Space',key:' '}));at(110);send(2,true);
   const deferred=['preack','rejected','cancelled','expired','disconnect','covered-beforeack','hidden-beforeack','death-beforeack','protection-beforeack','wrongref','wrongtopic'].includes(kind);
   if(!deferred){at(130);reply();}
   state.elapsed_ms=kind==='oldstate'?40:150;state.sequences[1]=kind==='oldseq'?1:2;
   state.players[0].score=kind==='foodoffset'?6:['reuse','strictbound'].includes(kind)?4:5;
   state.players[0].boosting=kind!=='wrongowner';state.players[1].boosting=kind==='wrongowner';
   if(state.impulso)state.impulso.boosting=state.players[0].boosting;
   if(kind==='death')state.players[0].deaths++;
   if(kind==='protection')state.players[0].protected_ms=1000;
   if(kind==='covered'){const overlay=document.createElement('div');overlay.style='position:fixed;left:150px;top:150px;width:20px;height:20px;z-index:9;background:red';document.body.append(overlay);}
   if(kind==='hidden')Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
   at(150);publish();
   const ctx=canvas.getContext('2d');
   if(['nopixels','bound','strictbound'].includes(kind)){ctx.save();ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();}
   if(kind==='readerror')ctx.getImageData=()=>{throw new Error('readback denied');};
   at(160);
   if(kind==='wrongcanvas'){const other=document.createElement('canvas');other.width=other.height=880;window.__draw(other,state,'1',{1:'Uno',2:'Dos'});}
   else if(kind==='nohalo'){ctx.clearRect(0,0,880,880);ctx.save();ctx.restore();}
   else for(let i=0;i<(['bound','strictbound'].includes(kind)?260:1);i++)paint();
   const first=window.__snakeProbe.report();
   if(deferred){
    at(170);paint();
    if(kind==='cancelled')document.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true,code:'Space',key:' '}));
    if(kind==='disconnect')socket.dispatchEvent(new CloseEvent('close'));
    if(kind==='expired'){at(5300);for(const callback of [...window.__timers.values()])callback();}
    if(kind==='covered-beforeack'){const overlay=document.createElement('div');overlay.style='position:fixed;left:150px;top:150px;width:20px;height:20px;z-index:9;background:red';document.body.append(overlay);}
    if(kind==='hidden-beforeack')Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
    if(['death-beforeack','protection-beforeack'].includes(kind)){if(kind==='death-beforeack')state.players[0].deaths++;else state.players[0].protected_ms=1000;publish();}
    at(180);reply(kind==='rejected'?'error':'ok',kind==='wrongtopic'?'phoenix':'game:m',kind==='wrongref'?'unknown':'2');
   }
   const final=window.__snakeProbe.report();window.__snakeProbe.stop();return {first,final};
  },{selection,kind});
  if(process.env.SNAKE_TIMELINE_COVERAGE){const entries=await page.coverage.stopJSCoverage(),body=readFileSync(new URL('../../deployment/benchmark/snake-visible.mjs',import.meta.url),'utf8').replace(/\bexport /g,'');for(const entry of entries)if(entry.url==='private-snake-timeline-observer.js'){const start=entry.source.indexOf(body),ranges=entry.functions.flatMap(f=>f.ranges);assert.ok(start>=0);for(let pos=start;pos<start+body.length;pos++)if(!covered.has(pos)){let specific=null;for(const r of ranges)if(r.startOffset<=pos&&r.endOffset>pos&&(!specific||r.endOffset-r.startOffset<specific.endOffset-specific.startOffset))specific=r;if(specific?.count>0)covered.add(pos);}}}
  return result;
 }finally{await context.close();}
}

test('paid response includes retained credit and food offset while preserving the net-score-drop metric',async()=>{
 const browser=await launchBrowser();try{
  for(const selection of selections)for(const kind of ['retained','foodoffset','reuse']){
   const {final:r}=await paidScenario(browser,selection,kind),paid=r.input_to_paid_visible_response;
   assert.equal(paid?.samples,1,`${selection}/${kind}: first paid Canvas response is missing`);
   assert.equal(paid.unavailable,false);assert.equal(paid.pending,0);assert.equal(paid.provisional,0);
   assert.equal(r.histograms.control_event_to_paid_visible_response.mean_ms,60);
   assert.equal(r.input_to_visible_response.samples,kind==='reuse'?1:0);
   assert.equal(r.input_to_visible_response.pending,kind==='reuse'?0:1);
   assert.equal(r.input_to_visible_response.readbacks,kind==='reuse'?2:1,'old readback accounting is unchanged');
   assert.equal(paid.readbacks,kind==='reuse'?0:1);assert.equal(paid.reused_strict_readbacks,kind==='reuse'?1:0);
   assert.equal(paid.readback_cpu_ms,0,'unit clock does not claim real readback duration');
  }
 }finally{await browser.close();}
});

test('first real pixel proof is provisional before ACK and rejection, expiry or invalidation cannot qualify it',async()=>{
 const browser=await launchBrowser();try{
  for(const selection of selections)for(const kind of ['preack','rejected','cancelled','expired','disconnect','covered-beforeack','hidden-beforeack','death-beforeack','protection-beforeack','wrongref','wrongtopic']){
   const {first,final:r}=await paidScenario(browser,selection,kind);
   assert.equal(first.input_to_paid_visible_response?.samples,0,`${selection}/${kind}`);
   assert.equal(first.input_to_paid_visible_response.provisional,1,'pixel proof is retained without claiming accepted response');
   assert.equal(r.input_to_paid_visible_response.samples,kind==='preack'?1:0,`${selection}/${kind}`);
   assert.equal(r.histograms.control_event_to_paid_visible_response.mean_ms,kind==='preack'?60:null,'later ACK cannot replace the earlier pixel timestamp');
   assert.equal(r.input_to_visible_response.samples,0);assert.equal(r.input_to_visible_response.readbacks,1);
   assert.equal(r.input_to_paid_visible_response.readbacks,1,'no further read is needed after first provisional proof');
   assert.equal(r.invalid,0,`${selection}/${kind}: negative guards receive valid public states`);
  }
 }finally{await browser.close();}
});

test('paid response independently rejects wrong owner, stale state, death/protection, covered and unpainted pixels with bounded work',async()=>{
 const browser=await launchBrowser();try{
  for(const selection of selections)for(const kind of ['wrongowner','oldstate','oldseq','death','protection','covered','hidden','nopixels','nohalo','wrongcanvas','readerror','bound']){
   const {final:r}=await paidScenario(browser,selection,kind),paid=r.input_to_paid_visible_response;
   assert.equal(paid?.samples,0,`${selection}/${kind}`);assert.equal(paid.unavailable,true);
   assert.equal(r.histograms.control_event_to_paid_visible_response.count,0);assert.equal(r.input_to_visible_response.samples,0);
   assert.equal(r.input_to_visible_response.readbacks,1,'additive reads cannot change old cost counters');
   assert.equal(r.invalid,0,'negative guards receive valid public states');
   assert.ok(paid.readbacks<=paid.caps.readbacks);
   if(kind==='bound')assert.equal(paid.readbacks,256);
   if(kind==='readerror')assert.equal(paid.readback_errors,1);
  }
 }finally{await browser.close();}
});


test('paid strict-read reuse counts actual bounded reads instead of exhausted-budget attempts',async()=>{
 const browser=await launchBrowser();try{
  const {final:r}=await paidScenario(browser,'original-0.2.0','strictbound');
  assert.equal(r.input_to_visible_response.readbacks,256);
  assert.equal(r.input_to_paid_visible_response.readbacks,0);
  assert.equal(r.input_to_paid_visible_response.reused_strict_readbacks,255,'one baseline plus255 actual strict reads; exhausted attempts are not reads');
  assert.equal(r.input_to_paid_visible_response.samples,0);
 }finally{await browser.close();}
});
