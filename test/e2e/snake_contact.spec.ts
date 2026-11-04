import {steerButton} from './support/snake_ui';
import {execFileSync} from 'node:child_process';
import {renameSync, writeFileSync} from 'node:fs';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.setTimeout(120_000);
test.skip(process.env.E2E_SNAKE_PREVIEW !== '1', 'Requires the owned isolated snake harness.');
let roomId: string | undefined;
const emails: string[] = [];
test.afterEach(() => {
  if (!roomId) return;
  execFileSync('bin/e2e-mix', ['run', '-e', `
    import Ecto.Query
    alias Juegamuchachon.Repo
    id = System.fetch_env!("SNAKE_ROOM_ID")
    {:ok, ^id} = Ecto.UUID.cast(id)
    emails = System.fetch_env!("SNAKE_EMAILS") |> String.split("\\n", trim: true)
    true = Enum.all?(emails, &String.match?(&1, ~r/^snake-(one|two)-[0-9a-f-]{36}@example\\.test$/))
    ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
    {:ok, :clean} = Repo.transact(fn ->
      Juegamuchachon.Rooms.lock_gate!()
      Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^id)
      Repo.delete_all(from o in Juegamuchachon.Wallets.Operation, where: o.user_id in ^ids)
      Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
      Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
      {:ok, :clean}
    end)
  `], {stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, SNAKE_ROOM_ID: roomId, SNAKE_EMAILS: emails.join('\n')}});
  roomId = undefined; emails.length = 0;
});
async function enter(page: Page, prefix: string, id: string) {
  emails.push(await registerAndConfirm(page, prefix));
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('200');
  await page.getByRole('button', {name: 'Recarga simulada gratuita', exact: true}).click();
  await page.goto('/');
  await page.locator('#game-serpientes-preview').getByRole('button', {name: 'Entrar a competición', exact: true}).click();
  await page.locator(`#room-${id}`).getByRole('link', {name: 'Ver condiciones antes de entrar', exact: true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
}
test('mutual head contact shows exact shared loss and protected desktop/mobile return before the final result', async ({page, browser, baseURL}) => {
  const database = process.env.E2E_DATABASE!;
  if (database !== 'juegamuchachon_e2e_spec46_53') throw new Error('Expected the owned comeback browser database');
  const output = execFileSync('bin/e2e-mix', ['run', '-e', '{:ok,r}=Juegamuchachon.Rooms.open_snake_contact_room(%{max_players: 2}); IO.puts("SNAKE_ROOM:"<>r.id)'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  roomId = output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];
  if (!roomId) throw new Error('Isolated comeback room unavailable');
  const mobile = await browser.newContext({baseURL, locale: 'es-VE', viewport: {width: 390, height: 844}, hasTouch: true});
  const errors: string[] = [], snapshots: any[] = [];
  page.on('pageerror', error => errors.push(error.name));
  page.on('websocket', ws => ws.on('framereceived', event => {
    const frame = JSON.parse(event.payload.toString());
    if (!String(frame[2]).startsWith('game:')) return;
    const state = frame[3] === 'phx_reply' ? frame[4]?.response : frame[4];
    if (state?.status === 'running') snapshots.push(state);
  }));
  try {
    const second = await mobile.newPage(); second.on('pageerror', error => errors.push(error.name));
    await enter(page, 'snake-one', roomId); await enter(second, 'snake-two', roomId);
    await page.locator('#open-game').click(); await second.locator('#open-game').click();
    const root = page.locator('#authoritative-game');
    await expect(root).toHaveAttribute('data-game-adapter', 'snake-contact-v1');
    await expect(root).toHaveAttribute('data-status', 'running');
    await expect(page.locator('#snake-comeback-rules')).toContainText('dos segundos');
    await expect(page.locator('#snake-contact-rules')).toContainText('ambas pierden una sola vez');
    await expect(page.locator('#game-state')).toContainText('perdiste 9 puntos; comida de colisión 4', {timeout: 10_000});
    await expect(page.locator('#game-state')).toContainText('Protección:');
    await expect(page.locator('#game-state')).toContainText('sin recoger, dañar ni bloquear');
    expect(snapshots.some(state => state.food.some((food: any) => food.kind === 'collision' && food.value === 4))).toBe(true);
    const contact = snapshots.find(state => state.players.every((p: any) => p.deaths === 1 && p.protected_ms > 0));
    expect(contact).toBeTruthy();
    expect(new Set(contact.players.map((p: any) => p.last_collision_ms)).size).toBe(1);
    const sequence = Number(await root.getAttribute('data-sequence'));
    await steerButton(page, '#snake-north');
    await expect.poll(async () => Number(await root.getAttribute('data-sequence'))).toBeGreaterThan(sequence);
    await expect(page.locator('#game-state')).not.toContainText('Protección:', {timeout: 5000});
    await expect(root).toHaveAttribute('data-status', 'running');
    const clock = `/tmp/${database}_snake_clock`, nextClock = `${clock}.next-${process.pid}`;
    writeFileSync(nextClock, '300000', {mode: 0o600, flag: 'wx'}); renameSync(nextClock, clock);
    await expect(root).toHaveAttribute('data-status', /^(pending_settlement|settled)$/, {timeout: 15_000});
    await expect(page.locator('#snake-boost')).toBeDisabled();
    await expect(page.locator('#game-time')).toHaveText('Partida finalizada.');
    await page.locator('#view-match-result').click();
    await expect(page.locator('#match-result')).toHaveAttribute('data-status', 'settled', {timeout: 15_000});
    await expect(page.locator('#match-entry')).toHaveText('100 chapitas');
    await expect(page.locator('#match-fee')).toHaveText('15,00% · 30 chapitas');
    expect(errors).toEqual([]);
  } finally {await mobile.close();}
});
