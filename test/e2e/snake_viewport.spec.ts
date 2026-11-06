import {execFileSync} from 'node:child_process';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.skip(process.env.E2E_SNAKE_PREVIEW !== '1', 'Requires the owned isolated snake harness.');
test.setTimeout(180_000);
let roomId: string | undefined;
const emails: string[] = [];
test.afterEach(() => {
  if (!roomId && !emails.length) return;
  execFileSync('bin/e2e-mix', ['run', '-e', `
    import Ecto.Query
    alias Juegamuchachon.Repo
    emails = System.fetch_env!("VIEWPORT_EMAILS") |> String.split("\\n", trim: true)
    true = Enum.all?(emails, &String.match?(&1, ~r/^viewport-[0-9a-f-]{36}@example\\.test$/))
    ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
    room = System.get_env("VIEWPORT_ROOM", "")
    true = room == "" or match?({:ok, _}, Ecto.UUID.cast(room))
    {:ok, :clean} = Repo.transact(fn ->
      Juegamuchachon.Rooms.lock_gate!()
      if room != "", do: Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^room)
      Repo.delete_all(from o in Juegamuchachon.Wallets.Operation, where: o.user_id in ^ids)
      Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
      Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
      {:ok, :clean}
    end)
  `], {stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, VIEWPORT_EMAILS: emails.join('\n'), VIEWPORT_ROOM: roomId || ''}});
  emails.length = 0; roomId = undefined;
});
async function fullView(page: Page, canvasId: string) {
  await expect(page.locator(canvasId)).toHaveAttribute('data-camera-span', '520');
  await expect.poll(async () => page.locator(canvasId).evaluate((canvas: HTMLCanvasElement) => Number(canvas.dataset.cameraScale) || 0)).toBeGreaterThan(0);
  const geometry = await page.evaluate(id => {
    const canvas = document.querySelector<HTMLCanvasElement>(id)!, rect = canvas.getBoundingClientRect();
    const controls = ['#snake-joystick', '#snake-boost', '#snake-performance'].map(selector => {
      const r = document.querySelector(selector)?.getBoundingClientRect();
      return r ? {selector, x: r.x, y: r.y, width: r.width, height: r.height}
        : {selector, x: -1, y: -1, width: 0, height: 0};
    });
    return {width: innerWidth, height: innerHeight, canvas: {x: rect.x, y: rect.y, width: rect.width, height: rect.height},
      scroll: {width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight},
      backing: {width: canvas.width, height: canvas.height}, scale: Number(canvas.dataset.cameraScale),
      cssScale: Number(canvas.dataset.cameraCssScale), controls};
  }, canvasId);
  expect(geometry.canvas.x).toBeCloseTo(0); expect(geometry.canvas.y).toBeCloseTo(0);
  expect(geometry.canvas.width).toBeCloseTo(geometry.width); expect(geometry.canvas.height).toBeCloseTo(geometry.height);
  expect(geometry.scroll.width).toBeLessThanOrEqual(geometry.width); expect(geometry.scroll.height).toBeLessThanOrEqual(geometry.height);
  expect(Math.abs(geometry.backing.width / geometry.backing.height - geometry.width / geometry.height)).toBeLessThan(.005);
  expect(geometry.backing.width * geometry.backing.height).toBeLessThanOrEqual(2_000_000);
  expect(geometry.scale).toBeGreaterThan(0); expect(geometry.cssScale).toBeGreaterThan(0);
  expect(geometry.cssScale).toBeCloseTo(Math.min(geometry.width, geometry.height) / 520, 8);
  for (const c of geometry.controls) {
    expect(c.x, c.selector).toBeGreaterThanOrEqual(0); expect(c.y, c.selector).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width, c.selector).toBeLessThanOrEqual(geometry.width + 1);
    expect(c.y + c.height, c.selector).toBeLessThanOrEqual(geometry.height + 1);
  }
}
async function fundAndEnter(page: Page, id: string) {
  await page.goto('/saldo'); await page.locator('#recharge-amount').fill('200');
  await page.getByRole('button', {name: 'Recarga simulada gratuita', exact: true}).click();
  await expect(page.locator('#available-balance')).toHaveText('200 chapitas');
  await page.goto('/'); await page.locator('#game-serpientes-preview').getByRole('button', {name: 'Entrar a competición', exact: true}).click();
  await page.locator(`#room-${id}`).getByRole('link', {name: 'Ver condiciones antes de entrar', exact: true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
  await expect(page.locator('#room-ready')).toBeEnabled();
}

test('current 0.2 desktop, portrait and landscape fill the real playing viewport with overlaid controls and truthful meters in both modes', async ({page, browser, baseURL}) => {
  if (!/^juegamuchachon_e2e_stabilization_viewport(?:_merge)?$/.test(process.env.E2E_DATABASE || '')) throw new Error('Expected owned viewport database');
  await page.setViewportSize({width: 1280, height: 800});
  let holdProbe = false, releaseProbe: (() => void) | undefined;
  await page.routeWebSocket(/\/game\/websocket(?:\?|$)/, socket => {
    const server = socket.connectToServer();
    server.onMessage(message => {
      const frame = JSON.parse(message.toString());
      if (holdProbe && frame[2] === 'phoenix' && frame[3] === 'phx_reply') {
        holdProbe = false; releaseProbe = () => socket.send(message);
      } else socket.send(message);
    });
  });
  const mobile = await browser.newContext({baseURL, viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2});
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.name));
  try {
    const phone = await mobile.newPage(); phone.on('pageerror', e => errors.push(e.name));
    emails.push(await registerAndConfirm(page, 'viewport'));
    emails.push(await registerAndConfirm(phone, 'viewport'));
    for (const p of [page, phone]) {
      await p.goto('/practica/serpientes');
      await p.locator('#snake-joystick-hand').selectOption('right');
      await p.locator('#snake-boost-position').selectOption('upper');
      await p.locator('#practice-start').click();
      await expect(p.locator('#snake-practice')).toHaveAttribute('data-status', 'running');
      await expect(p.locator('#snake-practice')).toHaveAttribute('data-game-release', '0.5.0');
      const profile = await p.locator('#snake-practice').evaluate(element => JSON.parse((element as HTMLElement).dataset.profile!));
      expect(profile.rules_version).toBe('snake-configured-feedback-rules-v1');
      await fullView(p, '#practice-canvas');
      await expect(p.locator('#snake-performance')).toHaveText(/\d+ dibujos\/s · Local/);
      await expect(p.locator('#snake-game-menu')).not.toHaveAttribute('open', '');
    }
    await phone.setViewportSize({width: 844, height: 390});
    await expect.poll(async () => phone.locator('#practice-canvas').evaluate((c: HTMLCanvasElement) => c.width / c.height)).toBeGreaterThan(2);
    await fullView(phone, '#practice-canvas');
    for (const p of [page, phone]) {await p.locator('#practice-exit').click(); await expect(p.locator('#snake-practice')).toHaveAttribute('data-status', 'disposed'); await expect(p.locator('#snake-performance')).toHaveText('— dibujos/s · Local');}
    const output = execFileSync('bin/e2e-mix', ['run', '-e', '{:ok,r}=Juegamuchachon.Rooms.open_game_room("snake-primitive"); IO.puts("VIEWPORT_ROOM:"<>r.id)'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
    roomId = output.match(/VIEWPORT_ROOM:([a-f0-9-]{36})/)?.[1]; if (!roomId) throw new Error('Owned room unavailable');
    await fundAndEnter(page, roomId); await fundAndEnter(phone, roomId);
    await page.locator('#room-ready').click(); await phone.locator('#room-ready').click();
    await expect(page.locator('#open-game')).toBeVisible(); const href = (await page.locator('#open-game').getAttribute('href'))!;
    await page.goto(href); await phone.goto(href);
    for (const p of [page, phone]) {
      await expect(p.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
      await expect(p.locator('#authoritative-game')).toHaveAttribute('data-game-release', '0.5.0');
      await expect(p.locator('#authoritative-game')).toHaveAttribute('data-game-adapter', 'snake-configured-feedback-v1');
      await expect(p.locator('#snake-performance')).toHaveText(/\d+ dibujos\/s · RTT \d+ ms/);
      await fullView(p, '#game-canvas');
    }
    // Keep the real heartbeat reply pending across deterministic DOM visibility
    // transitions; no movement/snapshot or game-authority message is intercepted.
    holdProbe = true;
    await expect.poll(() => Boolean(releaseProbe), {timeout: 10_000}).toBe(true);
    await page.evaluate(() => {
      const old = Object.getOwnPropertyDescriptor(document, 'visibilityState');
      try {
        for (const state of ['hidden', 'visible']) {
          Object.defineProperty(document, 'visibilityState', {configurable: true, value: state});
          document.dispatchEvent(new Event('visibilitychange'));
        }
      } finally {
        if (old) Object.defineProperty(document, 'visibilityState', old);
        else delete (document as any).visibilityState;
      }
    });
    releaseProbe!();
    await expect(page.locator('#snake-performance')).toHaveText(/\d+ dibujos\/s · RTT — ms/);
    await expect(page.locator('#snake-performance')).toHaveText(/\d+ dibujos\/s · RTT \d+ ms/, {timeout: 10_000});
    await phone.setViewportSize({width: 390, height: 844});
    await expect.poll(async () => phone.locator('#game-canvas').evaluate((c: HTMLCanvasElement) => c.width / c.height)).toBeLessThan(.5);
    await fullView(phone, '#game-canvas');
    const cdp = await mobile.newCDPSession(phone), box = (await phone.locator('#snake-joystick').boundingBox())!;
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: box.x + box.width / 2, y: box.y + 8}]});
    await expect.poll(async () => Number(await phone.locator('#authoritative-game').getAttribute('data-sequence'))).toBeGreaterThan(0);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await page.mouse.move(1000, 400); await page.keyboard.press('ArrowRight');
    await expect.poll(async () => Number(await page.locator('#authoritative-game').getAttribute('data-sequence'))).toBeGreaterThan(0);
    await page.screenshot({path: '/tmp/spec46-stabilization-desktop.png'});
    await phone.screenshot({path: '/tmp/spec46-stabilization-portrait.png'});
    await phone.setViewportSize({width: 844, height: 390});
    await expect.poll(async () => phone.locator('#game-canvas').evaluate((c: HTMLCanvasElement) => c.width / c.height)).toBeGreaterThan(2);
    await phone.screenshot({path: '/tmp/spec46-stabilization-landscape.png'});
    expect(errors).toEqual([]);
  } finally {await mobile.close();}
});
