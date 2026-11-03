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
function commands(page: Page) {
  const inputs: {seq: number, angle: number, boost: boolean}[] = [];
  page.on('websocket', ws => ws.on('framesent', event => {
    const frame = JSON.parse(event.payload.toString());
    if (frame[3] === 'input') inputs.push(frame[4]);
  }));
  return inputs;
}

test('desktop Space and held mobile boost send press/release and preserve authoritative final mass', async ({page, browser, baseURL}) => {
  const database = process.env.E2E_DATABASE!;
  if (database !== 'juegamuchachon_e2e_spec46_51') throw new Error('Expected the owned boost browser database');
  const output = execFileSync('bin/e2e-mix', ['run', '-e', '{:ok,r}=Juegamuchachon.Rooms.open_snake_adaptive_room(%{max_players: 2}); IO.puts("SNAKE_ROOM:"<>r.id)'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  roomId = output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];
  if (!roomId) throw new Error('Isolated boost room unavailable');
  const mobile = await browser.newContext({baseURL, locale: 'es-VE', viewport: {width: 390, height: 844}, hasTouch: true});
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.name));
  try {
    const second = await mobile.newPage(); second.on('pageerror', error => errors.push(error.name));
    const desktopInputs = commands(page), mobileInputs = commands(second);
    await enter(page, 'snake-one', roomId); await enter(second, 'snake-two', roomId);
    await page.locator('#open-game').click(); await second.locator('#open-game').click();
    const root = page.locator('#authoritative-game');
    await expect(root).toHaveAttribute('data-game-adapter', 'snake-adaptive-boost-v1');
    await expect(root).toHaveAttribute('data-status', 'running');
    await expect(page.locator('#game-state')).toContainText(/Masa ganada: [1-9]\d* puntos/);
    await page.keyboard.down('Space');
    await expect.poll(() => desktopInputs.some(input => input.boost)).toBe(true);
    await expect(page.locator('#game-state')).toContainText('Masa ganada: 0 puntos');
    await page.keyboard.up('Space');
    await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false);
    const boost = second.locator('#snake-boost');
    await expect(boost).toBeEnabled(); await boost.scrollIntoViewIfNeeded();
    const box = (await boost.boundingBox())!;
    const cdp = await mobile.newCDPSession(second);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: box.x + box.width / 2, y: box.y + box.height / 2}]});
    await expect.poll(() => mobileInputs.some(input => input.boost)).toBe(true);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await expect.poll(() => mobileInputs.at(-1)?.boost).toBe(false);
    await cdp.detach();
    for (const input of [...desktopInputs, ...mobileInputs]) {
      expect(Object.keys(input).sort()).toEqual(['angle', 'boost', 'seq']);
      expect(typeof input.boost).toBe('boolean');
      expect(Math.abs(input.angle)).toBeLessThanOrEqual(Math.PI);
    }
    const clock = `/tmp/${database}_snake_clock`, nextClock = `${clock}.next-${process.pid}`;
    writeFileSync(nextClock, '300000', {mode: 0o600, flag: 'wx'}); renameSync(nextClock, clock);
    await expect(root).toHaveAttribute('data-status', /^(pending_settlement|settled)$/, {timeout: 15_000});
    await expect(page.locator('#snake-boost')).toBeDisabled();
    await expect(page.locator('#game-state')).toContainText('puntos 0');
    await page.locator('#view-match-result').click();
    await expect(page.locator('#match-result')).toHaveAttribute('data-status', 'settled', {timeout: 15_000});
    await expect(page.locator('#match-prize')).toHaveText('85 chapitas');
    await expect(page.locator('#match-net')).toHaveText('-15 chapitas');
    expect(errors).toEqual([]);
  } finally {await mobile.close();}
});
