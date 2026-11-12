import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'

test('pinned Bolas practice owns original rendering, deliberate input, restart, exit and BFcache cleanup',async({page})=>{
 test.setTimeout(90000)
 const errors:string[]=[],competitive:string[]=[],resources:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{const path=new URL(r.url()).pathname;resources.push(path);if(/^\/game(?:\/|$)|^\/partidas(?:\/|$)|^\/salas(?:\/|$)|^\/practica\/que-bolas\/(completar|result)/.test(path))competitive.push(path)})
 await registerAndConfirm(page,'bolas-source')
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.addInitScript(()=>{(window as any).__bolasApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__bolasApps.push(app)})
 await page.goto('/practica/que-bolas')
 const root=page.locator('#bolas-practice > .bolas-practice'),board=page.locator('#bolas-board'),canvas=board.locator('canvas')
 await expect(page.locator('#bolas-start')).toBeEnabled();await expect(canvas).toHaveCount(1)
 await expect(page.locator('#bolas-practice')).toHaveAttribute('data-client-version','0.2.0')
 await page.locator('#bolas-start').click();await expect(root).toHaveAttribute('data-status','playing')
 await board.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
 await expect(root).toHaveAttribute('data-busy','false');await expect(page.locator('#bolas-fire')).toBeEnabled()
 await page.locator('#bolas-audio').click();await expect(page.locator('#bolas-audio')).toHaveAttribute('aria-pressed','true')
 await page.locator('#bolas-restart').click();await expect(page.locator('#bolas-score')).toHaveText('0')
 for(const [width,height] of [[1280,800],[320,844],[844,390]]){
  await page.setViewportSize({width,height});await canvas.scrollIntoViewIfNeeded()
  const box=await canvas.boundingBox();if(!box)throw Error('Missing source canvas')
  expect(box.width/box.height).toBeCloseTo(428/955,2);expect(box.height).toBeLessThanOrEqual(height-31)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  // Real physical aim/release in original world coordinates, including the short viewport.
  await page.mouse.click(box.x+box.width*.6,box.y+box.height*.7)
  await expect(root).toHaveAttribute('data-busy','false')
 }
 await page.screenshot({path:test.info().outputPath('bolas-source-practice.png'),fullPage:true})
 const dead=await page.evaluate(()=>{const app=(window as any).__bolasApps.at(-1);window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));return !app.stage&&!app.renderer&&!app.ticker})
 expect(dead).toBe(true);await expect(root).toHaveCount(0)
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
 await expect(page.locator('#bolas-start')).toBeEnabled();await expect(canvas).toHaveCount(1)
 expect(resources).toContain('/games/que-bolas/0.2.0/runtime/bolas.js')
 expect(resources.some(p=>p.includes('/images/game-screen'))).toBe(true);expect(resources.some(p=>p.includes('bg-music'))).toBe(true)
 expect(resources.some(p=>p.endsWith('/src/main.ts'))).toBe(false)
 await page.getByRole('button',{name:'Salir de práctica',exact:true}).click();await expect(page).toHaveURL(/\/$/)
 await expect(canvas).toHaveCount(0);expect(errors).toEqual([]);expect(competitive).toEqual([])
})
