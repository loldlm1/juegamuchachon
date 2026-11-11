import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {createServer} from 'node:http'
import {execFileSync} from 'node:child_process'
import {chromium} from '@playwright/test'

// Real unchanged scene/Pixi module in a disposable browser fixture. No app globals ship.
test('native Rebulú drawings, pointer intent, animation cancellation and startup cleanup', {timeout:90000}, async()=>{
  const root=resolve('.'),dir=await mkdtemp(join(tmpdir(),'rebulu-scene-'))
  const entry=join(dir,'fixture.ts'),bundle=join(dir,'fixture.js')
  const sanity=join(dir,'coverage_sanity.ts')
  await writeFile(sanity,`export function exercised(flag:boolean) {
  function uncalled() {
    return 'INNER MUST STAY UNCOVERED'
  }
  if(flag) {
    return 'BRANCH MUST STAY UNCOVERED'
  }
  return 'outer ran'
}
`)
  await writeFile(entry,`import {createBoardView} from ${JSON.stringify(join(root,'assets/js/rebulu/scene.ts'))}
import {newRound,SPECIAL} from ${JSON.stringify(join(root,'assets/js/rebulu/engine.ts'))}
import {exercised} from './coverage_sanity.ts'
Object.assign(window,{fixture:{createBoardView,newRound,SPECIAL,sanity:exercised(false)}})
`)
  execFileSync(join(root,'_build/esbuild-linux-x64'),[entry,'--bundle','--target=es2022','--format=esm','--sourcemap=inline',`--outfile=${bundle}`],{stdio:'pipe'})
  const source=await readFile(bundle,'utf8')
  const css=await readFile(join(root,'design/identity/tokens.css'),'utf8')
  const server=createServer((req,res)=>{
    if(req.url==='/fixture.js'){res.setHeader('Content-Type','application/javascript');res.end(source)}
    else {res.setHeader('Content-Type','text/html');res.end(`<style>${css}#board{width:350px;height:450px}</style><div id="board" tabindex="0"></div><script type="module" src="/fixture.js"></script>`)}
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const browser=await chromium.launch({headless:true})
  const context=await browser.newContext(),page=await context.newPage(),errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  try {
    await page.addInitScript(()=>{
      window.apps=[];window.__PIXI_APP_INIT__=app=>window.apps.push(app)
    })
    await page.coverage.startJSCoverage({resetOnNavigation:false})
    const url=`http://127.0.0.1:${server.address().port}`
    await page.goto(url)
    await page.waitForFunction(()=>window.fixture)
    const initial=await page.evaluate(async()=>{
      const {createBoardView,newRound,SPECIAL}=window.fixture,host=document.getElementById('board')
      window.choices=[];window.ticks=0
      window.view=await createBoardView(host,{choose:p=>window.choices.push(p),tick:()=>window.ticks++})
      window.round=newRound(7)
      window.round.grid[0]=[1,2,3,4,5,6,0]
      window.round.grid[1]=[SPECIAL.blast,SPECIAL.row,SPECIAL.column,SPECIAL.colour,1,2,3]
      window.view.draw(window.round)
      window.view.select({row:2,column:3},{row:2,column:3})
      const pieces=window.apps[0].stage.getChildByLabel('rebulu-pieces',true)
      return {pieces:pieces.children.length,stamps:pieces.children.slice(0,10).map(p=>p.children.length),sanity:window.fixture.sanity}
    })
    assert.equal(initial.pieces,62);assert.equal(initial.sanity,'outer ran')
    assert.ok(initial.stamps.every(n=>n>=2))
    const canvas=page.locator('canvas'),box=await canvas.boundingBox();assert.ok(box)
    const at=(column,row)=>({x:box.x+(column+.5)*50,y:box.y+(row+.5)*50})
    const start=at(2,2)
    await page.mouse.click(start.x,start.y)
    await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(start.x+20,start.y);await page.mouse.up()
    await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(start.x,start.y-20);await page.mouse.up()
    await page.mouse.click(start.x,start.y,{button:'right'})
    await page.mouse.move(start.x,start.y);await page.mouse.down()
    const beforeForeign=await page.evaluate(()=>window.choices.length)
    await canvas.dispatchEvent('pointerup',{pointerId:99,clientX:start.x,clientY:start.y})
    assert.equal(await page.evaluate(()=>window.choices.length),beforeForeign,'another pointer must not complete the active press')
    await canvas.dispatchEvent('pointerdown',{pointerId:99,button:0,clientX:start.x+50,clientY:start.y})
    await canvas.dispatchEvent('pointercancel',{pointerId:99})
    await page.mouse.up()
    await page.mouse.move(start.x,start.y);await page.mouse.down()
    await canvas.dispatchEvent('pointercancel',{pointerId:1})
    await page.mouse.up()
    const pointer=await page.evaluate(()=>({choices:window.choices,captured:document.querySelector('canvas').hasPointerCapture(1)}))
    assert.deepEqual(pointer.choices,[{row:2,column:2},{row:2,column:2},{row:2,column:3},{row:2,column:2},{row:1,column:2},{row:2,column:2}])
    assert.equal(pointer.captured,false)
    const animation=await page.evaluate(async()=>{
      const before=window.round,grid=before.grid.map(row=>row.slice())
      grid[0][6]=2
      const frames=[
        {kind:'swap',from:{row:0,column:0},to:{row:0,column:1},grid,score:0,popped:[]},
        {kind:'clear',grid,score:3,popped:[{position:{row:0,column:0}},{position:{row:0,column:6}}]},
        {kind:'fall',grid,score:3,popped:[],moves:[[{row:0,column:1},{row:1,column:1}]],spawned:[{row:0,column:1}]},
      ]
      await window.view.animate(frames,before)
      const pieces=window.apps[0].stage.getChildByLabel('rebulu-pieces',true)
      const complete=pieces.children.length===63&&pieces.children.every(p=>p.alpha===1)
      const old=window.view.animate(frames,before)
      window.view.cancel();window.view.draw(before)
      await old
      const afterCancel=pieces.children.length
      const pending=window.view.animate(frames,before)
      window.view.destroy();window.view.destroy();await pending
      return {complete,afterCancel,canvas:document.querySelectorAll('canvas').length,disposed:!window.apps[0].stage&&!window.apps[0].renderer&&!window.apps[0].ticker}
    })
    assert.deepEqual(animation,{complete:true,afterCancel:62,canvas:0,disposed:true})
    await page.emulateMedia({reducedMotion:'reduce'})
    const reduced=await page.evaluate(async()=>{
      const view=await window.fixture.createBoardView(document.getElementById('board'),{choose:()=>{},tick:()=>{}})
      const round=window.fixture.newRound(9)
      await view.animate([{kind:'swap',from:{row:0,column:0},to:{row:1,column:0},grid:round.grid,score:0,popped:[]},{kind:'clear',grid:round.grid,score:3,popped:[{position:{row:0,column:0}}]},{kind:'fall',grid:round.grid,score:3,popped:[]}],round)
      view.select({row:0,column:0},null);view.destroy()
      return document.querySelectorAll('canvas').length
    })
    assert.equal(reduced,0)
    const startup=await page.evaluate(async()=>{
      const host=document.getElementById('board'),append=host.append
      host.append=()=>{throw Error('owned host rejected canvas')}
      try {await window.fixture.createBoardView(host,{choose:()=>{},tick:()=>{}});return {rejected:false}}
      catch(error){return {rejected:error.message==='owned host rejected canvas',canvas:document.querySelectorAll('canvas').length}}
      finally {host.append=append}
    })
    assert.deepEqual(startup,{rejected:true,canvas:0})
    const entries=await page.coverage.stopJSCoverage()
    const captured=entries.filter(entry=>entry.url.endsWith('/fixture.js'))
    assert.equal(captured.length,1);assert.equal(captured[0].source,source)
    if(process.env.REBULU_COVERAGE_DIR)await writeFile(join(process.env.REBULU_COVERAGE_DIR,'scene-native.json'),JSON.stringify({kind:'isolated actual Pixi scene fixture',scriptPath:bundle,entries:captured}))
    assert.deepEqual(errors,[])
    // Separate WebGL-denied startup before any Pixi support cache exists.
    const denied=await context.newPage()
    await denied.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:original.call(this,type,...args)}
    })
    await denied.goto(url);await denied.waitForFunction(()=>window.fixture)
    assert.deepEqual(await denied.evaluate(async()=>{
      try{await window.fixture.createBoardView(document.getElementById('board'),{choose:()=>{},tick:()=>{}});return {rejected:false}}
      catch{return {rejected:true,canvas:document.querySelectorAll('canvas').length}}
    }),{rejected:true,canvas:0})
    await denied.close()
  } finally {
    await browser.close();await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true})
  }
})
