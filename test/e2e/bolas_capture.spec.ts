import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

test('archive pinned original-source Bolas idle output for local review',async({page,browser})=>{
 test.setTimeout(120000)
 const directory=process.env.BOLAS_VISUAL_DIR
 if(!directory)throw Error('Explicit private visual archive required')
 mkdirSync(directory,{recursive:true,mode:0o700})
 await registerAndConfirm(page,'bolas-capture')
 await page.addInitScript(()=>{(window as any).__bolasApps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__bolasApps.push(app)})
 await page.goto('/practica/que-bolas');await expect(page.locator('#bolas-start')).toBeEnabled()
 await page.evaluate(()=>{const app=(window as any).__bolasApps.at(-1);app.stop();app.render()})
 const narrow=process.env.BOLAS_CAPTURE_NARROW==='1'
 const captures=[]
 for(const [width,height]of (narrow?[[320,844],[390,844],[844,390]]:[[1280,800],[390,844],[320,844],[844,390]])){
  await page.setViewportSize({width,height});await page.evaluate(()=>document.fonts.ready)
  const filename=`bolas-${width}x${height}.png`
  await page.screenshot({path:join(directory,filename),fullPage:true})
  const styles=await page.evaluate(()=>({bodyFont:getComputedStyle(document.querySelector('#bolas-preview')!).fontSize,legendFont:getComputedStyle(document.querySelector('#bolas-controls')!).fontSize,overflow:document.documentElement.scrollWidth>innerWidth,actions:[...document.querySelectorAll('#bolas-restart,#bolas-exit,.bolas-aim-controls button')].map(e=>{const r=e.getBoundingClientRect();return {id:e.id,width:r.width,height:r.height,left:r.left,right:r.right}})}))
  if(narrow){expect(parseFloat(styles.bodyFont)).toBeGreaterThanOrEqual(14);expect(parseFloat(styles.legendFont)).toBeGreaterThanOrEqual(14);expect(styles.overflow).toBe(false)}
  captures.push({filename,viewport:{width,height},styles,document:await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}))})
 }
 writeFileSync(join(directory,'captures.json'),JSON.stringify({kind:'exact upstream-based Phoenix practice idle archive; source renderer stopped after readiness for static capture only',browser:browser.version(),captures},null,2),{mode:0o600})
})
