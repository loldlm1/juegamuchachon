import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bolasPresentation} from './bolas-art.ts'
import {shoot} from '../../../assets/js/bolas/engine.ts'
import {reviewBolasState} from './bolas-fixtures.ts'
import {customKeys} from './bolas-model.ts'
test('native contexts retain common centred bounds and dispose their cache after sprite teardown',()=>{
 const original=globalThis.getComputedStyle
 globalThis.getComputedStyle=(()=>({getPropertyValue:()=> '#103C3D'})) as any
 try{for(const candidate of ['patio','umbral'] as const){
  const stages:string[]=[],view=bolasPresentation({} as HTMLElement,{candidate,game:'que-bolas',reducedMotion:false},stage=>stages.push(stage))
  const sprites=[...customKeys,'super' as const].map(key=>view.counter(key))
  for(const sprite of sprites){const b=sprite.getLocalBounds();assert.equal(b.minX,-15.45);assert.equal(b.maxX,15.45);assert.equal(b.minY,-15.45);assert.equal(b.maxY,15.45)}
  const duplicate=view.counter('red');assert.equal((duplicate as any).context,(sprites[2] as any).context)
  const launcher=view.launcher();assert.ok(launcher.base.getLocalBounds().width<=52);assert.ok(launcher.barrel.getLocalBounds().width<49)
  const clear=shoot(reviewBolasState('match-drop',17),-Math.PI/2-2*.07).action!
  assert.equal(view.effect?.(clear),undefined)
  const row=shoot(reviewBolasState('super',17),-Math.PI/2-3*.07).action!
  const feedback=view.effect?.(row);assert.ok(feedback);assert.equal(feedback.label,'confirmed-bolas-power-feedback')
  // Independent fixture has its activated super and cleared victims on row0 at worldY−925.
  // The arriving shot is row1, so an accent at attached.y is incorrect.
  const region=feedback.getLocalBounds();assert.ok(region.minY<=-925&&region.maxY>=-925,'super accent crosses the confirmed clearing row')
  assert.ok(region.minY>=-932.01&&region.maxY<=-917.99,'super accent stays bounded around row0')
  const timer=shoot(reviewBolasState('timer',17),-Math.PI/2-3*.07).action!,freeze=view.effect?.(timer);assert.ok(freeze)
  view.stage?.('contact',row);assert.deepEqual(stages,['contact'])
  const context=(duplicate as any).context
  for(const item of [...sprites,duplicate,launcher.base,launcher.barrel,feedback,freeze])item.destroy({children:true})
  assert.ok(context.instructions.length>0);view.dispose();view.dispose();assert.equal(context.instructions,null)
 }}finally{globalThis.getComputedStyle=original}
})
