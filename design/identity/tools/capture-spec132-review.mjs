// Finite review-artifact capture, using the existing real player routes and fixture controls.
import {chromium,expect} from '@playwright/test'
import {mkdir,writeFile,readFile,readdir} from 'node:fs/promises'
import {resolve,join,relative} from 'node:path'
import {createHash} from 'node:crypto'
const base=new URL(process.env.BASE_URL??''),output=resolve(process.env.STANDALONE_PROOF_DIR??'')
if(base.hostname!=='127.0.0.1'||base.protocol!=='http:'||base.username||base.password||base.search||base.hash||base.pathname!=='/'||!process.env.STANDALONE_PROOF_DIR)throw Error('Explicit owned literal-loopback root and private proof directory required')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex'),root=resolve('.'),dist=join(root,'design/identity/standalone/dist')
async function files(directory){const found=[];for(const entry of await readdir(directory,{withFileTypes:true})){const path=join(directory,entry.name);if(entry.isDirectory())found.push(...await files(path));else found.push(path)}return found}
const build={};for(const path of (await files(dist)).sort())build[relative(dist,path)]=hash(await readFile(path))
const sources={};for(const directory of ['design/identity/standalone','assets/js/rebulu','assets/js/bolas'])for(const path of await files(join(root,directory)))if(!path.includes('/dist/')&&/\.(ts|css|html)$/.test(path)&&!path.includes('.test.'))sources[relative(root,path)]=hash(await readFile(path))
sources['design/identity/tokens.css']=hash(await readFile('design/identity/tokens.css'))
await mkdir(output,{recursive:true,mode:0o700})
const browser=await chromium.launch({headless:true}),captures=[]
try{
  for(const candidate of ['patio','umbral']){
    for(const [name,route,width,height,action] of [
      ['catalog-390','#catalogo',390,844],['catalog-1280','#catalogo',1280,800],
      ['account-390','#cuenta',390,844,'error'],['recovery-390','#recuperar',390,844],['financial-320','#chapitas-muestra',320,844],
      ['admin-1280','#administracion',1280,800],['admin-390','#administracion',390,844],['admin-320','#administracion',320,844],
      ['rebulu-normal','#practica/rebulu',390,844,'rebulu-normal'],['rebulu-reduced','#practica/rebulu',390,844,'rebulu-reduced'],['rebulu-1280','#practica/rebulu',1280,800,'rebulu-desktop'],
      ['bolas-normal','#practica/que-bolas',390,844,'bolas-normal'],['bolas-reduced','#practica/que-bolas',390,844,'bolas-reduced'],['bolas-1280','#practica/que-bolas',1280,800,'bolas-desktop'],['bolas-landscape','#practica/que-bolas',844,390,'bolas-desktop'],
    ]){
      const page=await browser.newPage({viewport:{width,height},locale:'es-VE',reducedMotion:action?.endsWith('reduced')?'reduce':'no-preference'})
      const errors=[];page.on('pageerror',error=>errors.push(error.message))
      if(action?.startsWith('rebulu')||action?.startsWith('bolas')){await page.clock.install({time:new Date('2026-11-11T12:00:00Z')});await page.clock.pauseAt(new Date('2026-11-11T12:00:00.010Z'))}
      await page.goto(base.href);await page.getByText('Revisar estados',{exact:true}).click();await page.locator('#identity-candidate').selectOption(candidate)
      if(action?.startsWith('rebulu'))await page.locator('#practice-fixture').selectOption('specials')
      if(action?.startsWith('bolas'))await page.locator('#bolas-fixture').selectOption('match-drop')
      await page.getByText('Revisar estados',{exact:true}).click()
      if(route!=='#catalogo')await page.evaluate(hash=>{location.hash=hash},route)
      if(action==='error')await page.getByRole('button',{name:'Entrar',exact:true}).click()
      if(action?.startsWith('rebulu')){
        await expect(page.locator('#rebulu-start')).toBeEnabled();await page.locator('#rebulu-start').click();await page.clock.runFor(50)
        if(!action.endsWith('desktop')){const board=page.locator('#rebulu-board');for(let i=0;i<4;i++)await board.press('ArrowDown');for(let i=0;i<3;i++)await board.press('ArrowRight');await board.press('Enter');await page.clock.runFor(32)}
      }
      if(action?.startsWith('bolas')){
        await expect(page.locator('#bolas-start')).toBeEnabled();await page.locator('#bolas-start').click();await page.clock.runFor(50)
        if(!action.endsWith('desktop')){await page.locator('#bolas-left').click();await page.locator('#bolas-left').click();await page.locator('#bolas-fire').click();await page.clock.runFor(120)}
      }
      await page.evaluate(()=>document.fonts.ready)
      for(const image of await page.locator('main img').all())await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true)
      await page.evaluate(()=>window.scrollTo(0,0))
      const path=join(output,`${candidate}-${name}.png`);await page.screenshot({path,fullPage:true})
      const fullHeight=await page.evaluate(()=>Math.max(document.documentElement.scrollHeight,innerHeight))
      if(errors.length)throw Error(errors.join('\n'))
      captures.push({candidate,name,route,viewport:{width,height},fullPage:{width,height:fullHeight},motion:action?.endsWith('reduced')?'reduce':'no-preference',fixture:action?.startsWith('rebulu')?'specials':action?.startsWith('bolas')?'match-drop':null,scope:'Actual local page/static frame, not performance or listening evidence',pngSha256:hash(await readFile(path))})
      await page.close()
    }
  }
  await writeFile(join(output,'capture-manifest.json'),JSON.stringify({schema:1,browser:browser.version(),captureBuildFingerprint:hash(JSON.stringify(build)),captureBuild:build,sources,captures},null,2),{mode:0o600})
  console.log(`Captured ${captures.length} real current player pages into ${output}`)
}finally{await browser.close()}
