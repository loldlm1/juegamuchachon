import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,statSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {totp,savePrivate,actorContext} from '../../deployment/acceptance/bootstrap.mjs';
test('Authenticator uses standard SHA1 TOTP vectors, not a server bypass',()=>{
  const key='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
  assert.equal(totp(key,59000),'287082');assert.equal(totp(key,1111111109000),'081804');assert.throws(()=>totp('invalid',0));
});
test('private owner state is atomically replaced without widening permissions',()=>{
  const dir=mkdtempSync(join(tmpdir(),'jm-acceptance-state-'));const file=join(dir,'state.json');
  try{savePrivate(file,{version:1});savePrivate(file,{version:2});assert.equal(statSync(file).mode&0o077,0);assert.deepEqual(JSON.parse(readFileSync(file)),{version:2});}finally{rmSync(dir,{recursive:true});}
});
test('browser context rejects production and unsafe TLS before opening a browser',async()=>{
  const browser={newContext(){throw new Error('browser_should_not_open');}};
  await assert.rejects(()=>actorContext(browser,{url:'https://juegamuchachon.duckdns.org'}),/invalid_acceptance_origin/);
  await assert.rejects(()=>actorContext(browser,{url:'https://juegamuchachon-staging.duckdns.org'},{localFixture:true}),/invalid_acceptance_origin/);
});
test('public staging browser ignores retired gateway credentials',async()=>{
  const browser={async newContext(options){return options;}};
  const options=await actorContext(browser,{url:'https://juegamuchachon-staging.duckdns.org',username:'old-operator',password:'synthetic-old-secret'});
  assert.equal(options.baseURL,'https://juegamuchachon-staging.duckdns.org');
  assert.equal('httpCredentials' in options,false);
  assert.equal(options.ignoreHTTPSErrors,false);
});
