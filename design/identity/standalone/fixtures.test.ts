import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readPracticeFixture} from './fixtures.ts'

test('unrecognised local fixture selection falls back to ordinary random practice',()=>{
  for(const id of ['', 'competitive-seed', '<script>']){
    const fixture=readPracticeFixture(id)
    assert.equal(fixture.id,'natural');assert.equal(fixture.seed,undefined);assert.equal(fixture.failFirstStart,false)
  }
})
test('explicit local fixtures keep the repeatable cascade and one-start failure separate',()=>{
  assert.equal(readPracticeFixture('repeatable').seed,7)
  assert.equal(readPracticeFixture('repeatable').failFirstStart,false)
  assert.equal(readPracticeFixture('startup-error').seed,7)
  assert.equal(readPracticeFixture('startup-error').failFirstStart,true)
})
