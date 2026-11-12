import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,relative,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {performance} from 'node:perf_hooks'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'
import {runCombinedFixture} from './support/combined_fixture.mjs'
import {createResourceCapture,retainedResourceBodies,runtimeResourceKind} from './support/resource_capture.mjs'
import type {Page,Locator,Response} from '@playwright/test'

test.skip(process.env.E2E_BOLAS!=='1'||process.env.E2E_BOLAS_DOMAIN_CLOCK!=='1'||!['juegamuchachon_e2e_spec117_i128','juegamuchachon_e2e_spec148_t08'].includes(process.env.E2E_DATABASE||''),'Requires the owned paired-clock combined harness.')
// Start conservatively before test-scoped setup, rather than granting each
// synchronous fixture a fresh whole-case budget after earlier work has elapsed.
let fixtureDeadline=0
test.beforeAll(()=>{fixtureDeadline=performance.now()+180000})
const sha=(bytes:Buffer|string)=>createHash('sha256').update(bytes).digest('hex')

test('both actual Pixi practices isolate restart/exit, then Bolas returns to its saved result and independent ranking',async({page,browser,baseURL})=>{
 test.setTimeout(180000)
 const directory=process.env.COMBINED_COVERAGE_DIR
 if(!directory)throw Error('COMBINED_COVERAGE_DIR must retain exact served runtime evidence')
 mkdirSync(directory,{recursive:true,mode:0o700})
 page.setDefaultTimeout(5000);page.setDefaultNavigationTimeout(10000)
 const errors:string[]=[],states:any[]=[],artifacts:any[]=[],practiceTraffic:string[]=[],lifecycle:any[]=[],phases:any[]=[],documents:any[]=[]
 let practicing=false,phase='setup',connection=0,documentId=0
 const mark=(value:string)=>{phase=value;phases.push({phase,at:Date.now()});writeFileSync(join(directory,'phases.json'),JSON.stringify(phases),{mode:0o600})}
 const fixture=(name:string,code:string,marker='BOLAS_RECOVERY')=>{
  const phase=`fixture:${name}`;mark(phase)
  // Leave room for the existing 3s diagnostic and 3s secondary-context close.
  const output=runCombinedFixture('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/bolas_fixture.exs','-e',code],{phase,deadline:fixtureDeadline-7000})
  const match=output.match(new RegExp(`${marker}:(\\{[^\\n]+\\})`));if(!match)throw Error(`Missing private fixture receipt: ${phase}`)
  return JSON.parse(match[1])
 }
 const bounded=async<T>(name:string,promise:Promise<T>,ms=10000)=>{
  mark(name);let timer:ReturnType<typeof setTimeout>|undefined
  try{return await Promise.race([promise,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error(`Bounded operation timed out: ${name}`)),ms)})])}
  finally{clearTimeout(timer)}
 }
 const activate=async(actor:Page,control:Locator,name:string)=>{
  mark(`${name}:ready`);await expect(control).toBeVisible();await expect(control).toBeEnabled()
  await bounded(`${name}:focus`,control.focus(),5000);await expect(control).toBeFocused()
  await bounded(`${name}:enter`,actor.keyboard.press('Enter'),5000);mark(`${name}:activated`)
 }
 const safeURL=(value:string)=>{
  const url=new URL(value)
  return {url:`${url.origin}${url.pathname.replace(/^\/users\/.*/, '/users/[private]')}`,querySha256:url.search?sha(url.search):null}
 }
 page.on('framenavigated',frame=>{if(frame===page.mainFrame())documents.push({id:++documentId,...safeURL(frame.url()),phase})})
 const resourceCapture=createResourceCapture(()=>documents.at(-1)||null)
 page.on('request',resourceCapture.onRequest)
 const captureResponse=(response:Response)=>{
  const request=response.request(),url=new URL(response.url()),type=request.resourceType()
  const kind=runtimeResourceKind(url.pathname,type)
  if(url.origin!==new URL(baseURL!).origin||!kind||response.frame()!==page.mainFrame())return
  const headers=response.headers(),mime=(headers['content-type']||'').split(';')[0]
  const identity={...safeURL(response.url()),kind,status:response.status(),mime,cacheIdentity:{etag:headers.etag||null,lastModified:headers['last-modified']||null},fromServiceWorker:response.fromServiceWorker()}
  resourceCapture.onResponse(request,{...identity,cacheValidatorMissing:!identity.cacheIdentity.etag&&!identity.cacheIdentity.lastModified},()=>response.body())
 }
 page.on('response',captureResponse)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(practicing&&/^\/game(?:\/|$)|^\/partidas(?:\/|$)|^\/salas\/.*\/(entrar|salir)/.test(new URL(r.url()).pathname))practiceTraffic.push(new URL(r.url()).pathname)})
 await page.addInitScript(()=>{(window as any).__combinedApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__combinedApps.push(app)})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.setViewportSize({width:390,height:844})
 await page.routeWebSocket('**/game/websocket**',route=>{
  const identity=++connection
  const server=route.connectToServer()
  server.onMessage(message=>{
   const parsed=JSON.parse(String(message)),response=parsed[3]==='phx_reply'?parsed[4]?.response:parsed[3]==='state'?parsed[4]:undefined
   const value=response?.snapshot||response
   if(value?.balls)states.push({...structuredClone(value),connection:identity})
   route.send(message)
  })
 })
 const seed=fixture('seed','Juegamuchachon.BolasBrowserFixture.seed()','BOLAS_NATIVE')
 const account=(name:string)=>fixture(`account:${name}`,`IO.puts("BOLAS_ACCOUNT:" <> Jason.encode!(Juegamuchachon.BolasBrowserFixture.account_proof("${seed.users[0]}")))`,'BOLAS_ACCOUNT')
 const rankingCounts=(period:string,game:string)=>fixture(`ranking-counts:${period}:${game}`,`user=Juegamuchachon.Repo.get_by!(Juegamuchachon.Accounts.User, username: "${seed.users[0]}"); {:ok, reading}=Juegamuchachon.Rankings.read(:${period}, Juegamuchachon.Accounts.Scope.for_user(user), nil, "${game}"); IO.puts("BOLAS_COUNTS:" <> Jason.encode!(Map.take(reading, [:positive_count, :eligible_count])))`,'BOLAS_COUNTS')
 const flushResources=async()=>{
  page.off('response',captureResponse);page.off('request',resourceCapture.onRequest)
  try{await bounded('served:response-bodies',Promise.all(resourceCapture.entries.map(entry=>entry.pending)))}
  catch{artifacts.push({error:'response bodies incomplete at final artifact deadline'})}
  const {observations,bodies}=retainedResourceBodies(resourceCapture.entries)
  for(const {bytes,...receipt} of bodies){
   receipt.byteLength=bytes.byteLength;receipt.bodyFile=`resource-${receipt.sha256}.${receipt.kind}`
   writeFileSync(join(directory,receipt.bodyFile),bytes,{mode:0o600})
   const inline=bytes.toString().match(/sourceMappingURL=data:application\/json(?:;charset=[^;]+)?;base64,([^\s]+)/)
   if(inline){
    const mapBytes=Buffer.from(inline[1],'base64');receipt.mapSha256=sha(mapBytes)
    writeFileSync(join(directory,`resource-${receipt.sha256}.map`),mapBytes,{mode:0o600})
    try{
     const map=JSON.parse(mapBytes.toString())
     receipt.ownedSources=map.sources.flatMap((source:string,i:number)=>{
      const path=relative(process.cwd(),resolve(`priv/static/assets/${receipt.kind}`,map.sourceRoot||'',source))
      if(!/^assets\/(js|css)\//.test(path))return []
      const embedded=map.sourcesContent?.[i],current=existsSync(path)?sha(readFileSync(path)):null
      return [{path,currentSha256:current,embeddedSha256:typeof embedded==='string'?sha(embedded):null,matches:typeof embedded==='string'&&sha(embedded)===current}]
     })
    }catch{receipt.error='source map could not be parsed'}
   }
   artifacts.push(receipt)
  }
  writeFileSync(join(directory,'served-resources.json'),JSON.stringify({kind:'actual primary-page JS/CSS/game-resource/brand/font served-byte binding; no V8 execution or coverage claim',documents,observations,artifacts},null,2),{mode:0o600})
  // Every retained selected response binds to the actual installed bytes.
  for(const observation of observations.filter(entry=>entry.sha256)){
   const path=`priv/static${new URL(observation.url).pathname}`
   expect(existsSync(path),`installed resource ${path}`).toBe(true)
   expect(observation.sha256).toBe(sha(readFileSync(path)))
  }
  expect(observations.some(entry=>new URL(entry.url).pathname==='/assets/css/player.css'&&entry.sha256)).toBe(true)
  expect(observations.some(entry=>new URL(entry.url).pathname==='/brand/wordmark.svg'&&entry.sha256)).toBe(true)
  expect(observations.some(entry=>new URL(entry.url).pathname==='/fonts/montserrat.woff2'&&entry.sha256)).toBe(true)
  for(const game of ['rebulu','que-bolas']){
   expect(observations.some(entry=>entry.url.includes(`/games/${game}/0.2.0/runtime/`)&&entry.kind==='js'&&entry.sha256)).toBe(true)
   expect(observations.some(entry=>entry.url.includes(`/games/${game}/0.2.0/assets/`)&&entry.kind==='asset'&&entry.sha256)).toBe(true)
  }
  expect(artifacts.every(entry=>!entry.error)).toBe(true)
  for(const kind of ['js','css'])expect(artifacts.some(entry=>entry.kind===kind&&entry.sha256)).toBe(true)
  const bindings=artifacts.flatMap(entry=>entry.ownedSources||[])
  expect(bindings.some(entry=>entry.path==='assets/js/app.js')).toBe(true)
  expect(bindings.every(entry=>entry.matches)).toBe(true)
 }
 const exit=async(id:string)=>{
  // Use the accepted navigation seam. Object teardown itself is verified by
  // source-bound scene/client tests; navigation can discard its JS context.
  await activate(page,page.locator(id),`exit:${id}`)
  await expect(page.locator('canvas')).toHaveCount(0)
  const absentOrDisposed=await bounded(`exit-observation:${id}`,page.evaluate(()=>{
   const app=(window as any).__combinedApps?.at(-1)
   return !app||(!app.stage&&!app.renderer&&!app.ticker)
  }),3000)
  expect(absentOrDisposed).toBe(true)
  lifecycle.push({id,destinationCanvases:0,previousAppAbsentOrDisposed:true})
 }
 await passwordLogin(page,seed.users[0],undefined,submit=>activate(page,submit,'primary:login-submit'));const before=seed.financial_baseline
 expect(before).toBeTruthy()
 for(const [key,prefix] of [['rebulu','rebulu'],['que-bolas','bolas']]){
  practicing=true
  await page.goto(`/practica/${key}`)
  const root=page.locator(`#${prefix}-practice > .${prefix}-practice`),host=page.locator(`#${prefix}-board`)
  await expect(page.locator('.site-header')).toBeVisible();await expect(page.locator('link[href="/assets/css/player.css"]')).toHaveCount(1);await expect(page.locator('link[href="/assets/css/app.css"]')).toHaveCount(0)
  await expect(page.locator(`#${prefix}-start`)).toBeEnabled();await expect(host.locator('canvas')).toHaveCount(1)
  await activate(page,page.locator(`#${prefix}-start`),`practice:${prefix}:start`)
  await expect(root).toHaveAttribute('data-status','playing');mark(`practice:${prefix}:playing`)
  await expect(host).toBeFocused();await bounded(`practice:${prefix}:aim`,page.keyboard.press('ArrowRight'),5000)
  if(prefix==='bolas'){await activate(page,page.locator('#bolas-fire'),'practice:bolas:fire');await expect(root).toHaveAttribute('data-busy','false')}
  else await expect(page.locator('#rebulu-cell')).toContainText('columna')
  await activate(page,page.locator(`#${prefix}-restart`),`practice:${prefix}:restart`);await expect(root).toHaveAttribute('data-status','playing');await expect(page.locator(`#${prefix}-score`)).toHaveText('0');await expect(host).toBeFocused()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await expect(page.locator(`#${prefix}-status`)).not.toBeEmpty()
  const viewports=[{width:320,height:700},{width:1280,height:900}]
  for(const viewport of viewports){
   await page.setViewportSize(viewport);await host.scrollIntoViewIfNeeded()
   const canvas=await host.locator('canvas').boundingBox();if(!canvas)throw Error('Missing actual source field')
   expect(canvas.width).toBeLessThanOrEqual(viewport.width);expect(canvas.height).toBeLessThanOrEqual(viewport.height)
   expect(Math.abs(canvas.width/canvas.height-(prefix==='rebulu'?414/590:428/955))).toBeLessThan(.01)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
   await page.locator(`#${prefix}-restart`).focus();await expect(page.locator(`#${prefix}-restart`)).toBeFocused()
   const controls=await root.locator('button,summary').evaluateAll(items=>items.filter(item=>item.getClientRects().length).map(item=>item.getBoundingClientRect().height))
   expect(controls.every(height=>height>=44)).toBe(true)
   await page.screenshot({path:join(directory,`${prefix}-source-shell-${viewport.width}.png`),fullPage:true})
  }
  await page.setViewportSize({width:390,height:844})
  await exit(`#${prefix}-exit`);await expect(page).toHaveURL(/\/$/);await expect(page.locator('canvas')).toHaveCount(0)
  practicing=false
 }
 expect(practiceTraffic).toEqual([]);expect(account('after-practice')).toEqual(before)
 const otherContext=await browser.newContext({baseURL,locale:'es-VE',reducedMotion:'reduce'}),other=await otherContext.newPage()
 other.setDefaultTimeout(5000);other.setDefaultNavigationTimeout(10000)
 try{
  for(const [index,actor] of [page,other].entries()){
   if(index){mark('secondary:login');await passwordLogin(actor,seed.users[index],undefined,submit=>activate(actor,submit,'secondary:login-submit'))}
   mark(`${index?'secondary':'primary'}:room`)
   await actor.goto(`/salas/${seed.room}`);await expect(actor.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
   mark(`${index?'secondary':'primary'}:reserve`)
   await activate(actor,actor.getByRole('button',{name:'Reservar entrada y plaza',exact:true}),`${index?'secondary':'primary'}:reserve`);await expect(actor).toHaveURL(new URL(`/salas/${seed.room}`,baseURL).href);await expect(actor.locator('#room-ready')).toBeEnabled()
  }
  for(const [index,actor] of [page,other].entries()){
   await activate(actor,actor.locator('#room-ready'),`${index?'secondary':'primary'}:ready`)
   if(!index)await expect(actor.locator('#room-ready-status')).toHaveText('Listo')
  }
  await expect(page.locator('#match-started')).toBeVisible()
  const href=await page.locator('#open-game').getAttribute('href');if(!href)throw Error('Missing actual match link')
  const match=href.split('/').at(-1)!,proof=(name:string)=>fixture(`proof:${name}`,`Juegamuchachon.BolasBrowserFixture.recovery_proof("${match}", "${seed.users[0]}")`)
  const frozen=proof('frozen');expect(frozen.entries).toBe(2);expect(frozen.runtime_started_at).toBeTruthy()
  await activate(page,page.locator('#open-game'),'primary:open-game');await expect(page).toHaveURL(new URL(href,baseURL).href)
  const root=page.locator('#authoritative-game'),host=page.locator('#bolas-board')
  await expect(root).toHaveAttribute('data-status','running');await expect(host.locator('canvas')).toHaveCount(1)
  await expect(page.locator('#rebulu-standings-body tr')).toHaveCount(2);await expect(page.locator('#bolas-fire')).toBeEnabled()
  await bounded('competition:board-focus',host.focus(),5000);await expect(host).toBeFocused();await bounded('competition:aim',page.keyboard.press('ArrowRight'),5000);await activate(page,page.locator('#bolas-fire'),'competition:fire')
  await expect(root).toHaveAttribute('data-sequence','1');await expect.poll(()=>states.some(s=>s.lastAction!==null)).toBe(true)
  await expect(page.locator('#bolas-fire')).toBeEnabled()
  const played=states.find(s=>s.lastAction!==null);expect(played.lastAction.path.length).toBeGreaterThan(1)
  expect(await page.locator('#bolas-restart').count()).toBe(0)
  await exit('#bolas-exit');await expect(page.locator('#open-game')).toHaveAttribute('href',href)
  writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'30000',{mode:0o600})
  const beforeReturn=states.length,priorConnection=connection
  mark('return:before-open');await activate(page,page.locator('#open-game'),'return:open-game');await expect(page).toHaveURL(new URL(href,baseURL).href);mark('return:after-open')
  await expect(root).toHaveAttribute('data-status','running',{timeout:15000});await expect(root).toHaveAttribute('data-sequence','1')
  await expect(host.locator('canvas')).toHaveCount(1);await expect(page.locator('#rebulu-standings-body tr')).toHaveCount(2)
  await expect.poll(()=>states.slice(beforeReturn).some(s=>s.connection>priorConnection&&s.elapsed_ms>=30000)).toBe(true)
  const returned=states.slice(beforeReturn).find(s=>s.connection>priorConnection&&s.elapsed_ms>=30000);expect(returned.score).toBe(played.score);expect(returned.queue).toEqual(played.queue)
  await expect(page.locator('#bolas-score')).toHaveText(String(returned.score))
  const native=await bounded('return:board-projection',page.evaluate(()=>{
   const app=(window as any).__combinedApps.at(-1),root=document.querySelector<HTMLElement>('#authoritative-game')!,canvas=document.querySelector('#bolas-board canvas')!.getBoundingClientRect(),gl=app.renderer.gl,debug=gl?.getExtension('WEBGL_debug_renderer_info')
   return {rendererType:app.renderer.type,renderer:gl?.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),browser:navigator.userAgent,elapsed:Number(root.dataset.elapsed),revision:Number(root.dataset.revision),freezeText:document.querySelector('#bolas-freeze')?.textContent,field:app.stage.getChildByLabel('bolas-field',true).children.length,canvas:{width:canvas.width,height:canvas.height},overflow:document.documentElement.scrollWidth>innerWidth,canvasCount:document.querySelectorAll('#bolas-board canvas').length,buttons:Array.from(document.querySelectorAll('.bolas-aim-controls button')).map(e=>e.getBoundingClientRect().height),font:getComputedStyle(document.querySelector('.site-header')!).fontFamily}
  }),5000)
  const drawn=states.slice(beforeReturn).find(s=>s.connection>priorConnection&&s.elapsed_ms===native.elapsed&&s.revision===native.revision)
  expect(drawn).toBeTruthy();expect(native.field).toBeGreaterThan(0)
  expect(native.freezeText).toBe(drawn.freezeMs>0?`❄ Descenso congelado · ${Math.ceil(drawn.freezeMs/1000)} s. El reloj continúa.`:'')
  expect(Math.abs(native.canvas.width/native.canvas.height-428/955)).toBeLessThan(.01)
  expect(native.canvas.height).toBeLessThanOrEqual(844);expect(native.font).toContain('Montserrat')
  expect(native.overflow).toBe(false);expect(native.buttons.every(h=>h>=44)).toBe(true)
  await page.screenshot({path:join(directory,'competition-source-shell.png'),fullPage:true})
  writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'180000',{mode:0o600})
  mark('result:before-open');await activate(page,page.locator('#view-match-result'),'result:open');await expect(page).toHaveURL(new URL(`${href}/resultado`,baseURL).href);mark('result:after-open');await expect(page.locator('#result-status')).toContainText('liquidada una vez',{timeout:15000})
  const expectedNet=played.score>0?2000:-1500,expectedPrize=expectedNet+10000
  await expect(page.locator('#match-prize')).toContainText(expectedPrize===12000?'120 chapitas':'85 chapitas')
  await activate(page,page.locator('#result-ranking'),'ranking:open');await expect(page.locator('#ranking')).toHaveAttribute('data-game','que-bolas')
  await expect(page.locator('#ranking-own')).toBeVisible();const counts=rankingCounts('daily','que-bolas');await expect(page.locator('#ranking-counts')).toContainText(`${counts.positive_count} de ${counts.eligible_count}`);await expect(page.locator('#ranking-own')).toContainText(seed.users[0])
  await activate(page,page.locator('#ranking-historical'),'ranking:historical');await expect(page.locator('#ranking')).toHaveAttribute('data-period','historical')
  await activate(page,page.locator('#ranking-daily'),'ranking:daily');await expect(page.locator('#ranking')).toHaveAttribute('data-period','daily')
  await activate(page,page.locator('#ranking-refresh'),'ranking:refresh');await expect(page.locator('#ranking-refresh')).toBeEnabled();await expect(page.locator('#ranking-own')).toBeVisible()
  await activate(page,page.locator('#ranking-game-rebulu'),'ranking:rebulu');await expect(page.locator('#ranking')).toHaveAttribute('data-game','rebulu');await expect(page.locator('#ranking')).toHaveAttribute('data-period','daily');const rebuluCounts=rankingCounts('daily','rebulu');await expect(page.locator('#ranking-counts')).toContainText(`${rebuluCounts.positive_count} de ${rebuluCounts.eligible_count}`);await expect(page.locator('#ranking-own-empty')).toBeVisible()
  mark('settlement:final-proof')
  const settled=proof('settled');expect(settled.net_minor).toBe(expectedNet);expect(settled.prize_minor).toBe(expectedPrize);expect(settled.settlement_operations).toBe(1);expect(settled.status).toBe('settled');expect(settled.frozen_sha256).toBe(frozen.frozen_sha256);expect(settled.entries).toBe(2);expect(settled.runtime_started_at).toBe(frozen.runtime_started_at)
  expect(errors).toEqual([])
  await flushResources()
  const sourceFiles=['assets/js/app.js','assets/js/bolas/competitive.ts','assets/js/bolas/runtime.ts','assets/js/bolas/practice.ts','assets/js/rebulu/runtime.ts','assets/js/rebulu/practice.ts','assets/css/bolas.css','assets/css/player.css','assets/css/rebulu.css','vendor/juegamuchachon_design/PROVENANCE.json','vendor/juegamuchachon_games/ADOPTION.json','lib/juegamuchachon/rankings.ex','lib/juegamuchachon_web/live/ranking_live.ex','test/e2e/support/bolas_harness.ex','test/e2e/support/combined_fixture.mjs','test/e2e/support/resource_capture.mjs','test/e2e/support/player.ts','test/e2e/combined_games.spec.ts']
  writeFileSync(join(directory,'runtime.json'),JSON.stringify({browser:browser.version(),native,practiceGames:2,practiceTraffic:0,practiceAccountUnchanged:true,lifecycle,actualShots:1,actualParticipants:2,returnedElapsedMs:returned.elapsed_ms,returnedScore:returned.score,frozen,settled,artifacts,sourceHashes:Object.fromEntries(sourceFiles.map(path=>[path,sha(readFileSync(path))])),ordinaryBrowserTime:true,pairedControlledServerClock:true},null,2),{mode:0o600})
 }finally{
  const latest=states.at(-1)
  writeFileSync(join(directory,'own-states.json'),JSON.stringify(states),{mode:0o600})
  const ui=await Promise.race([page.evaluate(()=>document.querySelector<HTMLElement>('#authoritative-game')?.dataset.status||null).catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve('diagnostic-timeout'),3000))])
  writeFileSync(join(directory,'state-diagnostic.json'),JSON.stringify({phase,receivedStates:states.length,connections:connection,uiStatus:ui,latestStatus:latest?.status,latestRunStatus:latest?.runStatus,latestElapsedMs:latest?.elapsed_ms,ballCount:latest?.balls?.length,queueCount:latest?.queue?.length,pageErrorCount:errors.length}),{mode:0o600})
  const closed=await Promise.race([otherContext.close().then(()=>true,()=>false),new Promise(resolve=>setTimeout(()=>resolve(false),3000))])
  writeFileSync(join(directory,'secondary-context-cleanup.json'),JSON.stringify({closed}),{mode:0o600})
 }
})
