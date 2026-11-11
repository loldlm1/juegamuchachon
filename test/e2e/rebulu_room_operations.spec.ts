import {execFileSync} from 'node:child_process'
import {test,expect} from './support/private'
import {passwordLogin} from './support/player'

test.skip(process.env.E2E_REBULU!=='1' || process.env.E2E_DATABASE!=='juegamuchachon_e2e_spec117_i122','Requires the owned T05 Rebulú harness.')
test('actual lobby shows connected countdown, readiness and one frozen start in one browser context',async({page,context})=>{
  test.setTimeout(60000)
  const output=execFileSync('bin/e2e-mix',['run','-r','test/support/fixtures/accounts_fixtures.ex','-r','test/e2e/support/rebulu_room_fixture.exs','-e','Juegamuchachon.RebuluRoomBrowserFixture.seed()'],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
  const receipt=JSON.parse(output.match(/REBULU_ROOM_NATIVE:(\{[^\n]+\})/)![1])
  await page.setViewportSize({width:390,height:844})
  await passwordLogin(page,receipt.users[0])
  await page.goto(`/salas/${receipt.room}`)
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/)
  await expect(page.locator('#game-instructions')).toContainText('60')
  await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click()
  await expect(page.locator('#room-ready')).toBeEnabled()
  await expect(page.locator('#room-countdown')).toHaveCount(0)
  // Clearing HTTP cookies does not revoke the first live session. Both actors
  // use actual authenticated LiveView connections, in one owned context.
  await context.clearCookies()
  const second=await context.newPage()
  try{
    await passwordLogin(second,receipt.users[1])
    await second.goto(`/salas/${receipt.room}`)
    await second.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click()
    await expect(second.locator('#room-ready')).toBeEnabled()
    await expect(page.locator('#room-countdown')).toContainText('Comienzo en')
    await expect(page.locator('body')).toContainText(receipt.users[1])
    await page.locator('#room-ready').click()
    await expect(page.locator('#match-started')).toHaveCount(0)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.screenshot({path:test.info().outputPath('rebulu-lobby-390.png'),fullPage:true})
    await second.locator('#room-ready').click()
    await expect(page.locator('#match-started')).toBeVisible()
    await expect(second.locator('#match-started')).toBeVisible()
    expect(await page.locator('#open-game').getAttribute('href')).toBe(await second.locator('#open-game').getAttribute('href'))
  }finally{await second.close()}
})
