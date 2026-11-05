import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium} from '@playwright/test';
import {clickSnakeDirection} from '../../deployment/acceptance/snake-workload.mjs';

const source=['render','preferences','controls'].map(name=>stripTypeScriptTypes(readFileSync(new URL(`../../assets/js/snake/${name}.ts`,import.meta.url),'utf8')).replace(/^import .*\n/gm,'').replace(/\bexport /g,'')).join('\n');

test('private first direction uses ordinary controls and preserves current menu or legacy layout',async t=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const layout of ['closed','open','legacy'])await t.test(layout,async()=>{
   const page=await browser.newPage({viewport:{width:800,height:600}});page.setDefaultTimeout(1000);
   try{
    await page.goto('about:blank');await page.evaluate(source+'\nwindow.__controls=controls;');
    await page.evaluate(layout=>{
     const button='<button id="snake-north" data-snake-angle="-1.5707963267948966">Arriba</button>';
     const directions=layout==='legacy'?button:`<details id="snake-game-menu" ${layout==='open'?'open':''}><summary>Menú</summary>${button}</details>`;
     document.body.innerHTML=`<section id="authoritative-game" data-game-release="${layout==='legacy'?'0.1.0':'0.2.0'}"><canvas id="game-canvas" width="320" height="200"></canvas>${directions}</section>`;
     window.__commands=[];window.__clicks=[];
     document.addEventListener('click',event=>window.__clicks.push({id:event.target.id||event.target.tagName, trusted:event.isTrusted}));
     const root=document.querySelector('#authoritative-game'),canvas=document.querySelector('#game-canvas');
     window.__steering=window.__controls(root,canvas,()=>({x:0,y:0,angle:0}), (angle,boost)=>window.__commands.push({angle,boost}));
    },layout);
    await clickSnakeDirection(page,'#snake-north');
    const result=await page.evaluate(()=>({commands:window.__commands,clicks:window.__clicks,menu:document.querySelector('#snake-game-menu')?.open??null}));
    assert.deepEqual(result.commands,[{angle:-Math.PI/2,boost:false}],'exactly one ordinary first direction command');
    assert.equal(result.menu,layout==='legacy'?null:layout==='open','restore the original native menu state');
    assert.equal(result.clicks.filter(c=>c.id==='snake-north').length,1);
    assert.equal(result.clicks.filter(c=>c.id==='SUMMARY').length,layout==='closed'?2:0);
    assert.ok(result.clicks.every(c=>c.trusted),'all menu and control clicks come from the browser');
   }finally{await page.close();}
  });
 }finally{await browser.close();}
});
