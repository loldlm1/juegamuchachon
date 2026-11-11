import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'
import {startSourceCoverage} from './support/source-coverage'
import {inspectBolasScene} from './support/bolas_scene'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

test('actual Bolas Pixi accepts deliberate shots, cancels scroll, restarts and disposes in narrow normal flow',async({page})=>{
 test.setTimeout(120000)
 const errors:string[]=[],traffic:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/\/game(?:\?|\/)|\/salas\/.*\/(entrar|salir)|\/practica\/que-bolas\/(completar|result)/.test(r.url()))traffic.push(r.url())})
 await registerAndConfirm(page,'bolas')
 await page.addInitScript(()=>{
  ;(window as any).__bolasApps=[]
  ;(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__bolasApps.push(app)
  const random=crypto.getRandomValues.bind(crypto)
  crypto.getRandomValues=function<T extends ArrayBufferView|null>(a:T):T{if(a instanceof Uint32Array&&a.length===1){a[0]=7;return a}return random(a)}
 })
 const phase=(name:string)=>console.log(`BOLAS_PHASE ${name} ${Date.now()}`)
 phase('registered')
 await startSourceCoverage(page)
 await page.goto('/practica/que-bolas')
 const root=page.locator('#bolas-practice'),board=page.locator('#bolas-board'),canvas=board.locator('canvas')
 await expect(page.locator('#bolas-start')).toBeEnabled();await expect(canvas).toHaveCount(1)
 await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
 await expect(root).toHaveAttribute('data-status','playing')
 await board.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
 await expect(root).toHaveAttribute('data-busy','true');await expect(root).toHaveAttribute('data-busy','false')
 await expect(page.locator('#bolas-status')).not.toHaveText('Disparo en curso')
 await canvas.dispatchEvent('pointerdown',{pointerId:8,button:0,clientX:100,clientY:100,isPrimary:true})
 await canvas.dispatchEvent('pointercancel',{pointerId:8})
 await canvas.dispatchEvent('pointerup',{pointerId:8,button:0,clientX:100,clientY:100})
 await expect(root).toHaveAttribute('data-busy','false')
 await page.getByRole('button',{name:'Disparar',exact:true}).click();await expect(root).toHaveAttribute('data-busy','false')
 await page.getByRole('button',{name:'Volver a practicar',exact:true}).click();await expect(page.locator('#bolas-score')).toHaveText('0')
 await page.emulateMedia({reducedMotion:'reduce'});await board.focus();await page.keyboard.press('ArrowLeft');await page.keyboard.press('Space')
 await expect(root).toHaveAttribute('data-busy','false')
 const destroyed=await page.evaluate(()=>{const app=(window as any).__bolasApps[0];window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));return !app.stage&&!app.renderer&&!app.ticker})
 expect(destroyed).toBe(true)
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
 await expect(page.locator('#bolas-start')).toBeEnabled();await expect(canvas).toHaveCount(1)
 phase('lifecycle-complete')
 // Idle captures freeze the private renderer only after gameplay/lifecycle checks.
 // This bounds software-WebGL capture cost; it establishes no live-frame performance.
 await page.evaluate(()=>{const app=(window as any).__bolasApps.at(-1);app.stop();app.render()})
 for(const [width,height] of [[1280,800],[390,844],[320,844],[844,390]]){
  phase(`viewport-${width}`);await page.setViewportSize({width,height});await page.evaluate(()=>document.fonts.ready)
  const c=await canvas.boundingBox(),b=await board.boundingBox();if(!c||!b)throw Error('native field missing')
  expect(c.width).toBeLessThanOrEqual(b.width);expect(c.height).toBeLessThanOrEqual(b.height);expect(c.width/c.height).toBeCloseTo(428/955,2)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.screenshot({path:test.info().outputPath(`bolas-${width}x${height}.png`),fullPage:true})
 }
 await page.mouse.wheel(0,1600);await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(0)
 await page.locator('#bolas-exit').scrollIntoViewIfNeeded();await expect(page.locator('#bolas-exit')).toBeInViewport()
 const evidence=process.env.REBULU_COVERAGE_DIR
 if(evidence){
  mkdirSync(evidence,{recursive:true,mode:0o700})
  for(const [url,name] of [['/assets/js/app.js','app-served.js'],['/assets/css/app.css','app-served.css']]){
   const response=await page.request.get(url);expect(response.ok()).toBe(true);writeFileSync(join(evidence,name),await response.body(),{mode:0o600})
  }
 }
 phase('captures-complete')
 await inspectBolasScene(page)
 phase('native-fixture-complete')
 if(evidence){
  const entries=(await page.coverage.stopJSCoverage()).filter(e=>/\/(?:assets\/js\/app|__bolas_fixture)\.js$/.test(new URL(e.url).pathname))
  expect(entries.length).toBeGreaterThan(1)
  writeFileSync(join(evidence,'bolas-native.json'),JSON.stringify({kind:'actual Phoenix journey and disposable actual ESM scene',entries}),{mode:0o600})
 }
 await page.getByRole('link',{name:'Salir de práctica',exact:true}).click();await expect(page).toHaveURL(/\/$/)
 await page.goto('/practica/que-bolas');await expect(page.locator('#bolas-start')).toBeEnabled();await expect(canvas).toHaveCount(1)
 expect((await page.request.get('/licenses/que-bolas.txt')).status()).toBe(200)
 expect(errors).toEqual([]);expect(traffic).toEqual([])
})
