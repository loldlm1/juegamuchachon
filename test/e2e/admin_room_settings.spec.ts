import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { expect, test } from './support/private';
import { registerAndConfirm } from './support/player';

// Pinned Playwright can retain automatic ARIA error snapshots even with traces off.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(120_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Requires the guarded isolated fixture server.');

function operator(code: string, values: Record<string, string> = {}) {
  try {
    return execFileSync('bin/e2e-mix', ['run', '-e', code], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000,
      env: { ...process.env, ...values },
    });
  } catch { throw new Error('The isolated future-room operator setup or cleanup failed.'); }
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
        .replace(/\b[0-9]{6}\b/g, '[REDACTED CODE]');
    }
    error.errorContext = undefined;
  }
});

test('the MFA owner changes only future quotes while a connected player retains the reservation', async ({ page, browser, baseURL }) => {
  const emails: string[] = [];
  const roomIds: string[] = [];
  const playerContext = await browser.newContext({ baseURL, locale: 'es-VE' });
  try {
    const ownerEmail = await registerAndConfirm(page, 'future-owner');
    emails.push(ownerEmail);
    operator('Juegamuchachon.Admin.promote_owner(System.fetch_env!("FUTURE_OWNER_EMAIL")) |> then(fn {:ok, _} -> :ok end)', { FUTURE_OWNER_EMAIL: ownerEmail });
    await page.goto('/admin');
    await page.getByRole('button', { name: 'Preparar Authenticator' }).click();
    const key = (await page.locator('#mfa-setup-key').innerText()).trim();
    await page.getByLabel('Código de Authenticator', { exact: true }).fill(authenticatorCode(key));
    const [enrolled] = await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/admin/mfa/enroll') && response.request().method() === 'POST'),
      page.getByRole('button', { name: 'Confirmar Authenticator' }).click(),
    ]);
    expect(enrolled.headers()['cache-control']).toContain('no-store');
    await expect(page.locator('#mfa-recovery-codes li')).toHaveCount(8);
    await page.getByRole('link', { name: 'Continuar a administración' }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('navigation', { name: 'Administración', exact: true }).getByRole('link', { name: 'Juegos', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Juegos', exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Administración', exact: true }).getByRole('link', { name: 'Juegos', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#admin-game-ejemplo-staging')).toContainText('Competición disponible');
    await expect(page.locator('#admin-game-personalizado')).toContainText('No disponible');
    await expect(page.getByRole('group', { name: 'Capacidad y participantes', exact: true }).getByLabel('Número de salas para nuevas ofertas')).toHaveValue('2');
    await expect(page.getByRole('group', { name: 'Entrada y comisión', exact: true }).getByLabel('Entrada fija en chapitas de prueba')).toHaveValue('10,00');
    await expect(page.getByRole('group', { name: 'Reglas e inicio', exact: true }).getByLabel('Reglas compatibles para nuevas ofertas')).toHaveValue('fixture-rules-v1');
    await expect(page.locator('#room-count')).toHaveValue('2');
    await expect(page.locator('#future-entry')).toHaveValue('10,00');
    await expect(page.locator('#future-fee')).toHaveValue('15,00');
    await expect(page.locator('#minimum-players')).toHaveAttribute('readonly', '');
    await expect(page.locator('#validated-room-capacity')).toContainText('2 salas');

    const firstOutput = operator(`
      {:ok, _} = Juegamuchachon.Rooms.configure_fixture(%{"max_active_rooms" => 2, "min_players" => 2, "max_players" => 2, "entry_minor" => 1000, "fee_basis_points" => 1500, "fee_version" => "fixture-fee-v1", "rules_version" => "fixture-rules-short-v1"})
      {:ok, room} = Juegamuchachon.Rooms.open_fixture_room()
      IO.puts("FUTURE_ROOM:" <> room.id)
    `);
    const firstId = firstOutput.match(/FUTURE_ROOM:([0-9a-f-]{36})/)?.[1];
    if (!firstId) throw new Error('The first owned offer was not created.');
    roomIds.push(firstId);

    const player = await playerContext.newPage();
    emails.push(await registerAndConfirm(player, 'future-player'));
    await player.goto('/saldo');
    await player.locator('#recharge-amount').fill('100,00');
    await player.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
    await expect(player.locator('#available-balance')).toHaveText('100 chapitas');
    await player.goto(`/salas/${firstId}`);
    await player.getByRole('button', { name: 'Reservar entrada y plaza', exact: true }).click();
    await expect(player.locator('#room-ready')).toBeVisible();
    await expect(player.locator('#room-reserved')).toHaveText('10 chapitas');

    await page.locator('#maximum-players').fill('4');
    await page.locator('#future-entry').fill('25,50');
    await page.locator('#future-fee').fill('20');
    await page.locator('#future-rules').selectOption('fixture-rules-v1');
    await expect(page.locator('#future-rules option:checked')).toHaveText('Partida estándar · 90 segundos');
    await page.getByRole('button', { name: 'Guardar para nuevas ofertas' }).click();
    await expect(page.locator('#flash-info')).toContainText('nuevas ofertas');
    await expect(page.locator('#future-fee')).toHaveValue('20,00');
    await expect(player.getByRole('main')).toContainText('Comisión de prueba: 15,00%');
    await expect(player.getByRole('main')).toContainText('mínimo 2, máximo 2');
    await expect(player.getByRole('main')).toContainText('Duración: 10 segundos');
    await expect(player.locator('#room-reserved')).toHaveText('10 chapitas');
    await expect(player.locator('#match-started')).toHaveCount(0);

    const secondOutput = operator('{:ok, room} = Juegamuchachon.Rooms.open_fixture_room(); IO.puts("FUTURE_ROOM:" <> room.id)');
    const secondId = secondOutput.match(/FUTURE_ROOM:([0-9a-f-]{36})/)?.[1];
    if (!secondId) throw new Error('The second owned offer was not created.');
    roomIds.push(secondId);
    const quote = await playerContext.newPage();
    await quote.goto(`/salas/${secondId}`);
    await expect(quote.getByRole('main')).toContainText('25,50 chapitas');
    await expect(quote.getByRole('main')).toContainText('Comisión de prueba: 20,00%');
    await expect(quote.getByRole('main')).toContainText('mínimo 2, máximo 4');
    await expect(quote.getByRole('main')).toContainText('Duración: 90 segundos');
    await expect(player.locator('#room-reserved')).toHaveText('10 chapitas');

    // A rejected edit remains correctable without losing the selected conditions.
    await page.locator('#future-entry').fill('1,001');
    await page.getByRole('button', { name: 'Guardar para nuevas ofertas' }).click();
    await expect(page.getByRole('group', { name: 'Entrada y comisión', exact: true })).toContainText('un máximo de dos decimales');
    await expect(page.locator('#future-entry')).toHaveValue('1,001');
    await expect(page.locator('#future-fee')).toHaveValue('20,00');
    await expect(page.locator('#future-rules')).toHaveValue('fixture-rules-v1');
    await page.locator('#future-entry').fill('25,50');
    await page.getByRole('button', { name: 'Guardar para nuevas ofertas' }).click();
    await expect(page.locator('#flash-info')).toContainText('nuevas ofertas');

    const csrf = await page.locator('meta[name="csrf-token"]').getAttribute('content');
    const invalid = await page.request.post('/admin/salas/configuracion', { form: {
      _csrf_token: csrf!, 'settings[max_active_rooms]': '3', 'settings[min_players]': '2',
      'settings[max_players]': '4', 'settings[entry_amount]': '25,50', 'settings[fee_percent]': '20',
      'settings[fee_version]': 'fixture-fee-v1', 'settings[rules_version]': 'fixture-rules-short-v1',
    } });
    expect(invalid.status()).toBe(422);
    const forged = await page.request.post('/admin/salas/configuracion', { form: {
      _csrf_token: csrf!, 'settings[max_active_rooms]': '2', 'settings[min_players]': '2',
      'settings[max_players]': '4', 'settings[entry_amount]': '25,50', 'settings[fee_percent]': '20',
      'settings[fee_version]': 'fixture-fee-v1', 'settings[rules_version]': 'fixture-rules-short-v1',
      'settings[winner]': 'client-selected', 'settings[publish]': 'true',
    } });
    expect(forged.status()).toBe(422);
    await page.reload();
    await expect(page.locator('#room-count')).toHaveValue('2');
    await expect(page.locator('#future-entry')).toHaveValue('25,50');
    expect((await quote.request.get('/admin/salas/configuracion')).status()).toBe(403);
    await expect(player.locator('#room-reserved')).toHaveText('10 chapitas');
  } finally {
    await playerContext.close();
    operator(`
      import Ecto.Query
      alias Juegamuchachon.{Repo, Rooms}
      room_ids = System.fetch_env!("FUTURE_ROOM_IDS") |> Jason.decode!()
      emails = System.fetch_env!("FUTURE_EMAILS") |> Jason.decode!()
      true = Enum.all?(room_ids, &match?({:ok, _}, Ecto.UUID.cast(&1)))
      true = Enum.all?(emails, &String.match?(&1, ~r/^future-(owner|player)-[0-9a-f-]{36}@example\\.test$/))
      Enum.each(room_ids, fn id -> {:ok, _} = Rooms.cancel_fixture_room(id) end)
      ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
      {:ok, :cleaned} = Repo.transact(fn ->
        Repo.one!(from s in Rooms.Settings, where: s.id == 1, lock: "FOR UPDATE")
        Repo.delete_all(from r in Rooms.Room, where: r.id in ^room_ids)
        Repo.delete_all(from op in Juegamuchachon.Wallets.Operation, where: op.user_id in ^ids)
        Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
        {:ok, :cleaned}
      end)
      {:ok, _} = Rooms.configure_fixture(%{"max_active_rooms" => 2, "min_players" => 2, "max_players" => 12, "entry_minor" => 1000, "fee_basis_points" => 1500, "fee_version" => "fixture-fee-v1", "rules_version" => "fixture-rules-v1"})
    `, { FUTURE_ROOM_IDS: JSON.stringify(roomIds), FUTURE_EMAILS: JSON.stringify(emails) });
  }
});
