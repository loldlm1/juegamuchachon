import {chromium,expect} from '@playwright/test';
import {spawn,execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {chmodSync,closeSync,mkdirSync,mkdtempSync,openSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';

// Local operator probe, with normal confirmed browser accounts and real PG.
// Kill only our detached application VM. No application crash/refund HTTP hook.
const reservation=createServer();
await new Promise((yes,no)=>reservation.once('error',no).listen(0,'127.0.0.1',yes));
const port=reservation.address().port;
await new Promise(yes=>reservation.close(yes));
const run=randomUUID(),database=`juegamuchachon_e2e_recovery_${run.replaceAll('-','')}`;
const baseURL=`http://127.0.0.1:${port}`;
const directory=mkdtempSync(join(tmpdir(),'juegamuchachon-match-restart-'));chmodSync(directory,0o700);
const log=openSync(join(directory,'backend.log'),'a',0o600);
const env={...process.env,E2E_INTERNAL_FIXTURE:'1',E2E_PORT:String(port),E2E_DATABASE:database};
let backend,browser,phase='startup',first=true;
const emails=[],roomIds=[],matches=[];
function operator(code){
  const output=execFileSync('bin/e2e-mix',['run','-e',code],{env:{...env,PROBE_EMAILS:JSON.stringify(emails),PROBE_ROOMS:JSON.stringify(roomIds),PROBE_MATCHES:JSON.stringify(matches)},encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000,maxBuffer:1048576});
  const line=output.split('\n').find(row=>row.startsWith('RECOVERY_JSON:'));
  return line?JSON.parse(line.slice(14)):null;
}
async function start({pending=false}={}){
  backend=spawn(first?'bin/e2e-server':'bin/e2e-mix',first?[]:['phx.server'],{detached:true,stdio:['ignore',log,log],env:{...env,E2E_SETTLEMENT_WORKER:pending?'0':'1',E2E_RECOVERY:pending?'0':'1'}});first=false;
  const deadline=Date.now()+180000;
  while(Date.now()<deadline){
    if(backend.exitCode!==null||backend.signalCode!==null)throw new Error('owned_backend_exited');
    try{if((await fetch(baseURL,{signal:AbortSignal.timeout(1000)})).status===200)return backend.pid;}catch{}
    await pause(250);
  }
  throw new Error('owned_backend_timeout');
}
async function stop(crash=false){
  const child=backend;backend=null;if(!child||child.exitCode!==null||child.signalCode!==null)return;
  const done=new Promise(yes=>child.once('exit',yes));
  process.kill(-child.pid,crash?'SIGKILL':'SIGTERM');
  const timer=setTimeout(()=>{if(child.exitCode===null&&child.signalCode===null)process.kill(-child.pid,'SIGKILL');},10000);
  await done;clearTimeout(timer);
}
async function register(page,index){
  const email=`recovery-${run}-${index}@example.test`;emails.push(email);
  const password='synthetic restart password 2026';
  await page.goto('/users/register');await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario',{exact:true}).fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await page.getByLabel('Correo electrónico',{exact:true}).fill(email);
  await page.getByLabel('Contraseña',{exact:true}).fill(password);
  await page.getByLabel('Acepto los términos',{exact:true}).check();
  await page.getByRole('button',{name:'Crear cuenta',exact:true}).click();await expect(page).toHaveURL(/\/users\/log-in$/);
  const inbox=await page.context().newPage();await inbox.goto('/dev/mailbox');await expect(inbox.locator('#email-details__to')).toContainText(email);
  const proof=await inbox.locator('#text-body-content a[href*="/users/verify-email/"]').first().getAttribute('href');await inbox.close();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  const login=page.locator('#login_form_password');
  await login.getByLabel('Usuario o correo',{exact:true}).fill(email);
  await login.getByLabel('Contraseña',{exact:true}).fill(password);
  await login.getByRole('button',{name:'Iniciar sesión',exact:true}).click();await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
  await page.goto(new URL(proof).pathname);await page.locator('#email_verification_form').getByRole('button').click();await expect(page).toHaveURL(/\/users\/verification$/);
  await page.goto('/saldo');await page.locator('#recharge-amount').fill('100,00');await page.getByRole('button',{name:'Recarga simulada gratuita',exact:true}).click();await expect(page.locator('#available-balance')).toHaveText('100 chapitas');
}
function openRoom(short=false){
  const r=operator(`{:ok,_}=Juegamuchachon.Rooms.configure_fixture(%{max_players: 2, max_active_rooms: 2, entry_minor: 1000, fee_basis_points: 1500, rules_version: "${short?'fixture-rules-short-v1':'fixture-rules-v1'}"}); {:ok,r}=Juegamuchachon.Rooms.open_fixture_room(); IO.puts("RECOVERY_JSON:"<>Jason.encode!(%{id: r.id}))`);roomIds.push(r.id);return r.id;
}
async function enter(page,room){await page.goto(`/salas/${room}`);await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();await expect(page.locator('#room-ready')).toBeVisible();}
async function match(page){await expect(page.locator('#open-game')).toBeVisible();const id=(await page.locator('#open-game').getAttribute('href')).split('/').pop();matches.push(id);return id;}
function snapshot(){return operator(`import Ecto.Query; alias Juegamuchachon.{Repo,Rooms}; ids=Jason.decode!(System.fetch_env!("PROBE_MATCHES")); rows=Repo.all(from m in Rooms.Match,where: m.id in ^ids,order_by: m.started_at,select: %{id: m.id,status: m.status,outcome: m.outcome,receipt: m.financial_receipt,boot: m.runtime_boot_id,instance: m.runtime_instance_id}); IO.puts("RECOVERY_JSON:"<>Jason.encode!(rows))`);}
try{
  const firstPid=await start();browser=await chromium.launch();const pages=[];
  for(let i=0;i<3;i++){const c=await browser.newContext({baseURL,locale:'es-VE'});const p=await c.newPage();pages.push(p);await register(p,i);}
  phase='unfinished running match and connected waiting reservation';
  const unfinished=openRoom();await enter(pages[0],unfinished);await enter(pages[1],unfinished);const failedId=await match(pages[0]);
  const waiting=openRoom();await enter(pages[2],waiting);
  await pages[0].goto(`/partidas/${failedId}`);await expect(pages[0].locator('#authoritative-game')).toHaveAttribute('data-status','running');
  expect(snapshot().find(m=>m.id===failedId).status).toBe('running');
  await stop(true);phase='actual VM crash and automatic full refund';expect(await start()).not.toBe(firstPid);
  for(const p of pages.slice(0,2)){await p.goto(`/partidas/${failedId}/resultado`);await expect(p.locator('#match-result')).toHaveAttribute('data-status','refunded',{timeout:15000});await expect(p.locator('#match-refund')).toHaveText('10 chapitas');await expect(p.locator('#match-net')).toHaveText('0 chapitas');await expect(p.locator('#match-fee')).toHaveText('0,00% · 0 chapitas');}
  const refunded=snapshot().find(m=>m.id===failedId);expect(refunded.outcome).toBeNull();expect(refunded.receipt.decision).toBe('refunded');
  phase='refunded result excludes final standings and internal identities';
  for(const p of pages.slice(0,2)){
    await expect(p.locator('#result-players [data-result-row]')).toHaveCount(0);
    await expect(p.locator('#result-points-status')).toContainText('Sin resultado final');
    await expect(p.locator('#match-prize')).toHaveText('No corresponde');
    for(const row of refunded.receipt.players)await expect(p.locator('#match-result')).not.toContainText(row.operation_id);
    await p.locator('#result-refresh').click();
    expect(snapshot().find(m=>m.id===failedId)).toEqual(refunded);
  }
  mkdirSync('docs/work/spec97/evidence/103',{recursive:true});
  await pages[0].locator('#match-result').screenshot({path:'docs/work/spec97/evidence/103/result-refunded.png'});
  phase='full-refund wallets and released waiting reservation';
  for(const p of pages){await p.goto('/saldo');await expect(p.locator('#available-balance')).toHaveText('100 chapitas');await expect(p.locator('#reserved-balance')).toHaveText('0 chapitas');}
  await stop();phase='saved valid outcome without background settlement';await start({pending:true});
  const finite=openRoom(true);await enter(pages[0],finite);await enter(pages[1],finite);const savedId=await match(pages[0]);
  await pages[0].goto(`/partidas/${savedId}/resultado`);await expect.poll(async()=>{await pages[0].reload();return pages[0].locator('#match-result').getAttribute('data-status');},{timeout:20000,intervals:[1000]}).toBe('pending_settlement');
  const saved=snapshot().find(m=>m.id===savedId);expect(saved.receipt).toBeNull();expect(saved.outcome).not.toBeNull();
  await expect(pages[0].locator('#result-players [data-result-row]')).toHaveCount(2);
  for(const prize of await pages[0].locator('#result-players [data-prize]').all())await expect(prize).toHaveText('Sin confirmar');
  await stop(true);phase='saved outcome survives real VM crash and settles once';await start();
  for(const p of pages.slice(0,2)){await p.goto(`/partidas/${savedId}/resultado`);await expect(p.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:15000});await expect(p.locator('#match-prize')).toHaveText('8,50 chapitas');await expect(p.locator('#match-net')).toHaveText('-1,50 chapitas');}
  const settled=snapshot().find(m=>m.id===savedId);expect(settled.outcome).toEqual(saved.outcome);expect(settled.instance).toBe(saved.instance);expect(settled.receipt.decision).toBe('settled');
  for(const p of pages.slice(0,2)){
    await expect(p.locator('#result-players [data-result-row]')).toHaveCount(2);
    for(const prize of await p.locator('#result-players [data-prize]').all())await expect(prize).toHaveText('8,50 chapitas');
    for(const net of await p.locator('#result-players [data-net]').all())await expect(net).toHaveText('Pérdida neta: -1,50 chapitas');
    for(const row of settled.receipt.players)await expect(p.locator('#match-result')).not.toContainText(row.operation_id);
  }
  await stop(true);phase='repeated whole VM recovery preserves both terminal decisions';await start();expect(snapshot().find(m=>m.id===savedId)).toEqual(settled);expect(snapshot().find(m=>m.id===failedId)).toEqual(refunded);
  for(const p of pages.slice(0,2)){await p.goto('/saldo');await expect(p.locator('#available-balance')).toHaveText('98,50 chapitas');await expect(p.locator('#reserved-balance')).toHaveText('0 chapitas');await expect(p.locator('li').filter({hasText:'Reembolso de entrada'})).toHaveCount(1);await expect(p.locator('li').filter({hasText:'Liquidación de entrada'})).toHaveCount(1);}
  const result=operator(`import Ecto.Query; alias Juegamuchachon.{Repo,Wallets}; emails=Jason.decode!(System.fetch_env!("PROBE_EMAILS")); ids=Repo.all(from u in Juegamuchachon.Accounts.User,where: u.email in ^emails,select: u.id); ws=Repo.all(from w in Wallets.Wallet,where: w.user_id in ^ids); ops=Repo.all(from o in Wallets.Operation,where: o.user_id in ^ids); es=Repo.all(from e in Wallets.Entry,where: e.operation_id in ^Enum.map(ops,& &1.id)); true=Enum.all?(Enum.group_by(es,& &1.operation_id),fn {_,xs}->Enum.sum(Enum.map(xs,& &1.delta_minor))==0 end); true=Enum.all?(ws,&(&1.reserved_minor==0 and &1.incoming_capacity_minor==0)); house=Enum.sum(for e<-es,e.account=="system:test_house_fee",do: e.delta_minor); true=house==300; true=Enum.sum(Enum.map(ws,& &1.available_minor))+house==30000; true=Enum.count(ops,&(&1.kind=="match_refund"))==2; true=Enum.count(ops,&(&1.kind=="match_settlement"))==2; IO.puts("RECOVERY_JSON:"<>Jason.encode!(%{ok: true,refunded_entries: 2,settled_entries: 2,house_minor: house,pot_minor: Enum.sum(for e<-es,String.ends_with?(e.account,":pot"),do: e.delta_minor),reserved_minor: 0,incoming_minor: 0}))`);
  expect(result.pot_minor).toBe(0);console.log(JSON.stringify({...result,actual_vm_crashes:3,waiting_reservation_released:true,saved_outcome_preserved:true,terminal_decisions_unchanged:true}));
}catch(error){writeFileSync(join(directory,'failure.txt'),`Probe phase: ${phase}\nFailure details withheld because browser errors may contain credentials or private DOM.`,{mode:0o600});console.error(`Match restart probe failed during ${phase}. Private diagnostics: ${directory}`);process.exitCode=1;}
finally{
  let cleanupFailed=false;
  try{await browser?.close();}catch{cleanupFailed=true;}
  try{await stop();}catch{cleanupFailed=true;}
  try{closeSync(log);}catch{cleanupFailed=true;}
  try{execFileSync('bin/e2e-mix',['ecto.drop','--force'],{env,stdio:['ignore','pipe','pipe'],timeout:60000});}catch{cleanupFailed=true;}
  if(cleanupFailed){console.error('Owned disposable recovery probe cleanup failed.');process.exitCode=1;}
}
