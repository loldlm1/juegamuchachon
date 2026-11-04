import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,chmodSync,symlinkSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {credentialPath,readStagingAgentState,writeStagingAgentState,withStagingAgentLock,withStagingAgent} from '../../deployment/acceptance/staging-agent.mjs';

const identity={schema:'jm-staging-agent-v1',environment:'staging',origin:'https://juegamuchachon-staging.duckdns.org',email:'staging-agent@juegamuchachon.invalid',username:'staging_agent',id:42,emailVerificationSource:'staging_agent',password:'synthetic private agent password',secret:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',recoveryCodes:[],lastStep:0};
function fixture(){const dir=mkdtempSync(join(tmpdir(),'jm-persistent-agent-'));return {dir,file:join(dir,'state.json'),close(){rmSync(dir,{recursive:true,force:true});}};}

test('credential pointer follows the active Codex home',()=>{
  assert.equal(credentialPath({CODEX_HOME:'/private/agent-home'}),'/private/agent-home/credentials/juegamuchachon/staging-agent.json');
});
test('persistent private state rejects public files, symlinks and exposed directories',()=>{
  const f=fixture();try{
    writeStagingAgentState(f.file,identity);assert.deepEqual(readStagingAgentState(f.file),identity);
    chmodSync(f.file,0o644);assert.throws(()=>readStagingAgentState(f.file),/private_staging_agent_state_required/);
    chmodSync(f.file,0o600);symlinkSync(f.file,join(f.dir,'link.json'));
    assert.throws(()=>readStagingAgentState(join(f.dir,'link.json')),/private_staging_agent_state_required/);
    chmodSync(f.dir,0o755);assert.throws(()=>readStagingAgentState(f.file),/private_staging_agent_directory_required/);
  }finally{f.close();}
});
test('only the bound staging technical identity and bounded private credentials are accepted',()=>{
  const f=fixture();try{
    for(const patch of [{origin:'https://juegamuchachon.duckdns.org'},{environment:'production'},{email:'owner@realmail.com'},{emailVerificationSource:'smtp'},{username:'another'},{id:0},{password:'short'},{secret:'bad'},{lastStep:1e12}]){
      assert.throws(()=>writeStagingAgentState(f.file,{...identity,...patch}),/invalid_staging_agent_state/);
    }
    writeFileSync(f.file,JSON.stringify({...identity,environment:'production'}),{mode:0o600});
    assert.throws(()=>readStagingAgentState(f.file),/invalid_staging_agent_state/);
  }finally{f.close();}
});
test('the private operation lock serializes TOTP login and refuses stale locks without deleting them',async()=>{
  const f=fixture();try{
    writeStagingAgentState(f.file,identity);
    await withStagingAgentLock(f.file,async()=>{
      assert.ok(existsSync(f.file+'.lock'));
      await assert.rejects(()=>withStagingAgentLock(f.file,async()=>assert.fail('overlapping operation')),/staging_agent_busy/);
    });
    assert.equal(existsSync(f.file+'.lock'),false);
    writeFileSync(f.file+'.lock','stale',{mode:0o600});
    await assert.rejects(()=>withStagingAgentLock(f.file,async()=>{}),/staging_agent_busy/);
    assert.ok(existsSync(f.file+'.lock'));
  }finally{f.close();}
});
test('invalid target state refuses login before opening any browser and releases its lock',async()=>{
  const f=fixture();try{
    writeFileSync(f.file,JSON.stringify({...identity,origin:'http://unsafe.invalid'}),{mode:0o600});
    const browser={newContext(){assert.fail('unsafe browser opened');}};
    await assert.rejects(()=>withStagingAgent({browser,statePath:f.file,operation:async()=>{}}),/invalid_staging_agent_state/);
    assert.equal(existsSync(f.file+'.lock'),false);
  }finally{f.close();}
});

test('private state remains outside Git including disguised paths and other worktrees',()=>{
  const local=mkdtempSync(join(process.cwd(),'..private-'));
  const f=fixture();try{
    assert.throws(()=>writeStagingAgentState(join(local,'state.json'),identity),/private_staging_agent_directory_required/);
    writeFileSync(join(f.dir,'.git'),'gitdir: /private/another-worktree');
    mkdirSync(join(f.dir,'credentials'),{mode:0o700});
    assert.throws(()=>writeStagingAgentState(join(f.dir,'credentials/state.json'),identity),/private_staging_agent_directory_required/);
  }finally{rmSync(local,{recursive:true,force:true});f.close();}
});
