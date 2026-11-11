import {test,expect} from '@playwright/test'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const enabled=process.env.STANDALONE_REVIEW==='1'
if(enabled&&!process.env.BASE_URL)throw Error('STANDALONE_REVIEW requires an owned local BASE_URL')
test.skip(!enabled,'Standalone discovery proposals only')
const coverageDirectory=process.env.STANDALONE_COVERAGE_DIR
test.beforeEach(async({page})=>{if(coverageDirectory)await page.coverage.startJSCoverage({resetOnNavigation:false})})
test.afterEach(async({page},info)=>{
  if(!coverageDirectory)return
  const entries=await page.coverage.stopJSCoverage()
  mkdirSync(coverageDirectory,{recursive:true,mode:0o700})
  writeFileSync(resolve(coverageDirectory,`${info.title.replace(/[^a-z0-9]+/gi,'-')}.json`),JSON.stringify({status:info.status,entries}),{mode:0o600})
})

for(const [width,height] of [[1280,800],[390,844],[320,844],[844,390]])test(`both proposed identities connect discovery and unavailable Culebreo at ${width}x${height}`,async({page})=>{
  await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'})
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message))
  await page.goto('/')
  await page.getByText('Revisar estados',{exact:true}).click()
  const selector=page.getByLabel('Propuesta de identidad',{exact:true})
  await expect(selector.locator('option')).toHaveCount(2)
  const themes:string[]=[]
  for(const index of [0,1]){
    await selector.selectOption({index})
    themes.push(await page.locator('html').getAttribute('data-candidate')??'')
    await expect(page.getByRole('heading',{name:'Explorar juegos',exact:true})).toBeVisible()
    await expect(page.locator('[data-art-state="ready"]')).toHaveCount(4)
    await expect(page.getByRole('link',{name:'Practicar Rebulú',exact:true})).toBeVisible()
    await expect(page.getByRole('heading',{name:'¡Qué Bolas!',exact:true})).toBeVisible()
    await expect(page.getByText('Corredera',{exact:true})).toHaveCount(0)
    await expect(page.getByText('Pinta la Zona',{exact:true})).toHaveCount(0)
    await page.getByRole('link',{name:'Conocer Culebreo',exact:true}).click()
    await expect(page.getByRole('heading',{name:'Culebreo',exact:true})).toBeFocused()
    await expect(page.getByRole('button',{name:'Aún no disponible',exact:true})).toBeDisabled()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.locator('[data-art-state="ready"]')).toHaveCount(1)
    await expect(page.getByRole('img',{name:'Juegamuchachón',exact:true})).toBeVisible()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.screenshot({path:test.info().outputPath(`candidate-${index}-detail-${width}.png`),fullPage:true})
    await page.getByRole('link',{name:'Volver a juegos',exact:true}).click()
    await expect(page.getByRole('link',{name:'Conocer Culebreo',exact:true})).toBeFocused()
    await page.screenshot({path:test.info().outputPath(`candidate-${index}-catalog-${width}.png`),fullPage:true})
  }
  expect(themes[0]).toBeTruthy();expect(themes[1]).toBeTruthy();expect(themes[0]).not.toBe(themes[1])
  expect(errors).toEqual([])
})

test('direct Culebreo navigation, history and candidate selection preserve truthful access and focus',async({page})=>{
  await page.goto('/#juego/culebreo')
  await expect(page.getByRole('heading',{name:'Culebreo',exact:true})).toBeVisible()
  await page.getByText('Revisar estados',{exact:true}).click()
  const selector=page.getByLabel('Propuesta de identidad',{exact:true})
  await selector.focus();await selector.selectOption({index:1})
  await expect(page).toHaveURL(/#juego\/culebreo$/)
  await expect(selector).toBeFocused()
  await page.getByRole('link',{name:'Volver a juegos',exact:true}).click()
  await page.goBack()
  await expect(page.getByRole('heading',{name:'Culebreo',exact:true})).toBeFocused()
  await page.goForward()
  await expect(page.getByRole('link',{name:'Conocer Culebreo',exact:true})).toBeFocused()
  await page.getByRole('link',{name:'Saltar al contenido',exact:true}).focus();await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
  await expect(page.getByRole('heading',{name:'Explorar juegos',exact:true})).toBeVisible()
})

test('art loading and failure retain discovery, unavailable meaning and usable recovery',async({page})=>{
  await page.goto('/')
  await page.getByText('Revisar estados',{exact:true}).click()
  const art=page.getByLabel('Estado de las ilustraciones',{exact:true})
  await art.selectOption('loading')
  await expect(page.locator('[data-art-state="loading"]')).toHaveCount(4)
  await expect(page.getByRole('link',{name:'Practicar Rebulú',exact:true})).toBeEnabled()
  await page.getByRole('link',{name:'Conocer Culebreo',exact:true}).click()
  await expect(page.locator('[data-art-state="loading"]')).toHaveCount(1)
  await expect(page.getByRole('button',{name:'Aún no disponible',exact:true})).toBeDisabled()
  await art.selectOption('failure')
  await expect(page.getByText('La ilustración no está disponible. Puedes seguir explorando.',{exact:true})).toBeVisible()
  await page.getByRole('link',{name:'Volver a juegos',exact:true}).click()
  await expect(page.locator('[data-art-state="failure"]')).toHaveCount(4)
  await art.selectOption('natural')
  await expect(page.locator('[data-art-state="ready"]')).toHaveCount(4)
  await page.route('**/exports/spec132/*culebreo-cover.webp',route=>route.abort())
  await page.getByRole('link',{name:'Conocer Culebreo',exact:true}).click()
  await expect(page.locator('[data-art-state="failure"]')).toHaveCount(1)
  await expect(page.getByRole('heading',{name:'Culebreo',exact:true})).toBeVisible()
  await page.unroute('**/exports/spec132/*culebreo-cover.webp')
  await art.selectOption('loading');await art.selectOption('natural')
  await expect(page.locator('[data-art-state="ready"]')).toHaveCount(1)
})

test('selected identity supplies explicit Rebulú treatment and returns to matching discovery roles',async({page})=>{
  await page.goto('/')
  await page.getByText('Revisar estados',{exact:true}).click()
  const candidate=page.getByLabel('Propuesta de identidad',{exact:true})
  for(const id of ['patio','umbral']){
    await candidate.selectOption(id)
    const canvasColor=await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--color-canvas'))
    await page.getByRole('link',{name:'Practicar Rebulú',exact:true}).click()
    await expect(page.locator('#rebulu-start')).toBeEnabled()
    await expect(page.locator('#rebulu-practice')).toHaveAttribute('data-presentation',id)
    await expect(candidate).toBeEnabled()
    expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--color-canvas'))).toBe(canvasColor)
    await page.getByRole('link',{name:'Salir de práctica',exact:true}).click()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.locator('html')).not.toHaveAttribute('data-game-presentation','functional')
    await expect(page.locator('html')).toHaveAttribute('data-candidate',id)
    expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--color-canvas'))).toBe(canvasColor)
    await expect(candidate).toBeEnabled()
  }
})

test.describe('touch-emulated discovery',()=>{
  test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  test('both candidate actions remain readable and touch targets lead to unavailable information',async({page})=>{
    await page.goto('/')
    await page.getByText('Revisar estados',{exact:true}).tap()
    for(const id of ['patio','umbral']){
      await page.getByLabel('Propuesta de identidad',{exact:true}).selectOption(id)
      await page.evaluate(()=>document.fonts.ready)
      for(const target of [page.getByRole('link',{name:'Practicar Rebulú',exact:true}),page.getByRole('link',{name:'Conocer Culebreo',exact:true}),page.getByLabel('Propuesta de identidad',{exact:true})]){
        const box=await target.boundingBox();expect(box?.height).toBeGreaterThanOrEqual(44);expect(box?.width).toBeGreaterThanOrEqual(44)
      }
      await page.getByRole('link',{name:'Conocer Culebreo',exact:true}).tap()
      await expect(page.getByRole('button',{name:'Aún no disponible',exact:true})).toBeDisabled()
      await page.getByRole('link',{name:'Volver a juegos',exact:true}).tap()
      await expect(page.getByRole('heading',{name:'Explorar juegos',exact:true})).toBeVisible()
    }
  })
})

test('generated local assets have correct MIME and the server exposes no checkout or write surface',async({request})=>{
  const document=await request.get('/')
  expect(document.status()).toBe(200)
  expect(document.headers()['content-security-policy']).toContain("connect-src 'none'")
  expect(document.headers()['content-security-policy']).not.toMatch(/unsafe-inline|unsafe-eval/)
  for(const id of ['patio','umbral']){
    expect((await request.get(`/exports/spec132/${id}-culebreo-cover.webp`)).headers()['content-type']).toBe('image/webp')
    expect((await request.get(`/exports/spec132/${id}-wordmark.svg`)).headers()['content-type']).toBe('image/svg+xml')
  }
  for(const font of ['fraunces','patio-ui','archivo'])expect((await request.get(`/fonts/spec132/${font}.woff2`)).headers()['content-type']).toBe('font/woff2')
  for(const path of ['/AGENTS.md','/.envrc','/exports/','/../package.json'])expect((await request.get(path)).status()).toBe(404)
  expect((await request.post('/')).status()).toBe(405)
})

test('compact host loading and failure messages stay whole at phone sizes in both candidates',async({page})=>{
  for(const width of [320,390]){
    await page.setViewportSize({width,height:844});await page.goto('/')
    await page.getByText('Revisar estados',{exact:true}).click()
    for(const id of ['patio','umbral']){
      await page.getByLabel('Propuesta de identidad',{exact:true}).selectOption(id)
      for(const state of ['loading','failure']){
        await page.getByLabel('Estado de las ilustraciones',{exact:true}).selectOption(state)
        const host=page.locator('.host-art'),caption=host.locator('[data-art-status]')
        await expect(caption).toBeVisible()
        const contained=await host.evaluate(frame=>{
          const bounds=frame.getBoundingClientRect(),range=document.createRange()
          range.selectNodeContents(frame.querySelector('[data-art-status]')!)
          const text=range.getBoundingClientRect()
          return text.left>=bounds.left-.5&&text.right<=bounds.right+.5&&text.top>=bounds.top-.5&&text.bottom<=bounds.bottom+.5
        })
        expect(contained).toBe(true)
        await expect(caption).toHaveText(state==='loading'?'Preparando…':'Ilustración no disponible')
        await host.screenshot({path:test.info().outputPath(`${id}-host-${state}-${width}.png`)})
      }
    }
  }
})
