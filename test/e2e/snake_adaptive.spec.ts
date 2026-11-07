import {steerButton} from './support/snake_ui';
import {execFileSync} from 'node:child_process';
import {renameSync, writeFileSync} from 'node:fs';
import {expect,test,type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.setTimeout(180_000);
test.skip(process.env.E2E_SNAKE_PREVIEW !== '1','Requires owned isolated snake harness.');
test('three actual players see roster schedules, joint places and exact settlement',async({page,browser,baseURL})=>{
  const database=process.env.E2E_DATABASE!;
  if(database !== 'juegamuchachon_e2e_spec46_50') throw new Error('Expected the owned adaptive snake browser database');
  const beginClock=`/tmp/${database}_snake_clock`,beginNext=`${beginClock}.begin-${process.pid}`;
  writeFileSync(beginNext,'0',{mode:0o600,flag:'wx'});renameSync(beginNext,beginClock);
  const output=execFileSync('bin/e2e-mix',['run','-e','{:ok,r}=Juegamuchachon.Rooms.open_snake_adaptive_room(); IO.puts("ADAPTIVE_ROOM:"<>r.id)'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
  const id=output.match(/ADAPTIVE_ROOM:([a-f0-9-]{36})/)?.[1];
  if(!id) throw new Error('Adaptive room not opened');
  const contexts=[await browser.newContext({baseURL,locale:'es-VE',viewport:{width:390,height:844},hasTouch:true}),await browser.newContext({baseURL,locale:'es-VE'})];
  const pages=[page,await contexts[0].newPage(),await contexts[1].newPage()];
  const emails:string[]=[],errors:string[]=[];
  try {
    for(const [i,p] of pages.entries()) {
      p.on('pageerror',error=>errors.push(error.name));
      emails.push(await registerAndConfirm(p,`adaptive-${i}`));
      await p.goto('/saldo'); await p.locator('#recharge-amount').fill('200');
      await p.getByRole('button',{name:'Recarga simulada gratuita',exact:true}).click();
      await p.goto(`/salas/${id}`);
      await expect(p.locator('#prize-schedule-3')).toContainText('121 chapitas / 86 chapitas / 48 chapitas');
      await expect(p.locator('#prize-schedule-12')).toContainText('130 chapitas');
      await expect(p.locator('#adaptive-prize-schedules')).toContainText('Las plazas vacías no financian premios');
      await p.getByRole('button',{name:'Reservar entrada y plaza',exact:true}).click();
    }
    for(const p of pages) await p.locator('#room-ready').click();
    for(const p of pages) {
      await expect(p.locator('#open-game')).toBeVisible();
      await expect(p.locator('#prize-schedule-3')).toBeVisible();
      await expect(p.locator('#prize-schedule-12')).toHaveCount(0);
      await p.locator('#open-game').click();
      await expect(p.locator('#authoritative-game')).toHaveAttribute('data-status','running');
      await expect(p.locator('#game-state')).toContainText('Jugadores: 3');
    }
    await steerButton(page, '#snake-east');
    await expect(page.locator('#game-state')).toContainText('Masa ganada: 1 puntos');
    await page.locator('#game-canvas').screenshot({path:test.info().outputPath('adaptive-three-arena.png')});
    const clock=`/tmp/${database}_snake_clock`,next=`${clock}.next-${process.pid}`;
    writeFileSync(next,'300000',{mode:0o600,flag:'wx'});renameSync(next,clock);
    for(const [i,p] of pages.entries()) {
      await expect(p.locator('#authoritative-game')).toHaveAttribute('data-status',/^(pending_settlement|settled)$/,{timeout:20_000});
      await p.locator('#view-match-result').click();
      await expect(p.locator('#match-result')).toHaveAttribute('data-status','settled',{timeout:15_000});
      await expect(p.locator('#match-prize')).toHaveText(i===0?'121 chapitas':'67 chapitas');
      await expect(p.locator('#match-net')).toHaveText(i===0?'21 chapitas':'-33 chapitas');
      await expect(p.locator('#match-fee')).toHaveText('15,00% · 45 chapitas');
      await expect(p.locator('#adaptive-result-explanation')).toContainText('puestos ocupados');
      await expect(p.locator('#adaptive-result-explanation')).toContainText('orden guardado');
      await expect(p.locator('#result-players')).toContainText('puesto 2, puntos 0');
      await expect(p.locator('#result-players [data-result-row]')).toHaveCount(3);
      const standings=await p.locator('#result-players').textContent();await p.reload();await expect(p.locator('#result-players')).toHaveText(standings!);
    }
    await page.screenshot({path:test.info().outputPath('adaptive-three-result.png'),fullPage:true});
    expect(errors).toEqual([]);
  } finally {
    for(const context of contexts) await context.close();
    execFileSync('bin/e2e-mix',['run','-e',`
      import Ecto.Query
      alias Juegamuchachon.Repo
      id=System.fetch_env!("ADAPTIVE_ROOM_ID")
      {:ok,^id}=Ecto.UUID.cast(id)
      emails=System.fetch_env!("ADAPTIVE_EMAILS") |> String.split("\\n",trim: true)
      true=Enum.all?(emails,&String.match?(&1,~r/^adaptive-[0-2]-[0-9a-f-]{36}@example\\.test$/))
      ids=Repo.all(from u in Juegamuchachon.Accounts.User,where: u.email in ^emails,select: u.id)
      {:ok,:clean}=Repo.transact(fn ->
        Juegamuchachon.Rooms.lock_gate!()
        Repo.delete_all(from r in Juegamuchachon.Rooms.Room,where: r.id == ^id)
        Repo.delete_all(from o in Juegamuchachon.Wallets.Operation,where: o.user_id in ^ids)
        Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet,where: w.user_id in ^ids)
        Repo.delete_all(from u in Juegamuchachon.Accounts.User,where: u.id in ^ids)
        {:ok,:clean}
      end)
    `],{stdio:['ignore','pipe','pipe'],env:{...process.env,ADAPTIVE_ROOM_ID:id,ADAPTIVE_EMAILS:emails.join('\n')}});
  }
});
