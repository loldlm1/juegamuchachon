import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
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

test('prepared 0.5.2 native mouse chords follow configured boost ownership', async t => {
 const browser = await chromium.launch({headless: true});
 const evidence = {browser: browser.version(), launch: 'Playwright default headless Chromium', reportedNormalExecutable: chromium.executablePath(), node: process.version, viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1, cases: []};
 try {
  const page = await browser.newPage({viewport: evidence.viewport, deviceScaleFactor: 1});
  await page.goto('about:blank');
  await page.evaluate(source + '\nwindow.__controls=controls;window.__defaults=defaults;');
  evidence.renderer = await page.evaluate(() => {
   const gl = document.createElement('canvas').getContext('webgl');
   const extension = gl?.getExtension('WEBGL_debug_renderer_info');
   return {userAgent: navigator.userAgent, dpr: devicePixelRatio,
    renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : null};
  });
  async function scenario(name, mouseBoost, run, release = '0.5.2') {
   await t.test(name, async () => {
    await page.evaluate(({mouseBoost, release}) => {
     document.body.style.margin = '0';
     document.body.innerHTML = `<div id="authoritative-game" data-game-release="${release}"><canvas width="640" height="480" style="width:640px;height:480px"></canvas><button id="snake-boost" aria-pressed="false">Impulso</button></div>`;
     const root = document.querySelector('#authoritative-game'), canvas = root.querySelector('canvas');
     window.__events = []; window.__outputs = []; window.__checks = [];
     for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture', 'mousedown', 'mouseup']) {
      canvas.addEventListener(type, event => window.__events.push({type, button: event.button, buttons: event.buttons, pointerType: event.pointerType, pointerId: event.pointerId, trusted: event.isTrusted}));
     }
     window.__dispose = window.__controls(root, canvas, () => ({x: 0, y: 0, angle: 0}),
      (angle, boost) => window.__outputs.push({angle, boost}), {...window.__defaults(), boost: 'KeyW', mouseBoost});
     window.__dispose.reset();
    }, {mouseBoost, release});
    await page.mouse.move(120, 120);
    const check = async (label, expected) => {
     const actual = await page.evaluate(({label, expected}) => {
      const actual = {boost: window.__outputs.at(-1)?.boost, pressed: document.querySelector('#snake-boost').getAttribute('aria-pressed')};
      window.__checks.push({label, expected, actual, eventCount: window.__events.length, outputCount: window.__outputs.length}); return actual;
     }, {label, expected});
     assert.deepEqual(actual, {boost: expected, pressed: String(expected)}, label);
    };
    try {await run(check);}
    finally {
     const observed = await page.evaluate(() => ({events: window.__events, outputs: window.__outputs, checks: window.__checks}));
     evidence.cases.push({name, mouseBoost, release, ...observed});
     await page.evaluate(() => window.__dispose.dispose());
     for (const button of ['left', 'right', 'middle']) await page.mouse.up({button});
     await page.keyboard.up('w');
     assert.ok(observed.events.length > 0 && observed.events.every(event => event.trusted), 'native trusted browser events');
    }
   });
  }
  await scenario('primary release while secondary remains releases boost', 0, async check => {
   await page.mouse.down({button: 'left'}); await check('primary acquired', true);
   await page.mouse.down({button: 'right'}); await check('secondary added', true);
   await page.mouse.up({button: 'left'}); await check('only secondary remains', false);
   await page.mouse.up({button: 'right'}); await check('all released', false);
  });
  await scenario('primary acquires boost when added to a secondary hold', 0, async check => {
   await page.mouse.down({button: 'right'}); await check('secondary alone', false);
   await page.mouse.down({button: 'left'}); await check('primary added', true);
   await page.mouse.up({button: 'right'}); await check('primary remains', true);
   await page.mouse.up({button: 'left'}); await check('all released', false);
  });
  await scenario('mouse hold started outside arena cannot acquire on entry', 0, async check => {
   await page.mouse.move(1000, 750); await page.mouse.down({button: 'left'});
   await page.mouse.move(120, 120); await check('outside hold moved into arena', false);
   await page.mouse.up({button: 'left'}); await check('outside hold released', false);
   await page.mouse.down({button: 'left'}); await check('fresh arena press acquires', true);
   await page.mouse.up({button: 'left'}); await check('fresh arena press releases', false);
  });
  for (const boundary of ['reset', 'configure']) {
   await scenario(`${boundary} invalidates a still-held mouse gesture`, 0, async check => {
    await page.mouse.down({button: 'left'}); await check('arena hold acquired', true);
    await page.evaluate(boundary => boundary === 'configure' ? window.__dispose.configure(window.__dispose.preferences()) : window.__dispose.reset(), boundary);
    await check('boundary releases', false);
    await page.mouse.move(180, 160); await check('old held movement cannot reacquire', false);
    await page.mouse.down({button: 'right'}); await check('old held chord cannot reacquire', false);
    await page.mouse.up({button: 'right'}); await page.mouse.up({button: 'left'}); await check('old gesture fully released', false);
    await page.mouse.down({button: 'left'}); await check('new arena gesture acquires', true);
    await page.mouse.up({button: 'left'}); await check('new gesture releases', false);
   });
  }
  await scenario('captured mouse release outside the canvas follows primary ownership', 0, async check => {
   await page.mouse.down({button: 'left'}); await page.mouse.down({button: 'right'});
   await page.mouse.move(1000, 750);
   await page.mouse.up({button: 'left'}); await check('primary released outside canvas', false);
   await page.mouse.up({button: 'right'}); await check('all released outside canvas', false);
  });
  await scenario('saved 0.5.1 retains its original chord interpretation', 0, async check => {
   await page.mouse.down({button: 'left'}); await page.mouse.down({button: 'right'});
   await page.mouse.up({button: 'left'}); await check('historical interpretation preserved', true);
   await page.mouse.up({button: 'right'}); await check('historical final release', false);
  }, '0.5.1');
  for (const [mouseBoost, configured] of [[2, 'right'], [1, 'middle']]) {
   await scenario(`${configured} remapping follows its own hold`, mouseBoost, async check => {
    await page.mouse.down({button: 'left'}); await check('unconfigured primary', false);
    await page.mouse.down({button: configured}); await check('configured added', true);
    await page.mouse.up({button: configured}); await check('configured released', false);
    await page.mouse.up({button: 'left'});
    await page.mouse.down({button: configured}); await check('configured first', true);
    await page.mouse.down({button: 'left'}); await page.mouse.up({button: 'left'}); await check('unconfigured release', true);
    await page.mouse.up({button: configured}); await check('all released', false);
   });
  }
  await scenario('disabled mouse binding never acquires boost', -1, async check => {
   for (const button of ['left', 'right', 'middle']) {await page.mouse.down({button}); await check(`${button} held`, false);}
   for (const button of ['left', 'right', 'middle']) {await page.mouse.up({button}); await check(`${button} released`, false);}
  });
  await scenario('keyboard retains ownership after unrelated mouse releases', 0, async check => {
   await page.keyboard.down('w'); await check('keyboard acquired', true);
   await page.mouse.down({button: 'right'}); await page.mouse.down({button: 'left'});
   await page.mouse.up({button: 'left'}); await check('primary released, keyboard held', true);
   await page.mouse.up({button: 'right'}); await check('mouse released, keyboard held', true);
   await page.keyboard.up('w'); await check('keyboard released', false);
  });
  for (const boundary of ['reset', 'configure', 'dispose']) {
   await scenario(`${boundary} clears mouse and keyboard holds`, 0, async check => {
    await page.keyboard.down('w'); await page.mouse.down({button: 'left'}); await check('held before boundary', true);
    await page.evaluate(boundary => boundary === 'configure' ? window.__dispose.configure(window.__dispose.preferences()) : window.__dispose[boundary](), boundary);
    await check('boundary released', false);
    await page.keyboard.up('w'); await page.mouse.up({button: 'left'}); await check('release stays clear', false);
    if (boundary === 'dispose') {
     await page.mouse.down({button: 'left'}); await page.keyboard.down('w'); await check('disposed listeners inactive', false);
    }
   });
  }
 } finally {
  try {
   if (process.env.SNAKE_MOUSE_EVIDENCE) writeFileSync(process.env.SNAKE_MOUSE_EVIDENCE, JSON.stringify(evidence, null, 2) + '\n', {mode: 0o600});
  } finally {await browser.close();}
 }
});
