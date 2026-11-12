import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'
import {newRound,legalSwap} from '../../assets/js/rebulu/engine'
import {startSourceCoverage,saveSourceCoverage} from './support/source-coverage'

function legalMove(){
  const grid=newRound(7).grid
  for(let row=0;row<9;row++)for(let column=0;column<7;column++){
    const from={row,column}
    for(const to of [{row:row+1,column},{row,column:column+1}])if(legalSwap(grid,from,to))return {from,to}
  }
  throw new Error('Expected a legal source-board move')
}

test('real Pixi practice swaps, finishes, restarts, exits and remounts without competitive traffic',async({page})=>{
  test.setTimeout(process.env.REBULU_COVERAGE_DIR?90000:60000)
  const errors:string[]=[],competitive:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',request=>{if(/^\/game(?:\/|$)|^\/partidas(?:\/|$)|^\/salas(?:\/|$)|^\/juegos\/rebulu\/competicion|^\/practica\/rebulu\/(completar|result)/.test(new URL(request.url()).pathname))competitive.push(request.url())})
  await registerAndConfirm(page,'rebulu')
  await page.addInitScript(()=>{
    // Local test seed only; no shipped fixture, browser-global app or MCP bridge.
    ;(window as any).__rebuluApps=[]
    ;(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__rebuluApps.push(app)
    const original=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=function<T extends ArrayBufferView|null>(array:T):T{
      if(array instanceof Uint32Array&&array.length===1){array[0]=7;return array}
      return original(array)
    }
  })
  await page.clock.install()
  await startSourceCoverage(page)
  await page.goto('/practica/rebulu')
  const root=page.locator('#rebulu-practice > .rebulu-practice'),board=page.locator('#rebulu-board')
  await expect(page.locator('#rebulu-start')).toBeEnabled()
  await expect(board.locator('canvas')).toHaveCount(1)
  await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
  await expect(root).toHaveAttribute('data-status','playing')
  const {from,to}=legalMove()
  const box=await board.boundingBox();if(!box)throw new Error('Board missing')
  for(const p of [from,to])await board.click({position:{x:(207+(p.column-3)*44)*box.width/414,y:(242+(p.row-4)*44)*box.height/590}})
  await expect.poll(async()=>Number(await page.locator('#rebulu-score').textContent())).toBeGreaterThan(0)
  await expect(root).toHaveAttribute('data-busy','false')
  await board.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');await page.keyboard.press('Escape')
  await expect(page.locator('#rebulu-cell')).toContainText('columna')
  await page.clock.fastForward(180001)
  await expect(root).toHaveAttribute('data-status','ended')
  await expect(page.locator('#rebulu-time')).toHaveText('0:00')
  await expect(page.locator('#rebulu-end')).toBeVisible()
  await page.getByRole('button',{name:'Volver a practicar',exact:true}).click()
  await expect(root).toHaveAttribute('data-status','playing')
  await expect(page.locator('#rebulu-score')).toHaveText('0')
  const disposed=await page.evaluate(()=>{
    const app=(window as any).__rebuluApps[0]
    window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
    return !app.stage&&!app.renderer&&!app.ticker
  })
  expect(disposed).toBe(true)
  await expect(page.locator('#rebulu-practice')).toHaveAttribute('data-status','disposed');await expect(root).toHaveCount(0)
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  await expect(page.locator('#rebulu-start')).toBeEnabled()
  await expect(board.locator('canvas')).toHaveCount(1)
  await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
  await saveSourceCoverage(page,'rebulu-phoenix')
  await page.getByRole('button',{name:'Salir de práctica',exact:true}).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('#rebulu-board canvas')).toHaveCount(0)
  await page.goto('/practica/rebulu')
  await expect(page.locator('#rebulu-start')).toBeEnabled()
  await expect(board.locator('canvas')).toHaveCount(1)
  await page.evaluate(()=>document.fonts.ready)
  const fonts=await page.evaluate(()=>[...document.fonts].filter(f=>f.family==='Montserrat').map(f=>({status:f.status,weight:f.weight})))
  expect(fonts.some(font=>font.status==='loaded')).toBe(true)
  for(const [width,height] of [[1280,800],[390,844],[320,844],[844,390]]){
    await page.setViewportSize({width,height})
    if(!process.env.REBULU_COVERAGE_DIR)await page.screenshot({path:test.info().outputPath(`rebulu-${width}x${height}.png`),fullPage:true})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  }
  await page.mouse.wheel(0,1200)
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(0)
  await expect(page.locator('#rebulu-exit')).toBeInViewport()
  expect((await page.request.get('/licenses/rebulu.txt')).status()).toBe(200)
  expect(competitive).toEqual([]);expect(errors).toEqual([])
})

test('narrow Pixi canvas displays the full seven by nine board',async({page})=>{
  test.setTimeout(60000)
  await registerAndConfirm(page,'rebulu-narrow')
  await page.setViewportSize({width:320,height:844})
  await page.goto('/practica/rebulu')
  await expect(page.locator('#rebulu-start')).toBeEnabled()
  const host=await page.locator('#rebulu-board').boundingBox(),canvas=await page.locator('#rebulu-board canvas').boundingBox()
  if(!host||!canvas)throw new Error('Expected the mounted native board')
  expect(canvas.width).toBeLessThanOrEqual(host.width)
  expect(canvas.height).toBeLessThanOrEqual(host.height)
  expect(canvas.width/canvas.height).toBeCloseTo(414/590,2)
  await page.evaluate(()=>document.fonts.ready)
  expect((await page.request.get('/licenses/rebulu.txt')).status()).toBe(200)
  for(const [width,height] of [[320,844],[390,844],[1280,800],[844,390]]){
    await page.setViewportSize({width,height})
    const display=await page.locator('#rebulu-board canvas').boundingBox(),frame=await page.locator('#rebulu-board').boundingBox()
    if(!display||!frame)throw new Error('Expected complete display geometry')
    expect(display.width).toBeLessThanOrEqual(frame.width)
    expect(display.height).toBeLessThanOrEqual(frame.height)
    await page.screenshot({path:test.info().outputPath(`rebulu-final-${width}x${height}.png`),fullPage:true})
  }
})
