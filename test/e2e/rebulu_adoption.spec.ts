import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'
import {legalSwap} from '../../assets/js/rebulu/engine'

test.skip(process.env.E2E_REBULU!=='1'||process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec148_t06','Requires the owned T06 adoption harness.')
test('pinned source competition preserves held input, room return and exact server result',async({page,browser,baseURL})=>{
  test.setTimeout(120000)
  const errors:string[]=[],requests:string[]=[],states:any[]=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.routeWebSocket('**/game/websocket**',route=>{
    const server=route.connectToServer()
    server.onMessage(message=>{
      const m=JSON.parse(String(message)),reply=m[3]==='phx_reply'?m[4]?.response:m[3]==='state'?m[4]:undefined
      const state=reply?.snapshot?.board?reply.snapshot:reply
      if(state?.board)states.push(state)
      route.send(message)
    })
  })
  const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/rebulu_fixture.exs','-e','Juegamuchachon.RebuluBrowserHarness.seed()'],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
  const seed=JSON.parse(output.match(/REBULU_NATIVE:(\{[^\n]+\})/)![1])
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
    await page.goto(href)
    const root=page.locator('#authoritative-game'),host=page.locator('#rebulu-board')
    await expect(root).toHaveAttribute('data-status','running');await expect(root).toHaveAttribute('data-client-version','0.2.0')
    await expect(host.locator('canvas')).toHaveCount(1)
    await expect.poll(()=>states.length).toBeGreaterThan(0)
    const opening=states.at(-1);let pair:any
    outer:for(let row=0;row<9;row++)for(let column=0;column<7;column++)for(const to of [{row:row+1,column},{row,column:column+1}])if(legalSwap(opening.board,{row,column},to)){pair=[{row,column},to];break outer}
    if(!pair)throw Error('Missing legal server opening move')
    const box=await host.locator('canvas').boundingBox();if(!box)throw Error('Missing source canvas')
    const point=(p:any)=>({x:box.x+(207+(p.column-3)*44)*box.width/414,y:box.y+(242+(p.row-4)*44)*box.height/590})
    const from=point(pair[0]),to=point(pair[1]),before=states.length
    await page.mouse.move(from.x,from.y);await page.mouse.down()
    await expect.poll(()=>states.length).toBeGreaterThan(before) // actual unchanged periodic server snapshot
    await page.mouse.up();await page.mouse.click(to.x,to.y)
    await expect(root).toHaveAttribute('data-sequence','1');await expect(page.locator('#rebulu-score')).not.toHaveText('0')
    const points=await page.locator('#rebulu-score').innerText()
    expect(states.every(s=>Object.keys(s.sequences).length===1&&!('seed' in s)&&!('players' in s)&&!('generation' in s))).toBe(true)
    expect(requests.some(url=>url.includes('/games/rebulu/0.2.0/runtime/rebulu.js'))).toBe(true)
    expect(requests.some(url=>url.includes('common-atlas'))).toBe(true)
    expect(requests.some(url=>url.includes('cauldron-skeleton'))).toBe(true)
    expect(requests.some(url=>url.includes('/src/main.ts'))).toBe(false)
    await page.getByRole('link',{name:'Salir a mi sala',exact:true}).click()
    await expect(page.locator('#open-game')).toHaveAttribute('href',href)
    await page.locator('#open-game').click()
    await expect(root).toHaveAttribute('data-status','running');await expect(root).toHaveAttribute('data-sequence','1')
    await expect(page.locator('#rebulu-score')).toHaveText(points);await expect(host.locator('canvas')).toHaveCount(1)
    writeFileSync(`/tmp/${process.env.E2E_DATABASE}_rebulu_clock`,'180000',{mode:0o600})
    await page.locator('#view-match-result').click()
    await expect(page.locator('#result-status')).toContainText('liquidada una vez')
    await expect(page.locator('#match-prize')).toHaveText('120 chapitas');await expect(page.locator('#match-net')).toContainText('20 chapitas')
    expect(errors).toEqual([])
  }finally{await otherContext.close()}
})
