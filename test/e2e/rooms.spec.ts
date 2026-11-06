import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from './support/private';
import { registerAndConfirm } from './support/player';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(120_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Requires the guarded isolated fixture server.');
let ownedRoom: string | null = null;
const ownedEmails: string[] = [];
test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    for (const key of ['message', 'stack'] as const) {
      if (error[key]) error[key] = error[key]!.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]').replace(/(data-(?:csrf|phx-session|phx-static)=")[^"]+/g, '$1[redacted]');
    }
  }
  if (ownedRoom) {
    execFileSync('bin/e2e-mix', ['run', '-e', `
      import Ecto.Query
      alias Juegamuchachon.Repo
      room_id = System.fetch_env!("ROOM_FIXTURE_ID")
      {:ok, ^room_id} = Ecto.UUID.cast(room_id)
      emails = System.fetch_env!("ROOM_FIXTURE_EMAILS") |> String.split("\\n", trim: true)
      true = Enum.all?(emails, &String.match?(&1, ~r/^rooms-(first|second)-[0-9a-f-]{36}@example\\.test$/))
      ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
      {:ok, :cleaned} = Repo.transact(fn ->
        Repo.one!(from s in Juegamuchachon.Rooms.Settings, where: s.id == 1, lock: "FOR UPDATE")
        Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^room_id)
        Repo.delete_all(from op in Juegamuchachon.Wallets.Operation, where: op.user_id in ^ids)
        Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
        {:ok, :cleaned}
      end)
    `], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, ROOM_FIXTURE_ID: ownedRoom, ROOM_FIXTURE_EMAILS: ownedEmails.join('\n')}});
  }
});

function roomFixture() {
  const output = execFileSync('bin/e2e-mix', ['run', '-e', '{:ok, _} = Juegamuchachon.Rooms.configure_fixture(%{"max_players" => 3}); {:ok, room} = Juegamuchachon.Rooms.open_fixture_room(); IO.puts("ROOM_FIXTURE_ID:" <> room.id)'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const id = output.match(/ROOM_FIXTURE_ID:([0-9a-f-]{36})/)?.[1];
  if (!id) throw new Error('The isolated room fixture was not created.');
  ownedRoom = id;
  return id;
}
async function fundedPlayer(page: Page, prefix: string) {
  ownedEmails.push(await registerAndConfirm(page, prefix));
  const name = (await page.locator('#public-username').innerText()).trim();
  const close = page.locator('#flash-info').getByRole('button', { name: 'Cerrar', exact: true });
  if (await close.isVisible()) await close.click();
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('100,00');
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#available-balance')).toHaveText('100 chapitas');
  return name;
}
async function enter(page: Page, id: string) {
  await page.goto(`/salas/${id}`);
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByRole('button', { name: 'Reservar entrada y plaza', exact: true }).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#room-ready')).toBeVisible();
}

test('real room sockets honor tab ownership, abandoned admission leases and readiness commitment', async ({ page, browser, baseURL }) => {
  const id = roomFixture();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.name));
  await fundedPlayer(page, 'rooms-first');
  await enter(page, id);
  await page.locator('#room-ready').click();
  await expect(page.locator('#room-ready-status')).toHaveText('Listo');
  await expect(page.locator('#match-started')).toHaveCount(0);
  await expect(page.locator('#room-countdown')).toHaveCount(0);

  const tab = await page.context().newPage();
  await tab.goto(`/salas/${id}`);
  await expect(tab.locator('#room-ready-status')).toHaveText('Listo');
  await page.close();
  await expect(tab.locator('#room-reserved')).toHaveText('10 chapitas');
  await expect(tab.getByRole('button', { name: 'Salir y liberar reserva', exact: true })).toBeVisible();
  await tab.close();

  const owner = await tab.context().newPage();
  await owner.goto('/saldo');
  await expect(owner.locator('#reserved-balance')).toHaveText('0 chapitas');
  // An ordinary HTTP client may accept the quoted offer and vanish before any room socket.
  const csrf = await owner.locator('meta[name="csrf-token"]').getAttribute('content');
  const offered = await owner.request.get(`/salas/${id}`);
  expect(offered.status()).toBe(200);
  expect((await offered.text()).includes('180 segundos')).toBe(true);
  const abandoned = await owner.request.post(`/salas/${id}/entrar`, { form: { _csrf_token: csrf!, 'join[operation_id]': randomUUID(), 'join[quote_id]': id } });
  expect(abandoned.status()).toBe(200);
  await expect(owner.locator('#reserved-balance')).toHaveText('10 chapitas');
  await expect(owner.locator('#reserved-balance')).toHaveText('0 chapitas', { timeout: 40_000 });

  await enter(owner, id);
  await expect(owner.locator('#room-ready-status')).toHaveText('Sin marcar Listo');
  const secondContext = await browser.newContext({ baseURL, locale: 'es-VE' });
  try {
    const second = await secondContext.newPage();
    await fundedPlayer(second, 'rooms-second');
    await enter(second, id);
    await expect(owner.locator('#room-countdown')).toContainText(/Comienzo en \d+ segundos/);
    const seconds = Number((await owner.locator('#room-countdown').innerText()).match(/Comienzo en (\d+)/)?.[1]);
    expect(seconds).toBeGreaterThan(0);
    expect(seconds).toBeLessThanOrEqual(180);
    await owner.locator('#room-ready').click();
    await expect(owner.locator('#match-started')).toHaveCount(0);
    await second.locator('#room-ready').click();
    await expect(second.locator('#match-started')).toContainText('Partida iniciada');
    await expect(owner.locator('#match-started')).toContainText('Partida iniciada');
    await expect(owner.locator('#match-roster-size')).toContainText('2');
    await expect(owner.locator('#room-reserved')).toHaveText('0 chapitas');
    await owner.close();
    const reconnect = await tab.context().newPage();
    await reconnect.goto(`/salas/${id}`);
    await expect(reconnect.locator('#match-started')).toContainText('Partida iniciada');
    await expect(reconnect.locator('#room-available')).toHaveText('90 chapitas');
    await expect(reconnect.locator('#room-ready')).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally { await secondContext.close(); }
});

test('admitted names, distinct Listo and last-confirmed connection recovery use the same room', async ({ page, browser, baseURL }) => {
  const id = roomFixture();
  const firstName = await fundedPlayer(page, 'rooms-first');
  await enter(page, id);
  await expect(page.locator('#room-roster li')).toHaveCount(1);
  await expect(page.locator('#room-roster li')).toContainText(`${firstName} · Tú`);
  await expect(page.locator('#room-roster li')).toContainText('Conectado · Sin marcar Listo');
  const context = await browser.newContext({ baseURL, locale: 'es-VE' });
  try {
    const second = await context.newPage();
    const secondName = await fundedPlayer(second, 'rooms-second');
    await second.goto(`/salas/${id}`);
    await expect(second.locator('#room-roster')).toHaveCount(0);
    expect(await second.locator('main').innerText()).not.toContain(firstName);
    await enter(second, id);
    await expect(page.locator('#room-roster li')).toHaveCount(2);
    await expect(page.locator('#room-roster')).toContainText(secondName);
    await page.locator('#room-ready').click();
    await expect(second.locator('#room-roster')).toContainText(`${firstName} · Conectado · Listo`);
    await expect(second.locator('#match-started')).toHaveCount(0);
    // Only the allowlisted public roster; never capture session-bearing markup.
    await page.locator('#room-roster').screenshot({ path: test.info().outputPath('waiting-roster.png') });

    // A second owned tab keeps the reservation while this transport reconnects.
    const keeper = await page.context().newPage();
    await keeper.goto(`/salas/${id}`);
    await expect(keeper.locator('#room-roster li')).toHaveCount(2);
    await page.evaluate(() => (window as any).liveSocket.disconnect());
    await expect(page.locator('#room-roster-offline')).toBeVisible();
    await expect(page.locator('#room-roster-offline')).toContainText('Última vista confirmada');
    await expect(page.locator('#room-roster')).toContainText(secondName);
    await page.evaluate(() => (window as any).liveSocket.connect());
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await expect(page.locator('#room-roster-offline')).toBeHidden();
    await expect(page.locator('#room-roster-read')).toContainText('Sala actualizada');
    await expect(page.locator('#room-roster li')).toHaveCount(2);
    await expect(page.locator('#room-reserved')).toHaveText('10 chapitas');

    await second.locator('#room-ready').click();
    await expect(page.locator('#match-started')).toBeVisible();
    await expect(page.locator('#room-roster')).toHaveAttribute('data-phase', 'running');
    await expect(page.locator('#room-roster li')).toHaveCount(2);
    await expect(page.locator('#room-roster')).toContainText(firstName);
    await expect(page.locator('#room-roster')).toContainText(secondName);
    await expect(page.locator('#room-roster li').first()).toBeVisible();
    await expect(page.locator('#room-roster li').last()).toBeVisible();
    await expect(page.locator('#room-roster')).not.toContainText('Sin marcar Listo');
    await expect(page.locator('#room-available')).toHaveText('90 chapitas');
    await page.locator('#room-roster li').last().scrollIntoViewIfNeeded();
    await expect(page.locator('#room-roster li').first()).toBeInViewport();
    await expect(page.locator('#room-roster li').last()).toBeInViewport();
    await page.locator('#room-roster').screenshot({ path: test.info().outputPath('started-roster.png') });
    await keeper.close();
  } finally { await context.close(); }
});
