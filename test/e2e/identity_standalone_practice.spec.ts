import {test,expect,type Page} from '@playwright/test'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const enabled=process.env.STANDALONE_REVIEW==='1'
if(enabled&&!process.env.BASE_URL)throw Error('STANDALONE_REVIEW requires an owned local BASE_URL')
test.skip(!enabled,'Standalone local practice package only')
const coverageDirectory=process.env.STANDALONE_COVERAGE_DIR
test.beforeEach(async({page})=>{if(coverageDirectory)await page.coverage.startJSCoverage({resetOnNavigation:false})})
test.afterEach(async({page},info)=>{
  if(!coverageDirectory)return
  const entries=await page.coverage.stopJSCoverage()
  mkdirSync(coverageDirectory,{recursive:true,mode:0o700})
  writeFileSync(resolve(coverageDirectory,`${info.title.replace(/[^a-z0-9]+/gi,'-')}.json`),JSON.stringify({status:info.status,entries}),{mode:0o600})
})

async function fixture(page:Page,value:string){
  await page.getByText('Revisar estados',{exact:true}).click()
  await page.getByLabel('Escenario local de Rebulú',{exact:true}).selectOption(value)
}
async function enter(page:Page){
  await page.getByRole('link',{name:'Practicar Rebulú',exact:true}).click()
  await expect(page.locator('#rebulu-start')).toBeEnabled()
}
async function swap(page:Page){
  // Seed7's independently recorded first source move: (0,1) -> (1,1), 24 points and cascade ×3.
  const board=page.locator('#rebulu-board'),box=await board.boundingBox()
  if(!box)throw Error('Expected native board')
  for(const row of [0,1])await board.click({position:{x:box.width*1.5/7,y:(row+.5)*box.height/9}})
}

test('standalone catalog drives actual local play, restart, finite end and exit without services',async({page})=>{
  const errors:string[]=[],requests:{url:string;method:string}[]=[],sockets:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',request=>requests.push({url:request.url(),method:request.method()}))
  page.on('websocket',socket=>sockets.push(socket.url()))
  await page.addInitScript(()=>{
    ;(window as any).__practiceApps=[]
    ;(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__practiceApps.push(app)
  })
  await page.clock.install()
  await page.goto('/')
  await expect(page.getByRole('heading',{name:'Explorar juegos',exact:true})).toBeVisible()
  await page.getByRole('link',{name:'Saltar al contenido',exact:true}).focus();await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
  await fixture(page,'repeatable')
  await enter(page)
  await expect(page.getByRole('heading',{name:'Rebulú Práctica · 0.1.0'})).toBeFocused()
  await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
  await swap(page)
  await expect(page.locator('#rebulu-score')).toHaveText('24')
  await expect(page.locator('#rebulu-status')).toHaveText('Cascada ×3')
  await expect(page.locator('#rebulu-practice')).toHaveAttribute('data-busy','false')
  await page.locator('#rebulu-board').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await page.keyboard.press('Escape')
  await expect(page.locator('#rebulu-cell')).toContainText('columna 3')
  await page.clock.fastForward(60001);await expect(page.locator('#rebulu-phase')).toHaveText('2 de 3')
  await page.clock.fastForward(60000);await expect(page.locator('#rebulu-phase')).toHaveText('3 de 3')
  await page.clock.fastForward(60000);await expect(page.locator('#rebulu-time')).toHaveText('0:00')
  await expect(page.locator('#rebulu-end')).toBeVisible()
  await page.getByRole('button',{name:'Volver a practicar',exact:true}).click()
  await expect(page.locator('#rebulu-score')).toHaveText('0')
  await expect(page.locator('#rebulu-time')).toHaveText('3:00')
  await swap(page)
  // Restart while a real native animation is pending, then discard its completion.
  await page.getByRole('button',{name:'Volver a practicar',exact:true}).click()
  await expect(page.locator('#rebulu-score')).toHaveText('0')
  await page.getByRole('link',{name:'Salir de práctica',exact:true}).click()
  await expect(page.getByRole('link',{name:'Practicar Rebulú',exact:true})).toBeFocused()
  await expect(page.locator('canvas')).toHaveCount(0)
  await enter(page)
  await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
  await page.getByRole('link',{name:'Salir de práctica',exact:true}).click()
  await page.getByLabel('Escenario local de Rebulú',{exact:true}).selectOption('startup-error')
  await enter(page)
  await expect(page.locator('#rebulu-status')).toHaveText('No pudimos iniciar la práctica.')
  await page.getByRole('button',{name:'Volver a intentar',exact:true}).click()
  await expect(page.locator('canvas')).toHaveCount(1)
  await page.getByRole('link',{name:'Salir de práctica',exact:true}).click()
  await page.getByLabel('Escenario local de Rebulú',{exact:true}).selectOption('natural')
  await enter(page)
  await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
  await expect(page.locator('#rebulu-practice')).toHaveAttribute('data-status','disposed')
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  await expect(page.locator('#rebulu-start')).toBeEnabled()
  await expect(page.locator('canvas')).toHaveCount(1)
  await page.getByRole('link',{name:'Salir de práctica',exact:true}).click()
  expect(await page.evaluate(()=>(window as any).__practiceApps.every((app:any)=>!app.stage&&!app.ticker&&!app.renderer))).toBe(true)
  expect(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length,cookies:document.cookie}))).toEqual({local:0,session:0,cookies:''})
  expect(requests.every(request=>request.method==='GET'&&new URL(request.url).origin===locationOrigin())).toBe(true)
  expect(requests.some(request=>/\/api\/|\/salas|\/game(?:\?|\/)|\/socket/.test(request.url))).toBe(false)
  expect(sockets).toEqual([]);expect(errors).toEqual([])
  function locationOrigin(){return new URL(process.env.BASE_URL!).origin}
})

test('failed startup retries locally and navigation cancels a late scene import',async({page})=>{
  await page.goto('/');await fixture(page,'startup-error');await enter(page)
  await expect(page.locator('#rebulu-status')).toHaveText('No pudimos iniciar la práctica.')
  await expect(page.locator('canvas')).toHaveCount(0)
  await page.getByRole('button',{name:'Volver a intentar',exact:true}).click()
  await expect(page.locator('canvas')).toHaveCount(1)
  await page.getByRole('link',{name:'Salir de práctica',exact:true}).click()
  await expect(page.locator('canvas')).toHaveCount(0)
  // Delay only this owned browser's scene chunk. No shipped inspection hook.
  await page.reload()
  let release=()=>{},arrived=()=>{}
  const delayed=new Promise<void>(resolve=>{release=resolve}),seen=new Promise<void>(resolve=>{arrived=resolve})
  await page.route('**/renderer-*.js',async route=>{arrived();await delayed;await route.continue()})
  await page.getByRole('link',{name:'Practicar Rebulú',exact:true}).click()
  await seen
  await page.getByRole('link',{name:'Salir de práctica',exact:true}).click()
  release()
  await expect(page.getByRole('heading',{name:'Explorar juegos',exact:true})).toBeVisible()
  await enter(page)
  await expect(page.locator('canvas')).toHaveCount(1)
})

for(const [width,height] of [[1280,800],[390,844],[320,844],[844,390]])test(`standalone native board and controls contain at ${width}x${height}`,async({page})=>{
  await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/');await fixture(page,'repeatable');await enter(page)
  const host=await page.locator('#rebulu-board').boundingBox(),canvas=await page.locator('canvas').boundingBox()
  if(!host||!canvas)throw Error('Expected native Pixi view')
  expect(canvas.width).toBeLessThanOrEqual(host.width);expect(canvas.height).toBeLessThanOrEqual(host.height)
  expect(canvas.width/canvas.height).toBeCloseTo(7/9,2)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.getByRole('button',{name:'Empezar práctica',exact:true}).click();await swap(page)
  await expect.poll(async()=>Number(await page.locator('#rebulu-score').textContent())).toBeGreaterThan(0)
  await page.evaluate(()=>document.fonts.ready)
  expect(await page.evaluate(()=>document.fonts.check('16px "Patio UI"'))).toBe(true)
  expect((await page.locator('[data-sound-volume]').boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await page.getByRole('link',{name:'Salir de práctica',exact:true}).scrollIntoViewIfNeeded()
  await expect(page.getByRole('link',{name:'Salir de práctica',exact:true})).toBeInViewport()
  await page.screenshot({path:test.info().outputPath(`standalone-${width}x${height}.png`),fullPage:true})
})

test('hash navigation preserves skip focus and page restoration remounts one owned scene',async({page})=>{
  await page.addInitScript(()=>{
    ;(window as any).__practiceApps=[]
    ;(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__practiceApps.push(app)
  })
  await page.goto('/')
  await page.getByRole('link',{name:'Saltar al contenido',exact:true}).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
  await enter(page)
  await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
  await expect(page.locator('#rebulu-practice')).toHaveAttribute('data-status','disposed')
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  await expect(page.locator('#rebulu-start')).toBeEnabled()
  await expect(page.locator('canvas')).toHaveCount(1)
  expect(await page.evaluate(()=>(window as any).__practiceApps.length)).toBe(2)
  expect(await page.evaluate(()=>{const app=(window as any).__practiceApps[0];return !app.stage&&!app.renderer&&!app.ticker})).toBe(true)
  await page.getByRole('link',{name:'Salir de práctica',exact:true}).click()
  await page.goBack()
  await expect(page.locator('canvas')).toHaveCount(1)
  await page.goForward()
  await expect(page.getByRole('heading',{name:'Explorar juegos',exact:true})).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
})
