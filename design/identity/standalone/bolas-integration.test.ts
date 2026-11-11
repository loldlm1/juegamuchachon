import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readRoute} from './contracts.ts'
import {cueRecipe} from './audio.ts'
import {bolasCueRecipe} from './bolas-audio.ts'
import {feedbackLabel} from './sound-controls.ts'
test('Bolas has its own route, actual placement/drop semantics and finite game-specific shared audio',()=>{
 assert.equal(readRoute('#practica/que-bolas'),'bolas-practice')
 const events:any[]=[{type:'shot'},{type:'placement'},{type:'match',count:3},{type:'drop',count:2},{type:'special',kind:'bomb+super+timer'},{type:'round-start'},{type:'round-end'}]
 for(const candidate of ['patio','umbral'] as const)for(const event of events){
  const notes=cueRecipe(candidate,event,'que-bolas');assert.deepEqual(notes,bolasCueRecipe(candidate,event));assert.ok(notes.length>0)
  for(const n of notes){assert.ok(n.duration>0&&n.delay+n.duration<=.22);assert.ok(n.gain>0&&n.gain<=.085);assert.ok(n.frequency>30&&n.frequency<3000)}
 }
 assert.equal(feedbackLabel({type:'match',count:4},'que-bolas'),'Retiradas 4 bolas')
 assert.equal(feedbackLabel({type:'match',count:1},'que-bolas'),'Retirada 1 bola')
 assert.equal(feedbackLabel({type:'match',count:1},'rebulu'),'Retirada 1 pieza')
 assert.equal(feedbackLabel({type:'drop',count:1},'que-bolas'),'Se soltó 1 bola')
 assert.equal(feedbackLabel({type:'drop',count:2},'que-bolas'),'Se soltaron 2 bolas')
 assert.equal(feedbackLabel({type:'special',kind:'bomb+super+timer'},'que-bolas'),'Bomba + Limpiafila + Descenso congelado')
 assert.deepEqual(cueRecipe('patio',{type:'special',kind:'unknown'},'que-bolas'),[])
 assert.deepEqual(cueRecipe('patio',{type:'select'},'que-bolas'),[])
 assert.notDeepEqual(cueRecipe('patio',{type:'shot'},'que-bolas'),cueRecipe('umbral',{type:'shot'},'que-bolas'))
})
