import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'

test('actual source-local finite practice advances stages and closes input without a result upload',async({page})=>{
 const traffic:string[]=[]
 page.on('request',r=>{if(/^\/game(?:\/|$)|^\/partidas(?:\/|$)|^\/salas(?:\/|$)|^\/practica\/que-bolas\/(completar|result)/.test(new URL(r.url()).pathname))traffic.push(r.url())})
 await registerAndConfirm(page,'bolas-finite');await page.emulateMedia({reducedMotion:'reduce'})
 await page.clock.install();await page.goto('/practica/que-bolas')
 const root=page.locator('#bolas-practice > .bolas-practice')
 await expect(page.locator('#bolas-start')).toBeEnabled();await page.locator('#bolas-start').click()
 await page.clock.fastForward(60001);await expect(page.locator('#bolas-phase')).toContainText('Etapa 2 de 3')
 await page.clock.fastForward(60000);await expect(page.locator('#bolas-phase')).toContainText('Etapa 3 de 3')
 await page.clock.fastForward(60000);await expect(page.locator('#bolas-time')).toHaveText('0:00')
 await expect(root).toHaveAttribute('data-status','ended');await expect(page.locator('#bolas-fire')).toBeDisabled()
 await page.locator('#bolas-restart').click();await expect(page.locator('#bolas-time')).toHaveText('3:00');expect(traffic).toEqual([])
})
