import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'

test('timed Pixi practice shows five/six types, closes the deadline and cleanly restarts/remounts',async({page})=>{
  test.setTimeout(60000)
  const errors:string[]=[],competitive:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',request=>{if(/^\/game(?:\/|$)|^\/partidas(?:\/|$)|^\/salas(?:\/|$)|^\/juegos\/rebulu\/competicion|^\/practica\/rebulu\/(completar|result)/.test(new URL(request.url()).pathname))competitive.push(request.url())})
  await registerAndConfirm(page,'rebulu-timed')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>{
    // Disposable test-profile inspection only. No scene/session/debug global ships.
    ;(window as any).__rebuluApps=[]
    ;(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__rebuluApps.push(app)
    const original=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=function<T extends ArrayBufferView|null>(array:T):T{
      if(array instanceof Uint32Array&&array.length===1){array[0]=7;return array}
      return original(array)
    }
  })
  await page.clock.install()
  await page.goto('/practica/rebulu')
  const root=page.locator('#rebulu-practice > .rebulu-practice'),board=page.locator('#rebulu-board')
  await expect(page.locator('#rebulu-start')).toBeEnabled()
  await page.locator('#rebulu-start').click()
  await expect(page.locator('#rebulu-time')).toHaveText('3:00')
  await expect(page.locator('#rebulu-phase')).toHaveText('1 de 3')
  await page.clock.fastForward(60000)
  await expect(page.locator('#rebulu-phase')).toHaveText('2 de 3')
  await expect(page.locator('#rebulu-status')).toContainText('5 tipos')
  const swap=async(force=false)=>{
    // Frozen opening/continuation: same exchange is legal in each selected minute.
    const box=await board.boundingBox();if(!box)throw Error('Missing native board')
    for(const row of [0,1])await board.click({position:{x:(207-2*44)*box.width/414,y:(242+(row-4)*44)*box.height/590},force})
    await expect(root).toHaveAttribute('data-busy','false')
  }
  await swap()
  await expect(page.locator('#rebulu-score')).toHaveText('15')
  await expect(page.locator('#rebulu-status')).toContainText('Cascada ×2')
  await page.clock.fastForward(60000)
  await expect(page.locator('#rebulu-phase')).toHaveText('3 de 3')
  await expect(page.locator('#rebulu-status')).toContainText('6 tipos')
  await swap()
  await expect(page.locator('#rebulu-score')).toHaveText('30')
  await expect(page.locator('#rebulu-status')).toHaveText('Combinación resuelta.')
  await page.screenshot({path:test.info().outputPath('rebulu-stage-three.png'),fullPage:true})
  const native=await page.evaluate(()=>{
    const app=(window as any).__rebuluApps[0]
    const gl=app.renderer.gl,debug=gl.getExtension('WEBGL_debug_renderer_info')
    return {pieces:app.stage.getChildByLabel('rebulu-board',true).children.filter((p:any)=>p.label?.startsWith('rebulu-piece-')).length,
      tickerStarted:app.ticker.started,renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
      viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},browser:navigator.userAgent}
  })
  expect(native.pieces).toBe(63);expect(native.tickerStarted).toBe(true)
  await page.clock.fastForward(60000)
  await expect(root).toHaveAttribute('data-status','ended')
  await expect(page.locator('#rebulu-time')).toHaveText('0:00')
  await expect(page.locator('#rebulu-end')).toBeVisible()
  // Dispatch a real pointer even though the ended application's ARIA state disables it.
  await swap(true);await expect(page.locator('#rebulu-score')).toHaveText('30')
  await page.locator('#rebulu-restart').click()
  await expect(page.locator('#rebulu-phase')).toHaveText('1 de 3')
  await expect(page.locator('#rebulu-time')).toHaveText('3:00')
  await expect(page.locator('#rebulu-score')).toHaveText('0')
  const disposed=await page.evaluate(()=>{
    const app=(window as any).__rebuluApps[0]
    window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
    return !app.stage&&!app.renderer&&!app.ticker
  })
  expect(disposed).toBe(true)
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  await expect(page.locator('#rebulu-start')).toBeEnabled()
  await expect(board.locator('canvas')).toHaveCount(1)
  await page.locator('#rebulu-start').click()
  await page.getByRole('button',{name:'Salir de práctica',exact:true}).click()
  await expect(page).toHaveURL(/\/$/);await expect(page.locator('#rebulu-board canvas')).toHaveCount(0)
  expect(competitive).toEqual([]);expect(errors).toEqual([])
  console.log('REBULU_TIMED_NATIVE',JSON.stringify(native))
})
