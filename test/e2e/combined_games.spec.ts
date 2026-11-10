import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'

test.skip(process.env.E2E_BOLAS!=='1'||process.env.E2E_BOLAS_DOMAIN_CLOCK!=='1'||process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec117_i128','Requires the owned paired-clock T11 combined harness.')
const fixture=(code:string,marker='BOLAS_RECOVERY')=>{
 const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/bolas_fixture.exs','-e',code],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
 const match=output.match(new RegExp(`${marker}:(\\{[^\\n]+\\})`));if(!match)throw Error('Missing private fixture receipt')
 return JSON.parse(match[1])
}
const sha=(bytes:Buffer|string)=>createHash('sha256').update(bytes).digest('hex')

test('both actual Pixi practices isolate restart/exit, then Bolas returns to its saved result and independent ranking',async({page,browser,baseURL})=>{
 test.setTimeout(180000)
 const directory=process.env.COMBINED_COVERAGE_DIR
 if(!directory)throw Error('COMBINED_COVERAGE_DIR must retain exact served runtime evidence')
 mkdirSync(directory,{recursive:true,mode:0o700})
 const errors:string[]=[],states:any[]=[],artifacts:any[]=[],practiceTraffic:string[]=[],lifecycle:any[]=[]
 let practicing=false
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(practicing&&/\/game(?:\?|\/)|\/salas\/.*\/(entrar|salir)/.test(r.url()))practiceTraffic.push(new URL(r.url()).pathname)})
 await page.addInitScript(()=>{(window as any).__combinedApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__combinedApps.push(app)})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.setViewportSize({width:390,height:844})
 await page.routeWebSocket('**/game/websocket**',route=>{
  const server=route.connectToServer()
  server.onMessage(message=>{
   const parsed=JSON.parse(String(message)),response=parsed[3]==='phx_reply'?parsed[4]?.response:parsed[3]==='state'?parsed[4]:undefined
   const value=response?.snapshot||response
   if(value?.balls)states.push(structuredClone(value))
   route.send(message)
  })
 })
 const seed=fixture('Juegamuchachon.BolasBrowserFixture.seed()','BOLAS_NATIVE')
 const account=()=>fixture(`IO.puts("BOLAS_ACCOUNT:" <> Jason.encode!(Juegamuchachon.BolasBrowserFixture.account_proof("${seed.users[0]}")))`,'BOLAS_ACCOUNT')
 const archive=async(name:string)=>{
  // Stop the collector before Exit destroys/navigates away from this actual scene.
  const entries=(await page.coverage.stopJSCoverage()).filter(e=>new URL(e.url).pathname==='/assets/js/app.js')
  expect(entries.some(e=>e.source&&e.functions.length)).toBe(true)
  writeFileSync(join(directory,`${name}-v8.json`),JSON.stringify({kind:'actual Phoenix browser journey',entries}),{mode:0o600})
  for(const [i,entry] of entries.entries()){
   if(!entry.source||!entry.functions.length){artifacts.push({name,index:i,unmeasured:'empty source/range entry retained raw and excluded; never default100'});continue}
   writeFileSync(join(directory,`${name}-${i}.js`),entry.source!,{mode:0o600})
   const inline=entry.source!.match(/sourceMappingURL=data:application\/json(?:;charset=[^;]+)?;base64,([^\s]+)/)
   if(inline){const map=Buffer.from(inline[1],'base64');writeFileSync(join(directory,`${name}-${i}.map`),map,{mode:0o600});artifacts.push({name,index:i,bundleSha256:sha(entry.source!),mapSha256:sha(map)})}
   else throw Error('The actual watcher bundle has no retained source map')
  }
  for(const [url,kind] of [['/assets/js/app.js','js'],['/assets/css/app.css','css']]){
   const response=await page.request.get(url);expect(response.ok()).toBe(true)
   const bytes=await response.body();writeFileSync(join(directory,`${name}-served.${kind}`),bytes,{mode:0o600});artifacts.push({name,kind,sha256:sha(bytes)})
  }
 }
 const exit=async(id:string)=>{
  // Use the accepted navigation seam. Object teardown itself is verified by
  // source-bound scene/client tests; navigation can discard its JS context.
  await page.locator(id).click()
  await expect(page.locator('canvas')).toHaveCount(0)
  const absentOrDisposed=await page.evaluate(()=>{
   const app=(window as any).__combinedApps?.at(-1)
   return !app||(!app.stage&&!app.renderer&&!app.ticker)
  })
  expect(absentOrDisposed).toBe(true)
  lifecycle.push({id,destinationCanvases:0,previousAppAbsentOrDisposed:true})
 }
 await passwordLogin(page,seed.users[0]);const before=account()
 for(const [key,prefix] of [['rebulu','rebulu'],['que-bolas','bolas']]){
  practicing=true
  await page.coverage.startJSCoverage({resetOnNavigation:false})
  await page.goto(`/practica/${key}`)
  const root=page.locator(`#${prefix}-practice`),host=page.locator(`#${prefix}-board`)
  await expect(page.locator(`#${prefix}-start`)).toBeEnabled();await expect(host.locator('canvas')).toHaveCount(1)
  await page.locator(`#${prefix}-start`).click();await expect(root).toHaveAttribute('data-status','playing')
  await expect(host).toBeFocused();await page.keyboard.press('ArrowRight')
  if(prefix==='bolas'){await page.keyboard.press('Enter');await expect(root).toHaveAttribute('data-busy','false')}
  else await expect(page.locator('#rebulu-cell')).toContainText('columna')
  await page.locator(`#${prefix}-restart`).click();await expect(root).toHaveAttribute('data-status','playing');await expect(page.locator(`#${prefix}-score`)).toHaveText('0')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await expect(page.locator(`#${prefix}-status`)).not.toBeEmpty()
  await page.screenshot({path:join(directory,`${prefix}-practice.png`),fullPage:true})
  await archive(`${prefix}-practice`)
  await exit(`#${prefix}-exit`);await expect(page).toHaveURL(/\/$/);await expect(page.locator('canvas')).toHaveCount(0)
  practicing=false
 }
 expect(practiceTraffic).toEqual([]);expect(account()).toEqual(before)
 const otherContext=await browser.newContext({baseURL,locale:'es-VE',reducedMotion:'reduce'}),other=await otherContext.newPage()
 try{
  for(const [index,actor] of [page,other].entries()){
   if(index)await passwordLogin(actor,seed.users[index])
   await actor.goto(`/salas/${seed.room}`);await expect(actor.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
   await actor.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();await expect(actor.locator('#room-ready')).toBeEnabled()
  }
  for(const actor of [page,other])await actor.locator('#room-ready').click()
  await expect(page.locator('#match-started')).toBeVisible()
  const href=await page.locator('#open-game').getAttribute('href');if(!href)throw Error('Missing actual match link')
  const match=href.split('/').at(-1)!,proof=()=>fixture(`Juegamuchachon.BolasBrowserFixture.recovery_proof("${match}", "${seed.users[0]}")`)
  const frozen=proof();expect(frozen.entries).toBe(2)
  await page.coverage.startJSCoverage({resetOnNavigation:false});await page.goto(href)
  const root=page.locator('#authoritative-game'),host=page.locator('#bolas-board')
  await expect(root).toHaveAttribute('data-status','running');await expect(host.locator('canvas')).toHaveCount(1)
  await expect(page.locator('#rebulu-standings-body tr')).toHaveCount(2);await expect(page.locator('#bolas-fire')).toBeEnabled()
  await host.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
  await expect(root).toHaveAttribute('data-sequence','1');await expect.poll(()=>states.some(s=>s.lastAction!==null)).toBe(true)
  await expect(page.locator('#bolas-fire')).toBeEnabled()
  const played=states.find(s=>s.lastAction!==null);expect(played.lastAction.path.length).toBeGreaterThan(1)
  expect(await page.locator('#bolas-restart').count()).toBe(0)
  await page.screenshot({path:join(directory,'bolas-live.png'),fullPage:true})
  await archive('bolas-playing');await exit('#bolas-exit');await expect(page.locator('#open-game')).toHaveAttribute('href',href)
  expect(proof()).toEqual(frozen)
  writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'30000',{mode:0o600})
  await page.coverage.startJSCoverage({resetOnNavigation:false});await page.locator('#open-game').click()
  await expect(root).toHaveAttribute('data-status','running',{timeout:15000});await expect(root).toHaveAttribute('data-sequence','1')
  await expect(host.locator('canvas')).toHaveCount(1);await expect(page.locator('#rebulu-standings-body tr')).toHaveCount(2)
  await expect.poll(()=>states.at(-1)?.elapsed_ms).toBeGreaterThanOrEqual(30000)
  const returned=states.at(-1);expect(returned.score).toBe(played.score);expect(returned.queue).toEqual(played.queue)
  await expect(page.locator('#bolas-score')).toHaveText(String(returned.score));expect(proof()).toEqual(frozen)
  const native=await page.evaluate(()=>{
   const app=(window as any).__combinedApps.at(-1),gl=app.renderer.gl,debug=gl.getExtension('WEBGL_debug_renderer_info')
   return {rendererType:app.renderer.type,renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),browser:navigator.userAgent,overflow:document.documentElement.scrollWidth>innerWidth,canvasCount:document.querySelectorAll('#bolas-board canvas').length,buttons:Array.from(document.querySelectorAll('.bolas-aim-controls button')).map(e=>e.getBoundingClientRect().height)}
  })
  expect(native.overflow).toBe(false);expect(native.buttons.every(h=>h>=44)).toBe(true)
  await page.screenshot({path:join(directory,'bolas-returned.png'),fullPage:true});await archive('bolas-returned')
  writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'180000',{mode:0o600})
  await page.locator('#view-match-result').click();await expect(page.locator('#result-status')).toContainText('liquidada una vez',{timeout:15000})
  const expectedNet=played.score>0?2000:-1500,expectedPrize=expectedNet+10000
  await expect(page.locator('#match-prize')).toContainText(expectedPrize===12000?'120 chapitas':'85 chapitas')
  await page.locator('#result-ranking').click();await expect(page.locator('#ranking')).toHaveAttribute('data-game','que-bolas')
  await expect(page.locator('#ranking-own')).toBeVisible();await expect(page.locator('#ranking-counts')).toContainText(expectedNet>0?'1 de 2':'0 de 2')
  await page.locator('#ranking-historical').click();await page.locator('#ranking-daily').click();await page.locator('#ranking-refresh').click();await expect(page.locator('#ranking-own')).toBeVisible()
  await page.locator('#ranking-game-rebulu').click();await expect(page.locator('#ranking-counts')).toContainText('0 de 0');await expect(page.locator('#ranking-own-empty')).toBeVisible()
  const settled=proof();expect(settled.net_minor).toBe(expectedNet);expect(settled.prize_minor).toBe(expectedPrize);expect(settled.settlement_operations).toBe(1);expect(settled.frozen_sha256).toBe(frozen.frozen_sha256)
  expect(errors).toEqual([])
  const sourceFiles=['assets/js/app.js','assets/js/bolas/competitive.ts','assets/js/bolas/scene.ts','assets/js/bolas/practice.ts','assets/js/rebulu/scene.ts','assets/js/rebulu/practice.ts','assets/css/bolas.css','lib/juegamuchachon/rankings.ex','lib/juegamuchachon_web/live/ranking_live.ex','test/e2e/support/bolas_harness.ex','test/e2e/combined_games.spec.ts']
  writeFileSync(join(directory,'runtime.json'),JSON.stringify({browser:browser.version(),native,practiceGames:2,practiceTraffic:0,practiceAccountUnchanged:true,lifecycle,actualShots:1,actualParticipants:2,returnedElapsedMs:returned.elapsed_ms,returnedScore:returned.score,frozen,settled,artifacts,sourceHashes:Object.fromEntries(sourceFiles.map(path=>[path,sha(readFileSync(path))])),ordinaryBrowserTime:true,pairedControlledServerClock:true},null,2),{mode:0o600})
 }finally{
  const latest=states.at(-1)
  const ui=await page.evaluate(()=>document.querySelector<HTMLElement>('#authoritative-game')?.dataset.status||null).catch(()=>null)
  writeFileSync(join(directory,'state-diagnostic.json'),JSON.stringify({receivedStates:states.length,uiStatus:ui,latestStatus:latest?.status,latestRunStatus:latest?.runStatus,latestElapsedMs:latest?.elapsed_ms,ballCount:latest?.balls?.length,queueCount:latest?.queue?.length,pageErrorCount:errors.length}),{mode:0o600})
  await otherContext.close()
 }
})
