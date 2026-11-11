import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'
import {inspectBolasScene} from './support/bolas_scene'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

test('Bolas menu returns keyboard focus and exposes accessible controls without firing',async({page,browser})=>{
 test.setTimeout(120000)
 await registerAndConfirm(page,'bolas-menu')
 await page.addInitScript(()=>{(window as any).__bolasApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__bolasApps.push(app)})
 await page.coverage.startJSCoverage({resetOnNavigation:false})
 await page.goto('/practica/que-bolas')
 const root=page.locator('#bolas-practice'),board=page.locator('#bolas-board'),menu=page.locator('#bolas-menu')
 await expect(page.locator('#bolas-start')).toBeEnabled();await page.locator('#bolas-start').click()
 await menu.locator('summary').click();await expect(board).toHaveAttribute('aria-disabled','true')
 await page.keyboard.press('ArrowRight');await expect(root).toHaveAttribute('data-busy','false')
 await page.keyboard.press('Escape');await expect(menu).not.toHaveAttribute('open','');await expect(board).toBeFocused()
 await menu.locator('summary').click();await page.getByRole('button',{name:'Volver al juego',exact:true}).click();await expect(board).toBeFocused()
 await page.keyboard.press('ArrowLeft')
 const focus=await board.evaluate(el=>({outline:getComputedStyle(el).outlineWidth,colour:getComputedStyle(el).outlineColor}))
 expect(focus.outline).toBe('3px')
 for(const id of ['left','right','fire','start','restart']){
  const node=page.locator(`#bolas-${id}`);if(await node.isVisible()){const box=await node.boundingBox();expect(box?.height).toBeGreaterThanOrEqual(44);expect(box?.width).toBeGreaterThanOrEqual(44)}
 }
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#bolas-fire').click();await expect(root).toHaveAttribute('data-busy','false')
 const runtime=await page.evaluate(()=>{
  const canvas=document.querySelector('canvas')!,gl=canvas.getContext('webgl2')||canvas.getContext('webgl'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
  return {viewport:{width:innerWidth,height:innerHeight},dpr:devicePixelRatio,userAgent:navigator.userAgent,webgl:gl?.getParameter(gl.VERSION),renderer:ext?gl?.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,vendor:ext?gl?.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
 })
 const evidence=process.env.REBULU_COVERAGE_DIR
 if(evidence){
  mkdirSync(evidence,{recursive:true,mode:0o700});writeFileSync(join(evidence,'runtime.json'),JSON.stringify({browser:browser.version(),focus,...runtime},null,2),{mode:0o600})
  for(const [url,name]of [['/assets/js/app.js','app-served.js'],['/assets/css/app.css','app-served.css']]){const response=await page.request.get(url);expect(response.ok()).toBe(true);writeFileSync(join(evidence,name),await response.body(),{mode:0o600})}
 }
 await inspectBolasScene(page)
 if(evidence){const entries=(await page.coverage.stopJSCoverage()).filter(e=>/\/(?:assets\/js\/app|__bolas_fixture)\.js$/.test(new URL(e.url).pathname));writeFileSync(join(evidence,'bolas-native.json'),JSON.stringify({kind:'focused actual Phoenix menu correction and disposable actual ESM scene',entries}),{mode:0o600})}
 await page.locator('#bolas-exit').click();await expect(page).toHaveURL(/\/$/)
})
