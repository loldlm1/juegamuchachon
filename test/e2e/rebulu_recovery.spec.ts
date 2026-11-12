import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'
import {legalSwap} from '../../assets/js/rebulu/engine'

test.skip(process.env.E2E_REBULU!=='1'||process.env.E2E_REBULU_DOMAIN_CLOCK!=='1'||process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec117_i124','Requires the owned paired-clock recovery harness.')
const fixture=(code:string)=>{
  const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/rebulu_fixture.exs','-e',code],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
  return JSON.parse(output.match(/REBULU_(?:NATIVE|RECOVERY):(\{[^\n]+\})/)![1])
}
test('normal room return restores the actual match then shows its exact settled Rebulú ranking',async({page,browser,baseURL})=>{
  test.setTimeout(120000)
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>{
    const Original=window.WebSocket
    ;(window as any).__recovery={states:[],sockets:[]}
    ;(window as any).__rebuluApps=[]
    ;(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__rebuluApps.push(app)
    window.WebSocket=class extends Original {
      constructor(url:string|URL,protocols?:string|string[]){
        super(url,protocols)
        if(String(url).includes('/game/websocket')){
          ;(window as any).__recovery.sockets.push(this)
          this.addEventListener('message',event=>{
            const msg=JSON.parse(String(event.data))
            const body=msg[3]==='phx_reply'?msg[4]?.response:msg[3]==='state'?msg[4]:undefined
            const state=body?.snapshot?.board?body.snapshot:body
            if(state?.board)(window as any).__recovery.states.push(state)
          })
        }
      }
    }
  })
  const seed=fixture('Juegamuchachon.RebuluBrowserHarness.seed()')
  const otherContext=await browser.newContext({baseURL,locale:'es-VE'}),other=await otherContext.newPage()
  try{
    for(const [i,actor] of [page,other].entries()){
      await passwordLogin(actor,seed.users[i]);await actor.goto(`/salas/${seed.room}`)
      await expect(actor.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
      await actor.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click()
      await expect(actor.locator('#room-ready')).toBeEnabled()
    }
    for(const actor of [page,other])await actor.locator('#room-ready').click()
    await expect(page.locator('#match-started')).toBeVisible()
    const href=await page.locator('#open-game').getAttribute('href');if(!href)throw Error('Missing actual match')
    const match=href.split('/').at(-1)!
    const proof=()=>fixture(`Juegamuchachon.RebuluBrowserHarness.recovery_proof("${match}", "${seed.users[0]}")`)
    const frozen=proof()
    await page.goto(href)
    const root=page.locator('#authoritative-game'),host=page.locator('#rebulu-board'),rows=page.locator('#rebulu-standings-body tr')
    await expect(root).toHaveAttribute('data-status','running');await expect(host.locator('canvas')).toHaveCount(1)
    await expect(rows).toHaveCount(2)
    const opening=await page.evaluate(()=>(window as any).__recovery.states.at(-1))
    let pair:any
    outer:for(let row=0;row<9;row++)for(let column=0;column<7;column++)for(const to of [{row:row+1,column},{row,column:column+1}]){
      if(legalSwap(opening.board,{row,column},to)){pair=[{row,column},to];break outer}
    }
    if(!pair)throw Error('Missing legal source move')
    const box=await host.boundingBox();if(!box)throw Error('Missing native geometry')
    for(const p of pair)await host.click({position:{x:(207+(p.column-3)*44)*box.width/414,y:(242+(p.row-4)*44)*box.height/590}})
    await expect(root).toHaveAttribute('data-sequence','1')
    await expect(page.locator('#rebulu-own-net')).toContainText('+20,00')
    const played=await page.evaluate(()=>(window as any).__recovery.states.at(-1))
    // Real transport interruption; no injected Channel frames or denied state.
    await page.evaluate(()=>(window as any).__recovery.sockets.at(-1).close(1000))
    await expect(page.locator('#rebulu-standings-status')).toContainText('Reconectando')
    await expect(rows).toHaveCount(2)
    await expect(root).toHaveAttribute('data-status','running',{timeout:15000})
    await page.getByRole('link',{name:'Salir a mi sala',exact:true}).click()
    await expect(page.locator('#open-game')).toHaveAttribute('href',href)
    expect(proof()).toEqual(frozen)
    writeFileSync(`/tmp/${process.env.E2E_DATABASE}_rebulu_clock`,'30000',{mode:0o600})
    await page.locator('#open-game').click()
    await expect(root).toHaveAttribute('data-status','running');await expect(root).toHaveAttribute('data-sequence','1')
    await expect(host.locator('canvas')).toHaveCount(1);await expect(rows).toHaveCount(2)
    await expect(rows.filter({hasText:'Tú'})).toHaveCount(1)
    await expect.poll(()=>page.evaluate(()=>(window as any).__recovery.states.at(-1)?.elapsed_ms)).toBeGreaterThanOrEqual(30000)
    const returned=await page.evaluate(()=>(window as any).__recovery.states.at(-1))
    for(const key of ['board','score','sequences','standings'])expect(returned[key]).toEqual(played[key])
    expect(proof()).toEqual(frozen)
    const native=await page.evaluate(()=>{
      const app=(window as any).__rebuluApps.at(-1),gl=app.renderer.gl,debug=gl.getExtension('WEBGL_debug_renderer_info')
      return {renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),browser:navigator.userAgent,canvasCount:document.querySelectorAll('#rebulu-board canvas').length,overflow:document.documentElement.scrollWidth>innerWidth}
    })
    expect(native.overflow).toBe(false)
    await page.screenshot({path:test.info().outputPath('returned.png'),fullPage:true})
    writeFileSync(`/tmp/${process.env.E2E_DATABASE}_rebulu_clock`,'180000',{mode:0o600})
    await page.locator('#view-match-result').click()
    await expect(page.locator('#result-status')).toContainText('liquidada una vez')
    await expect(page.locator('#match-prize')).toHaveText('120 chapitas');await expect(page.locator('#match-net')).toContainText('20 chapitas')
    await page.locator('#result-ranking').click()
    await expect(page.locator('#ranking')).toHaveAttribute('data-game','rebulu')
    await expect(page.locator('#ranking-own')).toContainText('20 chapitas')
    await expect(page.locator('#ranking-counts')).toContainText('1 de 2')
    await page.locator('#ranking-historical').click();await expect(page.locator('#ranking')).toHaveAttribute('data-game','rebulu')
    await page.locator('#ranking-daily').click();await expect(page.locator('#ranking-own')).toContainText('20 chapitas')
    await page.locator('#ranking-refresh').click();await expect(page.locator('#ranking-own')).toContainText('20 chapitas')
    const settled=proof();expect(settled.net_minor).toBe(2000);expect(settled.settlement_operations).toBe(1)
    await page.screenshot({path:test.info().outputPath('settled-ranking.png'),fullPage:true})
    expect(errors).toEqual([])
    writeFileSync(test.info().outputPath('recovery-proof.json'),JSON.stringify({normalRoomReturn:true,actualParticipants:2,sequentialPixiMounts:2,actualNativeActions:1,realSocketCloseRecovered:true,sameBoardPointsPowers:true,continuingElapsedMs:returned.elapsed_ms,frozen,settled,native,controlledHistoricalClock:true}),{mode:0o600})
  }finally{await otherContext.close()}
})
