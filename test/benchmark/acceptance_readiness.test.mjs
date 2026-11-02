import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium,expect} from '@playwright/test';
import {enroll} from '../../deployment/acceptance/bootstrap.mjs';

// Public RFC test key and dummy codes only; this fixture creates no account.
const key='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
const phoenixHTML=readFileSync(new URL('../../deps/phoenix_html/priv/static/phoenix_html.js',import.meta.url),'utf8');
let browser;
before(async()=>{browser=await chromium.launch({headless:true});});
after(async()=>{await browser?.close();});
function deferred(){let resolve;const promise=new Promise(ok=>{resolve=ok;});return{promise,resolve};}

async function fixture(t){
  const ready=deferred(),requested=deferred(),requests=[];
  const admin=`<main data-phx-main class="phx-loading"><h1>Administración</h1><a href="/users/log-out" data-to="/users/log-out" data-method="delete" data-csrf="dummy-csrf">Cerrar sesión</a></main>
    <script>fetch('/ready').then(()=>{${phoenixHTML}\ndocument.querySelector('[data-phx-main]').className='phx-connected';});</script>`;
  const server=createServer(async(req,res)=>{
    try{
      let body='';for await(const part of req)body+=part;
      requests.push({method:req.method,path:req.url,body});
      res.setHeader('Content-Type','text/html; charset=utf-8');
      if(req.url==='/ready'){requested.resolve();await ready.promise;res.end('ready');}
      else if(req.url==='/setup')res.end('<h1>Configurar Authenticator</h1><form method="post" action="/prepare"><button>Preparar Authenticator</button></form>');
      else if(req.url==='/prepare')res.end(`<code id="mfa-setup-key">${key}</code><form method="post" action="/admin/mfa/enroll"><label>Código de Authenticator<input name="code"></label><button>Confirmar Authenticator</button></form>`);
      else if(req.url==='/admin/mfa/enroll'){
        res.setHeader('Cache-Control','private, no-store');
        res.end(`<ul id="mfa-recovery-codes">${'<li>AAAAAAAAAAAAAAAAAAAAAAAAAA</li>'.repeat(8)}</ul><a href="/admin">Continuar a administración</a>`);
      }else if(req.url==='/admin')res.end(admin);
      else if(req.url==='/users/log-out'&&req.method==='POST'){
        res.writeHead(302,{Location:'/signed-out'});res.end();
      }else if(req.url==='/signed-out')res.end('<h1>Sesión cerrada</h1><a href="/users/log-in">Iniciar sesión</a>');
      else{res.writeHead(404);res.end('<h1>No encontrado</h1>');}
    }catch{res.destroy();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const context=await browser.newContext({baseURL:`http://127.0.0.1:${server.address().port}`}),page=await context.newPage();
  t.after(async()=>{ready.resolve();await context.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
  return{page,ready,requested,requests};
}

test('SSR heading and delete attributes alone still allow native GET404 before JavaScript is ready',{timeout:15000},async t=>{
  const f=await fixture(t);await f.page.goto('/admin');await f.requested.promise;
  await expect(f.page.getByRole('heading',{name:'Administración',exact:true})).toBeVisible();
  await expect(f.page.locator('[data-phx-main]')).toHaveClass('phx-loading');
  await expect(f.page.locator('a[href="/users/log-out"]')).toHaveAttribute('data-method','delete');
  const [response]=await Promise.all([f.page.waitForResponse(r=>new URL(r.url()).pathname==='/users/log-out'),f.page.locator('a[href="/users/log-out"]').click()]);
  assert.equal(response.request().method(),'GET');assert.equal(response.status(),404);
});

test('enrollment holds at the rendered admin heading until method JavaScript and LiveView readiness',{timeout:15000},async t=>{
  const f=await fixture(t);await f.page.goto('/setup');
  let returned=false;const operation=enroll(f.page).then(value=>{returned=true;return value;});
  try{
    await f.requested.promise;
    await expect(f.page.getByRole('heading',{name:'Administración',exact:true})).toBeVisible();
    await delay(200);
    assert.equal(returned,false,'enrollment returned before the connected readiness boundary');
    f.ready.resolve();await operation;
    await expect(f.page.locator('[data-phx-main]')).toHaveClass('phx-connected');
    const [response]=await Promise.all([f.page.waitForResponse(r=>new URL(r.url()).pathname==='/users/log-out'&&r.request().method()==='POST'),f.page.locator('a[href="/users/log-out"]').click()]);
    assert.equal(response.status(),302);
    await expect(f.page.getByRole('heading',{name:'Sesión cerrada',exact:true})).toBeVisible();
    const logout=f.requests.filter(r=>r.path==='/users/log-out');
    assert.equal(logout.length,1);assert.equal(logout[0].method,'POST');
    assert.equal(new URLSearchParams(logout[0].body).get('_method'),'delete');
  }finally{f.ready.resolve();await operation.catch(()=>{});}
});
