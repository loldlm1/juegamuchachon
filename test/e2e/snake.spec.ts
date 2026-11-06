import {steerButton} from './support/snake_ui';
import {execFileSync} from 'node:child_process';
import {renameSync, writeFileSync} from 'node:fs';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.setTimeout(120_000);
test.skip(process.env.E2E_SNAKE_PREVIEW !== '1', 'Requires the isolated saved snake-preview-v1 harness.');
let roomId: string | undefined;
const emails: string[] = [];
test.afterEach(async () => {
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
async function funded(page: Page, prefix: string) {
  emails.push(await registerAndConfirm(page, prefix));
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('200');
  await page.getByRole('button', {name: 'Recarga simulada gratuita', exact: true}).click();
  await expect(page.locator('#available-balance')).toHaveText('200 chapitas');
}
async function enter(page: Page, id: string) {
  await page.goto('/');
  const game = page.locator('#game-serpientes-preview');
  await expect(game).toContainText('Candidata 0.5.0');
  await game.getByRole('button', {name: 'Entrar a competición', exact: true}).click();
  await expect(page).toHaveURL(/\/salas$/);
  await page.locator(`#room-${id}`).getByRole('link', {name: 'Ver condiciones antes de entrar', exact: true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#room-conditions')).toContainText('100 chapitas');
  await expect(page.locator('#room-conditions')).toContainText('300 segundos');
  await page.getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
}

test('isolated Canvas steering and earned food reach the saved five-minute result and wallet once', async ({page, browser, baseURL}) => {
  const ownedDatabase = process.env.E2E_DATABASE!;
  if (!/^juegamuchachon_e2e_spec46_(?:49(?:_client|_viewport_merge)?|50|51|59_browser)$/.test(ownedDatabase)) throw new Error('Expected an owned snake browser database');
  const beginClock = `/tmp/${ownedDatabase}_snake_clock`, beginNext = `${beginClock}.begin-${process.pid}`;
  writeFileSync(beginNext, '0', {mode: 0o600, flag: 'wx'}); renameSync(beginNext, beginClock);
  const output = execFileSync('bin/e2e-mix', ['run', '-e', '{:ok,r}=Juegamuchachon.Rooms.open_snake_preview_room(); IO.puts("SNAKE_ROOM:"<>r.id)'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  roomId = output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];
  if (!roomId) throw new Error('Isolated snake room unavailable');
  await page.addInitScript(() => {
    const inputs: {at: number}[] = [];
    (window as any).__snakeInputTimes = inputs;
    const send = WebSocket.prototype.send;
    WebSocket.prototype.send = function(data) {
      if (typeof data === 'string') {
        try {if (JSON.parse(data)[3] === 'input') inputs.push({at: performance.now()});} catch {}
      }
      return send.call(this, data);
    };
  });
  const errors: string[] = [];
  const inputs: {at: number, body: {seq: number, angle: number}}[] = [];
  const received: object[] = [];
  page.on('websocket', ws => ws.on('framereceived', event => {
    const frame = JSON.parse(event.payload.toString());
    if (!String(frame[2]).startsWith('game:')) return;
    const state = frame[3] === 'phx_reply' ? frame[4]?.response : frame[4];
    received.push({event: frame[3], status: state?.status, reason: state?.reason, elapsed: state?.elapsed_ms, outcome: state?.outcome});
    if (received.length > 10) received.shift();
  }));
  page.on('pageerror', error => errors.push(error.name));
  page.on('websocket', ws => ws.on('framesent', event => {
    const frame = JSON.parse(event.payload.toString());
    if (frame[3] === 'input') inputs.push({at: Date.now(), body: frame[4]});
  }));
  const context = await browser.newContext({baseURL, locale: 'es-VE', viewport: {width: 390, height: 844}, hasTouch: true});
  try {
    const second = await context.newPage(); second.on('pageerror', error => errors.push(error.name));
    await funded(page, 'snake-one'); await funded(second, 'snake-two');
    await enter(page, roomId); await expect(page.locator('#room-reserved')).toHaveText('100 chapitas');
    await enter(second, roomId);
    await expect(page.locator('#open-game')).toBeVisible();
    await page.locator('#open-game').click(); await second.locator('#open-game').click();
    const root = page.locator('#authoritative-game');
    await expect(root).toHaveAttribute('data-game-adapter', 'snake-preview-v1');
    await expect(root).toHaveAttribute('data-status', 'running');
    await expect(root).toHaveAttribute('data-game-release', '0.1.0');
    await expect(page.locator('#game-canvas')).toHaveAttribute('data-camera-span', '880');
    await expect(second.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
    await expect(page.getByRole('heading', {name: 'Serpientes · candidata 0.1.0', exact: true})).toBeVisible();
    await expect(page.locator('#game-time')).toContainText('Tiempo restante: 29');
    await steerButton(page, '#snake-east'); await steerButton(second, '#snake-south', true);
    await expect.poll(() => inputs.length).toBeGreaterThan(0);
    await expect(second.locator('#authoritative-game')).toHaveAttribute('data-sequence', /^[1-9]\d*$/);
    await expect(page.locator('#game-state')).toContainText(/Masa ganada: [1-9]\d* puntos/);
    const canvas = page.locator('#game-canvas');
    expect(await canvas.evaluate((el: HTMLCanvasElement) => el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data.some((v, i) => i % 4 !== 3 && v > 0))).toBe(true);
    await canvas.screenshot({path: test.info().outputPath('snake-arena.png')});
    for (const email of emails) await expect(page.locator('#game-roster')).not.toContainText(email);
    const box = (await canvas.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
    await page.keyboard.down('ArrowRight');
    await expect.poll(() => inputs.length).toBeGreaterThan(2);
    await page.keyboard.up('ArrowRight');
    for (const input of inputs) {
      expect(Object.keys(input.body).sort()).toEqual(['angle', 'seq']);
      expect(Number.isInteger(input.body.seq)).toBe(true);
      expect(Math.abs(input.body.angle)).toBeLessThanOrEqual(Math.PI);
    }
    // Observe native send time on the browser clock; Node event delivery can be batched.
    const timings: {at: number}[] = await page.evaluate(() => (window as any).__snakeInputTimes);
    expect(timings.length).toBeGreaterThan(2);
    for (let i = 1; i < timings.length; i++) expect(timings[i].at - timings[i - 1].at).toBeGreaterThanOrEqual(99);
    const previous = Number(await root.getAttribute('data-sequence'));
    await page.reload();
    await expect(root).toHaveAttribute('data-status', 'running');
    await expect.poll(async () => Number(await root.getAttribute('data-sequence'))).toBeGreaterThanOrEqual(previous);
    await steerButton(page, '#snake-east');
    await expect.poll(async () => Number(await root.getAttribute('data-sequence'))).toBeGreaterThan(previous);
    // Private owned harness advances authoritative time; saved duration stays 300000.
    const database = process.env.E2E_DATABASE!;
    if (!/^juegamuchachon_e2e_spec46_(?:49(?:_client|_viewport_merge)?|50|51|59_browser)$/.test(database)) throw new Error('Expected the owned snake browser database');
    const clock = `/tmp/${database}_snake_clock`, nextClock = `${clock}.next-${process.pid}`;
    writeFileSync(nextClock, '300000', {mode: 0o600, flag: 'wx'});
    renameSync(nextClock, clock);
    try {
      await expect(root).toHaveAttribute('data-status', /^(pending_settlement|settled)$/, {timeout: 15_000});
    } catch {
      const diagnostic = execFileSync('bin/e2e-mix', ['run', '-e', `
        id = System.fetch_env!("SNAKE_MATCH_ID")
        {:ok, ^id} = Ecto.UUID.cast(id)
        match = Juegamuchachon.Repo.get!(Juegamuchachon.Rooms.Match, id)
        IO.puts("SNAKE_STATE:" <> Jason.encode!(%{status: match.status, outcome: match.outcome}))
      `], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, SNAKE_MATCH_ID: (await root.getAttribute('data-match-id'))!}});
      const saved = JSON.parse(diagnostic.match(/SNAKE_STATE:(.*)/)![1]);
      throw new Error(`Authoritative deadline did not reach client: ${JSON.stringify({errors, received, saved})}`);
    }
    await expect(page.locator('#snake-east')).toBeDisabled();
    await expect(page.locator('#game-time')).toHaveText('Partida finalizada.');
    for (const [player, prize, net, balance] of [[page, '120 chapitas', '20 chapitas', '220 chapitas'], [second, '50 chapitas', '-50 chapitas', '150 chapitas']] as const) {
      await player.locator('#view-match-result').click();
      await expect(player.locator('#match-result')).toHaveAttribute('data-status', 'settled', {timeout: 15_000});
      await expect(player.locator('#match-entry')).toHaveText('100 chapitas');
      await expect(player.locator('#match-prize')).toHaveText(prize);
      await expect(player.locator('#match-net')).toHaveText(net);
      await expect(player.locator('#match-fee')).toHaveText('15,00% · 30 chapitas');
      await expect(player.locator('#payout-rule')).toContainText('85');
      await expect(player.locator('#result-players [data-result-row]')).toHaveCount(2);
      const standings = await player.locator('#result-players').textContent();
      await player.reload(); await expect(player.locator('#result-players')).toHaveText(standings!);
      await player.getByRole('link', {name: 'Ver saldo y movimientos', exact: true}).click();
      await expect(player.locator('#available-balance')).toHaveText(balance);
      await expect(player.locator('#reserved-balance')).toHaveText('0 chapitas');
      await expect(player.locator('li').filter({hasText: 'Liquidación de entrada'})).toHaveCount(1);
    }
    expect(errors).toEqual([]);
  } finally {await context.close();}
});
