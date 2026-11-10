import {test,expect} from './support/private'
import {registerAndConfirm} from './support/player'
import {inspectBolasScene} from './support/bolas_scene'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

test('archive Bolas current idle output and seven native glyphs for director review',async({page,browser})=>{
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
  const styles=await page.evaluate(()=>({bodyFont:getComputedStyle(document.querySelector('#bolas-preview')!).fontSize,legendFont:getComputedStyle(document.querySelector('.bolas-legend')!).fontSize,overflow:document.documentElement.scrollWidth>innerWidth,actions:[...document.querySelectorAll('#bolas-restart,#bolas-exit,.bolas-aim-controls button')].map(e=>{const r=e.getBoundingClientRect();return {id:e.id,width:r.width,height:r.height,left:r.left,right:r.right}})}))
  if(narrow){expect(parseFloat(styles.bodyFont)).toBeGreaterThanOrEqual(14);expect(parseFloat(styles.legendFont)).toBeGreaterThanOrEqual(14);expect(styles.overflow).toBe(false)}
  captures.push({filename,viewport:{width,height},styles,document:await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}))})
 }
 if(!narrow){await page.setViewportSize({width:390,height:844});await inspectBolasScene(page,join(directory,'bolas-seven-glyphs-390.png'))}
 writeFileSync(join(directory,'captures.json'),JSON.stringify({kind:'actual current Phoenix idle page; private idle renderer stopped for static captures; actual ESM glyph fixture separately labelled',browser:browser.version(),captures,glyphs:narrow?undefined:{filename:'bolas-seven-glyphs-390.png',viewport:{width:390,height:844},kind:'controlled actual native renderer fixture, not an opening board or gameplay outcome'}},null,2),{mode:0o600})
})
