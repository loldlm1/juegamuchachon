import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

// Exercise the actual test-only Elixir clock without starting Phoenix or PostgreSQL.
function clock(database, paired, offset, code){
 const directory=mkdtempSync(join(tmpdir(),'bolas-clock-'))
 const path=join(directory,'offset')
 writeFileSync(path,String(offset),{mode:0o600})
 try{return spawnSync('elixir',['-r','test/e2e/support/bolas_harness.ex','-e',code],{encoding:'utf8',env:{...process.env,ERL_FLAGS:'+S 4:4',PGDATABASE:database,E2E_BOLAS_DOMAIN_CLOCK:paired,E2E_BOLAS_CLOCK_FILE:path}})}finally{rmSync(directory,{recursive:true})}
}
test('T11 pairs historical domain time and runtime elapsed under the exact owned database',()=>{
 const r=clock('juegamuchachon_e2e_spec117_i128','1',30000,`
  alias Juegamuchachon.BolasBrowserHarness.Clock
  now = DateTime.utc_now(:second)
  true = abs(DateTime.diff(Clock.utc_now(), now, :millisecond) + 150_000) < 2000
  true = abs(Clock.monotonic_ms() - System.monotonic_time(:millisecond) - 30_000) < 1000
 `)
 assert.equal(r.status,0,`paired clock failed: ${r.stderr.includes('UndefinedFunctionError')?'missing domain clock':r.stderr.includes('MatchError')?'ownership or chronology mismatch':'runtime error'}`)
})
test('original T10 monotonic clock remains available without domain clock selection',()=>{
 const r=clock('juegamuchachon_e2e_spec117_i127','0',0,'Juegamuchachon.BolasBrowserHarness.Clock.monotonic_ms()')
 assert.equal(r.status,0)
})
test('foreign databases, unselected domain time and invalid offsets fail closed',()=>{
 for(const [db,paired,offset,method] of [
  ['juegamuchachon_e2e_spec117_other','1',0,'monotonic_ms'],
  ['juegamuchachon_e2e_spec117_i127','1',0,'utc_now'],
  ['juegamuchachon_e2e_spec117_i128','0',0,'utc_now'],
  ['juegamuchachon_e2e_spec117_i128','1',180001,'monotonic_ms'],
 ])assert.notEqual(clock(db,paired,offset,`Juegamuchachon.BolasBrowserHarness.Clock.${method}()`).status,0)
})

test('T08 adoption uses its own exact paired-clock database and rejects an unselected pair',()=>{
 assert.equal(clock('juegamuchachon_e2e_spec148_t08','1',30000,'Juegamuchachon.BolasBrowserHarness.Clock.utc_now()').status,0)
 assert.equal(clock('juegamuchachon_e2e_spec148_t08','1',30000,'Juegamuchachon.BolasBrowserHarness.Clock.monotonic_ms()').status,0)
 assert.notEqual(clock('juegamuchachon_e2e_spec148_t08','0',0,'Juegamuchachon.BolasBrowserHarness.Clock.monotonic_ms()').status,0)
})
