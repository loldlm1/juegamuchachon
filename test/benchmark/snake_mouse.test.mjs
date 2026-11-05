import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium} from '@playwright/test';
import {dispatchSnakeMouse} from '../../deployment/acceptance/snake-workload.mjs';
const source=['render','preferences','controls'].map(name=>stripTypeScriptTypes(readFileSync(new URL(`../../assets/js/snake/${name}.ts`,import.meta.url),'utf8')).replace(/^import .*\n/gm,'').replace(/\bexport /g,'')).join('\n');
test('ordinary desktop pointer preserves intended angle on portrait and landscape immersive canvases',async()=>{
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage({viewport:{width:1000,height:1000}});await page.goto('about:blank');await page.evaluate(source+'\nwindow.__draw=draw;window.__controls=controls;');
  for(const [width,height] of [[260,640],[640,260]]){
   await page.evaluate(({width,height})=>{document.body.style.margin='0';document.body.innerHTML=`<div id="authoritative-game"><canvas id="game-canvas" data-viewport="immersive" data-camera-span="520" style="width:${width}px;height:${height}px"></canvas><button id="snake-boost">Impulso</button><button id="snake-joystick">Palanca</button></div>`;const canvas=document.querySelector('canvas');const own={user_id:1,x:76,y:-34,angle:0,score:3,body:[],boosting:false};window.__draw(canvas,{status:'running',rules_version:'snake-configured-steering-rules-v1',arena_radius:400,players:[own],food:[]},'1',{});window.__input=null;window.__dispose=window.__controls(document.querySelector('#authoritative-game'),canvas,()=>own,(angle,boost)=>window.__input={angle,boost});},{width,height});
   const box=await page.locator('#game-canvas').boundingBox();
   for(const angle of [.7,-1.2,2.3]){await dispatchSnakeMouse(page,box,{angle});await page.evaluate(()=>window.__dispose.step(.05));assert.ok(Math.abs((await page.evaluate(()=>window.__input.angle))-angle)<.001,`${width}x${height} angle ${angle}`);}
   await page.evaluate(()=>window.__dispose.dispose());
  }
 }finally{await browser.close();}
});
