import {test,expect} from '@playwright/test'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
test.skip(process.env.STANDALONE_REVIEW!=='1','Owned standalone context-lifetime regression only')
if(process.env.STANDALONE_REVIEW==='1'&&!process.env.BASE_URL)throw Error('Owned BASE_URL required')
const coverage=process.env.STANDALONE_COVERAGE_DIR
test.beforeEach(async({page})=>{if(coverage)await page.coverage.startJSCoverage({resetOnNavigation:false})})
test.afterEach(async({page},info)=>{if(!coverage)return;mkdirSync(coverage,{recursive:true,mode:0o700});writeFileSync(resolve(coverage,`${info.title.replace(/[^a-z0-9]+/gi,'-')}.json`),JSON.stringify({status:info.status,entries:await page.coverage.stopJSCoverage()}),{mode:0o600})})

test('rendered transient contexts expire and cancel while cached pieces survive until their owner disposes',async({page})=>{
  test.setTimeout(60_000)
  await page.addInitScript(()=>{(window as any).__apps=[];(window as any).__PIXI_APP_INIT__=(app:any)=>(window as any).__apps.push(app)})
  await page.clock.install()
  for(const candidate of ['patio','umbral'])for(const reduced of [false,true]){
    await page.clock.resume()
    await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    await page.goto('/');await page.getByText('Revisar estados',{exact:true}).click()
    await page.locator('#identity-candidate').selectOption(candidate);await page.locator('#practice-fixture').selectOption('specials')
    await page.getByRole('link',{name:'Practicar Rebulú',exact:true}).click();await expect(page.locator('#rebulu-start')).toBeEnabled()
    await page.getByRole('button',{name:'Empezar práctica',exact:true}).click()
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1000)))
    await page.evaluate(()=>{
      const app=(window as any).__apps.at(-1),board=app.stage.children[0],pieces=board.children.find((n:any)=>n.label==='rebulu-pieces'),context=pieces.children[0].context
      ;(window as any).__probe={app,context,cachedDestroyEvents:0,siblings:pieces.children.filter((p:any)=>p.context===context).length,transients:[]}
      context.on('destroy',()=>{(window as any).__probe.cachedDestroyEvents++})
    })
    expect(await page.evaluate(()=>(window as any).__probe.siblings)).toBeGreaterThan(1)
    const board=page.locator('#rebulu-board'),restart=page.locator('#rebulu-restart')
    const power=async()=>{for(let i=0;i<4;i++)await board.press('ArrowDown');for(let i=0;i<3;i++)await board.press('ArrowRight');await board.press('Enter');await page.clock.runFor(32)}
    const capture=async(label:string)=>{
      const facts=await page.evaluate(label=>{
        const probe=(window as any).__probe,root=probe.app.stage.children[0].children.find((n:any)=>n.label===label),contexts=new Set<any>()
        const visit=(node:any)=>{if(node.context)contexts.add(node.context);for(const child of node.children??[])visit(child)};for(const child of root.children)visit(child)
        probe.transients=[...contexts].map(context=>{const entry={context,destroyEvents:0};context.on('destroy',()=>{entry.destroyEvents++});return entry})
        return probe.transients.map((entry:any)=>({instructions:entry.context.instructions.length,registered:!!probe.app.renderer.graphicsContext._gpuContextHash[entry.context.uid]}))
      },label)
      expect(facts.length).toBeGreaterThan(0);expect(facts.every(f=>f.instructions>0&&f.registered)).toBe(true)
    }
    const released=async()=>{
      const facts=await page.evaluate(()=>{const p=(window as any).__probe;return {released:p.transients.every((e:any)=>e.context.instructions===null&&e.destroyEvents===1&&!p.app.renderer.graphicsContext._gpuContextHash[e.context.uid]),cachedAlive:p.context.instructions?.length>0&&p.cachedDestroyEvents===0,shared:p.app.stage.children[0].children.find((n:any)=>n.label==='rebulu-pieces').children.filter((s:any)=>s.context===p.context).length}})
      expect(facts.released).toBe(true);expect(facts.cachedAlive).toBe(true);expect(facts.shared).toBeGreaterThan(0)
    }
    await power();await capture(reduced?'rebulu-static-feedback':'rebulu-effects')
    await page.clock.runFor(reduced?140:1200);await released()
    await restart.press('Enter');await restart.press('Enter');await power();await capture(reduced?'rebulu-static-feedback':'rebulu-effects')
    await restart.press('Enter');await released()
    await board.press('Enter');await board.press('ArrowRight');await board.press('Enter');await page.clock.runFor(32)
    await capture('rebulu-static-feedback');await page.clock.runFor(140);await released()
    await restart.press('Enter');await board.press('Enter');await board.press('ArrowRight');await board.press('Enter');await page.clock.runFor(32)
    await capture('rebulu-static-feedback');await restart.press('Enter');await released()
    await page.getByRole('link',{name:'Salir de práctica',exact:true}).press('Enter')
    expect(await page.evaluate(()=>{const p=(window as any).__probe;return p.context.instructions===null&&p.cachedDestroyEvents===1&&!p.app.stage&&!p.app.renderer&&!p.app.ticker})).toBe(true)
  }
})
