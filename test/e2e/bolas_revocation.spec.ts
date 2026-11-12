import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'

test.skip(process.env.E2E_BOLAS!=='1'||process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec148_t08','Requires the owned revocation harness.')
test('actual logout clears cached standings after transport close and rejected socket reauthentication',async({page,browser,baseURL})=>{
  test.setTimeout(120000)
  const errors:string[]=[],probes:{status:number;empty:boolean;cache:string}[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const Original=window.WebSocket
    ;(window as any).__revocation={sockets:[],closed:[],errors:0}
    window.WebSocket=class extends Original {
      constructor(url:string|URL,protocols?:string|string[]){
        super(url,protocols)
        if(String(url).includes('/game/websocket')){
          const proof=(window as any).__revocation;proof.sockets.push(this)
          this.addEventListener('close',event=>proof.closed.push(event.code))
          this.addEventListener('error',()=>proof.errors++)
        }
      }
    }
  })
  writeFileSync(`/tmp/${process.env.E2E_DATABASE}_bolas_clock`,'0',{mode:0o600})
  const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/bolas_fixture.exs','-e','Juegamuchachon.BolasBrowserFixture.seed()'],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
  const receipt=JSON.parse(output.match(/BOLAS_NATIVE:(\{[^\n]+\})/)![1])
  const otherContext=await browser.newContext({baseURL,locale:'es-VE'}),other=await otherContext.newPage()
  try{
    for(const [i,actor] of [page,other].entries()){
      await passwordLogin(actor,receipt.users[i]);await actor.goto(`/salas/${receipt.room}`)
      await expect(actor.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
      await actor.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click()
      await expect(actor.locator('#room-ready')).toBeEnabled()
    }
    for(const actor of [page,other])await actor.locator('#room-ready').click()
    await expect(page.locator('#match-started')).toBeVisible()
    const href=await page.locator('#open-game').getAttribute('href');if(!href)throw Error('Missing actual match')
    await page.goto(href)
    const root=page.locator('#authoritative-game'),rows=page.locator('#rebulu-standings-body tr')
    await expect(root).toHaveAttribute('data-status','running');await expect(rows).toHaveCount(2)
    await expect(page.locator('#bolas-board canvas')).toHaveCount(1)
    page.on('response',async response=>{
      if(new URL(response.url()).pathname.endsWith('/acceso'))probes.push({status:response.status(),empty:response.status()===204||response.headers()['content-length']==='0',cache:response.headers()['cache-control']})
    })
    // Ordinary close remains recoverable and retains the same complete table.
    await page.evaluate(()=>(window as any).__revocation.sockets.at(-1).close(1000))
    await expect(page.locator('#rebulu-standings-status')).toContainText('Reconectando')
    await expect(rows).toHaveCount(2);await expect(root).toHaveAttribute('data-status','running',{timeout:15000})
    await expect.poll(()=>probes.some(p=>p.status===204)).toBe(true)
    // Hold only the authorization request until a real refused socket handshake
    // occurs. No injected denial or Channel join error supplies the result.
    await page.route('**/acceso?**',async route=>{
      await expect.poll(()=>page.evaluate(()=>(window as any).__revocation.errors),{timeout:15000}).toBeGreaterThan(0)
      await route.continue()
    })
    const csrf=await page.locator('meta[name="csrf-token"]').getAttribute('content');if(!csrf)throw Error('Missing CSRF')
    const logout=await page.context().request.delete('/users/log-out',{headers:{'x-csrf-token':csrf},maxRedirects:0})
    expect(logout.status()).toBe(302)
    await expect(root).toHaveAttribute('data-status','denied',{timeout:20000})
    await expect(rows).toHaveCount(0);await expect(page.locator('#rebulu-own-summary')).toBeHidden()
    await expect.poll(()=>probes.some(p=>p.status===404)).toBe(true)
    const transport=await page.evaluate(()=>({closed:(window as any).__revocation.closed,errors:(window as any).__revocation.errors,sockets:(window as any).__revocation.sockets.length}))
    expect(transport.closed).toContain(1000);expect(transport.errors).toBeGreaterThan(0)
    await expect(page.locator('#bolas-board canvas')).toHaveCount(0)
    await expect(page.locator('#bolas-preview')).toHaveText('Sin confirmar')
    expect(probes.every(p=>p.empty&&p.cache==='private, no-store')).toBe(true)
    expect(probes.length).toBeLessThanOrEqual(4);expect(errors).toEqual([])
    await page.screenshot({path:test.info().outputPath('revoked.png'),fullPage:true})
    writeFileSync(test.info().outputPath('revocation-proof.json'),JSON.stringify({actualLogout:true,actualParticipants:2,pixiScenes:1,temporaryCloseRecovered:true,rejectedSocketHandshake:true,noInjectedDenial:true,clearedRows:true,hiddenOwnSummary:true,transport,probes}),{mode:0o600})
  }finally{await otherContext.close()}
})
