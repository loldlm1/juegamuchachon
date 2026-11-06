// One owned local actual-game replay; target acceptance runners stay unchanged.
import {chromium, expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, lstatSync, existsSync} from 'node:fs';
import {cpus, totalmem, release} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {performance, monitorEventLoopDelay} from 'node:perf_hooks';
import {snakeObserverSource} from './snake-source.mjs';
import {localSceneObserverSource} from './culebreo-local-observer.mjs';
import {localBaselineTarget} from './culebreo-local-scenes.mjs';
import {createControlResponseProbe} from './snake-probe-plan.mjs';
import {dispatchSnakeMouse} from '../acceptance/snake-workload.mjs';
import {steeringIntent} from './snake-protocol.mjs';
import {amountMatches} from './amounts.mjs';
import {createGrowthController} from './culebreo-growth.mjs';
import {createBrowserFailureDiagnostics} from '../acceptance/browser-failure-diagnostics.mjs';

const target = localBaselineTarget({database: process.env.E2E_DATABASE, port: process.env.E2E_PORT});
const run = process.env.BENCHMARK_RUN_ID, output = process.argv[2];
const growth = process.argv[3] === 'growth', activeCount = growth ? 2 : 12;
if (!/^[a-f0-9-]{36}$/.test(run || '') || !output || !output.startsWith('/') || existsSync(output)) throw new Error('local_run_and_new_absolute_output_required');
const owned = `/tmp/jm-benchmark-${run}.json`, stat = lstatSync(owned);
if (!stat.isFile() || stat.size > 65536 || stat.mode & 0o077) throw new Error('private_owned_manifest_required');
const manifest = JSON.parse(readFileSync(owned, 'utf8'));
if (manifest.run_id !== run || manifest.profile.name !== 'snake12' || manifest.actors.length !== 12 || manifest.rooms.length !== 1) throw new Error('snake12_manifest_required');
const operator = command => {
  const stdout = execFileSync('deployment/benchmark/culebreo-local.sh', [command], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000, maxBuffer: 262144});
  const result = JSON.parse(stdout.split('\n').find(s => s.startsWith('BENCHMARK_JSON:')).slice(15));
  if (!result.ok) throw new Error('owned_operator_failed');
  return result;
};
const baseline = 'e3fbde0dcb579cf3cadfff2155c006240542526c';
const report = {schema: 'jm-culebreo-local-baseline-v1', ok: false, run_id: run,
  workload_profile: growth ? 'two rendered ordinary admitted/Listo players; regional forward-reachable food; no boost; 300 real seconds' : 'N12 nearest-food/contact/boost; one rendered and eleven native browser clients; then Práctica60s',
  started_at: new Date().toISOString(), original_application_source: baseline,
  checkout: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(),
  application_changes_from_original: execFileSync('git', ['diff', baseline, '--name-only', '--', 'lib', 'assets', 'config', 'priv', 'mix.exs', 'mix.lock'], {encoding: 'utf8'}).trim().split('\n').filter(Boolean),
  environment: {os: release(), node: process.version, logical_cpus: cpus().length, cpu_model: cpus()[0].model, memory_bytes: totalmem(), erl_schedulers: process.env.ERL_FLAGS, endpoint: target.origin, database: target.database, headless: true},
  limits: ['Owned loopback development build; not staging, physical display, GPU FPS or one-way latency.',
    'Canvas wrappers and pixel readbacks add observer overhead. Renderer and generator share this host.',
    'Real elapsed match duration is retained. No clock, score, food or outcome override.',
    growth ? 'Two rendered mouse players; ten unused ownership-cohort accounts never admitted; no competitive bots.' : 'One rendered mouse/keyboard player plus eleven browser-page typed input clients; these are load generators, not competitive bots.',
    'Snapshot arrival age is local time since last new authoritative state. Camera offset is latest-state to interpolated camera, not a general accepted-state response measurement.'],
  failures: [], clients: [], errors: {page: 0, console: 0, failed_requests: 0, http: 0}};
let browser; const contexts = [], pages = [], eventLoop = monitorEventLoopDelay({resolution: 20});
const failures = createBrowserFailureDiagnostics({origin: target.origin});
eventLoop.enable(); const cpu = process.cpuUsage();
function observe(page) {
  page.on('pageerror', () => report.errors.page++);
  page.on('console', m => {if (m.type() === 'error') report.errors.console++;});
  page.on('requestfailed', () => report.errors.failed_requests++);
  page.on('response', r => {if (r.status() >= 400) report.errors.http++;});
}
async function login(page, actor) {
  const index = pages.indexOf(page); failures.stage(index, 'login_navigation');
  await page.goto('/users/log-in'); await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  const form = page.locator('#login_form_password');
  await form.getByLabel('Usuario o correo', {exact: true}).fill(actor.email);
  await form.getByLabel('Contraseña', {exact: true}).fill(actor.password);
  failures.stage(index, 'login_submit'); await form.getByRole('button', {name: 'Iniciar sesión', exact: true}).click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
}
async function canvasMetadata(page, selector) {
  return page.locator(selector).evaluate(c => {const r = c.getBoundingClientRect(); return {viewport: {width: innerWidth, height: innerHeight}, dpr: devicePixelRatio, width: c.width, height: c.height, backing_pixels: c.width * c.height, css_width: r.width, css_height: r.height, visibility: document.visibilityState, user_agent: navigator.userAgent};});
}
try {
  browser = await chromium.launch({headless: true}); report.environment.browser = await browser.version();
  for (let i = 0; i < activeCount; i++) {
    const context = await browser.newContext({baseURL: target.origin, viewport: {width: 1280, height: 1000}, locale: 'es-VE'});
    contexts.push(context); context.setDefaultTimeout(15000);
    await context.addInitScript({content: snakeObserverSource() + '\n' + localSceneObserverSource()});
    const page = await context.newPage(); pages.push(page); observe(page); failures.observe(page, i);
    const health = await page.goto('/health'), peer = await health.serverAddr();
    if (peer?.ipAddress !== '127.0.0.1' || peer.port !== target.port) throw new Error('owned_loopback_peer_required');
    await login(page, manifest.actors[i]);
  }
  const metrics = operator('metrics').metrics;
  if (metrics.run_id !== run || metrics.matches.length !== 0) throw new Error('fresh_owned_collector_required');
  report.metrics_before = metrics;
  report.measured_started_at = new Date().toISOString();
  for (let i = 0; i < activeCount; i++) {
    failures.stage(i, 'admission_navigation');
    await pages[i].goto(`/salas/${manifest.rooms[0]}`);
    await expect(pages[i].locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    failures.stage(i, 'admission_submit'); await pages[i].getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
  }
  if (growth) for (const page of pages) await page.locator('#room-ready').click();
  await expect(pages.at(-1).locator('#open-game')).toBeVisible();
  const path = await pages.at(-1).locator('#open-game').getAttribute('href'), match = path.split('/').at(-1);
  const roster = manifest.actors.slice(0, activeCount).map(a => String(a.id));
  await Promise.all(pages.map(async (page, i) => {
    failures.stage(i, growth || i === 0 ? 'rendered_navigation' : 'native_start');
    if (i === 0 || growth) {await page.goto(path); await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status', 'running'); await page.locator('#game-canvas').scrollIntoViewIfNeeded();}
    else {
      await page.goto('/saldo'); const csrf = await page.locator('meta[name="csrf-token"]').getAttribute('content');
      await page.goto('/health'); await page.evaluate(args => window.__snakeProbe.startNative(args), {user: manifest.actors[i].id, roster, matchId: match, csrf, index: i});
    }
  }));
  report.attached_at = new Date().toISOString();
  pages.forEach((_, i) => failures.stage(i, 'active_game'));
  report.competition_canvas = await canvasMetadata(pages[0], '#game-canvas');
  const probe = createControlResponseProbe(), growthControls = pages.map(() => createGrowthController()); let boost = false, sampled = 0;
  report.concurrency = [];
  const end = performance.now() + 325000;
  while (performance.now() < end) {
    const before = performance.now(), state = await pages[0].evaluate(() => window.__snakeProbe.intent(0));
    if (state.status && state.status !== 'running') break;
    if (growth && state.status === 'running') {
      for (let i = 0; i < pages.length; i++) {
        const snapshot = await pages[i].evaluate(() => window.__snakeProbe.state());
        if (snapshot?.status === 'running') await dispatchSnakeMouse(pages[i], await pages[i].locator('#game-canvas').boundingBox(), growthControls[i](snapshot, manifest.actors[i].id));
      }
    } else if (state.status === 'running') {
      const intent = probe.intent(state, before);
      if (intent.boost !== boost) {await pages[0].keyboard[intent.boost ? 'down' : 'up']('Space'); boost = intent.boost;}
      await dispatchSnakeMouse(pages[0], await pages[0].locator('#game-canvas').boundingBox(), intent);
    }
    if (before >= sampled) {
      const clients = await Promise.all(pages.map(page => page.evaluate(() => {const p = window.__snakeProbe.report(); return {acked: p.acked, ack_age_ms: p.last_ack_age_ms, elapsed_ms: p.last_state_elapsed_ms, terminal: p.terminal};})));
      report.concurrency.push({at: new Date().toISOString(), clients}); sampled = before + 5000;
      console.log(JSON.stringify({phase: 'competition', elapsed_ms: state.elapsed_ms, fresh: clients.filter(c => c.ack_age_ms !== null && c.ack_age_ms < 1000).length}));
    }
    await delay(Math.max(0, 200 - (performance.now() - before)));
  }
  report.measured_finished_at = new Date().toISOString();
  for (let attempt = 0; attempt < 75; attempt++) {
    report.clients = await Promise.all(pages.map(page => page.evaluate(() => window.__snakeProbe.report())));
    if (report.clients.every(c => ['pending_settlement', 'settled'].includes(c.terminal))) break;
    await delay(200);
  }
  report.competition_measurements = await pages[0].evaluate(() => window.__localScenes.report());
  if (growth) report.secondary_measurements = await pages[1].evaluate(() => window.__localScenes.report());
  report.response_probe = probe.report();
  report.metrics_after = operator('metrics').metrics;
  for (const page of pages) await page.evaluate(() => window.__snakeProbe.stop());
  if (!report.clients.every(c => ['pending_settlement', 'settled'].includes(c.terminal))) throw new Error('all_twelve_finite_outcomes_required');
  let verified;
  for (let i = 0; i < 30; i++) {try {verified = operator(growth ? 'growth_verify' : 'snake_invariants'); break;} catch {await delay(500);}}
  if (!verified?.ok) throw new Error('exact_persisted_finances_required');
  const scores = rows => JSON.stringify(rows.map(p => [p.user_id, p.score, p.rank]).sort((a, b) => a[0] - b[0]));
  if (!report.clients.every(c => c.terminal_outcome && scores(c.terminal_outcome.players) === scores(verified.outcome.players))) throw new Error('saved_terminal_outcome_mismatch');
  report.saved_contract = verified.contract;
  report.finances = {gross_minor: verified.gross_minor, house_minor: verified.house_minor, pool_minor: verified.pool_minor, commits: verified.commits, settlements: verified.settlements, pot_minor: verified.pot_minor, reserved_minor: verified.reserved_minor, incoming_minor: verified.incoming_minor,
    players: verified.players.map(p => ({prize_minor: p.prize_minor, net_minor: p.net_minor, available_minor: p.available_minor})), outcome: {elapsed_ms: verified.outcome.elapsed_ms, players: verified.outcome.players.map(p => ({score: p.score, rank: p.rank}))}};
  for (let i = 0; i < activeCount; i++) {
    failures.stage(i, 'result_navigation');
    const actor = verified.players.find(p => p.user_id === manifest.actors[i].id);
    await pages[i].goto(path + '/resultado'); const receipt = await pages[i].content();
    if (!amountMatches(receipt, 'match-prize', actor.prize_minor) || !amountMatches(receipt, 'match-net', actor.net_minor)) throw new Error('ordinary_result_readback_required');
    failures.stage(i, 'wallet_readback'); await pages[i].goto('/saldo'); if (!amountMatches(await pages[i].content(), 'available-balance', actor.available_minor)) throw new Error('ordinary_wallet_readback_required');
  }
  if (!growth) {
  const page = pages[0], wallet = await page.locator('section[aria-label="Movimientos de saldo"]').innerText();
  const practiceTraffic = [];
  const requestListener = r => {const path = new URL(r.url()).pathname; if (/^\/(?:salas|saldo\/(?:recargas|retiros)|game|socket)(?:\/|$)/.test(path)) practiceTraffic.push(path);};
  const wsListener = ws => {if (new URL(ws.url()).pathname === '/game/websocket') practiceTraffic.push('game_websocket');};
  page.on('request', requestListener); page.on('websocket', wsListener);
  await page.goto('/practica/serpientes'); await page.locator('#practice-start').click();
  await expect(page.locator('#snake-practice')).toHaveAttribute('data-status', 'running');
  report.practice_started_at = new Date().toISOString();
  let practiceBoost = false; const practiceEnd = performance.now() + 60000;
  while (performance.now() < practiceEnd) {
    const s = await page.evaluate(() => window.__localScenes.state());
    if (s) {
      const intent = steeringIntent(s, 1, 0);
      if (intent.boost !== practiceBoost) {await page.keyboard[intent.boost ? 'down' : 'up']('Space'); practiceBoost = intent.boost;}
      await dispatchSnakeMouse(page, await page.locator('#practice-canvas').boundingBox(), intent);
    }
    await delay(200);
  }
  if (practiceBoost) await page.keyboard.up('Space');
  report.practice = {canvas: await canvasMetadata(page, '#practice-canvas'), measurements: await page.evaluate(() => window.__localScenes.report()), finished_at: new Date().toISOString(), termination: 'ordinary user exit after 60 real seconds; saved natural duration remains 300 seconds', financial_or_competitive_requests: practiceTraffic.length};
  await page.locator('#practice-exit').click(); await expect(page.locator('#snake-practice')).toHaveAttribute('data-status', 'disposed');
  page.off('request', requestListener); page.off('websocket', wsListener);
  await page.goto('/saldo'); report.practice.wallet_unchanged = await page.locator('section[aria-label="Movimientos de saldo"]').innerText() === wallet;
  if (practiceTraffic.length || !report.practice.wallet_unchanged) throw new Error('practice_financial_isolation_required');
  }
  report.clients.forEach(c => {delete c.terminal_outcome;});
  report.ok = true;
} catch (error) {
  report.failures.push({phase: report.practice_started_at ? 'practice' : report.attached_at ? 'gameplay_or_readback' : 'setup', error: /^[a-z_]+$/.test(error.message) ? error.message : 'local_replay_failed', name: error.name});
  console.error(JSON.stringify(report.failures.at(-1)));
} finally {
  report.browser_failure_diagnostics = failures.freeze(report.ok ? 'gate' : 'catch');
  eventLoop.disable(); report.generator = {cpu_microseconds: process.cpuUsage(cpu), event_loop_p95_ms: eventLoop.percentile(95) / 1e6, event_loop_max_ms: eventLoop.max / 1e6, rss_bytes: process.memoryUsage().rss};
  await browser?.close(); report.finished_at = new Date().toISOString();
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n', {mode: 0o600, flag: 'wx'});
  console.log(JSON.stringify({ok: report.ok, report: output})); if (!report.ok) process.exitCode = 1;
}
