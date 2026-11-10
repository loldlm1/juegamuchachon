import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'
import {startSourceCoverage,saveSourceCoverage} from './support/source-coverage'
import {legalSwap} from '../../assets/js/rebulu/engine'

test.skip(process.env.E2E_REBULU!=='1','Requires the independent Rebulú harness with old games disabled.')
test('competitive native Pixi uses its owned server board, ends finitely and disposes/remounts',async({page,browser,baseURL})=>{
  test.setTimeout(90000)
  await startSourceCoverage(page)
  const errors:string[]=[],states:any[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('websocket',socket=>{if(socket.url().includes('/game/'))socket.on('framereceived',frame=>{
    try{const data=JSON.parse(String(frame.payload));const value=data[4]?.response||data[4];if(value?.board)states.push(value)}catch{}
  })})
  await page.addInitScript(()=>{(window as any).__rebuluApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__rebuluApps.push(app)})
  await page.emulateMedia({reducedMotion:'reduce'})
  const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/rebulu_fixture.exs','-e','Juegamuchachon.RebuluBrowserHarness.seed()'],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
  if(process.env.REBULU_COVERAGE_DIR)execFileSync('bin/e2e-mix',['esbuild','juegamuchachon','--sourcemap=inline'],{stdio:['ignore','pipe','pipe']})
  const receipt=JSON.parse(output.match(/REBULU_NATIVE:(\{[^\n]+\})/)![1]),room=receipt.room
  const secondContext=await browser.newContext({baseURL,locale:'es-VE',reducedMotion:'reduce'})
  try{
    const second=await secondContext.newPage()
    for(const [actor,username] of [[page,receipt.users[0]],[second,receipt.users[1]]] as const){
      await passwordLogin(actor,username)
      await actor.goto(`/salas/${room}`);await expect(actor.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
      await expect(actor.locator('#game-instructions')).toContainText('180 segundos')
      await actor.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click()
      await expect(actor.locator('#room-ready')).toBeEnabled()
    }
    await expect(page.locator('#room-countdown')).toContainText('Comienzo en')
    await page.locator('#room-ready').click();await second.locator('#room-ready').click()
    await expect(page.locator('#match-started')).toBeVisible()
    const href=await page.locator('#open-game').getAttribute('href');if(!href)throw Error('Missing real match link')
    await page.goto(href)
    const root=page.locator('#authoritative-game'),host=page.locator('#rebulu-board')
    await expect(root).toHaveAttribute('data-status','running')
    await expect(host.locator('canvas')).toHaveCount(1)
    await expect.poll(()=>states.length).toBeGreaterThan(0)
    const initial=states.at(-1),grid=initial.board
    let pair:any
    outer:for(let row=0;row<9;row++)for(let column=0;column<7;column++)for(const to of [{row:row+1,column},{row,column:column+1}]){
      if(legalSwap(grid,{row,column},to)){pair=[{row,column},to];break outer}
    }
    if(!pair)throw Error('Missing legal source move on server opening')
    const box=await host.boundingBox();if(!box)throw Error('Missing native geometry')
    for(const p of pair)await host.click({position:{x:(p.column+.5)*box.width/7,y:(p.row+.5)*box.height/9}})
    await expect(root).toHaveAttribute('data-sequence','1')
    await expect(page.locator('#rebulu-score')).not.toHaveText('0')
    const points=await page.locator('#rebulu-score').innerText()
    const native=await page.evaluate(()=>{
      const app=(window as any).__rebuluApps.at(-1),gl=app.renderer.gl,debug=gl.getExtension('WEBGL_debug_renderer_info')
      return {pieces:app.stage.getChildByLabel('rebulu-pieces',true).children.length,renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},browser:navigator.userAgent}
    })
    expect(native.pieces).toBe(63)
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
    await expect(root).toHaveAttribute('data-status','disposed')
    await expect(host.locator('canvas')).toHaveCount(0)
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
    await expect(root).toHaveAttribute('data-status','running')
    await expect(page.locator('#rebulu-score')).toHaveText(points)
    await expect(host.locator('canvas')).toHaveCount(1)
    writeFileSync(`/tmp/${process.env.E2E_DATABASE}_rebulu_clock`,'180000',{mode:0o600})
    await expect(root).toHaveAttribute('data-status',/pending_settlement|settled/)
    const sequence=await root.getAttribute('data-sequence')
    await host.focus();await page.keyboard.press('Enter');await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
    await expect(root).toHaveAttribute('data-sequence',sequence!)
    await page.screenshot({path:test.info().outputPath('rebulu-competitive-ended.png'),fullPage:true})
    await page.locator('#view-match-result').click()
    await expect(page.locator('#result-status')).toContainText('liquidada una vez')
    await expect(page.locator('#match-prize')).toHaveText('120 chapitas')
    await expect(page.locator('#match-net')).toContainText('20 chapitas')
    expect(errors).toEqual([])
    await saveSourceCoverage(page,'rebulu-authoritative-phoenix')
    console.log('REBULU_COMPETITIVE_NATIVE',JSON.stringify(native))
  }finally{await secondContext.close()}
})
