import test from 'node:test';
import assert from 'node:assert/strict';
import {loginOwner} from '../../deployment/acceptance/bootstrap.mjs';

test('owner page observer sees an initial navigation error and failed login closes its context',async()=>{
  const handlers=new Map();let seen=0,closed=0;
  const page={on:(name,handler)=>handlers.set(name,handler),goto:async()=>{handlers.get('pageerror')?.(new Error('dummy initial page error'));throw new Error('dummy navigation failure');}};
  const context={newPage:async()=>page,close:async()=>closed++};
  const browser={newContext:async()=>context};
  await assert.rejects(loginOwner({browser,access:{url:'https://juegamuchachon-staging.duckdns.org',username:'dummy',password:'dummy'},state:{owner:{}},onPage:page=>page.on('pageerror',()=>seen++)}),/acceptance_owner_password_failed/);
  assert.equal(seen,1);assert.equal(closed,1);
});
