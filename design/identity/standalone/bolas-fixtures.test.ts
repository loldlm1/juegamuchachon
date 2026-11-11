import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readBolasFixture,reviewBolasState,bolasFixtures} from './bolas-fixtures.ts'
import {shoot,advance} from '../../../assets/js/bolas/engine.ts'
test('review recipes use the actual solver, fixed timing and allowlisted ordinary fallback',()=>{
 assert.equal(readBolasFixture('untrusted').id,'natural');for(const f of bolasFixtures)assert.equal(readBolasFixture(f.id),f)
 const drop=shoot(reviewBolasState('match-drop',17),-Math.PI/2-2*.07).action!
 assert.equal(drop.matched.length,3);assert.equal(drop.detached.length,2);assert.equal(drop.scoreDelta,150);assert.deepEqual(drop.powers,[])
 const timer=shoot(reviewBolasState('timer',17),-Math.PI/2-3*.07)
 assert.deepEqual(timer.action!.powers,['timer']);assert.equal(timer.state.freezeMs,5000)
 const row=shoot(reviewBolasState('super',17),-Math.PI/2-3*.07).action!
 assert.deepEqual(row.powers,['super']);assert.ok(row.destroyed.some(b=>b.key==='bomb'))
 assert.equal(reviewBolasState('ending',17).remainingMs,1000)
 assert.equal(advance(reviewBolasState('loss',17),0).status,'lost')
 assert.deepEqual(reviewBolasState('startup-error',17),reviewBolasState('natural',17))
})
