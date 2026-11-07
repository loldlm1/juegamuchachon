import {execFileSync} from 'node:child_process';
import {lstatSync, renameSync, writeFileSync} from 'node:fs';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';

test.setTimeout(180_000);
test.use({actionTimeout: 15_000});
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
  await page.goto('/');
  await page.locator('#game-serpientes-preview').getByRole('button', {name: 'Entrar a competición', exact: true}).click();
  await page.locator(`#room-${id}`).getByRole('link', {name: 'Ver condiciones antes de entrar', exact: true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#snake-control-settings [data-controls-status]')).toContainText('este navegador');
  await expect(page.locator('#adaptive-prize-schedules table')).toBeVisible();
  const viewport = await page.evaluate(() => ({width: innerWidth, height: innerHeight, document: document.documentElement.scrollWidth, scale: visualViewport?.scale}));
  if (viewport.width !== page.viewportSize()!.width || viewport.document > viewport.width) {
    await page.locator('#main-content').screenshot({path: '/tmp/jm-spec46-54-lobby.png'});
  }
  expect(viewport.width, JSON.stringify(viewport)).toBe(page.viewportSize()!.width);
  expect(viewport.document, JSON.stringify(viewport)).toBeLessThanOrEqual(viewport.width);
  try {
    const reserve = page.getByRole('button', {name: 'Reservar entrada y plaza', exact: true});
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await reserve.tap(); else await reserve.click();
  }
  catch (error) {
    await page.screenshot({path: '/tmp/jm-spec46-54-hit-target.png'});
    const geometry = await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>('#room-join-form button')!, b = button.getBoundingClientRect();
      const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      return {innerWidth, innerHeight, scrollY, visual: {height: visualViewport?.height, offsetTop: visualViewport?.offsetTop, scale: visualViewport?.scale}, button: {x: b.x, y: b.y, width: b.width, height: b.height}, hit: hit?.tagName, hitText: hit?.textContent?.trim().slice(0, 80)};
    });
    throw new Error(`Native lobby target geometry: ${JSON.stringify(geometry)}`, {cause: error});
  }
  await expect(page.locator('#room-reserved')).toHaveText('100 chapitas');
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

function snapshots(page: Page) {
  const states: any[] = [];
  page.on('websocket', ws => ws.on('framereceived', event => {
    const frame = JSON.parse(event.payload.toString());
    const state = frame[3] === 'state' ? frame[4] : frame[3] === 'phx_reply' && frame[4]?.status === 'ok' ? frame[4].response : null;
    if (state?.status === 'running') states.push(state);
  }));
  return states;
}
async function key(page: Page, id: string, code: string) {
  const input = page.locator(`#snake-key-${id}`);
  await input.focus(); await page.keyboard.press(code);
}
async function lobby(page: Page, id: string) {
  await page.goto(`/salas/${id}`);
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#snake-control-settings [data-controls-status]')).not.toContainText('Cargando');
}

// A normal authenticated opponent command keeps this controls scenario clear of
// the initial head-on clash while game HTML loads. Native UI verifies all controls.
async function steerOpponentNorth(page: Page, href: string) {
  await page.evaluate(async href => {
    const response = await fetch(href);
    if (!response.ok) throw new Error('Expected the owned public game page');
    const html = new DOMParser().parseFromString(await response.text(), 'text/html');
    const root = html.querySelector<HTMLElement>('#authoritative-game');
    if (!root?.dataset.userId || !root.dataset.matchId) throw new Error('Expected the authenticated actor');
    const own = root.dataset.userId, topic = `game:${root.dataset.matchId}`;
    const url = new URL('/game/websocket', location.href); url.protocol = 'ws:';
    url.searchParams.set('vsn', '2.0.0');
    url.searchParams.set('_csrf_token', document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')!.content);
    await new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(url);
      const timer = setTimeout(() => {socket.close(); reject(new Error('Opponent setup timed out'));}, 7000);
      socket.onerror = () => {clearTimeout(timer); socket.close(); reject(new Error('Opponent setup denied'));};
      socket.onopen = () => socket.send(JSON.stringify(['1', '1', topic, 'phx_join', {}]));
      socket.onmessage = event => {
        const frame = JSON.parse(event.data);
        if (frame[3] !== 'phx_reply') return;
        if (frame[4].status !== 'ok') {clearTimeout(timer); socket.close(); reject(new Error('Opponent command rejected')); return;}
        if (frame[1] === '1') {
          const seq = frame[4].response.sequences[own];
          if (!Number.isInteger(seq)) {clearTimeout(timer); socket.close(); reject(new Error('Opponent sequence unavailable')); return;}
          socket.send(JSON.stringify(['1', '2', topic, 'input', {seq: seq + 1, angle: -Math.PI / 2, boost: false}]));
        } else if (frame[1] === '2') {
          clearTimeout(timer); resolve();
          // Navigation to the actual game UI closes this setup subscriber normally.
        }
      };
    });
  }, href);
}

async function visiblePlayfield(page: Page) {
  await page.locator('#game-canvas').evaluate(el => el.scrollIntoView({block: 'start'}));
  const viewport = await page.evaluate(() => ({width: innerWidth, height: innerHeight}));
  expect(viewport).toEqual({width: 390, height: 844});
  for (const id of ['game-canvas', 'snake-joystick', 'snake-boost']) {
    const box = (await page.locator(`#${id}`).boundingBox())!;
    expect(box.x, `${id} left`).toBeGreaterThanOrEqual(0);
    expect(box.y, `${id} top`).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width, `${id} right`).toBeLessThanOrEqual(viewport.width);
    expect(box.y + box.height, `${id} bottom`).toBeLessThanOrEqual(viewport.height);
  }
}

test('device-local default and remapped desktop/touch play, persistence, fallback and cancellation keep server authority', async ({page, browser, baseURL}) => {
  const database = process.env.E2E_DATABASE!;
  if (database !== 'juegamuchachon_e2e_spec46_controls_fix') throw new Error('Expected owned controls browser database');
  const output = execFileSync('bin/e2e-mix', ['run', '-e', '{:ok,r}=Juegamuchachon.Rooms.open_game_room("snake-primitive"); IO.puts("SNAKE_ROOM:"<>r.id)'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
  roomId = output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];
  if (!roomId) throw new Error('Owned controls room unavailable');
  const mobile = await browser.newContext({baseURL, locale: 'es-VE', viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.name));
  try {
    const second = await mobile.newPage(); second.on('pageerror', error => errors.push(error.name));
    const desktopInputs = commands(page), mobileInputs = commands(second), desktopStates = snapshots(page);
    await enter(page, 'snake-one', roomId); await enter(second, 'snake-two', roomId);
    await page.locator('#room-ready').click(); await second.locator('#room-ready').click();
    await expect(page.locator('#open-game')).toBeVisible();
    const playHref = (await page.locator('#open-game').getAttribute('href'))!;
    await steerOpponentNorth(second, playHref);
    await page.goto(playHref);
    const root = page.locator('#authoritative-game'), mobileRoot = second.locator('#authoritative-game');
    await expect(root).toHaveAttribute('data-status', 'running');
    await expect(root).toHaveAttribute('data-joystick-hand', 'left');
    await expect(root).toHaveAttribute('data-boost-position', 'lower');
    await expect(page.locator('#snake-control-settings')).toHaveCount(0);
    const gameURL = page.url();
    const ownId = (await root.getAttribute('data-user-id'))!;
    await page.keyboard.down('Space');
    await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    // Begin the held action before opening the second UI: zero mass cannot boost,
    // then actual swept food pays for acceleration. The paid snapshot proves both
    // the activity and a real reduction from the nine naturally earned points.
    try {
      await expect.poll(() => desktopStates.some(state => state.players.some((player: any) => String(player.user_id) === ownId && player.boosting && player.score > 0 && player.score < 9))).toBe(true);
    } catch (error) {
      const history = desktopStates.map(state => {const p = state.players.find((player: any) => String(player.user_id) === ownId); return {elapsed: state.elapsed_ms, score: p?.score, boosting: p?.boosting, deaths: p?.deaths, collision: p?.last_collision_ms, x: p?.x, y: p?.y};});
      throw new Error(`Paid boost diagnostics: ${JSON.stringify({first: history.slice(0, 8), earned: history.filter(state => state.score > 0).slice(0, 8), latest: history.slice(-3), commands: desktopInputs.slice(0, 8)})}`, {cause: error});
    }
    await page.keyboard.up('Space');
    await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false);
    await second.goto(playHref); const mobileURL = second.url();
    const beforeTurn = desktopInputs.at(-1)?.angle;
    await page.keyboard.down('ArrowRight');
    await expect.poll(() => desktopInputs.at(-1)?.angle).not.toBe(beforeTurn);
    await page.keyboard.up('ArrowRight');
    // Default primary mouse button is usable too.
    const arena = page.locator('#game-canvas'); await arena.scrollIntoViewIfNeeded();
    const arenaBox = (await arena.boundingBox())!;
    await page.mouse.move(arenaBox.x + arenaBox.width * 0.7, arenaBox.y + arenaBox.height / 2);
    await page.mouse.down(); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    await page.mouse.up(); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false);

    const cdp = await mobile.newCDPSession(second);
    async function touch(target: string, offsetX: number, offsetY: number) {
      const element = second.locator(target);
      const box = (await element.boundingBox())!;
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{id: 1, x: box.x + box.width * offsetX, y: box.y + box.height * offsetY}]});
      return box;
    }
    const defaultStick = second.locator('#snake-joystick'), defaultBoost = second.locator('#snake-boost');
    await visiblePlayfield(second);
    let stickBox = (await defaultStick.boundingBox())!, boostBox = (await defaultBoost.boundingBox())!;
    expect(stickBox.x).toBeLessThan(boostBox.x); expect(boostBox.y).toBeGreaterThan(stickBox.y);
    await touch('#snake-joystick', 0.5, 0.1);
    await expect.poll(() => mobileInputs.at(-1)?.angle).toBeCloseTo(-Math.PI / 2, 1);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await touch('#snake-boost', 0.5, 0.5);
    await expect.poll(() => mobileInputs.at(-1)?.boost).toBe(true);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchCancel', touchPoints: []});
    await expect.poll(() => mobileInputs.at(-1)?.boost).toBe(false);

    // Configure through the actual lobby; no settings form is added to the running match.
    await lobby(page, roomId);
    await page.locator('#snake-key-left').focus(); await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#snake-key-left')).not.toBeFocused();
    await expect(page.locator('#snake-key-left')).toHaveValue('Flecha izquierda');
    await key(page, 'left', 'KeyA'); await key(page, 'right', 'KeyD'); await key(page, 'boost', 'KeyW');
    await key(page, 'right', 'KeyA');
    await expect(page.locator('[data-controls-status]')).toContainText('tecla distinta');
    await expect(page.locator('#snake-key-right')).toHaveValue('D');
    await page.locator('#snake-mouse-boost').selectOption('2');
    await page.reload();
    await expect(page.locator('#snake-key-boost')).toHaveValue('W');
    await expect(page.locator('#snake-mouse-boost')).toHaveValue('2');
    await page.goto(gameURL); await expect(root).toHaveAttribute('data-status', 'running');
    await expect(page.locator('#snake-controls-help')).toContainText('A / D');
    await expect(page.locator('#snake-controls-help')).toContainText('secundario');
    const beforeOld = desktopInputs.length;
    await page.keyboard.down('Space'); await page.keyboard.up('Space');
    await expect(page.locator('#snake-boost')).toHaveAttribute('aria-pressed', 'false');
    expect(desktopInputs.slice(beforeOld).some(input => input.boost)).toBe(false);
    await page.keyboard.down('KeyW'); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false); await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyW'); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    await page.setViewportSize({width: 1100, height: 800});
    await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false); await page.keyboard.up('KeyW');
    const remapBefore = desktopInputs.at(-1)?.angle;
    await page.keyboard.down('KeyD'); await expect.poll(() => desktopInputs.at(-1)?.angle).not.toBe(remapBefore); await page.keyboard.up('KeyD');
    await arena.scrollIntoViewIfNeeded(); const remapBox = (await arena.boundingBox())!;
    await page.mouse.move(remapBox.x + remapBox.width * 0.7, remapBox.y + remapBox.height / 2);
    await page.mouse.down({button: 'right'}); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    await page.mouse.up({button: 'right'}); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false);
    await page.keyboard.down('KeyW'); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    await page.reload(); await expect(root).toHaveAttribute('data-status', 'running'); await page.keyboard.up('KeyW');
    await expect(page.locator('#snake-boost')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#snake-controls-help')).toContainText('W');

    // Native Space/Enter and the configured desktop key retain their own holds.
    const nativeBoost = page.locator('#snake-boost'); await nativeBoost.focus();
    await page.keyboard.down('KeyW'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter');
    await expect(nativeBoost).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    await page.keyboard.up('KeyW'); await expect(nativeBoost).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.down('Enter'); await page.keyboard.down('KeyW'); await page.keyboard.up('KeyW');
    await expect(nativeBoost).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.up('Enter'); await expect(nativeBoost).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.down('Space'); await page.keyboard.down('Enter'); await page.keyboard.up('Space');
    await expect(nativeBoost).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.up('Enter'); await expect(nativeBoost).toHaveAttribute('aria-pressed', 'false');
    // Preserve native Enter from either keyboard location and separate ownership.
    await page.keyboard.down('NumpadEnter'); await expect(nativeBoost).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.up('NumpadEnter'); await expect(nativeBoost).toHaveAttribute('aria-pressed', 'false');
    for (const first of ['Enter', 'NumpadEnter']) {
      await page.keyboard.down('Enter'); await page.keyboard.down('NumpadEnter'); await page.keyboard.up(first);
      await expect(nativeBoost).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
      await page.keyboard.up(first === 'Enter' ? 'NumpadEnter' : 'Enter');
      await expect(nativeBoost).toHaveAttribute('aria-pressed', 'false');
    }

    // Map Space to steering through the public editor. Focused native activation
    // must still preserve the heading, and release must clear a hold begun outside.
    await lobby(page, roomId); await key(page, 'left', 'Space');
    await page.goto(gameURL); await expect(root).toHaveAttribute('data-status', 'running');
    await nativeBoost.focus(); const nativeStart = desktopInputs.length;
    await page.keyboard.down('Space');
    await expect.poll(() => desktopInputs.length).toBeGreaterThan(nativeStart + 3);
    const nativeCommands = desktopInputs.slice(nativeStart);
    expect(nativeCommands.every(input => input.boost)).toBe(true);
    expect(nativeCommands.every(input => Math.abs(input.angle - nativeCommands[0].angle) < 1e-9)).toBe(true);
    await page.keyboard.up('Space'); await expect(nativeBoost).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#snake-joystick').focus(); const outsideStart = desktopInputs.length;
    await page.keyboard.down('Space'); await expect.poll(() => desktopInputs.length).toBeGreaterThan(outsideStart + 2);
    expect(desktopInputs.at(-1)!.angle).not.toBe(desktopInputs[outsideStart].angle);
    await nativeBoost.focus(); await page.keyboard.up('Space');
    const releasedStart = desktopInputs.length, releasedElapsed = desktopStates.at(-1).elapsed_ms;
    // Idle commands are deduplicated; observe real server time while verifying
    // release produces at most the final queued heading, rather than more turns.
    await expect.poll(() => desktopStates.at(-1).elapsed_ms).toBeGreaterThan(releasedElapsed + 600);
    const releasedCommands = desktopInputs.slice(releasedStart);
    expect(releasedCommands.length).toBeLessThanOrEqual(2);
    expect(releasedCommands.every(input => Math.abs(input.angle - releasedCommands[0].angle) < 1e-9)).toBe(true);
    await lobby(page, roomId); await key(page, 'left', 'KeyA');
    await page.goto(gameURL); await expect(root).toHaveAttribute('data-status', 'running');

    await lobby(second, roomId);
    await expect(second.locator('#snake-key-boost')).toHaveValue('Espacio');
    await second.locator('#snake-joystick-hand').selectOption('right');
    await second.locator('#snake-boost-position').selectOption('upper');
    await second.reload(); await expect(second.locator('#snake-joystick-hand')).toHaveValue('right');
    await second.goto(mobileURL); await expect(mobileRoot).toHaveAttribute('data-status', 'running');
    await expect(mobileRoot).toHaveAttribute('data-joystick-hand', 'right');
    await expect(mobileRoot).toHaveAttribute('data-boost-position', 'upper');
    await expect(root).toHaveAttribute('data-joystick-hand', 'left');
    await visiblePlayfield(second);
    stickBox = (await defaultStick.boundingBox())!; boostBox = (await defaultBoost.boundingBox())!;
    expect(stickBox.x).toBeGreaterThan(boostBox.x); expect(boostBox.y).toBeLessThan(stickBox.y + stickBox.height / 2);
    await touch('#snake-joystick', 0.9, 0.5); await expect.poll(() => mobileInputs.at(-1)?.angle).toBeCloseTo(0, 1);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await touch('#snake-boost', 0.5, 0.5); await expect.poll(() => mobileInputs.at(-1)?.boost).toBe(true);
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    await expect.poll(() => mobileInputs.at(-1)?.boost).toBe(false); await cdp.detach();

    // Another lobby tab changes a binding while the game holds it: storage event releases the old action.
    const settings = await page.context().newPage(); await lobby(settings, roomId);
    await page.keyboard.down('KeyW'); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    await key(settings, 'boost', 'KeyB');
    await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false); await page.keyboard.up('KeyW');
    await expect(page.locator('#snake-controls-help')).toContainText('B');
    await settings.close();

    // Invalid persisted values recover in both the editor and the actual game.
    for (const invalid of ['{', JSON.stringify({version: 1, left: 'KeyA', right: 'KeyA', boost: 'Space', mouseBoost: 0, joystick: 'left', boostPosition: 'lower'}), JSON.stringify({speed: 999, cost: 0})]) {
      await page.evaluate(value => localStorage.setItem('juegamuchachon:snake-controls:v1', value), invalid);
      await lobby(page, roomId);
      await expect(page.locator('#snake-key-boost')).toHaveValue('Espacio');
      await expect(page.locator('[data-controls-status]')).toContainText('predeterminados');
    }
    await page.goto(gameURL); await expect(root).toHaveAttribute('data-status', 'running');
    await page.keyboard.down('Space'); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(true);
    await page.keyboard.up('Space'); await expect.poll(() => desktopInputs.at(-1)?.boost).toBe(false);
    await lobby(page, roomId);
    const state = await page.context().storageState();
    const unavailable = await browser.newContext({baseURL, storageState: {cookies: state.cookies, origins: []}});
    try {
      await unavailable.addInitScript(() => Object.defineProperty(window, 'localStorage', {get() {throw new DOMException('Storage unavailable', 'SecurityError')}}));
      const fallback = await unavailable.newPage(); fallback.on('pageerror', error => errors.push(error.name)); const fallbackInputs = commands(fallback);
      await lobby(fallback, roomId); await expect(fallback.locator('#snake-key-boost')).toHaveValue('Espacio');
      await key(fallback, 'boost', 'KeyW'); await expect(fallback.locator('[data-controls-status]')).toContainText('No se pudo guardar');
      await fallback.goto(gameURL); await expect(fallback.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
      await fallback.keyboard.down('Space'); await expect.poll(() => fallbackInputs.at(-1)?.boost).toBe(true);
      await fallback.keyboard.up('Space'); await expect.poll(() => fallbackInputs.at(-1)?.boost).toBe(false);
      desktopInputs.push(...fallbackInputs);
    } finally {await unavailable.close();}
    // A readable prior mapping must remain truthful when only later writes hit quota.
    const persisted = {version: 1, left: 'KeyA', right: 'KeyD', boost: 'KeyW', mouseBoost: 2, joystick: 'left', boostPosition: 'lower'};
    const quota = await browser.newContext({baseURL, storageState: {cookies: state.cookies, origins: [{origin: new URL(baseURL!).origin, localStorage: [{name: 'juegamuchachon:snake-controls:v1', value: JSON.stringify(persisted)}]}]}});
    try {
      await quota.addInitScript(() => {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, value) {
          if (key === 'juegamuchachon:snake-controls:v1') throw new DOMException('Storage quota', 'QuotaExceededError');
          return setItem.call(this, key, value);
        };
      });
      const limited = await quota.newPage(); limited.on('pageerror', error => errors.push(error.name)); const limitedInputs = commands(limited);
      await lobby(limited, roomId); await expect(limited.locator('#snake-key-boost')).toHaveValue('W');
      await key(limited, 'boost', 'KeyB'); await expect(limited.locator('[data-controls-status]')).toContainText('controles anteriores');
      await expect(limited.locator('#snake-key-boost')).toHaveValue('W');
      await limited.goto(gameURL); await expect(limited.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
      await limited.keyboard.down('KeyW'); await expect.poll(() => limitedInputs.at(-1)?.boost).toBe(true);
      await limited.keyboard.up('KeyW'); await expect.poll(() => limitedInputs.at(-1)?.boost).toBe(false);
      await limited.keyboard.down('KeyB'); await limited.keyboard.up('KeyB');
      await expect(limited.locator('#snake-boost')).toHaveAttribute('aria-pressed', 'false');
      desktopInputs.push(...limitedInputs);
    } finally {await quota.close();}
    await page.goto(gameURL); await expect(root).toHaveAttribute('data-status', 'running');
    for (const input of [...desktopInputs, ...mobileInputs]) {
      expect(Object.keys(input).sort()).toEqual(['angle', 'boost', 'seq']);
      expect(typeof input.boost).toBe('boolean'); expect(Math.abs(input.angle)).toBeLessThanOrEqual(Math.PI);
    }
    const clock = `/tmp/${database}_snake_clock`, nextClock = `${clock}.next-${process.pid}`;
    writeFileSync(nextClock, '300000', {mode: 0o600, flag: 'wx'}); renameSync(nextClock, clock);
    await expect(root).toHaveAttribute('data-status', /^(pending_settlement|settled)$/, {timeout: 15_000});
    await expect(page.locator('#snake-boost')).toBeDisabled(); await expect(page.locator('#snake-joystick')).toBeDisabled();
    await page.locator('#view-match-result').click();
    await expect(page.locator('#match-result')).toHaveAttribute('data-status', 'settled', {timeout: 15_000});
    await expect(page.locator('#match-entry')).toHaveText('100 chapitas');
    await expect(page.locator('#match-fee')).toContainText('15,00% · 30 chapitas');
    expect(errors).toEqual([]);
  } finally {await mobile.close();}
});


test.describe('current configured mouse chords', () => {
  test.skip(process.env.E2E_MOUSE_CHORDS !== '1', 'Requires the explicitly selected owned mouse-chord trial.');
  test.use({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
  test('native button chords follow the binding and preserve independent keyboard ownership', async ({page, browser, baseURL}) => {
    const database = 'juegamuchachon_e2e_spec97_a1_chords';
    if (process.env.E2E_DATABASE !== database) throw new Error('Expected the owned chord browser database');
    const artifact = process.env.E2E_CHORD_ARTIFACT!;
    const directory = lstatSync(artifact.slice(0, artifact.lastIndexOf('/')));
    if (!directory.isDirectory() || directory.isSymbolicLink() || (directory.mode & 0o777) !== 0o700 || directory.uid !== process.getuid!()) throw new Error('Expected a private artifact directory');
    const evidence: any = {schema: 'current-native-chords-v1', browser: browser.version(), viewport: {width: 1280, height: 1000, dpr: 1}, passed: false, native: [], checkpoints: [], errors: []};
    const inputs = commands(page);
    const secondContext = await browser.newContext({baseURL, locale: 'es-VE', viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
    page.on('pageerror', error => evidence.errors.push(error.name));
    await page.exposeFunction('recordChordEvent', (event: unknown) => evidence.native.push(event));
    await page.addInitScript(() => {
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture', 'mousedown', 'mouseup']) {
        document.addEventListener(type, event => {
          const e = event as PointerEvent;
          if ((e.target as HTMLElement)?.id !== 'game-canvas') return;
          void (window as any).recordChordEvent({type, button: e.button, buttons: e.buttons, pointerType: e.pointerType || null, trusted: e.isTrusted});
        }, true);
      }
    });
    async function state(label: string, expected: boolean) {
      const button = page.locator('#snake-boost');
      const checkpoint: any = {label, expected};
      evidence.checkpoints.push(checkpoint);
      try {
        await expect(button, label).toHaveAttribute('aria-pressed', String(expected), {timeout: 1000});
        await expect.poll(() => inputs.at(-1)?.boost, {message: label, timeout: 2000}).toBe(expected);
      } finally {
        checkpoint.observed = await button.getAttribute('aria-pressed');
        checkpoint.outgoing = inputs.at(-1)?.boost;
      }
    }
    async function arena() {
      const canvas = page.locator('#game-canvas'); await canvas.scrollIntoViewIfNeeded();
      const box = (await canvas.boundingBox())!;
      await page.mouse.move(box.x + box.width * .7, box.y + box.height / 2);
    }
    async function remap(value: string) {
      await lobby(page, roomId!);
      await page.locator('#snake-mouse-boost').selectOption(value);
      await page.goto(gameURL);
      await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
      await arena();
    }
    let gameURL = '';
    try {
      const output = execFileSync('bin/e2e-mix', ['run', '-e', `
        alias Juegamuchachon.{Repo, Rooms}
        {:ok,_} = Repo.transact(fn ->
          gate = Rooms.lock_gate!(); settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
          settings |> Ecto.Changeset.change(max_players: 3, duration_seconds: 300) |> Repo.update()
        end)
        {:ok,q} = Juegamuchachon.Games.SnakeDisplayProfile.quote(%{max_players: 3, duration_seconds: 300})
        {:ok,r} = Repo.insert(struct(Rooms.Room,q)); IO.puts("SNAKE_ROOM:" <> r.id)
      `], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
      roomId = output.match(/SNAKE_ROOM:([a-f0-9-]{36})/)?.[1];
      if (!roomId) throw new Error('Owned current-release room unavailable');
      const second = await secondContext.newPage();
      await enter(page, 'snake-one', roomId); await enter(second, 'snake-two', roomId);
      await page.locator('#room-ready').click(); await second.locator('#room-ready').click();
      await expect(page.locator('#open-game')).toBeVisible();
      const href = (await page.locator('#open-game').getAttribute('href'))!;
      await steerOpponentNorth(second, href);
      await page.goto(href); gameURL = page.url();
      await expect(page.locator('#authoritative-game')).toHaveAttribute('data-game-release', '0.5.2');
      await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
      await arena();
      await page.mouse.down({button: 'left'}); await state('primary acquired', true);
      await page.mouse.down({button: 'right'}); await state('other added', true);
      await page.mouse.up({button: 'left'}); await state('primary released while secondary held', false);
      await page.mouse.up({button: 'right'}); await state('all released', false);
      await page.mouse.down({button: 'right'}); await state('other alone', false);
      await page.mouse.down({button: 'left'}); await state('primary added second', true);
      await page.mouse.up({button: 'right'}); await state('only primary retained', true);
      await page.mouse.up({button: 'left'}); await state('reverse released', false);
      await page.keyboard.down('Space'); await state('keyboard acquired', true);
      await page.mouse.down({button: 'right'}); await page.mouse.up({button: 'right'});
      await state('other release preserves keyboard', true);
      await page.keyboard.up('Space'); await state('keyboard released', false);
      for (const [value, configured, other] of [['2', 'right', 'left'], ['1', 'middle', 'right']] as const) {
        await remap(value);
        await page.mouse.down({button: configured}); await state(`${configured} acquired`, true);
        await page.mouse.down({button: other});
        await page.mouse.up({button: configured}); await state(`${configured} released first`, false);
        await page.mouse.up({button: other});
        await page.mouse.down({button: other}); await state(`${other} alone with ${configured} binding`, false);
        await page.mouse.down({button: configured}); await state(`${configured} added second`, true);
        await page.mouse.up({button: other}); await state(`${configured} retained`, true);
        await page.keyboard.down('Space');
        await page.mouse.up({button: configured}); await state(`${configured} release preserves keyboard`, true);
        await page.keyboard.up('Space'); await state(`${configured} keyboard released`, false);
      }
      await remap('-1');
      for (const button of ['left', 'middle', 'right'] as const) {
        await page.mouse.down({button}); await state(`${button} disabled`, false);
        await page.keyboard.down('Space'); await page.mouse.up({button});
        await state(`${button} disabled release preserves keyboard`, true);
        await page.keyboard.up('Space'); await state(`${button} disabled keyboard released`, false);
      }
      await remap('0');
      await page.mouse.down({button: 'left'}); await state('before reset', true);
      await page.setViewportSize({width: 1279, height: 1000}); await state('resize resets held mouse', false);
      await page.mouse.up({button: 'left'});
      await page.setViewportSize({width: 1280, height: 1000}); await arena();
      await page.mouse.down({button: 'left'}); await state('before disposal', true);
      await page.goto('/'); await page.mouse.up({button: 'left'});
      await page.goto(gameURL); await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
      await arena(); await state('navigation disposes held mouse', false);
      expect(evidence.native.some((e: any) => e.type === 'pointermove' && e.buttons === 3 && e.trusted)).toBe(true);
      expect(evidence.native.every((e: any) => e.trusted)).toBe(true);
      expect(evidence.errors).toEqual([]);
      evidence.passed = true;
    } finally {
      // Controlled terminal cleanup is functional only; no native-duration or finance claim.
      for (const button of ['left', 'middle', 'right'] as const) await page.mouse.up({button}).catch(() => {});
      await page.keyboard.up('Space').catch(() => {});
      evidence.outgoing = inputs.slice(-20);
      writeFileSync(artifact, JSON.stringify(evidence, null, 2) + '\n', {mode: 0o600, flag: 'wx'});
      await secondContext.close();
      if (roomId) {
        const clock = `/tmp/${database}_snake_clock`, next = `${clock}.next-${process.pid}`;
        writeFileSync(next, '300000', {mode: 0o600, flag: 'wx'}); renameSync(next, clock);
        await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status', /^(pending_settlement|settled)$/, {timeout: 15_000});
      }
    }
  });
});
