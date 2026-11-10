import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {runCombinedFixture} from './combined_fixture.mjs'

test('successful owned fixture output remains available for its receipt',()=>{
 const output=runCombinedFixture(process.execPath,['-e','process.stdout.write(\'BOLAS_NATIVE:{"ok":true}\\n\')'],{phase:'fixture:seed',deadline:performance.now()+5000})
 assert.equal(output,'BOLAS_NATIVE:{"ok":true}\n')
})

test('owned child failures disclose only their safe phase and classification',()=>{
 assert.throws(()=>runCombinedFixture(process.execPath,['-e','process.stdout.write("private-output");process.stderr.write("private-error");process.exit(7)'],{phase:'fixture:proof',deadline:performance.now()+5000}),error=>{
  assert.equal(error.message,'Fixture failed: fixture:proof (child failed)')
  assert.doesNotMatch(error.stack,/private-output|private-error|process\.exit|execPath/)
  assert.equal(error.stdout,undefined);assert.equal(error.stderr,undefined);assert.equal(error.cause,undefined)
  return true
 })
})

test('remaining case deadline kills and reaps a child that ignores SIGTERM',()=>{
 const directory=mkdtempSync(join(tmpdir(),'combined-fixture-')),pidPath=join(directory,'pid')
 try{
  // Self-exit keeps the pre-fix RED bounded; the fixed helper must kill sooner.
  const code='require("node:fs").writeFileSync(process.argv[1],String(process.pid),{mode:0o600});process.on("SIGTERM",()=>{});setTimeout(()=>process.exit(0),1500)'
  assert.throws(()=>runCombinedFixture(process.execPath,['-e',code,pidPath],{phase:'fixture:account',deadline:performance.now()+500}),{message:'Fixture failed: fixture:account (deadline exceeded)'})
  const pid=Number(readFileSync(pidPath,'utf8'))
  assert.throws(()=>process.kill(pid,0),{code:'ESRCH'})
 }finally{rmSync(directory,{recursive:true,force:true})}
})

test('an exhausted case budget rejects before launching a child',()=>{
 const directory=mkdtempSync(join(tmpdir(),'combined-fixture-')),marker=join(directory,'launched')
 try{
  assert.throws(()=>runCombinedFixture(process.execPath,['-e','require("node:fs").writeFileSync(process.argv[1],"launched")',marker],{phase:'fixture:settled',deadline:performance.now()-1}),{message:'Fixture failed: fixture:settled (case budget exhausted)'})
  assert.equal(existsSync(marker),false)
 }finally{rmSync(directory,{recursive:true,force:true})}
})
