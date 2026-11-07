import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium,devices} from '@playwright/test';
import {dispatchSnakeTouch} from '../../deployment/acceptance/snake-workload.mjs';
import {snakeObserverSource} from '../../deployment/benchmark/snake-source.mjs';

const source=['render','preferences','controls'].map(name=>stripTypeScriptTypes(readFileSync(new URL(`../../assets/js/snake/${name}.ts`,import.meta.url),'utf8')).replace(/^import .*\n/gm,'').replace(/\bexport /g,'')).join('\n');
test('genuine native touch releases paid boost, keeps steering usable, and produces a second distinct own-canvas response',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const context=await browser.newContext(devices['Pixel 5']),page=await context.newPage();await page.goto('about:blank');
  await page.evaluate(()=>{window.WebSocket=class extends EventTarget{send(){};};});await page.evaluate(snakeObserverSource());await page.evaluate(source+'\nwindow.__draw=draw;window.__controls=controls;');
  await page.evaluate(()=>{
   document.body.style.margin='0';document.body.innerHTML='<div id="authoritative-game"><canvas id="game-canvas" width="880" height="880" style="width:320px;height:320px"></canvas><button id="snake-joystick" style="position:absolute;left:0;top:340px;width:100px;height:100px;touch-action:none">Palanca</button><button id="snake-boost" style="position:absolute;left:220px;top:340px;width:120px;height:70px;touch-action:none">Impulso</button></div>';
   document.querySelector('#authoritative-game').dataset.playerNames=JSON.stringify({1:'Uno',2:'Dos'});
   const socket=new WebSocket('https://example.test/game/websocket');window.__snakeProbe.configure(1,['1','2'],'m');
   const s={status:'running',rules_version:'snake-configured-contact-rules-v1',elapsed_ms:0,duration_ms:300000,arena_radius:400,natural_introduced:40,boost_enabled:true,sequences:{1:0,2:0},players:[1,2].map(i=>({user_id:i,x:(i-1)*100,y:0,angle:0,score:6,body:[{x:(i-1)*100,y:0},{x:(i-1)*100-10,y:0}],boosting:false,protected_ms:0,deaths:0,last_loss:0,last_drop:0,last_collision_ms:0})),food:[]};
   const sent=[];let seq=0,handled=0;const canvas=document.querySelector('#game-canvas');
   const emit=f=>socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(f)}));
   const steering=window.__controls(document.querySelector('#authoritative-game'),canvas,()=>s.players[0],(angle,boost)=>{const p={seq:++seq,angle,boost};sent.push(p);socket.send(JSON.stringify(['1',String(seq),'game:m','input',p]));});
   function paint(){window.__draw(canvas,s,'1',{1:'Uno',2:'Dos'});}
   function server(){for(;handled<sent.length;handled++)emit(['1',String(sent[handled].seq),'game:m','phx_reply',{status:'ok',response:{seq:sent[handled].seq}}]);const last=sent.at(-1);if(last){if(last.boost&&!s.players[0].boosting)s.players[0].score--;s.players[0].boosting=last.boost;s.players[0].angle=last.angle;s.sequences[1]=last.seq;}s.elapsed_ms+=50;emit(['1',null,'game:m','state',s]);paint();}
   window.__touch={sent,server,steering,canvas};server();
  });
  const cdp=await context.newCDPSession(page),state={touching:false,boost:false},stick=await page.locator('#snake-joystick').boundingBox(),button=await page.locator('#snake-boost').boundingBox();
  const send=async(angle,boost)=>dispatchSnakeTouch(cdp,state,stick,button,{angle,boost});const server=()=>page.evaluate(()=>window.__touch.server());
  await send(0,false);await server();await send(0,true);await server();
  assert.equal(await page.locator('#snake-boost').getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(()=>window.__snakeProbe.report().input_to_visible_response.samples),1);
  assert.equal(await page.evaluate(()=>window.__snakeProbe.report().input_to_paid_visible_response.samples),1);
  await send(0,false);await server();
  assert.equal(await page.locator('#snake-boost').getAttribute('aria-pressed'),'false','release must end the boost finger');
  assert.equal(await page.evaluate(()=>window.__touch.sent.at(-1).boost),false,'ordinary wire command must release boost');
  await send(Math.PI/2,false);await server();assert.equal(await page.evaluate(()=>window.__touch.sent.at(-1).boost),false);assert.ok(Math.abs(await page.evaluate(()=>window.__touch.sent.at(-1).angle)-Math.PI/2)<.001);
  await send(Math.PI/2,true);await server();assert.equal(await page.evaluate(()=>window.__snakeProbe.report().input_to_visible_response.samples),2,'second real boost needs a new false baseline and own halo change');
  assert.equal(await page.evaluate(()=>window.__snakeProbe.report().input_to_paid_visible_response.samples),2,'the additive endpoint retains distinct accepted boost edges');
  await send(Math.PI/2,false);await server();assert.equal(await page.locator('#snake-boost').getAttribute('aria-pressed'),'false');
  await page.evaluate(()=>{window.__touch.steering.dispose();window.__snakeProbe.stop();});await context.close();
 }finally{await browser.close();}
});
