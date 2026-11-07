import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium,devices} from '@playwright/test';
import {snakeObserverSource} from '../../deployment/benchmark/snake-source.mjs';

const renderer=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/render.ts',import.meta.url),'utf8')).replace(/^import .*\n/gm,'').replace(/\bexport /g,'');
const controls=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/controls.ts',import.meta.url),'utf8')).replace(/^import .*\n/gm,'').replace(/\bexport /g,'');
const preferences=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/preferences.ts',import.meta.url),'utf8')).replace(/\bexport /g,'');
const covered=new Set();
test.after(()=>{
 if(!process.env.SNAKE_OBSERVER_COVERAGE)return;
 const body=readFileSync(new URL('../../deployment/benchmark/snake-visible.mjs',import.meta.url),'utf8').replace(/\bexport /g,''),source=snakeObserverSource(),start=source.indexOf(body);
 assert.ok(start>=0);let offset=start,lines=0,hit=0;
 for(const line of body.split('\n')){
  if(line.trim()&&!/^\s*(\/\/|[{}();]+$)/.test(line)){
   lines++;const begin=offset+line.search(/\S/),end=offset+line.trimEnd().length;
   if(Array.from({length:end-begin},(_,i)=>begin+i).every(pos=>covered.has(pos)))hit++;
  }
  offset+=line.length+1;
 }
 const result={source:'deployment/benchmark/snake-visible.mjs',measurement:'Chromium V8 executed ranges, merged across genuine browser scenarios; code lines require every non-indentation character covered; comments/blank/brace-only lines excluded',covered_lines:hit,code_lines:lines,percent:100*hit/lines};
 writeFileSync(process.env.SNAKE_OBSERVER_COVERAGE,JSON.stringify(result,null,2)+'\n',{mode:0o600});assert.ok(result.percent>=80,JSON.stringify(result));
});

async function scenario(browser,mode='desktop',negative=null){
 const context=await browser.newContext(mode==='touch'?devices['Pixel 5']:{viewport:{width:1000,height:1000},deviceScaleFactor:mode==='portrait'?2:1});
 try{
  const page=await context.newPage();await page.goto('about:blank');
  if(process.env.SNAKE_OBSERVER_COVERAGE)await page.coverage.startJSCoverage({reportAnonymousScripts:true});
  await page.evaluate(()=>{window.WebSocket=class extends EventTarget{send(){};};});
  await page.evaluate(snakeObserverSource({visibleTimeline:process.env.SNAKE_VISIBLE_TIMELINE==='1'})+'\n//# sourceURL=private-snake-observer.js');
  await page.evaluate(`${renderer}\n${preferences}\n${controls}\nwindow.__draw=draw;window.__controls=controls;`);
  await page.evaluate(({negative,mode})=>{
   document.body.style.margin='0';document.body.innerHTML='<div id="authoritative-game"><canvas id="game-canvas" width="880" height="880" style="width:320px;height:320px"></canvas><button id="snake-boost">Impulso</button><button id="snake-joystick">Palanca</button></div>';
   document.querySelector('#authoritative-game').dataset.playerNames=JSON.stringify({1:'Uno',2:'Dos'});
   const socket=new WebSocket('https://example.test/game/websocket');window.__snakeProbe.configure(1,['1','2'],'m');
   const s={status:'running',rules_version:'snake-configured-contact-rules-v1',elapsed_ms:0,duration_ms:300000,arena_radius:400,natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(i=>({user_id:i,x:(i-1)*100,y:0,angle:0,score:5,body:[{x:(i-1)*100,y:0},{x:(i-1)*100-10,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[]};
   const receive=(topic,ref,response,status='ok')=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',ref,topic,'phx_reply',{status,response}])}));
   const state=()=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',null,'game:m','state',s])}));
   const canvas=document.querySelector('#game-canvas');if(['portrait','landscape'].includes(mode)){canvas.dataset.viewport='immersive';canvas.dataset.cameraSpan='520';canvas.style.width=mode==='portrait'?'260px':'640px';canvas.style.height=mode==='portrait'?'640px':'260px';s.rules_version='snake-configured-steering-rules-v1';}let seq=0;
   const steering=window.__controls(document.querySelector('#authoritative-game'),canvas,()=>s.players[0],(angle,boost)=>socket.send(JSON.stringify(['1',String(++seq),'game:m','input',{seq,angle,boost}])));
   window.__case={s,socket,receive,state,canvas,steering,paint:()=>window.__draw(canvas,s,'1',{1:'Uno',2:'Dos'}),sequence:()=>seq,offerFalse:()=>{socket.send(JSON.stringify(['1',String(++seq),'game:m','input',{seq,angle:0,boost:false}]));return seq;}};
   state();socket.send(JSON.stringify(['1',String(++seq),'game:m','input',{seq,angle:0,boost:false}]));if(negative!=='noaccepted')receive('game:m','1',{seq:1});s.sequences[1]=1;s.elapsed_ms=50;state();window.__case.paint();
  },{negative,mode});
  if(negative==='laggingfalse')await page.evaluate(()=>{const c=window.__case,seq=c.offerFalse();c.receive('game:m',String(seq),{seq});});
  if(negative==='caughtup')await page.evaluate(()=>{const c=window.__case,seq=c.offerFalse();c.receive('game:m',String(seq),{seq});c.s.sequences[1]=seq;c.state();if(window.__snakeProbe.intent(0).response_probe?.reason!=='draw_not_caught_up')throw new Error('lagging Canvas must not be ready');c.paint();if(window.__snakeProbe.intent(0).response_probe?.ready!==true)throw new Error('drawn accepted false must become ready');});
  if(negative==='offscreen')await page.evaluate(()=>document.querySelector('#game-canvas').style.marginLeft='2000px');
  if(negative==='hidden')await page.evaluate(()=>Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true}));
  if(negative==='covered')await page.evaluate(()=>{const overlay=document.createElement('div');overlay.style='position:fixed;left:160px;top:155px;width:8px;height:12px;z-index:9;background:red';document.body.append(overlay);});
  if(negative==='readbackerror')await page.evaluate(()=>{CanvasRenderingContext2D.prototype.getImageData=()=>{throw new Error('readback denied');};});
  if(negative==='nocredit')await page.evaluate(()=>{const c=window.__case;c.s.players[0].score=0;c.state();c.paint();});
  if(negative==='alreadypaid')await page.evaluate(()=>{const c=window.__case;c.s.players[0].boosting=true;c.state();c.paint();});
  if(negative==='preexistingpixels')await page.evaluate(()=>{const c=window.__case;window.__draw(c.canvas,{...c.s,players:c.s.players.map(p=>p.user_id===1?{...p,boosting:true}:p)},'1',{1:'Uno',2:'Dos'});});
  if(negative==='oldheld')await page.evaluate(()=>{const c=window.__case;c.socket.send(JSON.stringify(['1','held','game:m','input',{seq:2,angle:0,boost:true}]));});
  if(negative==='nonboostevent')await page.locator('#game-canvas').dispatchEvent('pointermove',{pointerType:'mouse'});
  else if(mode==='touch'){
   const cdp=await context.newCDPSession(page),box=await page.locator('#snake-boost').boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:box.x+box.width/2,y:box.y+box.height/2}]});
  }else await page.keyboard.down('Space');
  const before=await page.evaluate(()=>window.__snakeProbe.report());
  if(negative==='expired')await new Promise(r=>setTimeout(r,5150));
  const after=await page.evaluate(negative=>{
   const c=window.__case,seq=c.sequence(),ref=String(seq);
   if(negative==='stalesocket'){
    const active=new WebSocket('https://example.test/game/websocket'),emit=(event,response,ref=null)=>active.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',ref,'game:m',event,response])}));
    c.s.players[0].boosting=false;c.s.sequences[1]=1;emit('state',c.s);
    active.send(JSON.stringify(['1','1','game:m','input',{seq:1,angle:0,boost:false}]));emit('phx_reply',{status:'ok',response:{seq:1}},'1');
    document.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true,code:'Space',key:' '}));c.paint();
    document.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,code:'Space',key:' '}));active.send(JSON.stringify(['1','2','game:m','input',{seq:2,angle:0,boost:true}]));
    c.receive('game:m','2',{seq:2});c.socket.dispatchEvent(new CloseEvent('close'));
    c.s.elapsed_ms=100;c.s.sequences[1]=2;c.s.players[0].boosting=true;c.s.players[0].score=4;emit('state',c.s);c.paint();
    const result=window.__snakeProbe.report();emit('phx_reply',{status:'ok',response:{seq:2}},'2');c.paint();result.after_active_ack_samples=window.__snakeProbe.report().input_to_visible_response.samples;
    c.steering.dispose();window.__snakeProbe.stop();result.cleanup_pending=window.__snakeProbe.report().input_to_visible_response.pending;return result;
   }
   if(negative==='nonboostevent')c.socket.send(JSON.stringify(['1','2','game:m','input',{seq:2,angle:.5,boost:true}]));
   if(negative==='wrongsocket'){
    const other=new WebSocket('https://example.test/game/websocket');other.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(['1',ref,'game:m','phx_reply',{status:'ok',response:{seq}}])}));
   }else c.receive(negative==='wrongtopic'?'phoenix':'game:m',negative==='wrongref'?'unknown':ref,{seq:negative==='wrongseq'?seq+1:seq},negative==='rejected'?'error':'ok');
   c.s.elapsed_ms=100;c.s.sequences[1]=seq;c.s.players[0].angle=.3;
   if(!['unchanged','oldmotion','wrongowner'].includes(negative)){c.s.players[0].boosting=true;c.s.players[0].score=4;}
   if(negative==='wrongowner'){c.s.players[1].boosting=true;c.s.players[1].score=4;}
   if(negative==='death')c.s.players[0].deaths++;
   if(negative==='protection')c.s.players[0].protected_ms=1000;
   if(negative==='unpaid')c.s.players[0].score=5;
   c.state();
   if(negative==='newfalse')c.socket.send(JSON.stringify(['1','3','game:m','input',{seq:3,angle:0,boost:false}]));
   if(negative==='disconnect')c.socket.dispatchEvent(new CloseEvent('close'));
   if(negative==='released')document.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true,code:'Space',key:' '}));
   if(negative==='stopped')window.__snakeProbe.stop();
   if(negative==='hiddenafter')Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});
   if(negative==='norender'){const ctx=c.canvas.getContext('2d');ctx.clearRect(0,0,880,880);ctx.save();ctx.restore();}
   else if(negative==='wrongcanvas'){const other=document.createElement('canvas');other.width=other.height=880;window.__draw(other,c.s,'1',{1:'Uno',2:'Dos'});}
   else if(['nopixels','readbackcap'].includes(negative)){
    const ctx=c.canvas.getContext('2d');ctx.save();ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();for(let i=0;i<(negative==='readbackcap'?260:1);i++)c.paint();ctx.restore();
   }else c.paint();
   if(negative===null)c.paint();const result=window.__snakeProbe.report();c.steering.dispose();window.__snakeProbe.stop();result.cleanup_pending=window.__snakeProbe.report().input_to_visible_response.pending;return result;
  },negative);
  if(process.env.SNAKE_OBSERVER_COVERAGE){
   const entries=await page.coverage.stopJSCoverage(),body=readFileSync(new URL('../../deployment/benchmark/snake-visible.mjs',import.meta.url),'utf8').replace(/\bexport /g,'');
   for(const entry of entries)if(entry.url==='private-snake-observer.js'){
    const start=entry.source.indexOf(body),ranges=entry.functions.flatMap(f=>f.ranges);assert.ok(start>=0);
    for(let pos=start;pos<start+body.length;pos++)if(!covered.has(pos)){
     let specific=null;for(const r of ranges)if(r.startOffset<=pos&&r.endOffset>pos&&(!specific||r.endOffset-r.startOffset<specific.endOffset-specific.startOffset))specific=r;
     if(specific?.count>0)covered.add(pos);
    }
   }
  }
  return {before,after};
 }finally{await context.close();}
}

test('ordinary desktop and native touch boost controls produce attributed actual own-canvas pixel response',async()=>{
 const browser=await chromium.launch({headless:true});try{for(const [mode,setup] of [['desktop',null],['touch',null],['desktop','caughtup']]){
  const {before,after}=await scenario(browser,mode,setup);
  assert.equal(before.histograms.control_event_to_visible_response?.count||0,0,'ACK/state alone is not a canvas response');
  assert.equal(after.input_to_visible_response.unavailable,false,mode);
  assert.equal(after.histograms.control_event_to_visible_response.count,1,mode);
  assert.ok(after.histograms.control_event_to_visible_response.mean_ms>=0);
  assert.equal(after.input_to_visible_response.samples,1);
  assert.equal(after.input_to_paid_visible_response.samples,1);
  assert.equal(after.cleanup_pending,0);
 }}finally{await browser.close();}
});

test('control response rejects noncausal acceptance, prior motion, unrelated players and invisible or unpainted output',async()=>{
 const browser=await chromium.launch({headless:true});try{
  for(const negative of ['laggingfalse','wrongsocket','stalesocket','wrongtopic','wrongref','wrongseq','rejected','unchanged','oldmotion','oldheld','nonboostevent','wrongowner','death','protection','unpaid','newfalse','disconnect','released','stopped','hidden','hiddenafter','offscreen','covered','noaccepted','readbackerror','nocredit','alreadypaid','preexistingpixels','norender','wrongcanvas','nopixels','readbackcap','expired']){
   const {after}=await scenario(browser,'desktop',negative);
   assert.equal(after.histograms.control_event_to_visible_response?.count||0,0,negative);
   assert.equal(after.input_to_paid_visible_response.samples,negative==='unpaid'?1:0,negative);
   assert.equal(after.cleanup_pending,0,negative);
   if(negative==='readbackcap')assert.equal(after.input_to_visible_response.readbacks,256);
   if(negative==='expired')assert.equal(after.input_to_visible_response.expired,1);
   if(negative==='stalesocket')assert.equal(after.after_active_ack_samples,1);
   if(negative==='laggingfalse')assert.equal(after.input_to_visible_response.denied.draw_not_caught_up,1);
  }
 }finally{await browser.close();}
});

test('rectangular immersive portrait DPR2 and landscape use actual uniform camera scale for own halo causality',async()=>{
 const browser=await chromium.launch({headless:true});try{for(const mode of ['portrait','landscape']){const {after}=await scenario(browser,mode);assert.equal(after.input_to_visible_response.samples,1,mode);assert.equal(after.cleanup_pending,0);}}finally{await browser.close();}
});
