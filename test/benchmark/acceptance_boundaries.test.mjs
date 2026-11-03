import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as turn} from 'node:timers/promises';
import {openAdminAfterPassword} from '../../deployment/acceptance/bootstrap.mjs';
import {verifyPriorSessions,verifyRestore} from '../../deployment/acceptance/restore.mjs';

function deferred(){let resolve,reject;const promise=new Promise((ok,no)=>{resolve=ok;reject=no;});return{promise,resolve,reject};}
function delayedPasswordPage(){
  const response=deferred(),signedIn=deferred(),calls=[];
  const post={url:()=> 'https://juegamuchachon-staging.duckdns.org/users/log-in',request:()=>({method:()=> 'POST'}),status:()=>302};
  const page={
    locator(selector){
      if(selector==='#login_form_password')return{getByRole:()=>({click:async()=>{calls.push('submit');}})};
      if(selector==='a[href="/users/settings"]')return{waitFor:async()=>{await signedIn.promise;calls.push('signed-in');}};
      throw new Error('unexpected_locator');
    },
    waitForResponse:async predicate=>{await response.promise;assert.equal(predicate(post),true);calls.push('http-login');return post;},
    goto:async path=>{assert.equal(path,'/admin');calls.push('admin');},
  };
  return{page,response,signedIn,calls,post};
}

test('admin navigation waits for delayed login POST and signed-in document',async()=>{
  const p=delayedPasswordPage(),finished=openAdminAfterPassword(p.page);
  await turn();assert.ok(p.calls.includes('submit'));assert.ok(!p.calls.includes('admin'));
  p.response.resolve();await turn();assert.ok(!p.calls.includes('admin'));
  p.signedIn.resolve();await finished;
  assert.deepEqual(p.calls,['submit','http-login','signed-in','admin']);
});

test('restored normal sessions survive sudo expiry without granting admin access',async()=>{
  const actors=[{email:'one@example.test',username:'one'},{email:'two@example.test',username:'two'}],calls=[];
  const cookies=actors.map((_,i)=>[{name:'__Host-jm_staging_session',value:'dummy'+i}]);
  const client={http:async(path,cookie)=>{
    calls.push(path);const actor=actors[cookie.endsWith('0')?0:1];
    return{response:path==='/users/settings'?'HTTP/1.1 302 Found\r\nLocation: /users/log-in\r\n\r\n':'HTTP/1.1 200 OK\r\n\r\n<span id="public-username">'+actor.username+'</span>'};
  }};
  assert.equal(await verifyPriorSessions(client,actors,cookies),2);
  assert.deepEqual(calls,['/saldo','/saldo']);
});

test('failed restore stops the prepared database and preserves primary failure/storage/source',async()=>{
  const calls=[],failure=new Error('invalid_backup');
  const client={expected:{docker_image_id:'dummy',image_config_digest:'dummy'},restore:async action=>{calls.push(action);if(action==='restore')throw failure;}};
  await assert.rejects(()=>verifyRestore({client}),error=>error===failure);
  assert.deepEqual(calls,['prepare','restore','stop']);
});

test('rejected login does not navigate to administration',async()=>{
  const p=delayedPasswordPage();p.post.status=()=>429;
  const finished=openAdminAfterPassword(p.page);p.response.resolve();
  await assert.rejects(finished,/normal_password_login_rejected/);
  assert.ok(!p.calls.includes('admin'));
});

test('login redirect without authenticated document does not grant the next step',async()=>{
  const p=delayedPasswordPage(),failure=new Error('signed_in_document_missing');
  const finished=openAdminAfterPassword(p.page);p.response.resolve();await turn();p.signedIn.reject(failure);
  await assert.rejects(finished,error=>error===failure);assert.ok(!p.calls.includes('admin'));
});

test('ordinary session proof still rejects invalid or foreign cookies',async()=>{
  const actor=[{email:'owner@example.test',username:'owner'}],cookie=[[{name:'__Host-jm_staging_session',value:'dummy'}]];
  for(const response of ['HTTP/1.1 302 Found\r\nLocation: /users/log-in\r\n\r\n','HTTP/1.1 200 OK\r\n\r\n<span id="public-username">other</span>']){
    await assert.rejects(()=>verifyPriorSessions({http:async()=>({response})},actor,cookie),/restore_prior_session_invalid/);
  }
  await assert.rejects(()=>verifyPriorSessions({},actor,[[]]),/restore_cookie_missing/);
});

test('partial prepare failure attempts guarded clone stop without removing retained evidence',async()=>{
  const calls=[],failure=new Error('clone_prepare_health_failed');
  const client={expected:{docker_image_id:'dummy',image_config_digest:'dummy'},restore:async action=>{calls.push(action);throw action==='prepare'?failure:new Error('clone_not_prepared');}};
  await assert.rejects(()=>verifyRestore({client}),error=>error===failure);
  assert.deepEqual(calls,['prepare','stop']);
});

test('a failed clone stop preserves the original restore error',async()=>{
  const calls=[],failure=new Error('invalid_backup');
  const client={expected:{docker_image_id:'dummy',image_config_digest:'dummy'},restore:async action=>{calls.push(action);if(action==='restore')throw failure;if(action==='stop')throw new Error('stop_failed');}};
  await assert.rejects(()=>verifyRestore({client}),error=>error===failure);
  assert.deepEqual(calls,['prepare','restore','stop']);
});
