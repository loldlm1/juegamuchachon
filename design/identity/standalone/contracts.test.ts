import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readCandidate,candidateAsset} from './candidates.ts'
import {readRoute,readArtworkFixture} from './contracts.ts'

test('only local selected journeys replace a mounted view; anchors and unknown input retain it',()=>{
  assert.equal(readRoute(''),'catalog')
  assert.equal(readRoute('#catalogo','practice'),'catalog')
  assert.equal(readRoute('#juego/culebreo'),'culebreo')
  assert.equal(readRoute('#practica/rebulu'),'practice')
  assert.equal(readRoute('#main','practice'),'practice')
  assert.equal(readRoute('#<script>alert(1)</script>','culebreo'),'culebreo')
})
test('artwork states are allowlisted and unknown reviewer input returns to real loading',()=>{
  assert.equal(readArtworkFixture('loading'),'loading')
  assert.equal(readArtworkFixture('failure'),'failure')
  assert.equal(readArtworkFixture('natural'),'natural')
  assert.equal(readArtworkFixture('https://example.invalid/image'),'natural')
})

test('unknown candidate values cannot become resource paths or a third theme',()=>{
  assert.equal(readCandidate('umbral').id,'umbral')
  assert.equal(readCandidate('patio').id,'patio')
  assert.equal(readCandidate('../../private').id,'patio')
  assert.equal(readCandidate('https://example.invalid').id,'patio')
})

test('each selected native/art role stays in the canonical local candidate exports',()=>{
  for(const id of ['patio','umbral'] as const){
    for(const kind of ['host','culebreo','wordmark','wordmark-inverse','symbol','favicon','rebulu-vignette','bolas-vignette'] as const){
      const path=candidateAsset(id,kind)
      assert.ok(path.startsWith(`./exports/spec132/${id}-`))
      assert.ok(path.endsWith(kind==='host'||kind==='culebreo'?'.webp':'.svg'))
    }
  }
})
