import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ballShapes,launcherShapes,shapesSvg,customKeys} from './bolas-model.ts'
test('all live bodies share a circular 15.45-unit silhouette and remain transparent outside it',()=>{
 for(const candidate of ['patio','umbral'] as const)for(const key of [...customKeys,'super'] as const){
  const shapes=ballShapes(candidate,key)
  assert.ok(shapes.length>=5,`${candidate}/${key} has material and distinct stamp`)
  assert.deepEqual(shapes[0].circle,[0,0,15.45])
  for(const s of shapes){const edge=(s.width??0)/2
   if(s.circle)assert.ok(Math.hypot(s.circle[0],s.circle[1])+s.circle[2]+edge<=15.451)
   if(s.points)for(let i=0;i<s.points.length;i+=2)assert.ok(Math.hypot(s.points[i],s.points[i+1])+edge<=15.451)
  }
  assert.match(shapesSvg(shapes),/<circle/)
 }
})
test('ordinary stamps are distinct and super keeps its explicit functional palette',()=>{
 for(const candidate of ['patio','umbral'] as const){
  const stamps=customKeys.map(key=>JSON.stringify(ballShapes(candidate,key).slice(-3)))
  assert.equal(new Set(stamps).size,6)
  const functional=shapesSvg(ballShapes(candidate,'super'))
  assert.match(functional,/#10132D/);assert.match(functional,/#F7F9FF/)
  const launcher=launcherShapes(candidate)
  assert.ok(launcher.base.some(s=>s.rect?.join(',')==='-26,-12,52,36,9'))
  assert.ok(launcher.barrel.some(s=>s.rect?.join(',')==='0,-8,47,16,4'))
 }
 assert.notEqual(shapesSvg(ballShapes('patio','green')),shapesSvg(ballShapes('umbral','green')))
})
test('freeze branches open toward the six ray tips and the functional super retains an inset light perimeter',()=>{
 for(const candidate of ['patio','umbral'] as const){
  const branches=ballShapes(candidate,'timer').filter(s=>s.width===1.4)
  assert.equal(branches.length,12)
  for(const branch of branches){const [x,y,tx,ty]=branch.points!;assert.ok(tx*x+ty*y>x*x+y*y,'snowflake branch points outward, away from the centre')}
  assert.ok(ballShapes(candidate,'super').some(s=>s.circle&&s.circle[2]<13&&s.stroke==='#F7F9FF'),'second functional light perimeter')
 }
})
