import {test,expect} from '@playwright/test'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const enabled=process.env.STANDALONE_REVIEW==='1',coverage=process.env.STANDALONE_COVERAGE_DIR,proofs=process.env.STANDALONE_PROOF_DIR
if(enabled&&!process.env.BASE_URL)throw Error('Owned loopback BASE_URL required')
test.skip(!enabled,'Owned standalone combined review only')
test.beforeEach(async({page})=>{if(coverage)await page.coverage.startJSCoverage({resetOnNavigation:false})})
test.afterEach(async({page},info)=>{if(!coverage)return;mkdirSync(coverage,{recursive:true,mode:0o700});writeFileSync(resolve(coverage,`${info.title.replace(/[^a-z0-9]+/gi,'-')}.json`),JSON.stringify({status:info.status,entries:await page.coverage.stopJSCoverage()}),{mode:0o600})})

test('combined overview is readable, opens current originals and carries no preselected acceptance',async({page})=>{
  const failures:string[]=[];page.on('pageerror',e=>failures.push(e.message))
  await page.goto('/#comparar');await expect(page.getByRole('heading',{name:'Dos propuestas. Tres elecciones.'})).toBeVisible()
  await expect(page.locator('.review-pair')).toHaveCount(3);await expect(page.locator('[data-review-clip]')).toHaveCount(4)
  await expect(page.locator('.review-page input[type=radio]')).toHaveCount(0)
  for(const [width,height] of [[1280,844],[390,844],[320,844],[844,390]]){
    await page.setViewportSize({width,height})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    const columns=await page.locator('#web .review-candidate').evaluateAll(nodes=>nodes.map(n=>({x:n.getBoundingClientRect().x,y:n.getBoundingClientRect().y,width:n.getBoundingClientRect().width})))
    if(width===1280){expect(columns[0].y).toBe(columns[1].y);expect(columns[0].width).toBeCloseTo(columns[1].width,1)}else expect(columns[1].y).toBeGreaterThan(columns[0].y)
    for(const inverse of await page.locator('#web .review-candidate>.review-inverse>img').all())expect((await inverse.boundingBox())?.width).toBe(330)
    if(proofs){mkdirSync(proofs,{recursive:true,mode:0o700});await page.screenshot({path:resolve(proofs,`overview-${width}.png`),fullPage:true})}
  }
  await page.locator('#web [data-review-family=umbral] summary').click()
  for(const image of await page.locator('#web [data-review-family=umbral] .review-capture img').all()){await image.scrollIntoViewIfNeeded();await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true)}
  await expect(page.locator('#web [data-review-family=umbral] [data-capture-size]').first()).toContainText('390 ×')
  if(proofs){await page.screenshot({path:resolve(proofs,'overview-expanded-844.png'),fullPage:true})}
  await page.locator('#web [data-review-family=umbral] summary').focus();await page.keyboard.press('Tab')
  expect(await page.evaluate(()=>document.activeElement!==document.body)).toBe(true)
  if(proofs)await page.screenshot({path:resolve(proofs,'overview-focus-844.png')})
  await page.getByRole('link',{name:'Tu respuesta',exact:true}).click();await expect(page.locator('#respuesta')).toBeInViewport()
  expect(failures).toEqual([])
})

test('authored review links and history restore the promised candidate fixture and one disposable game',async({page})=>{
  await page.addInitScript(()=>{(window as any).__apps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__apps.push(app)})
  const requests:string[]=[];page.on('request',r=>requests.push(r.url()))
  await page.goto('/#comparar')
  await page.getByRole('navigation',{name:'Secciones de comparación'}).getByRole('link',{name:'Rebulú',exact:true}).click() // Native section anchor also keeps its exact history snapshot.
  await page.locator('#rebulu [data-review-family=umbral]').getByRole('link',{name:'Probar explosión y fila',exact:true}).click()
  await expect(page.locator('#rebulu-start')).toBeEnabled();await expect(page.locator('#rebulu-practice')).toHaveAttribute('data-presentation','umbral');await expect(page.locator('#practice-fixture')).toHaveValue('specials')
  await page.locator('#rebulu-start').click();await page.locator('#rebulu-board').press('ArrowDown');await page.locator('#rebulu-restart').click()
  await page.goBack();await expect(page.locator('#rebulu')).toBeFocused();await expect(page.locator('canvas')).toHaveCount(0)
  await page.goForward();await expect(page.locator('#rebulu-start')).toBeEnabled();await expect(page.locator('#rebulu-practice')).toHaveAttribute('data-presentation','umbral');await expect(page.locator('#practice-fixture')).toHaveValue('specials')
  await page.goBack();await page.locator('#bolas [data-review-family=patio]').getByRole('link',{name:'Probar combinación y caída',exact:true}).click();await expect(page.locator('#bolas-start')).toBeEnabled();await expect(page.locator('#bolas-practice')).toHaveAttribute('data-presentation','patio')
  await page.locator('#bolas-start').click();await page.locator('#bolas-left').click();await page.locator('#bolas-left').click();await page.locator('#bolas-fire').click();await expect(page.locator('#bolas-score')).toHaveText('150')
  await page.getByRole('link',{name:'Comparar las dos propuestas',exact:true}).click();await expect(page.locator('canvas')).toHaveCount(0)
  await page.locator('#web [data-review-family=umbral]').getByRole('link',{name:'Ver cuenta de muestra',exact:true}).click();await expect(page.locator('h1')).toBeFocused();await page.locator('#sample-identifier').fill('persona@private.invalid')
  expect(await page.evaluate(()=>JSON.stringify(history.state))).not.toContain('private.invalid')
  await page.goBack();await expect(page.locator('#review-title')).toBeFocused();await page.goBack();await expect(page.locator('#bolas-practice')).toHaveAttribute('data-presentation','patio');await expect(page.locator('#bolas-fixture')).toHaveValue('match-drop')
  await page.evaluate(()=>{location.hash='#cuenta';location.hash='#catalogo';location.hash='#comparar'})
  await expect(page.locator('#review-title')).toBeFocused();await expect(page.locator('canvas')).toHaveCount(0)
  expect(await page.evaluate(()=>(window as any).__apps.every((app:any)=>!app.stage&&!app.renderer&&!app.ticker))).toBe(true)
  expect(requests.every(url=>new URL(url).origin===new URL(process.env.BASE_URL!).origin)).toBe(true)
  expect(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length,cookies:document.cookie}))).toEqual({local:0,session:0,cookies:''})
})

test('four real review clips have working gesture controls and stop across route disposal and page restoration',async({page})=>{
  await page.goto('/#comparar');const clips=page.locator('[data-review-clip]')
  for(let i=0;i<4;i++){
    const clip=clips.nth(i),audio=clip.locator('audio');await clip.locator('[data-clip-play]').click()
    await expect.poll(()=>audio.evaluate((a:HTMLAudioElement)=>!a.paused&&a.duration>0)).toBe(true)
    expect(await audio.evaluate((a:HTMLAudioElement)=>Math.round(a.duration))).toBe(i<2?7:8)
    await clip.locator('[data-clip-mute]').click();expect(await audio.evaluate((a:HTMLAudioElement)=>a.muted)).toBe(true)
    await clip.locator('[data-clip-volume]').fill('25');expect(await audio.evaluate((a:HTMLAudioElement)=>a.volume)).toBe(.25)
    expect(await clips.locator('audio').evaluateAll(nodes=>nodes.filter(n=>!(n as HTMLAudioElement).paused).length)).toBe(1)
  }
  await page.evaluate(()=>{(window as any).__oldMedia=[...document.querySelectorAll('audio')]})
  await page.locator('#web [data-review-family=patio]').getByRole('link',{name:'Ver administración de muestra',exact:true}).click()
  expect(await page.evaluate(()=>(window as any).__oldMedia.every((a:HTMLAudioElement)=>a.paused&&a.currentTime===0))).toBe(true)
  await page.goBack();await clips.nth(0).locator('[data-clip-play]').click();await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
  expect(await clips.locator('audio').evaluateAll(nodes=>nodes.every(n=>(n as HTMLAudioElement).paused))).toBe(true)
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await expect(clips).toHaveCount(4)
  expect(await clips.locator('audio').evaluateAll(nodes=>nodes.every(n=>(n as HTMLAudioElement).paused))).toBe(true)
})

test('expanded native game specimens keep text controls and focus inside narrow candidate surfaces',async({page})=>{
  for(const width of [390,320])for(const [game,nativeWidth] of [['bolas',448],['rebulu',374]] as const){
    await page.setViewportSize({width,height:844});await page.goto('/#comparar')
    for(const candidate of ['patio','umbral']){
      const card=page.locator(`#${game} [data-review-family=${candidate}]`),details=card.locator('details')
      if(!await details.evaluate(node=>(node as HTMLDetailsElement).open))await card.locator('summary').click()
      await expect(details).toHaveJSProperty('open',true);await expect(card.locator('.review-frame img')).toBeVisible()
      const bounds=await card.evaluate(element=>{const card=element.getBoundingClientRect(),details=element.querySelector('details')!.getBoundingClientRect();return {card:{left:card.left,right:card.right},details:{left:details.left,right:details.right},text:[...element.querySelectorAll('p,summary,.review-actions a,.review-actions button,.review-actions label')].filter(n=>n.getClientRects().length).map(n=>{const b=n.getBoundingClientRect();return {text:n.textContent?.slice(0,60),left:b.left,right:b.right}})}})
      expect(bounds.details.left).toBeGreaterThanOrEqual(bounds.card.left);expect(bounds.details.right).toBeLessThanOrEqual(bounds.card.right)
      for(const text of bounds.text){expect(text.left,text.text).toBeGreaterThanOrEqual(bounds.card.left);expect(text.right,text.text).toBeLessThanOrEqual(bounds.card.right)}
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
      expect((await card.locator('.review-frame img').boundingBox())?.width).toBe(nativeWidth)
      expect(await card.locator('.review-frame .review-vector').evaluate(node=>node.scrollWidth>node.clientWidth)).toBe(true)
      await card.locator('summary').focus();await page.keyboard.press('Tab')
      await expect(details).toHaveJSProperty('open',true);await expect(card.locator('.review-frame img')).toBeVisible()
      const focus=await page.evaluate(()=>{const b=document.activeElement!.getBoundingClientRect();return {left:b.left,right:b.right,body:document.activeElement===document.body}})
      expect(focus.body).toBe(false);expect(focus.left).toBeGreaterThanOrEqual(bounds.card.left);expect(focus.right).toBeLessThanOrEqual(bounds.card.right)
      if(proofs){mkdirSync(proofs,{recursive:true,mode:0o700});await card.screenshot({path:resolve(proofs,`expanded-${game}-${candidate}-${width}.png`)});await page.screenshot({path:resolve(proofs,`expanded-${game}-${candidate}-${width}-focus.png`)})}
    }
  }
})

test('same literal skip hash across different saved views cannot leave a stale traversal context',async({page})=>{
  const skip=async()=>{await page.locator('.skip-link').focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/#main$/)}
  await page.goto('/#comparar');await page.locator('#rebulu [data-review-family=umbral]').getByRole('link',{name:'Probar Rebulú · Umbral',exact:true}).click();await expect(page.locator('#rebulu-start')).toBeEnabled()
  await skip();await page.locator('.brand').click();await expect(page.locator('#catalog-title')).toBeVisible();await skip();await page.locator('.brand').click()
  await page.goBack();await expect(page).toHaveURL(/#main$/);await expect(page.locator('#catalog-title')).toBeVisible()
  await page.evaluate(()=>history.go(-2));await expect(page.locator('#rebulu-start')).toBeEnabled()
  await page.getByRole('link',{name:'Comparar las dos propuestas',exact:true}).click();await expect(page.locator('#review-title')).toBeVisible()
  await skip();await expect(page.locator('#review-title')).toBeVisible();await expect(page.locator('canvas')).toHaveCount(0)
  await page.getByRole('navigation',{name:'Secciones de comparación'}).getByRole('link',{name:'Rebulú',exact:true}).click()
  await page.locator('#rebulu [data-review-family=umbral]').getByRole('link',{name:'Probar explosión y fila',exact:true}).click()
  await expect(page.locator('#rebulu-start')).toBeEnabled();await expect(page.locator('#practice-fixture')).toHaveValue('specials')
  await page.goBack();await expect(page).toHaveURL(/#rebulu$/);await expect(page.locator('#rebulu')).toBeFocused();await expect(page.locator('canvas')).toHaveCount(0)
  if(proofs){mkdirSync(proofs,{recursive:true,mode:0o700});await page.screenshot({path:resolve(proofs,'composed-section-back-focus.png')})}
})
