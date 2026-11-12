import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {test,expect,type WebSocketRoute} from './support/private'
import {passwordLogin} from './support/player'
import {startSourceCoverage,saveSourceCoverage} from './support/source-coverage'
import {legalSwap} from '../../assets/js/rebulu/engine'

test.skip(process.env.E2E_REBULU!=='1'||process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec117_i123','Requires the owned T06 Rebulú harness.')
test('six actual participants: score movement, quiet standings, controlled display states and exact finite result',async({page,browser,baseURL})=>{
  test.setTimeout(180000)
  await startSourceCoverage(page)
  const errors:string[]=[],states:any[]=[],captures:any[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{(window as any).__rebuluApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__rebuluApps.push(app)})
  await page.emulateMedia({reducedMotion:'reduce'})
  const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/rebulu_fixture.exs','-e','Juegamuchachon.RebuluBrowserHarness.seed()'],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
  const receipt=JSON.parse(output.match(/REBULU_NATIVE:(\{[^\n]+\})/)![1]),room=receipt.room
  const contexts=await Promise.all(Array.from({length:5},()=>browser.newContext({baseURL,locale:'es-VE',reducedMotion:'reduce'})))
  const others=await Promise.all(contexts.map(context=>context.newPage()))
  // Only primary mounts Pixi. The other five actual participants stay in their
  // authenticated HTML lobbies; these are neither spectators nor fake seats.
  let presentation:'last'|'tie'|'first'|null=null,serial=1000000,hold=false,malformed=false
  let currentRoute:WebSocketRoute|undefined,topic='',held:(()=>void)[]=[]
  await page.routeWebSocket('**/game/websocket**',route=>{
    currentRoute=route
    const server=route.connectToServer()
    server.onMessage(message=>{
      const deliver=()=>{
        let parsed:any
        try{parsed=JSON.parse(String(message))}catch{route.send(message);return}
        const envelope=parsed[3]==='phx_reply'?parsed[4]?.response:parsed[3]==='state'?parsed[4]:undefined
        const value=envelope?.snapshot?.board?envelope.snapshot:envelope
        if(value?.board){
          states.push(structuredClone(value));topic=parsed[2]
          if(presentation){
            const names=receipt.users,order=presentation==='last'?[...names.slice(1),names[0]]:names
            const scores=presentation==='tie'?[9,9,9,4,3,2]:[60,50,40,30,20,10]
            const ranks=presentation==='tie'?[1,1,1,4,5,6]:[1,2,3,4,5,6]
            const prizes=presentation==='tie'?[10967,10967,10966,8100,6000,4000]:[12400,10900,9600,8100,6000,4000]
            value.revision=++serial
            value.standings={entry_minor:10000,rows:order.map((username:string,i:number)=>({username,score:scores[i],rank:ranks[i],prize_minor:prizes[i],net_minor:prizes[i]-10000,own:username===names[0]}))}
            value.score=value.standings.rows.find((r:any)=>r.own).score
          }
          if(malformed)value.standings={entry_minor:10000,rows:[]}
        }
        route.send(JSON.stringify(parsed))
      }
      if(hold)held.push(deliver);else deliver()
    })
  })
  try{
    for(const [i,actor] of [page,...others].entries()){
      await passwordLogin(actor,receipt.users[i]);await actor.goto(`/salas/${room}`)
      await expect(actor.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
      await actor.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click()
      if(i<5)await expect(actor.locator('#room-ready')).toBeEnabled()
      else await expect(actor.locator('#match-started')).toBeVisible()
    }
    // The sixth connected frozen participant starts the full room immediately.
    await expect(page.locator('#match-started')).toBeVisible()
    const href=await page.locator('#open-game').getAttribute('href');if(!href)throw Error('Missing real match link')
    await page.setViewportSize({width:390,height:844});await page.goto(href)
    const root=page.locator('#authoritative-game'),host=page.locator('#rebulu-board'),rows=page.locator('#rebulu-standings-body tr')
    await expect(root).toHaveAttribute('data-status','running');await expect(host.locator('canvas')).toHaveCount(1)
    await expect(rows).toHaveCount(6);await expect(rows.filter({hasText:'Tú'})).toHaveCount(1)
    await expect(page.locator('#rebulu-own-position')).toContainText('Puesto 1 de 6 · empate')
    await expect(page.locator('#rebulu-own-net')).toContainText('−15,00')

    async function capture(label:string,kind:'actual authoritative'|'controlled presentation'){
      const measurements=await page.evaluate(()=>{
        const bounds=(selector:string)=>document.querySelector(selector)!.getBoundingClientRect()
        const parse=(rgb:string)=>rgb.match(/[\d.]+/g)!.slice(0,3).map(Number)
        const luminance=(rgb:number[])=>rgb.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
        const contrast=(a:string,b:string)=>{const aa=luminance(parse(a)),bb=luminance(parse(b));return (Math.max(aa,bb)+.05)/(Math.min(aa,bb)+.05)}
        const background=(element:Element):string=>{const value=getComputedStyle(element).backgroundColor;return value==='rgba(0, 0, 0, 0)'&&element.parentElement?background(element.parentElement):value}
        const selectors=['#rebulu-standings-heading','#rebulu-standings-status','.rebulu-standing-name','.rebulu-standing-label','.rebulu-standing-value','#rebulu-own-net']
        const contrasts=selectors.flatMap(selector=>Array.from(document.querySelectorAll(selector)).filter(e=>getComputedStyle(e).display!=='none').map(e=>({selector,ratio:contrast(getComputedStyle(e).color,background(e))})))
        const canvas=bounds('#rebulu-board canvas'),board=bounds('#rebulu-board')
        return {viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight},
          canvas:{x:canvas.x,right:canvas.right,width:canvas.width,height:canvas.height},board:{width:board.width,height:board.height},contrasts,
          captionWidth:bounds('#rebulu-standings-table caption').width,tableWidth:bounds('#rebulu-standings-table').width,
          textSize:Math.min(...Array.from(document.querySelectorAll('.rebulu-standings td,.rebulu-standings th,.rebulu-standings p')).map(e=>parseFloat(getComputedStyle(e).fontSize))),
          actionHeights:Array.from(document.querySelectorAll('.rebulu-actions a')).map(e=>e.getBoundingClientRect().height),
          tableAnimations:document.querySelector('#rebulu-standings-table')!.getAnimations({subtree:true}).length,
          nestedOverflow:getComputedStyle(document.querySelector('.rebulu-standings')!).overflowY,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
          rowCount:document.querySelectorAll('#rebulu-standings-body tr').length}
      })
      expect(measurements.document.width).toBeLessThanOrEqual(measurements.viewport.width)
      expect(measurements.canvas.x).toBeGreaterThanOrEqual(0);expect(measurements.canvas.right).toBeLessThanOrEqual(measurements.viewport.width)
      expect(Math.abs(measurements.canvas.width/measurements.canvas.height-414/590)).toBeLessThan(.01)
      expect(measurements.contrasts.every(pair=>pair.ratio>=4.5)).toBe(true)
      expect(measurements.textSize).toBeGreaterThanOrEqual(14);expect(measurements.actionHeights.every(h=>h>=44)).toBe(true)
      expect(measurements.captionWidth).toBeGreaterThanOrEqual(measurements.tableWidth*.95)
      expect(measurements.tableAnimations).toBe(0);expect(measurements.nestedOverflow).toBe('visible');expect(measurements.reduced).toBe(true)
      const semantic=await page.locator('#rebulu-standings-table').ariaSnapshot()
      expect(semantic).toContain('Puntos y puestos por puntuación');expect(semantic).toContain('table');expect(semantic).toContain('columnheader "Puesto"');expect(semantic).toContain('columnheader "Neto provisional"');expect(semantic).toContain('rowheader')
      await page.screenshot({path:test.info().outputPath(`rebulu-standings-${label}.png`),fullPage:true})
      captures.push({label,kind,measurements,tableSemantics:true})
      writeFileSync(test.info().outputPath('rebulu-standings-evidence.json'),JSON.stringify({kind:'partial browser display evidence',captures}),{mode:0o600})
    }
    await capture('390-zero-tie','actual authoritative')
    await expect.poll(()=>states.length).toBeGreaterThan(0)
    const initial=states.at(-1),grid=initial.board
    let pair:any
    outer:for(let row=0;row<9;row++)for(let column=0;column<7;column++)for(const to of [{row:row+1,column},{row,column:column+1}]){
      if(legalSwap(grid,{row,column},to)){pair=[{row,column},to];break outer}
    }
    if(!pair)throw Error('Missing legal source move on server opening')
    const box=await host.boundingBox();if(!box)throw Error('Missing native geometry')
    for(const p of pair)await host.click({position:{x:(207+(p.column-3)*44)*box.width/414,y:(242+(p.row-4)*44)*box.height/590}})
    await expect(root).toHaveAttribute('data-sequence','1');await expect(page.locator('#rebulu-score')).not.toHaveText('0')
    await expect(page.locator('#rebulu-own-position')).toHaveText('Tú · Puesto 1 de 6')
    await expect(page.locator('#rebulu-own-net')).toContainText('+24,00')
    const points=await page.locator('#rebulu-score').innerText()
    const actualProjection=structuredClone(states.at(-1).standings)
    const native=await page.evaluate(()=>{
      const app=(window as any).__rebuluApps.at(-1),gl=app.renderer.gl,debug=gl.getExtension('WEBGL_debug_renderer_info')
      return {pieces:app.stage.getChildByLabel('rebulu-board',true).children.filter((p:any)=>p.label?.startsWith('rebulu-piece-')).length,renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),browser:navigator.userAgent}
    })
    expect(native.pieces).toBe(63)
    // The following bounded wire fixtures exercise only presentation. Actual
    // score/projection/settlement assertions above and below use original server
    // snapshots. No fixture enters a server, wallet or saved match.
    presentation='last';await page.setViewportSize({width:320,height:844})
    await expect(page.locator('#rebulu-own-position')).toHaveText('Tú · Puesto 6 de 6')
    await page.locator('#rebulu-see-standings').focus();await page.keyboard.press('Enter')
    await expect(page.locator('#rebulu-standings-heading')).toBeFocused()
    const focus=await page.locator('#rebulu-standings-heading').evaluate(e=>({width:getComputedStyle(e).outlineWidth,color:getComputedStyle(e).outlineColor}))
    expect(focus.width).toBe('3px')
    await capture('320-controlled-last-focus','controlled presentation')
    await page.locator('#rebulu-return-board').click();await expect(host).toBeFocused()
    presentation='tie';await page.setViewportSize({width:844,height:390})
    await expect(page.locator('#rebulu-own-position')).toContainText('Puesto 1 de 6 · empate')
    await expect(page.locator('#rebulu-own-net')).toContainText('+9,67')
    await expect(rows.nth(2)).toContainText('109,66')
    await capture('844-controlled-fractional-tie','controlled presentation')
    malformed=true
    await expect(page.locator('#rebulu-standings-status')).toContainText('Última clasificación confirmada')
    await expect(rows).toHaveCount(6);malformed=false
    hold=true;await currentRoute!.close({code:1001,reason:'owned reconnect presentation check'})
    await expect(page.locator('#rebulu-standings-status')).toContainText('Reconectando')
    await expect(rows).toHaveCount(6)
    hold=false;for(const deliver of held.splice(0))deliver()
    await expect(root).toHaveAttribute('data-status','running')
    presentation='first';await page.setViewportSize({width:1280,height:800})
    await expect(page.locator('#rebulu-own-position')).toHaveText('Tú · Puesto 1 de 6')
    await capture('1280-controlled-first','controlled presentation')
    currentRoute!.send(JSON.stringify([null,null,topic,'access',{status:'denied'}]))
    await expect(root).toHaveAttribute('data-status','denied');await expect(rows).toHaveCount(0)
    await expect(page.locator('#rebulu-own-summary')).toBeHidden()
    // This owned server clock completes the actual match after the incoming
    // denial fixture. The existing own-result route is independently authorized;
    // no second Pixi mount or lifecycle campaign is needed for this table slice.
    presentation=null
    writeFileSync(`/tmp/${process.env.E2E_DATABASE}_rebulu_clock`,'180000',{mode:0o600})
    await page.locator('#view-match-result').click()
    await expect(page.locator('#result-status')).toContainText('liquidada una vez')
    await expect(page.locator('#match-prize')).toHaveText('124 chapitas');await expect(page.locator('#match-net')).toContainText('24 chapitas')
    expect(actualProjection.rows.find((row:any)=>row.own).prize_minor).toBe(12400)
    expect(actualProjection.rows.find((row:any)=>row.own).net_minor).toBe(2400)
    expect(errors).toEqual([])
    await saveSourceCoverage(page,'rebulu-authoritative-phoenix')
    writeFileSync(test.info().outputPath('rebulu-standings-evidence.json'),JSON.stringify({kind:'one actual six-participant game plus explicit incoming presentation fixtures',actualNativeActions:1,actualProjectionAgreement:true,controlledDisplayStates:['last','fractional tie','first','stale','reconnect','denied'],captures,native}),{mode:0o600})
    console.log('REBULU_STANDINGS_NATIVE',JSON.stringify({actualNativeActions:1,actualParticipants:6,captures:captures.length,renderer:native.renderer}))
  }finally{await Promise.all(contexts.map(context=>context.close()))}
})
