import {execFileSync} from 'node:child_process';
import {lstatSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {expect, test, type Page} from './support/private';
import {registerAndConfirm} from './support/player';
import {steerOpponentNorth} from './support/snake_ui';

test.setTimeout(120_000);
test.use({viewport: {width: 1280, height: 1000}});
test.skip(process.env.E2E_SNAKE_PREVIEW !== '1', 'Requires the isolated native snake harness.');
const database = 'juegamuchachon_e2e_spec97_i107_short30';
let roomId: string | undefined;
const emails: string[] = [];
function mix(code: string, extra: Record<string, string> = {}) {
  if (process.env.E2E_DATABASE !== database) throw new Error('Expected the owned short30 database');
  return execFileSync('bin/e2e-mix', ['run', '-e', code], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000,
    env: {...process.env, ...extra},
  });
}
function zeroOffset() {
  expect(readFileSync(`/tmp/${database}_snake_clock`, 'utf8').trim()).toBe('0');
}
test.afterEach(() => {
  if (!roomId && !emails.length) return;
  mix(`
    import Ecto.Query
    alias Juegamuchachon.Repo
    id = System.fetch_env!("SHORT_ROOM_ID")
    true = id == "" or match?({:ok, _}, Ecto.UUID.cast(id))
    emails = System.fetch_env!("SHORT_EMAILS") |> String.split("\\n", trim: true)
    true = Enum.all?(emails, &String.match?(&1, ~r/^short30-(one|two)-[0-9a-f-]{36}@example\\.test$/))
    ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
    {:ok, :clean} = Repo.transact(fn ->
      Juegamuchachon.Rooms.lock_gate!()
      if id != "", do: Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^id)
      Repo.delete_all(from o in Juegamuchachon.Wallets.Operation, where: o.user_id in ^ids)
      Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
      Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
      {:ok, :clean}
    end)
    IO.puts("SHORT_CLEAN:1")
  `, {SHORT_ROOM_ID: roomId || '', SHORT_EMAILS: emails.join('\n')});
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
  await expect(page.locator('#room-conditions')).toContainText('30 segundos');
  await page.getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
  await expect(page.locator('#room-ready')).toBeEnabled();
}
// A MutationObserver sees DOM incorporation, not wire arrival or snapshot age.
// Only numeric aggregate bins are retained; no game states or browser clock controls.
function observe() {
  const edges = [8, 16, 17, 20, 33, 50, 100, 200, 500, 1000];
  const histogram = () => ({count: 0, sum_ms: 0, max_ms: 0, bins: Array(edges.length + 1).fill(0)});
  const data = {edges_ms: edges, raf_interval: histogram(), post_incorporation_observation_age: histogram(),
    forward_elapsed_observations: 0, elapsed_regressions: 0, last_elapsed_ms: -1,
    running_mutation_callbacks: 0, feedback_childlist_records: 0,
    first_frame_ms: -1, last_frame_ms: -1, hidden_frames: 0, visibility_changes: 0,
    viewport_width: innerWidth, viewport_height: innerHeight, dpr: devicePixelRatio,
    initially_visible: document.visibilityState === 'visible', finally_visible: false};
  let incorporatedAt: number | null = null, previousFrame: number | null = null;
  const add = (h: ReturnType<typeof histogram>, value: number) => {
    if (!Number.isFinite(value) || value < 0) return;
    h.count++; h.sum_ms += value; h.max_ms = Math.max(h.max_ms, value);
    const i = edges.findIndex(edge => value <= edge); h.bins[i < 0 ? edges.length : i]++;
  };
  const incorporation = () => {
    const root = document.querySelector<HTMLElement>('#authoritative-game');
    if (root?.dataset.status !== 'running' || root.dataset.elapsed === undefined) return;
    const elapsed = Number(root.dataset.elapsed);
    if (!Number.isFinite(elapsed)) return;
    if (elapsed > data.last_elapsed_ms) {
      incorporatedAt = performance.now(); data.last_elapsed_ms = elapsed; data.forward_elapsed_observations++;
    } else if (elapsed < data.last_elapsed_ms) data.elapsed_regressions++;
  };
  const observer = new MutationObserver(records => {
    if (document.querySelector<HTMLElement>('#authoritative-game')?.dataset.status === 'running') {
      data.running_mutation_callbacks++;
      data.feedback_childlist_records += records.filter(row => row.type === 'childList' && row.target instanceof Element && row.target.id === 'snake-controls-feedback').length;
    }
    incorporation();
  });
  observer.observe(document, {subtree: true, childList: true, attributes: true, attributeFilter: ['data-elapsed']});
  document.addEventListener('visibilitychange', () => data.visibility_changes++);
  function frame(at: number) {
    const root = document.querySelector<HTMLElement>('#authoritative-game');
    if (root?.dataset.status === 'running') {
      if (data.first_frame_ms < 0) data.first_frame_ms = at;
      if (previousFrame !== null) add(data.raf_interval, at - previousFrame);
      if (incorporatedAt !== null) add(data.post_incorporation_observation_age, performance.now() - incorporatedAt);
      if (document.visibilityState !== 'visible') data.hidden_frames++;
      previousFrame = at; data.last_frame_ms = at;
    } else previousFrame = null;
    data.finally_visible = document.visibilityState === 'visible';
    if (!root || !['pending_settlement', 'settled', 'interrupted', 'refunded'].includes(root.dataset.status || '')) requestAnimationFrame(frame);
    else observer.disconnect();
  }
  (window as any).__short30 = data;
  requestAnimationFrame(frame);
}
function controls(page: Page) {
  const counts = {sent: 0, last_sequence: 0, terminal_messages: 0};
  page.on('websocket', ws => {
    ws.on('framesent', event => {
      const f = JSON.parse(event.payload.toString());
      if (f[3] === 'input') {counts.sent++; counts.last_sequence = f[4].seq;}
    });
    ws.on('framereceived', event => {
      const f = JSON.parse(event.payload.toString());
      const s = f[3] === 'phx_reply' ? f[4]?.response : f[4];
      if (String(f[2]).startsWith('game:') && ['pending_settlement', 'settled'].includes(s?.status)) counts.terminal_messages++;
    });
  });
  return counts;
}
function finance(id: string) {
  const output = mix(`
    import Ecto.Query
    alias Juegamuchachon.{Repo,Rooms,Wallets,Settlements}
    id = System.fetch_env!("SHORT_MATCH_ID"); {:ok, ^id} = Ecto.UUID.cast(id)
    m = Repo.get!(Rooms.Match, id)
    ps = Repo.all(from p in Rooms.Participation, where: p.match_id == ^id)
    users = Enum.map(ps, & &1.user_id)
    ops = Repo.all(from o in Wallets.Operation, where: o.user_id in ^users and o.kind == "match_settlement")
    ws = Repo.all(from w in Wallets.Wallet, where: w.user_id in ^users)
    before = {m.financial_receipt, Enum.map(ops, & &1.id) |> Enum.sort(), ws}
    {:ok, _} = Settlements.settle(id); {:ok, _} = Settlements.settle(id)
    after_ops = Repo.all(from o in Wallets.Operation, where: o.user_id in ^users and o.kind == "match_settlement")
    after_ws = Repo.all(from w in Wallets.Wallet, where: w.user_id in ^users)
    after_receipt = Repo.get!(Rooms.Match, id).financial_receipt
    true = before == {after_receipt, Enum.map(after_ops, & &1.id) |> Enum.sort(), after_ws}
    pot = Repo.one(from e in Wallets.Entry, where: e.account == ^("match:" <> id <> ":pot"), select: fragment("COALESCE(SUM(?),0)::bigint", e.delta_minor))
    result = %{settled: m.status == "settled", saved_outcome: is_map(m.outcome), duration_ms: m.contract["duration_ms"],
      outcome_elapsed_ms: m.outcome["elapsed_ms"], players: length(ps), settlements: length(ops),
      finished: Enum.count(ps, &(&1.status == "finished")), prize_minor: Enum.sum(Enum.map(ps, & &1.prize_minor)),
      net_minor: Enum.sum(Enum.map(ps, & &1.net_minor)), available_minor: Enum.sum(Enum.map(ws, & &1.available_minor)),
      reserved_minor: Enum.sum(Enum.map(ws, & &1.reserved_minor)), incoming_minor: Enum.sum(Enum.map(ws, & &1.incoming_capacity_minor)),
      pot_minor: pot, repeated_settlement_unchanged: true}
    IO.puts("SHORT_FINANCE:" <> Jason.encode!(result))
  `, {SHORT_MATCH_ID: id});
  return JSON.parse(output.match(/SHORT_FINANCE:(.*)/)![1]);
}

test('current0.5.2 native30s ordinary controls reach durable once-only finance with bounded DOM/rAF observations', async ({page, browser, baseURL}) => {
  if (process.env.E2E_DATABASE !== database) throw new Error('Expected the owned short30 database');
  const directory = process.env.E2E_SHORT30_ARTIFACT_DIR!;
  const attempt = process.env.E2E_SHORT30_ATTEMPT || '1';
  if (!/^[123]$/.test(attempt)) throw new Error('Expected bounded attempt1,2 or3');
  const stat = lstatSync(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink() || (stat.mode & 0o777) !== 0o700 || stat.uid !== process.getuid!()) throw new Error('Expected a private current-user artifact directory');
  const started = performance.now();
  const result: Record<string, any> = {schema: 'short-current-browser-v1', passed: false, browser_version: browser.version(), pages: [], errors: 0};
  const secondContext = await browser.newContext({baseURL, locale: 'es-VE', viewport: {width: 1280, height: 1000}});
  const second = await secondContext.newPage();
  const pages = [page, second];
  try {
    zeroOffset();
    const output = mix(`
      alias Juegamuchachon.{Repo,Rooms}
      {:ok,_} = Repo.transact(fn ->
        gate = Rooms.lock_gate!(); settings = Rooms.GameSettings.ensure!("snake-primitive", gate)
        settings |> Ecto.Changeset.change(max_players: 3, duration_seconds: 30) |> Repo.update()
      end)
      {:ok,q} = Juegamuchachon.Games.SnakeDisplayProfile.quote(%{max_players: 3,duration_seconds: 30})
      {:ok,r} = Repo.insert(struct(Rooms.Room,q)); IO.puts("SHORT_ROOM:" <> r.id)
    `);
    roomId = output.match(/SHORT_ROOM:([a-f0-9-]{36})/)?.[1];
    if (!roomId) throw new Error('Owned current-release room unavailable');
    const counters = pages.map(controls);
    result.controls = counters;
    for (const p of pages) {p.on('pageerror', () => result.errors++); await p.addInitScript(observe);}
    const browserCDP = await browser.newBrowserCDPSession();
    try {
      const gpu = (await browserCDP.send('SystemInfo.getInfo')).gpu;
      result.renderer = {gl_renderer: gpu.auxAttributes?.glRenderer ?? null, gl_implementation: gpu.auxAttributes?.glImplementationParts ?? null, gpu_compositing: gpu.featureStatus?.gpu_compositing ?? null};
    } finally {await browserCDP.detach();}
    await enter(page, 'short30-one', roomId); await enter(second, 'short30-two', roomId);
    result.registration_and_admission_ms = performance.now() - started;
    const nativeStarted = performance.now();
    await page.locator('#room-ready').click(); await second.locator('#room-ready').click();
    await expect(page.locator('#open-game')).toBeVisible();
    const href = (await page.locator('#open-game').getAttribute('href'))!;
    await steerOpponentNorth(second, href);
    result.initial_opponent_input_acked = true;
    await Promise.all(pages.map(p => p.goto(href)));
    for (const p of pages) {
      await expect(p.locator('#authoritative-game')).toHaveAttribute('data-game-release', '0.5.2');
      await expect(p.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
      await expect(p.locator('#game-canvas')).toBeVisible();
    }
    // N2 starts facing inward. A pointer toward each inward canvas edge keeps
    // that heading while the first player reaches the fixture's ordinary pellet.
    for (const [i, p] of pages.entries()) {
      const box = (await p.locator('#game-canvas').boundingBox())!;
      await p.mouse.move(box.x + box.width * (i === 0 ? 0.9 : 0.1), box.y + box.height / 2);
    }
    await expect.poll(() => counters.every(c => c.sent >= 1)).toBe(true);
    for (const p of pages) await expect.poll(async () => Number(await p.locator('#authoritative-game').getAttribute('data-sequence'))).toBeGreaterThan(0);
    for (const p of pages) expect(await p.locator('#game-canvas').evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, 1, 1).data.some((v, i) => i < 3 && v > 0))).toBe(true);
    await expect(page.locator('#game-state')).toContainText(/Masa ganada: [1-9]\d* puntos/);
    const acceptedBeforeTurn = await Promise.all(pages.map(async p => Number(await p.locator('#authoritative-game').getAttribute('data-sequence'))));
    await page.keyboard.down('ArrowRight'); await second.keyboard.down('ArrowLeft');
    for (const [i, p] of pages.entries()) await expect.poll(async () => Number(await p.locator('#authoritative-game').getAttribute('data-sequence'))).toBeGreaterThan(acceptedBeforeTurn[i]);
    result.accepted_before_turn = acceptedBeforeTurn;
    await Promise.all(pages.map(p => expect(p.locator('#authoritative-game')).toHaveAttribute('data-status', /^(pending_settlement|settled)$/, {timeout: 35_000})));
    result.native_ready_to_terminal_ms = performance.now() - nativeStarted;
    zeroOffset();
    expect(result.native_ready_to_terminal_ms).toBeGreaterThanOrEqual(29_000);
    expect(result.native_ready_to_terminal_ms).toBeLessThan(60_000);
    for (const [i, p] of pages.entries()) {
      result.pages.push({...(await p.evaluate(() => (window as any).__short30)), controls: counters[i]});
      await expect(p.locator('#snake-boost')).toBeDisabled();
      expect(counters[i].terminal_messages).toBeGreaterThan(0);
    }
    const id = (await page.locator('#authoritative-game').getAttribute('data-match-id'))!;
    for (const p of pages) {
      await p.locator('#view-match-result').click();
      await expect(p.locator('#match-result')).toHaveAttribute('data-status', 'settled', {timeout: 15_000});
      await expect(p.locator('#result-players [data-result-row]')).toHaveCount(2);
      await p.reload();
      await expect(p.locator('#match-result')).toHaveAttribute('data-status', 'settled');
      await p.getByRole('link', {name: 'Ver saldo y movimientos', exact: true}).click();
      await expect(p.locator('#reserved-balance')).toHaveText('0 chapitas');
      await expect(p.locator('li').filter({hasText: 'Liquidación de entrada'})).toHaveCount(1);
    }
    result.finance = finance(id);
    expect(result.finance).toMatchObject({settled: true, saved_outcome: true, duration_ms: 30_000, outcome_elapsed_ms: 30_000, players: 2, settlements: 2, finished: 2,
      prize_minor: 17_000, net_minor: -3_000, available_minor: 37_000, reserved_minor: 0, incoming_minor: 0, pot_minor: 0, repeated_settlement_unchanged: true});
    for (const d of result.pages) {
      expect(d.raf_interval.count).toBeGreaterThan(0); expect(d.forward_elapsed_observations).toBeGreaterThan(1);
      expect(d.post_incorporation_observation_age.count).toBeGreaterThan(0); expect(d.elapsed_regressions).toBe(0);
    }
    expect(result.errors).toBe(0); result.passed = true;
  } finally {
    result.test_before_cleanup_ms = performance.now() - started;
    if (!result.pages.length) for (const p of pages) result.pages.push(await p.evaluate(() => (window as any).__short30 ?? null).catch(() => null));
    writeFileSync(join(directory, `attempt-${attempt}.json`), JSON.stringify(result, null, 2) + '\n', {mode: 0o600, flag: 'wx'});
    await secondContext.close();
  }
});
