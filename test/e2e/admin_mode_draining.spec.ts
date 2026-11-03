import {createHmac} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

// Keep automatic ARIA failure snapshots from retaining MFA enrollment material.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
test.use({trace: 'off', screenshot: 'off', video: 'off', actionTimeout: 10_000, navigationTimeout: 15_000});
test.setTimeout(240_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Requires the isolated private fixture server.');

function operator(code: string, values: Record<string, string> = {}) {
  try {
    return execFileSync('bin/e2e-mix', ['run', '-e', code], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000,
      env: {...process.env, ...values},
    });
  } catch {throw new Error('The isolated mode fixture operator setup or cleanup failed.');}
}

function authenticatorCode(key: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...key].map(char => alphabet.indexOf(char).toString(2).padStart(5, '0')).join('');
  const secret = Buffer.from(bits.match(/.{8}/g)!.map(byte => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const mac = createHmac('sha1', secret).update(counter).digest();
  const offset = mac[mac.length - 1] & 15;
  return ((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
}

test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    for (const key of ['message', 'stack', 'value'] as const) {
      error[key] = error[key]
      ?.replace(/\/users\/(?:log-in|verify-email|reset-password)\/[^\s"'<>]+/g, '/users/log-in/[REDACTED]')
      .replace(/\b[A-Z2-7]{26,32}\b/g, '[REDACTED MFA MATERIAL]')
      .replace(/\b[0-9]{6}\b/g, '[REDACTED CODE]')
      .replace(/(data-(?:csrf|phx-session|phx-static)=")[^"]+/g, '$1[REDACTED]');
    }
    error.errorContext = undefined;
  }
});

async function funded(page: Page, prefix: string) {
  const email = await registerAndConfirm(page, prefix);
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('100,00');
  await page.getByRole('button', {name: 'Recarga simulada gratuita', exact: true}).click();
  await expect(page.locator('#available-balance')).toHaveText('100 chapitas');
  return email;
}

async function enter(page: Page, room: string) {
  await page.goto(`/salas/${room}`);
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
  await expect(page.locator('#room-ready')).toBeVisible();
}

test('the MFA owner drains competition, independently closes practice and preserves normal running settlement', async ({page, browser, baseURL}) => {
  const emails: string[] = [];
  const rooms: string[] = [];
  const contexts = await Promise.all([1, 2, 3].map(() => browser.newContext({baseURL, locale: 'es-VE'})));
  const errors: string[] = [];
  let practice: Page | undefined;
  let releaseSource: (() => void) | undefined;
  page.on('pageerror', error => errors.push(error.name));
  try {
    const owner = await registerAndConfirm(page, 'drain-owner');
    emails.push(owner);
    operator('{:ok, _} = Juegamuchachon.Admin.promote_owner(System.fetch_env!("DRAIN_OWNER"))', {DRAIN_OWNER: owner});
    await page.goto('/admin');
    await page.getByRole('button', {name: 'Preparar Authenticator'}).click();
    const key = (await page.locator('#mfa-setup-key').innerText()).trim();
    await page.getByLabel('Código de Authenticator', {exact: true}).fill(authenticatorCode(key));
    const [enrolled] = await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/admin/mfa/enroll') && response.request().method() === 'POST'),
      page.getByRole('button', {name: 'Confirmar Authenticator'}).click(),
    ]);
    expect(enrolled.headers()['cache-control']).toContain('no-store');
    await expect(page.locator('#mfa-recovery-codes li')).toHaveCount(8);
    await page.getByRole('link', {name: 'Continuar a administración'}).click();
    await page.getByRole('navigation', {name: 'Administración', exact: true}).getByRole('link', {name: 'Juegos', exact: true}).click();
    await expect(page.getByRole('heading', {name: 'Juegos', exact: true})).toBeVisible();
    await expect(page.locator('#competition-enabled')).toBeChecked();
    await expect(page.locator('#practice-enabled')).toBeChecked();

    const players = await Promise.all(contexts.map(context => context.newPage()));
    for (let index = 0; index < players.length; index++) {
      players[index].on('pageerror', error => errors.push(error.name));
      emails.push(await funded(players[index], `drain-player${index + 1}`));
    }
    const created = operator(`
      {:ok, _} = Juegamuchachon.Rooms.configure_fixture(%{"max_active_rooms" => 2, "min_players" => 2, "max_players" => 2, "entry_minor" => 1000, "fee_basis_points" => 1500, "fee_version" => "fixture-fee-v1", "rules_version" => "fixture-rules-v1"})
      for _ <- 1..2 do
        {:ok, room} = Juegamuchachon.Rooms.open_fixture_room()
        IO.puts("DRAIN_ROOM:" <> room.id)
      end
    `);
    rooms.push(...[...created.matchAll(/DRAIN_ROOM:([0-9a-f-]{36})/g)].map(match => match[1]));
    expect(rooms).toHaveLength(2);
    await enter(players[2], rooms[1]);
    await enter(players[0], rooms[0]);
    await enter(players[1], rooms[0]);
    await expect(players[0].locator('#open-game')).toBeVisible();
    await players[0].locator('#open-game').click();
    await expect(players[0].locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
    await players[0].locator('#game-right').click();
    await expect(players[0].locator('#authoritative-game')).toHaveAttribute('data-sequence', '1');

    await page.reload();
    await expect(page.locator('#admin-mode-status')).toContainText('Partidas en curso: 1. Salas en espera: 1.');
    await page.locator('#competition-enabled').uncheck();
    await page.getByRole('button', {name: 'Guardar disponibilidad', exact: true}).click();
    await expect(page.locator('#admin-mode-status')).toContainText('Competición deshabilitada');
    await expect(page.locator('#admin-game-ejemplo-staging')).toContainText('Competición no disponible');
    await expect(page.locator('#admin-game-ejemplo-staging')).toContainText('Práctica disponible');
    await expect(page.locator('#admin-mode-status')).toContainText('partidas en curso continúan');
    await expect(page.locator('#practice-enabled')).toBeChecked();
    await expect(players[2].locator('#room-cancelled')).toBeVisible();
    await expect(players[2].locator('#room-reserved')).toHaveText('0 chapitas');
    await expect(players[2].locator('#competition-status')).toContainText('deshabilitada');
    await expect(players[0].locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
    expect(operator('{:error, :competition_disabled} = Juegamuchachon.Rooms.open_fixture_room(); IO.puts("DRAIN_DENIED")')).toContain('DRAIN_DENIED');

    // Hold only the delivery of an actual authorized Worker response. The
    // user's start and server authorization happen while practice is enabled;
    // the same downloaded bytes complete locally after the normal mode close.
    // This avoids racing the real two-second simulation; its timers and the
    // existing eight-second download bound remain unchanged.
    practice = await page.context().newPage();
    let sourceReady: () => void;
    const sourceReceived = new Promise<void>(resolve => { sourceReady = resolve; });
    const sourceReleased = new Promise<void>(resolve => { releaseSource = resolve; });
    await practice.route('**/practica/integracion/worker.js', async route => {
      const response = await route.fetch();
      expect(response.status()).toBe(200);
      sourceReady();
      await sourceReleased;
      await route.fulfill({response});
    }, {times: 1});
    await practice.goto('/practica/integracion');
    await page.locator('#practice-enabled').uncheck();
    await practice.locator('#practice-start').click();
    await sourceReceived;
    await expect(practice.locator('#local-practice')).toHaveAttribute('data-status', 'loading');
    await page.getByRole('button', {name: 'Guardar disponibilidad', exact: true}).click();
    await expect(page.locator('#admin-mode-status')).toContainText('Práctica deshabilitada');
    releaseSource();
    await expect(practice.locator('#local-practice')).toHaveAttribute('data-status', 'running');
    await practice.locator('#practice-input').click();
    await expect(practice.locator('#practice-state')).toContainText('Jugador: 1');
    await expect(page.locator('#admin-game-ejemplo-staging')).toContainText('Práctica no disponible');
    expect((await practice.request.get('/practica/integracion')).status()).toBe(404);
    expect((await practice.request.get('/practica/integracion/worker.js', {headers: {'x-requested-with': 'XMLHttpRequest'}})).status()).toBe(404);
    await expect(practice.locator('#local-practice')).toHaveAttribute('data-status', 'completed');
    await practice.close();

    await players[0].locator('#view-match-result').click();
    await expect(players[0].locator('#match-result')).toHaveAttribute('data-status', 'settled', {timeout: 105_000});
    await expect(players[0].locator('#match-entry')).toHaveText('10 chapitas');
    await expect(players[0].locator('#match-prize')).toHaveText('17 chapitas');
    await expect(players[0].locator('#match-net')).toHaveText('7 chapitas');
    await expect(players[0].locator('#match-fee')).toHaveText('15,00% · 3 chapitas');
    await expect(players[0].locator('#payout-rule')).toContainText('mayor puntuación');
    await players[1].goto(players[0].url());
    await expect(players[1].locator('#match-prize')).toHaveText('0 chapitas');
    await expect(players[1].locator('#match-net')).toHaveText('-10 chapitas');
    for (const [player, balance, prize, net] of [[players[0], '107 chapitas', '17 chapitas', '7 chapitas'], [players[1], '90 chapitas', '0 chapitas', '-10 chapitas']] as const) {
      await player.goto('/saldo');
      await expect(player.locator('#available-balance')).toHaveText(balance);
      await expect(player.locator('#reserved-balance')).toHaveText('0 chapitas');
      const settlement = player.locator('li').filter({hasText: 'Liquidación de entrada'});
      await expect(settlement).toHaveCount(1);
      await expect(settlement).toContainText(`Premio ${prize}`);
      await expect(settlement).toContainText(`Beneficio neto de una partida ${net}`);
    }
    await players[2].goto('/saldo');
    await expect(players[2].locator('#available-balance')).toHaveText('100 chapitas');
    await expect(players[2].locator('#reserved-balance')).toHaveText('0 chapitas');
    await page.reload();
    await expect(page.locator('#admin-mode-status')).toContainText('Partidas en curso: 0. Salas en espera: 0.');
    await page.locator('#competition-enabled').check();
    await page.locator('#practice-enabled').check();
    await page.getByRole('button', {name: 'Guardar disponibilidad', exact: true}).click();
    const reopened = operator(`
      {:ok, room} = Juegamuchachon.Rooms.open_fixture_room()
      IO.puts("DRAIN_ROOM:" <> room.id)
      "cancelled" = Juegamuchachon.Repo.get!(Juegamuchachon.Rooms.Room, System.fetch_env!("DRAIN_CANCELLED")).status
    `, {DRAIN_CANCELLED: rooms[1]});
    const newRoom = reopened.match(/DRAIN_ROOM:([0-9a-f-]{36})/)?.[1];
    if (!newRoom) throw new Error('The new offer was not created after draining completed.');
    rooms.push(newRoom);
    expect((await page.request.get('/practica/integracion/worker.js', {headers: {'x-requested-with': 'XMLHttpRequest'}})).status()).toBe(200);
    expect(errors).toEqual([]);
  } finally {
    releaseSource?.();
    await Promise.allSettled([...contexts.map(context => context.close()), ...(practice ? [practice.close()] : [])]);
    operator(`
      import Ecto.Query
      alias Juegamuchachon.{Repo, Rooms}
      room_ids = System.fetch_env!("DRAIN_ROOMS") |> Jason.decode!()
      emails = System.fetch_env!("DRAIN_EMAILS") |> Jason.decode!()
      true = Enum.all?(room_ids, &match?({:ok, _}, Ecto.UUID.cast(&1)))
      true = Enum.all?(emails, &String.match?(&1, ~r/^drain-(owner|player[123])-[0-9a-f-]{36}@example\\.test$/))
      ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
      {:ok, :cleaned} = Repo.transact(fn ->
        Rooms.lock_gate!()
        Repo.delete_all(from r in Rooms.Room, where: r.id in ^room_ids)
        Repo.delete_all(from transfer in Juegamuchachon.Payments.MockTransfer, where: transfer.user_id in ^ids)
        Repo.delete_all(from operation in Juegamuchachon.Wallets.Operation, where: operation.user_id in ^ids)
        Repo.delete_all(from wallet in Juegamuchachon.Wallets.Wallet, where: wallet.user_id in ^ids)
        Repo.delete_all(from user in Juegamuchachon.Accounts.User, where: user.id in ^ids)
        Repo.update_all(Rooms.Settings, set: [competition_enabled: true, practice_enabled: true])
        {:ok, :cleaned}
      end)
      {:ok, _} = Rooms.configure_fixture(%{"max_active_rooms" => 2, "min_players" => 2, "max_players" => 12, "entry_minor" => 1000, "fee_basis_points" => 1500, "fee_version" => "fixture-fee-v1", "rules_version" => "fixture-rules-v1"})
    `, {DRAIN_ROOMS: JSON.stringify(rooms), DRAIN_EMAILS: JSON.stringify(emails)});
  }
});
