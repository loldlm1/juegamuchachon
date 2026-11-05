import {steerButton} from './support/snake_ui';
import {execFileSync} from 'node:child_process';
import {renameSync, writeFileSync} from 'node:fs';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.setTimeout(150_000);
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
  await expect(page.locator('#available-balance')).toHaveText('200 chapitas');
  await page.goto(`/salas/${id}`);
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
}
function observe(page: Page) {
  const inputs: any[] = [], states: any[] = [], closes: number[] = [];
  page.on('websocket', ws => {
    if (!new URL(ws.url()).pathname.startsWith('/game/')) return;
    ws.on('framesent', event => {
      try {const f = JSON.parse(event.payload.toString()); if (f[3] === 'input') inputs.push(f[4]);} catch {}
    });
    ws.on('framereceived', event => {
      try {
        const f = JSON.parse(event.payload.toString());
        const state = f[3] === 'state' ? f[4] : f[3] === 'phx_reply' && f[4]?.status === 'ok' ? f[4].response : null;
        if (state?.status) states.push(state);
      } catch {}
    });
    ws.on('close', () => closes.push(Date.now()));
  });
  return {inputs, states, closes};
}
async function probe(page: Page, match: string, mode: 'hostile' | 'oversized' | 'foreign') {
  return page.evaluate(async ({match, mode}) => {
    const url = new URL('/game/websocket', location.href); url.protocol = 'ws:';
    url.searchParams.set('vsn', '2.0.0');
    url.searchParams.set('_csrf_token', document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')!.content);
    return new Promise<any>((resolve, reject) => {
      const ws = new WebSocket(url), topic = `game:${match}`, results: string[] = [];
      const timer = setTimeout(() => {ws.close(); reject(new Error('Snake input probe timed out'));}, 7000);
      const done = (value: any) => {clearTimeout(timer); ws.close(); resolve(value);};
      const payloads: [string, any][] = [];
      let seq = 0;
      ws.onopen = () => ws.send(JSON.stringify(['1', '1', topic, 'phx_join', {}]));
      ws.onerror = () => done('handshake_denied');
      ws.onclose = event => {if (mode === 'oversized') done(`closed_${event.code}`);};
      ws.onmessage = event => {
        const frame = JSON.parse(event.data); if (frame[3] !== 'phx_reply') return;
        const reply = frame[4];
        if (frame[1] === '1') {
          if (reply.status === 'error') {done(reply.response.reason); return;}
          if (mode === 'oversized') {ws.send('x'.repeat(5000)); return;}
          if (mode === 'foreign') {done('unexpected_allowed'); return;}
          const s = reply.response;
          seq = s.sequences[document.querySelector<HTMLElement>('#authoritative-game')!.dataset.userId!];
          payloads.push(['input', {seq, angle: 0, boost: false}], ['winner', {user_id: 1}],
            ['input', {seq: seq + 1, angle: 0, boost: false, score: 999}],
            ['input', {seq: seq + 1, angle: 4, boost: false}],
            ['input', {seq: seq + 1, angle: 0, boost: 'true'}]);
        } else results.push(reply.status === 'error' ? reply.response.reason : reply.status);
        if (!payloads.length) {done(results); return;}
        const [eventName, payload] = payloads.shift()!;
        ws.send(JSON.stringify(['1', String(results.length + 2), topic, eventName, payload]));
      };
    });
  }, {match, mode});
}

test('real snake websocket close/rejoin and reload release hold without replacing participation', async ({page, browser, baseURL}) => {
  const database = process.env.E2E_DATABASE!;
  if (!['juegamuchachon_e2e_spec46_55','juegamuchachon_e2e_spec46_53'].includes(database)) throw new Error('Expected owned reconnect browser database');
  // Capture only this page's native transport to close the real connection. No production fixture API exists.
  await page.addInitScript(() => {
    const Native = window.WebSocket;
    (window as any).__gameSockets = [];
    window.WebSocket = class extends Native {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        if (new URL(url, location.href).pathname.startsWith('/game/')) (window as any).__gameSockets.push(this);
      }
    };
  });
  const output = execFileSync('bin/e2e-mix', ['run', '-e', '{:ok,r}=Juegamuchachon.Rooms.open_game_room("snake-primitive"); IO.puts("SNAKE_ROOM:"<>r.id)'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  roomId = output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];
  if (!roomId) throw new Error('Owned reconnect room unavailable');
  const other = await browser.newContext({baseURL, locale: 'es-VE'});
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.name));
  const observed = observe(page);
  try {
    const second = await other.newPage(), secondObserved = observe(second);
    await enter(page, 'snake-one', roomId); await enter(second, 'snake-two', roomId);
    await page.locator('#room-ready').click(); await second.locator('#room-ready').click();
    await page.locator('#open-game').click(); await second.locator('#open-game').click();
    // Current contact rules allow a real opponent to steer away while the
    // first player earns food and exercises connection/input continuity.
    await steerButton(second, '#snake-north');
    const root = page.locator('#authoritative-game');
    await expect(root).toHaveAttribute('data-status', 'running');
    await expect(page.locator('#game-state')).toContainText(/Masa ganada: [1-9]\d* puntos/);
    const match = (await root.getAttribute('data-match-id'))!, ownId = (await root.getAttribute('data-user-id'))!;
    await page.keyboard.down('Space');
    await expect.poll(() => observed.inputs.some(input => input.boost)).toBe(true);
    await expect.poll(() => observed.states.at(-1)?.players?.find((p: any) => String(p.user_id) === ownId)?.boosting).toBe(true);
    await page.evaluate(() => (window as any).__gameSockets.at(-1).close());
    await expect(root).toHaveAttribute('data-status', 'connecting');
    await expect(page.locator('#game-status')).toContainText('Conexión interrumpida');
    await expect(root).toHaveAttribute('data-status', 'running', {timeout: 12_000});
    await page.keyboard.up('Space');
    await expect.poll(() => observed.inputs.at(-1)?.boost).toBe(false);
    await expect.poll(() => observed.states.at(-1)?.players?.find((p: any) => String(p.user_id) === ownId)?.boosting).toBe(false);
    expect(observed.closes.length).toBeGreaterThan(0);
    const before = observed.states.at(-1), sequence = Number(await root.getAttribute('data-sequence'));
    await page.reload();
    await expect(root).toHaveAttribute('data-status', 'running');
    await expect.poll(async () => Number(await root.getAttribute('data-sequence'))).toBeGreaterThanOrEqual(sequence);
    await expect.poll(async () => Number(await root.getAttribute('data-elapsed'))).toBeGreaterThanOrEqual(before.elapsed_ms);
    expect(await root.getAttribute('data-match-id')).toBe(match);
    expect(await probe(page, match, 'hostile')).toEqual(['sequence', 'invalid_input', 'invalid_input', 'invalid_input', 'invalid_input']);
    expect(await probe(page, match, 'oversized')).toBe('closed_1009');
    expect(await probe(page, crypto.randomUUID(), 'foreign')).toBe('unauthorized');
    const wallet = await page.context().newPage(); await wallet.goto('/saldo');
    await expect(wallet.locator('#available-balance')).toHaveText('100 chapitas');
    await expect(wallet.locator('#reserved-balance')).toHaveText('0 chapitas'); await wallet.close();
    // Log out from another tab while the original game's WebSocket stays mounted.
    const logout = await other.newPage(); await logout.goto('/saldo');
    await logout.getByRole('link', {name: 'Cerrar sesión', exact: true}).click();
    await expect.poll(() => secondObserved.closes.length).toBeGreaterThan(0);
    await expect.poll(() => probe(second, match, 'foreign')).toBe('handshake_denied');
    await second.reload();
    await expect(second).toHaveURL(/\/users\/log-in/);
    await logout.close();
    const clock = `/tmp/${database}_snake_clock`, next = `${clock}.next-${process.pid}`;
    writeFileSync(next, '300000', {mode: 0o600, flag: 'wx'}); renameSync(next, clock);
    await expect(root).toHaveAttribute('data-status', /^(pending_settlement|settled)$/, {timeout: 15_000});
    const inputs = observed.inputs.length;
    await page.keyboard.down('Space'); await page.keyboard.up('Space');
    await expect(page.locator('#snake-boost')).toBeDisabled();
    expect(observed.inputs.length).toBe(inputs);
    const final = await page.locator('#game-state').textContent();
    await page.reload();
    await expect(root).toHaveAttribute('data-status', /^(pending_settlement|settled)$/);
    await expect(page.locator('#game-state')).toHaveText(final!);
    await page.locator('#view-match-result').click();
    await expect(page.locator('#match-result')).toHaveAttribute('data-status', 'settled', {timeout: 15_000});
    await expect(page.locator('#match-net')).toContainText('chapitas');
    expect(errors).toEqual([]);
  } finally {await other.close();}
});
