import {execFileSync} from 'node:child_process';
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
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#room-ready')).toBeEnabled();
}
function commands(page: Page) {
  const inputs: {seq: number, angle: number, boost: boolean}[] = [];
  page.on('websocket', ws => ws.on('framesent', event => {
    const frame = JSON.parse(event.payload.toString());
    if (frame[3] === 'input') inputs.push(frame[4]);
  }));
  return inputs;
}

function states(page: Page) {
  const values: any[] = [];
  page.on('websocket', ws => ws.on('framereceived', event => {
    const f = JSON.parse(event.payload.toString());
    const s = f[3] === 'state' ? f[4] : f[3] === 'phx_reply' ? f[4]?.response : null;
    if (s?.status === 'running') values.push(s);
  }));
  return values;
}

test('candidate desktop taps/reconnect and held touch expose only precise own availability and preserve finite finance', async ({page, browser, baseURL}) => {
  const database = process.env.E2E_DATABASE!;
  if (database !== 'juegamuchachon_e2e_spec97_i104') throw new Error('Expected the owned candidate browser database');
  const output = execFileSync('bin/e2e-mix', ['run', '-e', `
    alias Juegamuchachon.{Repo,Rooms}
    {:ok,_}=Repo.transact(fn ->
      gate=Rooms.lock_gate!(); s=Rooms.GameSettings.ensure!("snake-primitive",gate)
      s |> Ecto.Changeset.change(max_players: 3,duration_seconds: 30) |> Repo.update()
    end)
    {:ok,q}=Juegamuchachon.Games.SnakeImpulsoProfile.quote(%{max_players: 3,duration_seconds: 30})
    {:ok,r}=Repo.insert(struct(Rooms.Room,q)); IO.puts("SNAKE_ROOM:"<>r.id)
  `], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  roomId = output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];
  if (!roomId) throw new Error('Isolated candidate room unavailable');
  const mobile = await browser.newContext({baseURL, locale: 'es-VE', viewport: {width: 390, height: 844}, hasTouch: true});
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.name));
  try {
    const second = await mobile.newPage(); second.on('pageerror', error => errors.push(error.name));
    const desktopInputs = commands(page), mobileInputs = commands(second);
    const desktopStates = states(page), mobileStates = states(second);
    await enter(page, 'snake-one', roomId); await enter(second, 'snake-two', roomId);
    await page.locator('#room-ready').click(); await second.locator('#room-ready').click();
    await expect(page.locator('#open-game')).toBeVisible();
    const href = (await page.locator('#open-game').getAttribute('href'))!;
    await Promise.all([page.goto(href), second.goto(href)]);
    const root = page.locator('#authoritative-game');
    await expect(root).toHaveAttribute('data-game-adapter', 'snake-configured-impulso-v1');
    await expect(root).toHaveAttribute('data-status', 'running');
    await expect(page.locator('#game-state')).toContainText(/Masa ganada: [1-9]\d* puntos/);
    await page.keyboard.down('ArrowRight'); await second.keyboard.down('ArrowRight');
    for (const p of [page, second]) {
      await expect(p.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
      await expect(p.locator('#snake-impulso')).toBeVisible();
      await expect(p.locator('#snake-impulso')).toHaveCSS('white-space', 'normal');
      expect(await p.locator('#snake-impulso').evaluate(el => {const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})).toBe(true);
    }
    await page.keyboard.down('Space');
    await expect.poll(() => desktopStates.some(s => s.impulso?.credit_ms > 0 && s.impulso.boosting && s.players.find((p: any) => p.user_id === s.impulso.user_id)?.score === 0)).toBe(true);
    await page.keyboard.up('Space');
    await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false);
    await expect(page.locator('#snake-impulso')).toContainText(/Impulso detenido · disponible: \d+ ms ya pagados/);
    await page.locator('.snake-hud').screenshot({path: '/tmp/jm-spec97-104-impulso-hud.png'});
    const credit = desktopStates.at(-1).impulso.credit_ms;
    const before = desktopStates.length;
    await page.reload();
    await expect(root).toHaveAttribute('data-status', 'running');
    expect(desktopStates.slice(before).find(s => s.impulso)?.impulso.credit_ms).toBe(credit);
    await expect(page.locator('#snake-impulso')).toContainText(/disponible: \d+ ms ya pagados/);
    await page.keyboard.down('ArrowRight'); await page.keyboard.down('Space');
    await expect(page.locator('#snake-impulso')).toContainText('sin masa ni tiempo pagado');
    await page.keyboard.up('Space'); await page.keyboard.up('ArrowRight');
    const boost = second.locator('#snake-boost');
    await expect(boost).toBeEnabled();
    const box = (await boost.boundingBox())!;
    const cdp = await mobile.newCDPSession(second);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: box.x + box.width / 2, y: box.y + box.height / 2}]});
    await expect.poll(() => mobileInputs.some(input => input.boost)).toBe(true);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await expect.poll(() => mobileInputs.at(-1)?.boost).toBe(false);
    await cdp.detach(); await second.keyboard.up('ArrowRight');
    // Actual ordinary movement continues to its protected-return lifecycle.
    await expect(page.locator('#snake-impulso')).toContainText('no disponible durante la protección', {timeout: 12_000});
    for (const s of [...desktopStates, ...mobileStates]) {
      expect(s.impulso).toBeDefined();
      expect(Object.keys(s.impulso).sort()).toEqual(['available','boosting','credit_ms','reason','user_id']);
      for (const p of s.players) expect('boost_credit_ms' in p).toBe(false);
    }
    expect(new Set(desktopStates.map(s => s.impulso.user_id)).size).toBe(1);
    expect(new Set(mobileStates.map(s => s.impulso.user_id)).size).toBe(1);
    expect(desktopStates[0].impulso.user_id).not.toBe(mobileStates[0].impulso.user_id);
    for (const input of [...desktopInputs, ...mobileInputs]) expect(Object.keys(input).sort()).toEqual(['angle','boost','seq']);
    await expect(root).toHaveAttribute('data-status', /^(pending_settlement|settled)$/, {timeout: 35_000});
    await expect(page.locator('#snake-boost')).toBeDisabled();
    await expect(page.locator('#snake-impulso')).toHaveText('Impulso no disponible. La partida no está en curso.');
    await page.locator('#view-match-result').click();
    await expect(page.locator('#match-result')).toHaveAttribute('data-status', 'settled');
    await expect(page.locator('#match-prize')).toHaveText('85 chapitas');
    await expect(page.locator('#match-net')).toHaveText('-15 chapitas');
    expect(errors).toEqual([]);
  } finally {await mobile.close();}
});
