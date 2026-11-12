import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {validOwnState} from '../../assets/js/bolas/competitive'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'

test.skip(process.env.E2E_BOLAS!=='1'||process.env.E2E_BOLAS_DOMAIN_CLOCK!=='1'||!['juegamuchachon_e2e_spec117_i128','juegamuchachon_e2e_spec148_t08'].includes(process.env.E2E_DATABASE||''),'Requires the owned paired-clock T11 harness.')

test('ordinary Bolas Exit and same-room return accept the actual server board',async({page,browser,baseURL})=>{
 test.setTimeout(90000)
 const directory=process.env.BOLAS_RETURN_DIR
 if(!directory)throw Error('BOLAS_RETURN_DIR must retain private pre-teardown diagnostics')
 mkdirSync(directory,{recursive:true,mode:0o700})
 writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'0',{mode:0o600})
 const fixture=(code:string,marker:string)=>{
  const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/bolas_fixture.exs','-e',code],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
  const match=output.match(new RegExp(`${marker}:(\\{[^\\n]+\\})`));if(!match)throw Error('Missing owned fixture receipt')
  return JSON.parse(match[1])
 }
 const errors:string[]=[],wire:any[]=[],states:any[]=[]
 let phase='setup'
 const save=(name:string,value:any)=>writeFileSync(join(directory,name),JSON.stringify(value,null,2),{mode:0o600})
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{(window as any).__returnApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__returnApps.push(app)})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.setViewportSize({width:390,height:844})
 await page.routeWebSocket('**/game/websocket**',route=>{
  const server=route.connectToServer()
  server.onMessage(message=>{
   const parsed=JSON.parse(String(message)),response=parsed[3]==='phx_reply'?parsed[4]?.response:parsed[3]==='state'?parsed[4]:undefined
   const value=response?.snapshot||response
   if(value?.balls){states.push(structuredClone(value));wire.push({phase,event:parsed[3],valid:validOwnState(value,Object.keys(value.sequences)[0]),elapsed:value.elapsed_ms,runStatus:value.runStatus})}
   else wire.push({phase,event:parsed[3],replyStatus:parsed[4]?.status})
   route.send(message)
  })
 })
 const seed=fixture('Juegamuchachon.BolasBrowserFixture.seed()','BOLAS_NATIVE')
 const otherContext=await browser.newContext({baseURL,locale:'es-VE',reducedMotion:'reduce'}),other=await otherContext.newPage()
 try{
  for(const [index,actor] of [page,other].entries()){
   await passwordLogin(actor,seed.users[index]);await actor.goto(`/salas/${seed.room}`)
   await expect(actor.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
   await actor.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click()
   await expect(actor.locator('#room-ready')).toBeEnabled()
  }
  for(const actor of [page,other])await actor.locator('#room-ready').click()
  await expect(page.locator('#match-started')).toBeVisible()
  const href=await page.locator('#open-game').getAttribute('href');if(!href)throw Error('Missing actual game link')
  const match=href.split('/').at(-1)!,proof=()=>fixture(`Juegamuchachon.BolasBrowserFixture.recovery_proof("${match}", "${seed.users[0]}")`,'BOLAS_RECOVERY')
  const frozen=proof()
  phase='initial';await page.goto(href)
  const root=page.locator('#authoritative-game'),host=page.locator('#bolas-board')
  await expect(root).toHaveAttribute('data-status','running',{timeout:10000})
  await host.focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter')
  await expect(root).toHaveAttribute('data-sequence','1')
  await expect(page.locator('#bolas-fire')).toBeEnabled()
  const played=states.find(s=>s.lastAction!==null);expect(played).toBeTruthy()
  phase='exit';await page.locator('#bolas-exit').click()
  await expect(page.locator('#open-game')).toHaveAttribute('href',href)
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(proof()).toEqual(frozen)
  writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'30000',{mode:0o600})
  phase='return';await page.locator('#open-game').click()
  await expect(root).toHaveAttribute('data-status','running',{timeout:5000})
  await expect(root).toHaveAttribute('data-sequence','1')
  await expect(host.locator('canvas')).toHaveCount(1)
  await expect(page.locator('#rebulu-standings-body tr')).toHaveCount(2)
  expect(states.at(-1).elapsed_ms).toBeGreaterThanOrEqual(30000)
  expect(states.at(-1).score).toBe(played.score);expect(states.at(-1).queue).toEqual(played.queue)
  expect(proof()).toEqual(frozen);expect(errors).toEqual([])
  writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'180000',{mode:0o600})
  await page.locator('#view-match-result').click();await expect(page.locator('#result-status')).toContainText('liquidada una vez')
  const settled=proof();expect(settled.status).toBe('settled');expect(settled.settlement_operations).toBe(1)
  await page.reload();const repeated=proof();for(const key of Object.keys(settled).filter(k=>!['cutoff','database_read_at'].includes(k)))expect(repeated[key]).toEqual(settled[key])
  const response=await page.request.get('/assets/js/app.js');expect(response.ok()).toBe(true)
  writeFileSync(join(directory,'app-served.js'),await response.body(),{mode:0o600})
  save('result.json',{result:'PASS',frozen,returnedElapsedMs:states.at(-1).elapsed_ms,browser:browser.version(),sourceSha256:createHash('sha256').update(readFileSync('assets/js/bolas/competitive.ts')).digest('hex')})
 }finally{
  save('wire-summary.json',wire);save('own-states.json',states);save('page-errors.json',errors)
  const ui=await Promise.race([page.evaluate(()=>{
   const root=document.querySelector<HTMLElement>('#authoritative-game'),app=(window as any).__returnApps?.at(-1),gl=app?.renderer?.gl,debug=gl?.getExtension('WEBGL_debug_renderer_info')
   return {status:root?.dataset.status,sequence:root?.dataset.sequence,user:root?.dataset.userId,statusText:document.querySelector('#bolas-status')?.textContent,canvases:document.querySelectorAll('#bolas-board canvas').length,apps:(window as any).__returnApps?.length,renderer:gl?.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),stageChildren:app?.stage?.children.length}
  }).catch(()=>({unavailable:true})),new Promise(resolve=>setTimeout(()=>resolve({diagnosticTimedOut:true}),3000))])
  save('ui-before-teardown.json',{phase,ui})
  await otherContext.close()
 }
})
