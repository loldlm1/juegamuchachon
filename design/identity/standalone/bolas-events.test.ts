import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shotEvents} from './bolas-events.ts'
import {createState,position,attach,type BubbleKey} from '../../../assets/js/bolas/engine.ts'
const bank=JSON.parse(readFileSync(new URL('../../../test/fixtures/bolas-rules.json',import.meta.url),'utf8'))
test('actual contact clear and unsupported stages expose only observed outcome facts',()=>{
 for(const f of bank.attachments){
  const s={...createState(17),balls:[],topParity:0,pressureStarted:true,rowElapsedMs:3000,...f.precondition}
  s.balls=f.cells.map(([i,j,key]:[number,number,BubbleKey],n:number)=>({id:n+1,i,j,key,...position(s,i,j)}));s.nextId=s.balls.length+1
  const a=attach(s,...f.shot).action!
  assert.deepEqual(shotEvents('contact',a),[{type:'placement'}],f.name)
  const clear=shotEvents('clear',a),special=clear.filter(e=>e.type==='special')
  assert.deepEqual(special,a.powers.length?[{type:'special',kind:[...new Set(a.powers)].join('+')}]:[],f.name)
  const removed=a.matched.length+a.destroyed.length
  assert.deepEqual(clear.filter(e=>e.type==='match'),removed?[{type:'match',count:removed}]:[],f.name)
  assert.deepEqual(shotEvents('drop',a),a.detached.length?[{type:'drop',count:a.detached.length}]:[],f.name)
  assert.ok(!clear.some(e=>['cascade','select','shot'].includes(e.type)),f.name)
 }
})
