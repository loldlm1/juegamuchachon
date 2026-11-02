import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {request} from '@playwright/test';
import {getResponse,readHTML,postForm,requestDiagnostic} from '../../deployment/benchmark/requests.mjs';

async function fixture(t,handler,timeout=2000){
  const server=createServer((req,res)=>{Promise.resolve(handler(req,res)).catch(()=>res.destroy());});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const api=await request.newContext({baseURL:`http://127.0.0.1:${server.address().port}`,timeout});
  t.after(async()=>{await api.dispose();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
  return {request:api};
}

test('pinned SDK retries one reset GET and returns the successful HTML',async t=>{
  let attempts=0;
  const context=await fixture(t,(_req,res)=>{if(++attempts===1)res.destroy();else res.end('rendered form');});
  let result,error;try{result=await readHTML(context,'/form');}catch(e){error=requestDiagnostic(e);}
  assert.equal(error,undefined);assert.equal(result,'rendered form');assert.equal(attempts,2);
});

test('reset POST reuses the exact form and operation identity after an unknown response',async t=>{
  const bodies=[],effects=new Set();
  const context=await fixture(t,async(req,res)=>{
    let body='';for await(const part of req)body+=part;
    bodies.push(body);effects.add(new URLSearchParams(body).get('operation_id'));
    if(bodies.length===1)res.destroy();else{res.writeHead(302,{Location:'/done'});res.end();}
  });
  const form={_csrf_token:'dummy-local-only',operation_id:'a2abe54b-607f-4454-b39e-bd05a8b0de16',amount:'2,34'};
  let result,error;try{result=await postForm(context,'/operation',form);}catch(e){error=requestDiagnostic(e);}
  assert.equal(error,undefined);assert.equal(result.status(),302);assert.equal(bodies.length,2);
  assert.equal(bodies[0],bodies[1]);assert.deepEqual([...effects],[form.operation_id]);
});

test('repeated resets stop after one retry and expose only fixed request diagnostics',async t=>{
  let attempts=0;
  const context=await fixture(t,(_req,res)=>{attempts++;res.destroy();});
  let caught;try{await readHTML(context,'/private/dummy-token');}catch(e){caught=e;}
  assert.equal(attempts,2);assert.ok(caught);
  const diagnostic=requestDiagnostic(caught);
  assert.equal(diagnostic.substep,'html_read');assert.equal(diagnostic.method,'GET');
  assert.ok(['ECONNRESET','unavailable'].includes(diagnostic.network_code));
  assert.equal(diagnostic.http_status,null);assert.equal(caught.message,'http_request_failed');
  assert.ok(!JSON.stringify(caught).includes('dummy-token'));assert.equal(caught.cause,undefined);
});

test('HTTP error statuses are never retried or accepted',async t=>{
  const counts=new Map();
  const context=await fixture(t,(req,res)=>{
    const key=`${req.method}:${req.url}`;counts.set(key,(counts.get(key)||0)+1);
    res.writeHead(Number(req.url.slice(1)));res.end('dummy-private-response');
  });
  for(const status of [403,429,503])for(const method of ['GET','POST']){
    let caught;
    try{if(method==='GET')await readHTML(context,`/${status}`,'csrf_read');else await postForm(context,`/${status}`,{password:'dummy-private-password'});}catch(e){caught=e;}
    assert.ok(caught);assert.equal(counts.get(`${method}:/${status}`),1);
    assert.deepEqual(requestDiagnostic(caught),{substep:method==='GET'?'csrf_read':'form_post',method,failure_class:'http_status',network_code:'unavailable',http_status:status});
    assert.ok(!JSON.stringify(caught).includes('dummy-private'));
  }
});

test('a login reset followed by a CSRF status rejection stays a failure',async t=>{
  let attempts=0;const bodies=[];
  const context=await fixture(t,async(req,res)=>{
    let body='';for await(const part of req)body+=part;bodies.push(body);
    if(++attempts===1)res.destroy();else{res.writeHead(403);res.end('csrf rejected');}
  });
  let caught;try{await postForm(context,'/login',{_csrf_token:'original-dummy-token',password:'original-dummy-password'});}catch(e){caught=e;}
  assert.equal(attempts,2);assert.equal(bodies[0],bodies[1]);
  assert.equal(requestDiagnostic(caught).failure_class,'http_status');assert.equal(requestDiagnostic(caught).http_status,403);
});

test('a request timeout is a failure without a network retry',async t=>{
  let attempts=0;
  const context=await fixture(t,()=>{attempts++;},100);
  let caught;try{await getResponse(context,'/slow','health_read');}catch(e){caught=e;}
  assert.equal(attempts,1);assert.equal(requestDiagnostic(caught).failure_class,'timeout');
});

test('diagnostics are per-failure, allowlisted and never retain raw SDK errors',async()=>{
  const raw={code:'ECONNREFUSED',message:'GET https://dummy-token.invalid Cookie: dummy-cookie',cause:{code:'not-allowlisted'}};
  const context={request:{get:async()=>{throw raw;}}};
  let caught;try{await readHTML(context,'/');}catch(e){caught=e;}
  assert.equal(requestDiagnostic(caught).network_code,'ECONNREFUSED');
  assert.ok(!/dummy|Cookie|https|not-allowlisted/.test(JSON.stringify(caught)));
  context.request.get=async()=>({ok:()=>true,text:async()=>'next actor succeeds'});
  assert.equal(await readHTML(context,'/'),'next actor succeeds');
  assert.equal(requestDiagnostic(new Error('unrelated actor')),null);
  context.request.get=async()=>{throw new Error('apiRequestContext.get: read EPIPE\nCookie: dummy-cookie');};
  try{await readHTML(context,'/');}catch(e){assert.equal(requestDiagnostic(e).network_code,'EPIPE');}
  context.request.get=async()=>{throw {code:'dummy-secret',message:'unknown dummy-secret'};};
  try{await readHTML(context,'/');}catch(e){assert.equal(requestDiagnostic(e).network_code,'unavailable');}
});
