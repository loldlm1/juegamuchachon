import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Container,Graphics,GraphicsContext} from 'pixi.js'
import {clearPresentationEffects} from './scene.ts'
test('transient contact/power resources release unique contexts while the projectile keeps the shared cache',()=>{
 const layer=new Container(),shared=new GraphicsContext().circle(0,0,15).fill('#fff'),projectile=new Graphics({context:shared})
 const contact=new Graphics().circle(0,0,20).stroke({color:'#fff',width:2}),power=new Container(),powerMark=new Graphics().circle(0,0,30).stroke({color:'#fff',width:2})
 const contactContext=contact.context,powerContext=powerMark.context
 power.addChild(powerMark);layer.addChild(projectile,contact,power)
 clearPresentationEffects(layer,new Set([contact,power]))
 assert.equal(contactContext.instructions,null);assert.equal(powerContext.instructions,null)
 assert.ok(shared.instructions.length>0);assert.equal(layer.children.length,0)
 clearPresentationEffects(layer,new Set());shared.destroy();layer.destroy()
})
