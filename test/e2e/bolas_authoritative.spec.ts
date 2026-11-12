import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'

test.skip(process.env.E2E_BOLAS!=='1'||!['juegamuchachon_e2e_spec117_i127','juegamuchachon_e2e_spec148_t08'].includes(process.env.E2E_DATABASE||''),'Requires the owned T10 Bolas harness.')
test('short actual competitive Pixi shot, authoritative feedback, fixed ending and scene disposal',async({page,browser,baseURL})=>{
 test.setTimeout(120000)
 const directory=process.env.BOLAS_COVERAGE_DIR
 if(!directory)throw Error('BOLAS_COVERAGE_DIR must retain exact served sources and raw coverage')
 mkdirSync(directory,{recursive:true,mode:0o700})
 writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'0',{mode:0o600})
 const errors:string[]=[],states:any[]=[],resources:string[]=[]
 page.on('request',r=>resources.push(new URL(r.url()).pathname))
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{(window as any).__bolasApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__bolasApps.push(app)})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.routeWebSocket('**/game/websocket**',route=>{
  const server=route.connectToServer()
  server.onMessage(message=>{
   const parsed=JSON.parse(String(message)),response=parsed[3]==='phx_reply'?parsed[4]?.response:parsed[3]==='state'?parsed[4]:undefined
   const value=response?.snapshot||response
   if(value?.balls)states.push(structuredClone(value))
   route.send(message)
  })
 })
 const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/bolas_fixture.exs','-e','Juegamuchachon.BolasBrowserFixture.seed()'],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
 const receipt=JSON.parse(output.match(/BOLAS_NATIVE:(\{[^\n]+\})/)![1])
 const otherContext=await browser.newContext({baseURL,locale:'es-VE',reducedMotion:'reduce'}),other=await otherContext.newPage()
 try{
  for(const [index,actor] of [page,other].entries()){
   await passwordLogin(actor,receipt.users[index]);await actor.goto(`/salas/${receipt.room}`)
   await expect(actor.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
   await actor.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click()
   await expect(actor.locator('#room-ready')).toBeEnabled()
  }
  for(const actor of [page,other])await actor.locator('#room-ready').click()
  await expect(page.locator('#match-started')).toBeVisible()
  const href=await page.locator('#open-game').getAttribute('href');if(!href)throw Error('Missing actual game link')
  // Capture only the game navigation. No fixture ESM or local practice replaces the client.
  await page.coverage.startJSCoverage({resetOnNavigation:false})
  await page.setViewportSize({width:390,height:844});await page.goto(href)
  const root=page.locator('#authoritative-game'),host=page.locator('#bolas-board')
  await expect(root).toHaveAttribute('data-status','running');await expect(root).toHaveAttribute('data-client-version','0.2.0');await expect(host.locator('canvas')).toHaveCount(1)
  await expect(page.locator('#rebulu-standings-body tr')).toHaveCount(2)
  await expect(page.locator('#bolas-fire')).toBeEnabled()
  const before=states.at(-1);expect(before.balls.length).toBe(125)
  await host.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
  await expect(root).toHaveAttribute('data-sequence','1')
  await expect.poll(()=>states.some(s=>s.lastAction!==null)).toBe(true)
  await expect(page.locator('#bolas-fire')).toBeEnabled()
  const played=states.find(s=>s.lastAction!==null)
  expect(played.lastAction.path.length).toBeGreaterThan(1)
  expect(played.lastAction.acceptedAt).toBeLessThan(180000)
  expect(played.balls).not.toEqual(before.balls)
  await expect(page.locator('#bolas-score')).toHaveText(String(played.score))
  expect(await page.locator('#bolas-restart').count()).toBe(0)
  const canvas=host.locator('canvas');await canvas.scrollIntoViewIfNeeded()
  const box=await canvas.boundingBox();if(!box)throw Error('Missing source canvas')
  const count=states.length
  await page.mouse.move(box.x+box.width/2,box.y+box.height*.55);await page.mouse.down()
  await expect.poll(()=>states.length).toBeGreaterThanOrEqual(count+3)
  await page.mouse.up();await expect(root).toHaveAttribute('data-sequence','2')
  await expect(page.locator('#bolas-fire')).toBeEnabled()
  expect(states.every(s=>Object.keys(s.sequences).length===1&&!('players' in s)&&!('rng' in s)&&!('seed' in s)&&!('generation' in s))).toBe(true)
  expect(resources).toContain('/games/que-bolas/0.2.0/runtime/bolas.js');expect(resources.some(p=>p.includes('/images/game-screen'))).toBe(true)

  const native=await page.evaluate(()=>{
   const app=(window as any).__bolasApps.at(-1),gl=app.renderer.gl,debug=gl.getExtension('WEBGL_debug_renderer_info'),canvas=document.querySelector('#bolas-board canvas')!.getBoundingClientRect()
   return {rendererType:app.renderer.type,renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),browser:navigator.userAgent,field:app.stage.getChildByLabel('bolas-field',true).children.length,canvas:{width:canvas.width,height:canvas.height},mounts:(window as any).__bolasApps.length,viewport:{width:innerWidth,height:innerHeight},document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight},buttons:Array.from(document.querySelectorAll('.bolas-aim-controls button,.bolas-actions a')).map(e=>e.getBoundingClientRect().height)}
  })
  expect(Math.abs(native.canvas.width/native.canvas.height-428/955)).toBeLessThan(.01)
  expect(native.document.width).toBeLessThanOrEqual(native.viewport.width);expect(native.buttons.every(h=>h>=44)).toBe(true);expect(native.mounts).toBe(1)
  await page.screenshot({path:join(directory,'competitive-playing.png'),fullPage:true})
  // Only the server clock moves. Ordinary browser time/ticker remains untouched.
  writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'180000',{mode:0o600})
  await expect(root).toHaveAttribute('data-status',/pending_settlement|settled/)
  await expect(page.locator('#bolas-time')).toHaveText('0:00');await expect(page.locator('#bolas-fire')).toBeDisabled()
  await expect(page.locator('#bolas-status')).toContainText(/guardado|liquidada/)
  for(const [url,name] of [['/assets/js/app.js','app-served.js'],['/assets/css/app.css','app-served.css']]){
   const response=await page.request.get(url);expect(response.ok()).toBe(true);writeFileSync(join(directory,name),await response.body(),{mode:0o600})
  }
  const entries=(await page.coverage.stopJSCoverage()).filter(e=>new URL(e.url).pathname==='/assets/js/app.js')
  writeFileSync(join(directory,'bolas-competitive-native.json'),JSON.stringify({kind:'actual Phoenix browser journey',entries}),{mode:0o600})
  expect(entries.some(e=>typeof e.source==='string'&&e.source.length>0&&e.functions.length>0)).toBe(true)
  writeFileSync(join(directory,'runtime.json'),JSON.stringify({browser:browser.version(),native,actualShots:2,actualParticipants:2,finalStatus:await root.getAttribute('data-status'),serverClockOnly:true}),{mode:0o600})
  await page.locator('#bolas-exit').click();await expect(page).toHaveURL(new RegExp(`/salas/${receipt.room}$`))
  expect(await page.evaluate(()=>{const app=(window as any).__bolasApps?.at(-1);return !app||(!app.stage&&!app.renderer&&!app.ticker)})).toBe(true)
  expect(errors).toEqual([])
 }finally{await otherContext.close()}
})
