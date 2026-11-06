import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.use({trace: 'off',screenshot: 'off',video: 'off'});
test.setTimeout(120_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1','Requires guarded isolated fixture server.');
let roomId:string|undefined;
const emails:string[]=[];
test.afterEach(async ({},info)=>{
  for(const error of info.errors) for(const key of ['message','stack'] as const) if(error[key]) error[key]=error[key]!.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g,'$1[redacted]').replace(/(data-(?:csrf|phx-session|phx-static)=")[^"]+/g,'$1[redacted]');
  if(roomId) execFileSync('bin/e2e-mix',['run','-e',`
    import Ecto.Query
    alias Juegamuchachon.Repo
    room_id=System.fetch_env!("SETTLEMENT_ROOM_ID")
    {:ok,^room_id}=Ecto.UUID.cast(room_id)
    emails=System.fetch_env!("SETTLEMENT_EMAILS") |> String.split("\\n",trim: true)
    true=Enum.all?(emails,&String.match?(&1,~r/^settlement-(one|two)-[0-9a-f-]{36}@example\\.test$/))
    ids=Repo.all(from u in Juegamuchachon.Accounts.User,where: u.email in ^emails,select: u.id)
    {:ok,:cleaned}=Repo.transact(fn ->
      Juegamuchachon.Rooms.lock_gate!()
      Repo.delete_all(from r in Juegamuchachon.Rooms.Room,where: r.id == ^room_id)
      Repo.delete_all(from o in Juegamuchachon.Wallets.Operation,where: o.user_id in ^ids)
      Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet,where: w.user_id in ^ids)
      Repo.delete_all(from u in Juegamuchachon.Accounts.User,where: u.id in ^ids)
      {:ok,:cleaned}
    end)
  `],{stdio:['ignore','pipe','pipe'],env:{...process.env,SETTLEMENT_ROOM_ID:roomId,SETTLEMENT_EMAILS:emails.join('\n')}});
});
async function funded(page:Page,prefix:string) {
  emails.push(await registerAndConfirm(page,prefix));
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('100,00');
  await page.getByRole('button',{name:'Recarga simulada gratuita',exact:true}).click();
  await expect(page.locator('#available-balance')).toHaveText('100 chapitas');
}
async function enter(page:Page,id:string) {
  await page.goto('/');
  await page.locator('#game-ejemplo-staging').getByRole('button',{name:'Entrar a competición',exact:true}).click();
  await expect(page).toHaveURL(/\/salas$/);
  await page.locator(`#room-${id}`).getByRole('link',{name:'Ver condiciones antes de entrar',exact:true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#room-conditions')).toContainText('mayor puntuación');
  await expect(page.locator('#room-conditions')).toContainText('empate');
  await page.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();
  await expect(page.locator('#room-ready')).toBeVisible();
}
function ownedRoomFacts(mode:'capture'|'fail-capacity'|'restore-capacity'='capture') {
  const output=execFileSync('bin/e2e-mix',['run','-e',`
    import Ecto.Query
    alias Juegamuchachon.{Repo,Rooms,Wallets}
    room_id=System.fetch_env!("SETTLEMENT_ROOM_ID")
    {:ok,^room_id}=Ecto.UUID.cast(room_id)
    room=Repo.get!(Rooms.Room,room_id)
    match=Repo.get_by!(Rooms.Match,room_id: room_id)
    ps=Repo.all(from p in Rooms.Participation,where: p.match_id==^match.id,order_by: p.user_id)
    ids=Enum.map(ps,& &1.user_id)
    expected=room.entry_minor*room.max_players
    case System.fetch_env!("SETTLEMENT_CAPACITY_MODE") do
      "fail-capacity" ->
        true=match.status=="running"
        true=Repo.all(from w in Wallets.Wallet,where: w.user_id in ^ids,select: w.incoming_capacity_minor)==List.duplicate(expected,length(ids))
        {2,_}=Repo.update_all(from(w in Wallets.Wallet,where: w.user_id in ^ids),set: [incoming_capacity_minor: 0])
      "restore-capacity" ->
        true=match.status=="pending_settlement"
        true=match.settlement_error=="invalid_capacity"
        {2,_}=Repo.update_all(from(w in Wallets.Wallet,where: w.user_id in ^ids and w.incoming_capacity_minor==0),set: [incoming_capacity_minor: expected])
      "capture" -> :ok
    end
    users=Repo.all(from u in Juegamuchachon.Accounts.User,where: u.id in ^ids,select: {u.id,u.username}) |> Map.new()
    ops=Repo.all(from o in Wallets.Operation,where: o.user_id in ^ids,order_by: o.id)
    entries=Repo.all(from e in Wallets.Entry,where: e.operation_id in ^Enum.map(ops,& &1.id),order_by: e.id)
    true=Enum.all?(Enum.group_by(entries,& &1.operation_id),fn {_,es}->Enum.sum(Enum.map(es,& &1.delta_minor))==0 end)
    ws=Repo.all(from w in Wallets.Wallet,where: w.user_id in ^ids,order_by: w.user_id)
    rows=for p<-ps,do: %{username: users[p.user_id],prize: p.prize_minor,net: p.net_minor}
    signature=:crypto.hash(:sha256,:erlang.term_to_binary({ws,ops,entries,ps,match.financial_receipt})) |> Base.encode16()
    IO.puts("SETTLEMENT_FACTS:"<>Jason.encode!(%{rows: rows,signature: signature,status: match.status,receipt: match.financial_receipt,capacity: Enum.map(ws,& &1.incoming_capacity_minor),settlements: Enum.count(ops,&(&1.kind=="match_settlement")),refunds: Enum.count(ops,&(&1.kind=="match_refund")),pot: Enum.sum(for e<-entries,e.account=="match:#{match.id}:pot",do: e.delta_minor)}))
  `],{encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,SETTLEMENT_ROOM_ID:roomId!,SETTLEMENT_CAPACITY_MODE:mode}});
  const line=output.split('\n').find(row=>row.startsWith('SETTLEMENT_FACTS:'));
  if(!line)throw new Error('Owned settlement facts missing');
  return JSON.parse(line.slice('SETTLEMENT_FACTS:'.length));
}
function amount(minor:number){return `${(minor/100).toLocaleString('es-VE',{minimumFractionDigits:minor%100===0?0:2,maximumFractionDigits:2})} ${Math.abs(minor)===100?'chapita':'chapitas'}`;}
async function assertRows(page:Page,facts:ReturnType<typeof ownedRoomFacts>){
  await expect(page.locator('#result-players [data-result-row]')).toHaveCount(2);
  for(const row of facts.rows){
    const visible=page.locator('#result-players [data-result-row]').filter({hasText:row.username});
    await expect(visible.locator('[data-prize]')).toHaveText(amount(row.prize));
    await expect(visible.locator('[data-net]')).toContainText(amount(row.net));
  }
}
test('normal finite play settles automatically once and shows owner Premio Entrada net and history',async({page,browser,baseURL})=>{
  console.log(`SETTLEMENT_BROWSER:${browser.version()}`);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.name));
  const output=execFileSync('bin/e2e-mix',['run','-e','{:ok,_}=Juegamuchachon.Rooms.configure_fixture(%{"max_players"=>3,"entry_minor"=>1000,"fee_basis_points"=>1500,"rules_version"=>"fixture-rules-short-v1"}); {:ok,r}=Juegamuchachon.Rooms.open_fixture_room(); IO.puts("SETTLEMENT_ROOM:"<>r.id)'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  roomId=output.match(/SETTLEMENT_ROOM:([a-f0-9-]{36})/)?.[1];
  if(!roomId) throw new Error('Isolated settlement room missing');
  const context=await browser.newContext({baseURL,locale:'es-VE'});
  try {
    const second=await context.newPage();second.on('pageerror',e=>errors.push(e.name));
    await funded(page,'settlement-one');await funded(second,'settlement-two');
    await enter(page,roomId);await enter(second,roomId);
    await page.locator('#room-ready').click();
    await expect(page.locator('#match-started')).toHaveCount(0);
    await second.locator('#room-ready').click();
    await expect(page.locator('#open-game')).toBeVisible();await page.locator('#open-game').click();
    await second.locator('#open-game').click();
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status','running');
    await expect(second.locator('#authoritative-game')).toHaveAttribute('data-status','running');
    const interrupted=ownedRoomFacts('fail-capacity');
    expect(interrupted.capacity).toEqual([0,0]);
    for (const email of emails) await expect(page.locator('#game-roster')).not.toContainText(email);
    await page.locator('#game-right').click();await expect(page.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');
    await expect(page.locator('#game-state')).toContainText(/Puntos: [1-9]\d*/);
    await page.reload();
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status','running');
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-sequence','1');
    await page.locator('#view-match-result').click();
    await expect(page.locator('#match-result')).toHaveAttribute('data-finality','review',{timeout:20000});
    await expect(page.locator('#result-players [data-result-row]')).toHaveCount(2);
    for(const prize of await page.locator('#result-players [data-prize]').all())await expect(prize).toHaveText('Sin confirmar');
    const pending=ownedRoomFacts();expect(pending.status).toBe('pending_settlement');expect(pending.receipt).toBeNull();
    await page.locator('#result-refresh').click();expect(ownedRoomFacts().signature).toBe(pending.signature);
    mkdirSync('docs/work/spec97/evidence/103',{recursive:true});
    await page.locator('#match-result').screenshot({path:'docs/work/spec97/evidence/103/result-review.png'});
    ownedRoomFacts('restore-capacity');
    await expect(page.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:20000});
    const settledFacts=ownedRoomFacts();expect(settledFacts.capacity).toEqual([0,0]);expect(settledFacts.settlements).toBe(2);expect(settledFacts.refunds).toBe(0);expect(settledFacts.pot).toBe(0);
    await assertRows(page,settledFacts);
    await expect(page.locator('#match-entry')).toHaveText('10 chapitas');
    await expect(page.locator('#match-prize')).toHaveText('17 chapitas');
    await expect(page.locator('#match-net')).toHaveText('7 chapitas');
    await expect(page.locator('#match-pot')).toHaveText('20 chapitas');
    await expect(page.locator('#match-fee')).toHaveText('15,00% · 3 chapitas');
    await expect(page.locator('#payout-rule')).toContainText('mayor puntuación');
    const resultURL=page.url();const savedRows=await page.locator('#result-players').textContent();
    await page.setViewportSize({width:390,height:844});
    await page.locator('#match-result').screenshot({path:'docs/work/spec97/evidence/103/result-settled-mobile.png'});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.reload();await expect(page.locator('#match-result')).toHaveAttribute('data-status','settled');
    await expect(page.locator('#result-players')).toHaveText(savedRows!);
    expect(ownedRoomFacts().signature).toBe(settledFacts.signature);
    await second.locator('#view-match-result').click();
    await expect(second.locator('#match-result')).toHaveAttribute('data-status','settled');
    await expect(second.locator('#match-prize')).toHaveText('0 chapitas');
    await expect(second.locator('#match-net')).toHaveText('-10 chapitas');
    await assertRows(second,settledFacts);
    for(const player of [page,second])for(const receipt of settledFacts.receipt.players)await expect(player.locator('#match-result')).not.toContainText(receipt.operation_id);
    for(const [player, balance, prize, net] of [[page, '107 chapitas', '17 chapitas', '7 chapitas'], [second, '90 chapitas', '0 chapitas', '-10 chapitas']] as const) {
      await player.getByRole('link',{name:'Ver saldo y movimientos',exact:true}).click();
      await expect(player.locator('#available-balance')).toHaveText(balance);
      await expect(player.locator('#reserved-balance')).toHaveText('0 chapitas');
      const movement=player.locator('li').filter({hasText:'Liquidación de entrada'});
      await expect(movement).toHaveCount(1);
      await expect(movement).toContainText('Entrada ya comprometida 10 chapitas');
      await expect(movement).toContainText(`Premio ${prize}`);
      await expect(movement).toContainText(`Beneficio neto de una partida ${net}`);
      await player.reload();await expect(player.locator('#available-balance')).toHaveText(balance);
      await expect(player.locator('li').filter({hasText:'Liquidación de entrada'})).toHaveCount(1);
      await player.getByRole('link',{name:'Ranking de ganancias',exact:true}).click();
      await expect(player.locator('#ranking')).toHaveAttribute('data-period','weekly');
      await expect(player.locator('#ranking-own-empty')).toBeVisible();
      await expect(player.locator('#ranking-own')).toHaveCount(0);
      for (const email of emails) await expect(player.locator('#ranking')).not.toContainText(email);
      await player.getByRole('link',{name:'Esta semana',exact:true}).click();
      await expect(player.locator('#ranking')).toHaveAttribute('data-period','weekly');
      await expect(player.locator('#ranking-own-empty')).toBeVisible();
      await expect(player.locator('#ranking-own')).toHaveCount(0);
    }
    await page.goto(resultURL);await expect(page.locator('#result-players')).toHaveText(savedRows!);
    expect(ownedRoomFacts().signature).toBe(settledFacts.signature);
    expect(errors).toEqual([]);
  } finally {await context.close();}
});

test('an idle tie shares the exact post-fee prize once through the public example', async ({page,browser,baseURL}) => {
  const output=execFileSync('bin/e2e-mix',['run','-e','{:ok,_}=Juegamuchachon.Rooms.configure_fixture(%{"max_players"=>3,"entry_minor"=>1001,"fee_basis_points"=>1500,"rules_version"=>"fixture-rules-short-v1"}); {:ok,r}=Juegamuchachon.Rooms.open_fixture_room(); IO.puts("SETTLEMENT_ROOM:"<>r.id)'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  roomId=output.match(/SETTLEMENT_ROOM:([a-f0-9-]{36})/)?.[1];
  if(!roomId) throw new Error('Isolated tie room missing');
  const context=await browser.newContext({baseURL,locale:'es-VE'});
  try {
    const second=await context.newPage();
    await funded(page,'settlement-one');await funded(second,'settlement-two');
    await enter(page,roomId);await enter(second,roomId);
    await expect(page.locator('#room-reserved')).toHaveText('10,01 chapitas');
    await page.locator('#room-ready').click();await second.locator('#room-ready').click();
    for (const player of [page,second]) await player.locator('#open-game').click();
    for (const player of [page,second]) {
      await player.locator('#view-match-result').click();
      await expect(player.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:20000});
      await expect(player.locator('#match-entry')).toHaveText('10,01 chapitas');
      await expect(player.locator('#match-prize')).toHaveText('8,51 chapitas');
      await expect(player.locator('#match-net')).toHaveText('-1,50 chapitas');
      await expect(player.locator('#match-pot')).toHaveText('20,02 chapitas');
      await expect(player.locator('#match-fee')).toHaveText('15,00% · 3 chapitas');
      await expect(player.locator('#result-players')).toContainText('puntos 0');
      const facts=ownedRoomFacts();await assertRows(player,facts);
      await player.reload();await assertRows(player,facts);expect(ownedRoomFacts().signature).toBe(facts.signature);
      await player.getByRole('link',{name:'Ver saldo y movimientos',exact:true}).click();
      await expect(player.locator('#available-balance')).toHaveText('98,50 chapitas');
      await expect(player.locator('#reserved-balance')).toHaveText('0 chapitas');
      await expect(player.locator('li').filter({hasText:'Liquidación de entrada'})).toHaveCount(1);
    }
  } finally {await context.close();}
});

test('cancelling a waiting example releases the whole reservation without commission', async ({page}) => {
  const output=execFileSync('bin/e2e-mix',['run','-e','{:ok,_}=Juegamuchachon.Rooms.configure_fixture(%{"max_players"=>3,"entry_minor"=>1000,"fee_basis_points"=>1500,"rules_version"=>"fixture-rules-short-v1"}); {:ok,r}=Juegamuchachon.Rooms.open_fixture_room(); IO.puts("SETTLEMENT_ROOM:"<>r.id)'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  roomId=output.match(/SETTLEMENT_ROOM:([a-f0-9-]{36})/)?.[1];
  if(!roomId) throw new Error('Isolated waiting room missing');
  await funded(page,'settlement-one');await enter(page,roomId);
  await expect(page.locator('#room-reserved')).toHaveText('10 chapitas');
  execFileSync('bin/e2e-mix',['run','-e','id=System.fetch_env!("CANCEL_ROOM_ID"); {:ok,^id}=Ecto.UUID.cast(id); {:ok,_}=Juegamuchachon.Rooms.cancel_fixture_room(id)'],{stdio:['ignore','pipe','pipe'],env:{...process.env,CANCEL_ROOM_ID:roomId}});
  await page.reload();await expect(page.locator('#room-cancelled')).toContainText('sin comisión');
  await page.getByRole('link',{name:'Consultar saldo',exact:true}).click();
  await expect(page.locator('#available-balance')).toHaveText('100 chapitas');
  await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');
  await expect(page.locator('li').filter({hasText:'Cancelación de sala'})).toHaveCount(1);
  await page.reload();await expect(page.locator('#available-balance')).toHaveText('100 chapitas');
  await expect(page.locator('li').filter({hasText:'Cancelación de sala'})).toHaveCount(1);
});
