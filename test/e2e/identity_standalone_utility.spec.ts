import {test,expect} from '@playwright/test'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const enabled=process.env.STANDALONE_REVIEW==='1'
if(enabled&&!process.env.BASE_URL)throw Error('STANDALONE_REVIEW requires an owned local BASE_URL')
test.skip(!enabled,'Standalone utility proposals only')
const coverage=process.env.STANDALONE_COVERAGE_DIR
const proofs=process.env.STANDALONE_PROOF_DIR
test.beforeEach(async({page})=>{if(coverage)await page.coverage.startJSCoverage({resetOnNavigation:false})})
test.afterEach(async({page},info)=>{
 if(!coverage)return
 mkdirSync(coverage,{recursive:true,mode:0o700})
 writeFileSync(resolve(coverage,`${info.title.replace(/[^a-z0-9]+/gi,'-')}.json`),JSON.stringify({status:info.status,entries:await page.coverage.stopJSCoverage()}),{mode:0o600})
})
for(const [width,height] of [[1280,800],[390,844],[320,844],[844,390]])test(`both utility proposals validate recover read and return at ${width}x${height}`,async({page,context})=>{
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'})
 const errors:string[]=[],sensitiveRequests:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.url().includes('ficticio')||r.postData()?.includes('ficticio'))sensitiveRequests.push(r.url())})
 if(proofs)mkdirSync(proofs,{recursive:true})
 await page.goto('/')
 await page.getByText('Revisar estados',{exact:true}).click()
 for(const candidate of ['patio','umbral']){
  await page.getByLabel('Propuesta de identidad',{exact:true}).selectOption(candidate)
  await page.getByLabel('Lectura de chapitas de muestra',{exact:true}).selectOption('confirmed')
  await page.getByRole('link',{name:'Mi cuenta',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Entra a tu cuenta',exact:true})).toBeFocused()
  if(proofs)await page.screenshot({path:resolve(proofs,`${candidate}-ready-${width}.png`),fullPage:true})
  const id=page.getByLabel('Usuario o correo',{exact:true}),password=page.getByLabel('Contraseña',{exact:true})
  await id.fill('');await password.fill('')
  await page.getByRole('button',{name:'Entrar',exact:true}).click()
  await expect(id).toBeFocused();await expect(id).toHaveAttribute('aria-invalid','true');await expect(password).toHaveAttribute('aria-invalid','true')
  if(proofs){mkdirSync(proofs,{recursive:true});await page.screenshot({path:resolve(proofs,`${candidate}-invalid-${width}.png`),fullPage:true})}
  await id.fill('ficticio@ejemplo.invalid');await page.getByRole('button',{name:'Entrar',exact:true}).click();await expect(password).toBeFocused()
  await id.fill('é'.repeat(81));await password.fill('x');await page.getByRole('button',{name:'Entrar',exact:true}).click();await expect(id).toBeFocused()
  await id.fill('ficticio@ejemplo.invalid');await password.fill('clave-ficticio');await page.getByRole('button',{name:'Entrar',exact:true}).click()
  await expect(page.getByText('Usuario o contraseña inválidos. Revisa tus datos e intenta de nuevo.',{exact:true})).toBeFocused()
  await expect(password).toHaveValue('');await expect(id).toHaveValue('ficticio@ejemplo.invalid')
  await page.getByLabel('Respuesta de acceso de muestra',{exact:true}).selectOption('submitting')
  await password.fill('clave-ficticio');await page.getByRole('button',{name:'Entrar',exact:true}).click()
  await expect(page.getByRole('button',{name:'Entrando…',exact:true})).toBeDisabled()
  await page.locator('form').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})))
  await expect(page.getByRole('button',{name:'Entrando…',exact:true})).toBeDisabled()
  if(proofs)await page.screenshot({path:resolve(proofs,`${candidate}-submitting-${width}.png`),fullPage:true})
  await page.getByRole('link',{name:'Olvidé mi contraseña',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Recupera tu acceso',exact:true})).toBeFocused();await expect(page.getByLabel('Contraseña',{exact:true})).toHaveCount(0)
  await expect(id).toHaveValue('ficticio@ejemplo.invalid')
  await id.fill('ficticio@ejemplo.invalid')
  await page.getByLabel('Respuesta de acceso de muestra',{exact:true}).selectOption('ready')
  await page.getByRole('button',{name:'Enviar instrucciones',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Solicitud de muestra revisada',exact:true})).toBeFocused()
  await expect(page.getByText(/Muestra: no se envió correo/)).toBeVisible()
  if(proofs)await page.screenshot({path:resolve(proofs,`${candidate}-recovery-${width}.png`),fullPage:true})
  await page.getByRole('link',{name:'Volver a iniciar sesión',exact:true}).click();await expect(id).toHaveValue('ficticio@ejemplo.invalid')
  await page.getByRole('link',{name:'Ver cuenta de muestra',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Tus chapitas, bien claras',exact:true})).toBeFocused()
  await expect(page.locator('[data-available]')).toHaveText('383,33');await expect(page.locator('[data-reserved]')).toHaveText('100,00')
  await expect(page.locator('[data-net]')).toHaveText('−16,67')
  if(proofs)await page.screenshot({path:resolve(proofs,`${candidate}-financial-${width}.png`),fullPage:true})
  await page.getByLabel('Lectura de chapitas de muestra',{exact:true}).selectOption('unknown')
  await expect(page.locator('[data-available]')).toHaveText('Sin confirmar');await expect(page.locator('[data-net]')).toHaveCount(0)
  if(proofs&&width===390)await page.screenshot({path:resolve(proofs,`${candidate}-unknown-${width}.png`),fullPage:true})
  await page.getByRole('button',{name:'Volver a consultar la muestra',exact:true}).click();await expect(page.locator('[data-available]')).toHaveText('383,33')
  await page.getByLabel('Lectura de chapitas de muestra',{exact:true}).selectOption('zero');await expect(page.locator('[data-available]')).toHaveText('0,00');await expect(page.getByText('Cuenta de muestra sin movimientos',{exact:true})).toBeVisible()
  await page.getByLabel('Lectura de chapitas de muestra',{exact:true}).selectOption('long');await expect(page.locator('[data-available]')).toHaveText('89.999.999.899,99');await expect(page.locator('[data-net]')).toHaveText('−0,01')
  if(proofs)await page.screenshot({path:resolve(proofs,`${candidate}-long-${width}.png`),fullPage:true})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.getByRole('link',{name:'Administración de muestra',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Administración',exact:true})).toBeFocused()
  await expect(page.getByText('Sin saldo creado',{exact:true})).toHaveCount(2)
  await page.getByLabel('Texto de estrés',{exact:true}).check()
  await expect(page.getByText('ArepitaConQuesoYGuasacacaDelÁvila',{exact:true})).toBeVisible()
  await expect(page.getByRole('button')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  if(proofs)await page.screenshot({path:resolve(proofs,`${candidate}-admin-${width}.png`),fullPage:true})
  await page.getByRole('link',{name:'Volver a la muestra de cuenta',exact:true}).click();await expect(page.locator('[data-available]')).toHaveText('89.999.999.899,99')
  await page.getByRole('link',{name:'Volver a juegos',exact:true}).click();await expect(page.getByRole('link',{name:'Mi cuenta',exact:true})).toBeFocused()
  await page.goBack();await expect(page.getByRole('heading',{name:'Tus chapitas, bien claras',exact:true})).toBeFocused()
  await page.goForward();await expect(page.getByRole('link',{name:'Mi cuenta',exact:true})).toBeFocused()
 }
 await page.getByRole('link',{name:'Conocer Culebreo',exact:true}).click();await page.getByRole('link',{name:'Volver a juegos',exact:true}).click()
 await page.getByRole('link',{name:'Practicar Rebulú',exact:true}).click();await expect(page.locator('#rebulu-start')).toBeEnabled()
 await page.getByRole('link',{name:'Salir de práctica',exact:true}).click();await expect(page.locator('canvas')).toHaveCount(0)
 expect(errors).toEqual([]);expect(sensitiveRequests).toEqual([])
 expect(await context.cookies()).toEqual([])
 expect(await page.evaluate(()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage),url:location.href}))).toEqual({local:[],session:[],url:expect.not.stringContaining('ficticio')})
})

test('direct utility history and candidate replacement discard sensitive fields and pending views',async({page})=>{
 await page.goto('/#cuenta')
 await page.getByText('Revisar estados',{exact:true}).click()
 await page.getByLabel('Respuesta de acceso de muestra',{exact:true}).selectOption('submitting')
 await page.getByLabel('Usuario o correo',{exact:true}).fill('ficticio@ejemplo.invalid')
 await page.getByLabel('Contraseña',{exact:true}).fill('ficticio-privado')
 await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await expect(page.getByRole('button',{name:'Entrando…',exact:true})).toBeDisabled()
 await page.getByLabel('Propuesta de identidad',{exact:true}).selectOption('umbral')
 await expect(page.getByLabel('Contraseña',{exact:true})).toHaveValue('')
 await expect(page.getByRole('button',{name:'Entrar',exact:true})).toBeEnabled()
 await page.getByRole('link',{name:'Saltar al contenido',exact:true}).focus();await page.keyboard.press('Enter')
 await expect(page.locator('#main')).toBeFocused()
 await expect(page.getByRole('heading',{name:'Entra a tu cuenta',exact:true})).toBeVisible()
 // The native #main anchor has its own history entry; return to the recognised route first.
 await page.goBack();await expect(page).toHaveURL(/#cuenta$/)
 await page.getByRole('link',{name:'Volver a juegos',exact:true}).click()
 await expect(page.getByRole('link',{name:'Mi cuenta',exact:true})).toBeFocused()
 await page.goBack();await expect(page.getByLabel('Contraseña',{exact:true})).toHaveValue('')
 await expect(page.getByRole('button',{name:'Entrar',exact:true})).toBeEnabled()
})

test('utility controls preserve readable rendered contrast, fonts, focus and 44px targets',async({page})=>{
 const ratio=(a:string,b:string)=>{
  const lum=(color:string)=>{const c=color.match(/[\d.]+/g)!.slice(0,3).map(Number).map(v=>{const n=v/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
  const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
 }
 await page.setViewportSize({width:320,height:844});await page.goto('/#cuenta');await page.getByText('Revisar estados',{exact:true}).click()
 for(const id of ['patio','umbral']){
  await page.getByLabel('Propuesta de identidad',{exact:true}).selectOption(id);await page.evaluate(()=>document.fonts.ready)
  const expected=id==='patio'?'Patio UI':'Archivo'
  expect(await page.getByLabel('Usuario o correo',{exact:true}).evaluate(e=>getComputedStyle(e).fontFamily)).toContain(expected)
  for(const target of await page.locator('.utility-page input,.utility-page button,.utility-page a,.utility-header .brand').all()){
   const box=await target.boundingBox();expect(box!.width).toBeGreaterThanOrEqual(44);expect(box!.height).toBeGreaterThanOrEqual(44)
  }
  const control=page.getByLabel('Usuario o correo',{exact:true}),button=page.getByRole('button',{name:'Entrar',exact:true})
  expect((await control.boundingBox())!.y).toBeLessThan(844)
  for(const target of [control,button]){const c=await target.evaluate(e=>{const s=getComputedStyle(e);let parent=e.parentElement!;while(getComputedStyle(parent).backgroundColor==='rgba(0, 0, 0, 0)')parent=parent.parentElement!;return {text:s.color,background:s.backgroundColor,border:s.borderColor,surround:getComputedStyle(parent).backgroundColor}});expect(ratio(c.text,c.background)).toBeGreaterThanOrEqual(4.5);expect(ratio(c.border,c.surround)).toBeGreaterThanOrEqual(3)}
  await button.click();await expect(control).toBeFocused()
  const focused=await control.evaluate(e=>{const s=getComputedStyle(e);return {outline:s.outlineColor,width:s.outlineWidth,border:s.borderColor,background:s.backgroundColor}})
  expect(focused.width).toBe('3px');expect(ratio(focused.outline,focused.background)).toBeGreaterThanOrEqual(3);expect(ratio(focused.border,focused.background)).toBeGreaterThanOrEqual(3)
 }
})
