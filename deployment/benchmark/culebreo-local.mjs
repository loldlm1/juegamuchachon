// One owned local actual-game replay; target acceptance runners stay unchanged.
import {chromium, expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, lstatSync, existsSync} from 'node:fs';
import {cpus, totalmem, release} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {performance, monitorEventLoopDelay} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {snakeObserverSource} from './snake-source.mjs';
import {localSceneObserverSource} from './culebreo-local-observer.mjs';
import {localReplayPolicy, validateReplayManifest, headlessBrowserLaunch, withFinalInputObservations, createControllerDecisionMeasurements} from './culebreo-replay-policy.mjs';
import {walletFinancialFacts} from './culebreo-wallet-facts.mjs';
import {createControlResponseProbe} from './snake-probe-plan.mjs';
import {dispatchSnakeMouse} from '../acceptance/snake-workload.mjs';
import {steeringIntent} from './snake-protocol.mjs';
import {amountMatches} from './amounts.mjs';
import {createGrowthController, createExtendedGrowthController, createResourceGrowthController, createOuterOrbitController, createGuardedResourceGrowthController, createGuardedOuterOrbitController, createLatencyAwareResourceGrowthController, createLatencyAwareOuterOrbitController, createCoilingPeerController} from './culebreo-growth.mjs';
import {createBrowserFailureDiagnostics} from '../acceptance/browser-failure-diagnostics.mjs';

const target = localReplayPolicy({selection: process.env.CULEBREO_LOCAL_PROFILE || 'original-0.2.0', database: process.env.E2E_DATABASE, port: process.env.E2E_PORT});
const run = process.env.BENCHMARK_RUN_ID, output = process.argv[2];
const serverStartedAt = process.env.CULEBREO_SERVER_STARTED_AT, serverStarted = Date.parse(serverStartedAt || '');
if (!Number.isFinite(serverStarted)) throw new Error('recorded_fresh_owned_server_start_required');
if (![undefined, 'growth', 'extended-growth', 'resource-growth-v2', 'resource-growth-v3', 'resource-growth-v4', 'resource-growth-v5', 'resource-growth-v6'].includes(process.argv[3])) throw new Error('exact_local_workload_required');
const coilingResource = process.argv[3] === 'resource-growth-v6', competingResource = coilingResource || process.argv[3] === 'resource-growth-v5', latencyResource = competingResource || process.argv[3] === 'resource-growth-v4', guardedResource = latencyResource || process.argv[3] === 'resource-growth-v3', resource = guardedResource || process.argv[3] === 'resource-growth-v2', extended = process.argv[3] === 'extended-growth', growth = resource || extended || process.argv[3] === 'growth', activeCount = growth ? 2 : 12;
const responseMetric = process.env.CULEBREO_RESPONSE_MEASUREMENT || 'net-score-drop-v1';
if (!['net-score-drop-v1', 'paid-impulso-pixels-v1'].includes(responseMetric) || responseMetric === 'paid-impulso-pixels-v1' && growth) throw new Error('exact_n12_response_metric_required');
const visibleTimeline = process.env.CULEBREO_VISIBLE_STAGE_CAPTURE === '1';
if (![undefined, '0', '1'].includes(process.env.CULEBREO_VISIBLE_STAGE_CAPTURE) || visibleTimeline && growth) throw new Error('explicit_n12_visible_timeline_required');
if (!/^[a-f0-9-]{36}$/.test(run || '') || !output || !output.startsWith('/') || existsSync(output)) throw new Error('local_run_and_new_absolute_output_required');
const owned = `/tmp/jm-benchmark-${run}.json`, stat = lstatSync(owned);
if (!stat.isFile() || stat.size > 65536 || stat.mode & 0o077) throw new Error('private_owned_manifest_required');
const manifest = JSON.parse(readFileSync(owned, 'utf8'));
if (manifest.run_id !== run || !validateReplayManifest(manifest, target)) throw new Error('exact_owned_snake_manifest_required');
const operator = command => {
  const stdout = execFileSync(target.operator, [command], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000, maxBuffer: 262144});
  const result = JSON.parse(stdout.split('\n').find(s => s.startsWith('BENCHMARK_JSON:')).slice(15));
  if (!result.ok) throw new Error('owned_operator_failed');
  return result;
};
const baseline = 'e3fbde0dcb579cf3cadfff2155c006240542526c';
const sourceChanges = execFileSync('git', ['diff', baseline, '--name-only', '--', 'lib', 'assets', 'config', 'priv', 'mix.exs', 'mix.lock'], {encoding: 'utf8'}).trim().split('\n').filter(Boolean);
if (target.selection === 'original-0.2.0' && sourceChanges.length) throw new Error('original_application_source_required');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const helperFiles = ['protocol.mjs', 'culebreo-local.mjs', 'culebreo-local.sh', 'culebreo-candidate.sh', 'culebreo-replay-policy.mjs', 'culebreo-wallet-facts.mjs',
  'culebreo-growth.mjs', 'culebreo-death-trace.mjs', 'culebreo-age-window.mjs', 'culebreo-growth-verify.exs', 'culebreo-local-scenes.mjs', 'culebreo-local-observer.mjs', 'snake-source.mjs', 'snake-observer.mjs', 'snake-protocol.mjs', 'snake-visible.mjs', 'snake-draw-cost.mjs', 'snake-probe-plan.mjs', 'amounts.mjs', '../acceptance/snake-workload.mjs',
  '../acceptance/browser-failure-diagnostics.mjs', '../acceptance/snake-attach-diagnostics.mjs'];
if (['feedback-0.5.0', 'feedback-0.5.1', 'feedback-0.5.2'].includes(target.selection)) helperFiles.push('culebreo-candidate-growth-verify.exs');
// Prospective standard-cost pair: the v6 cost probe remains available in its
// own helper/frozen refs. No overhead is subtracted from any collected metric.
const v6DrawCosts = false, snapshotAgeWindow = coilingResource;
const primaryObserver = snakeObserverSource({selection: target.selection, deathTransitions: guardedResource, visibleTimeline, v6DrawCosts});
const localObserver = localSceneObserverSource({snapshotAgeWindow});
const observerBundle = primaryObserver + '\n' + localObserver;
const helperHashes = Object.fromEntries(helperFiles.filter(path => existsSync(`deployment/benchmark/${path}`)).map(path => [path, sha256(readFileSync(`deployment/benchmark/${path}`))]));
const report = {schema: 'jm-culebreo-local-replay-v2', ok: false, collection_result_only: true, run_id: run, selection: target.selection,
  visible_timeline_enabled: visibleTimeline,
  ...(responseMetric === 'paid-impulso-pixels-v1' ? {response_measurement: {selection: responseMetric, endpoint: 'input_to_paid_visible_response', histogram: 'control_event_to_paid_visible_response', maximum_ms: 884, mean_ms: 808.450, minimum_qualified_samples: 2, scope: 'prospective matched native run only; legacy endpoint and historical failures retained'}} : {}),
  server_process_started_at: serverStartedAt,
  artifact_role: target.selection === 'original-0.2.0' ? 'original-source application baseline' : 'combined current application candidate',
  workload_profile: coilingResource ? 'two rendered ordinary admitted/Listo players; v5 food competition plus3s/5world-unit no-progress target retirement for10s (at most8recent targets), and distinct v6 ordinary sustained1-radian-lead coiling peer with main prior-target/geometry guards unchanged and peer guard explicitly not evaluated; no protected peer, state writes or boost;300 real seconds;resource-growth-v6' : competingResource ? 'two rendered ordinary admitted/Listo players; v5 retained-food competition once per observed second with25%/30-weighted-unit improvement hysteresis; v4 prior-target model, unchanged chord follower and yielding orbit peer; no boost;300 real seconds;resource-growth-v5' : latencyResource ? 'two rendered ordinary admitted/Listo players; v4 previous-SENT-target hold model plus bounded preferred/final path progress; unchanged chord follower; yielding orbit peer; no boost;300 real seconds;resource-growth-v4' : guardedResource ? 'two rendered ordinary admitted/Listo players; v3 retained safe fallback turn, actual600ms discrete-command and moving-head clearance; unchanged collector chord follower; yielding orbit peer; no boost;300 real seconds;resource-growth-v3' : resource ? 'two rendered ordinary admitted/Listo players; observed-food collector with declared saved-curve dispatch and full rival connectors; yielding A-minus70 orbit peer; no boost; 300 real seconds; resource-growth-v2' : extended ? 'two rendered ordinary admitted/Listo players; retained turn-aware food targets across arena; no boost; 300 real seconds' : growth ? 'two rendered ordinary admitted/Listo players; regional forward-reachable food; no boost; 300 real seconds' : 'N12 nearest-food/contact/boost; one rendered and eleven native browser clients; then Práctica60s',
  started_at: new Date().toISOString(), original_application_source: baseline,
  checkout: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(),
  application_changes_from_original: sourceChanges,
  measurement_helper_sha256: helperHashes,
  measurement_helper_inventory: {declared_count: helperFiles.length, actual_count: Object.keys(helperHashes).length,
    missing: helperFiles.filter(path => !Object.hasOwn(helperHashes, path))},
  measurement_observer_mode: {v6_draw_costs: v6DrawCosts, snapshot_age_window: snapshotAgeWindow,
    next_draw: 'first eligible scene draw after next accepted running arrival or known terminal observation',
    timing: 'existing scene observation/clearRect/restore stamps; JavaScript completion, not presentation; callback entry/network/main-thread/producer split unknown'},
  measurement_observer_sha256: {primary: sha256(primaryObserver), local: sha256(localObserver), composed: sha256(observerBundle)},
  measurement_parser_sha256: Object.fromEntries(['protocol.ts', 'preferences.ts', 'practice_protocol.ts'].map(path =>
    [`assets/js/snake/${path}`, sha256(readFileSync(`assets/js/snake/${path}`))])),
  environment: {os: release(), node: process.version, logical_cpus: cpus().length, cpu_model: cpus()[0].model, memory_bytes: totalmem(), erl_schedulers: process.env.ERL_FLAGS, endpoint: target.origin, database: target.database, headless: true},
  limits: ['Owned loopback development build; not staging, physical display, GPU FPS or one-way latency.',
    'Canvas wrappers and pixel readbacks add observer overhead. Renderer and generator share this host.',
    'Real elapsed match duration is retained. No clock, score, food or outcome override.',
    growth ? 'Two rendered mouse players; ten unused ownership-cohort accounts never admitted; no competitive bots.' : 'One rendered mouse/keyboard player plus eleven browser-page typed input clients; these are load generators, not competitive bots.',
    'Snapshot arrival age is local time since last new authoritative state. Camera offset is latest-state to interpolated camera, not a general accepted-state response measurement.'],
  guard_model: latencyResource ? {scope: 'measurement-controller assumptions, not guaranteed state age, acceptance time or network latency', rendered_flush_min_ms: 100, offered_controller_period_ms: 200, retained_target_allowance_ms: 200, additional_delivery_allowance_ms: 50, measured_age: 'local time since last authoritative snapshot arrival; not one-way delay', unknown_previous_target: 'public current heading estimate; explicitly counted', model_tick_ms: 50, continuation_ms: 600, rival_speed_bound: 90} : null,
  failures: [], clients: [], errors: {page: 0, console: 0, failed_requests: 0, http: 0}};
const decisionMeasurements = latencyResource ? createControllerDecisionMeasurements() : null;
let browser; const contexts = [], pages = [], eventLoop = monitorEventLoopDelay({resolution: 20});
const failures = createBrowserFailureDiagnostics({origin: target.origin, ownedLoopback: true});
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
async function walletFacts(page, verified) {
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#wallet-current-error, #wallet-history-error')).toHaveCount(0);
  const legacy = target.selection === 'original-0.2.0';
  const raw = await page.evaluate(legacy => {
    const text = selector => document.querySelector(selector)?.textContent?.trim() ?? null;
    const history = document.querySelector('#wallet-history');
    const rows = [...document.querySelectorAll(legacy ? 'section[aria-label="Movimientos de saldo"] li' : '#wallet-movements [data-operation-id]')]
      .map(row => ({id: legacy ? row.querySelector('small')?.textContent?.trim() : row.dataset.operationId, text: row.textContent.trim()}));
    return {available: text('#available-balance'), reserved: text('#reserved-balance'), incoming: text('#incoming-capacity'),
      total: history?.dataset.total ?? null, complete: history?.dataset.complete ?? null, rows};
  }, legacy);
  const actor = manifest.actors[0], own = verified.players.find(row => row.user_id === actor.id);
  const operationIds = [actor.funding_operation_id, own?.join_operation_id, own?.commit_operation_id, own?.settlement_operation_id];
  return walletFinancialFacts(raw, {legacy, operationIds});
}
const persistedFacts = value => ({contract: value.contract, outcome: value.outcome,
  operation_ids: value.operation_ids, players: value.players, gross_minor: value.gross_minor,
  house_minor: value.house_minor, pool_minor: value.pool_minor, commits: value.commits,
  settlements: value.settlements, pot_minor: value.pot_minor, reserved_minor: value.reserved_minor, incoming_minor: value.incoming_minor});
try {
  const launch = headlessBrowserLaunch(target, process.env);
  report.environment.browser_display = launch.metadata;
  browser = await chromium.launch(launch.launch); report.environment.browser = await browser.version();
  report.environment.renderer = {unavailable: true}; let rendererSession;
  try {
    rendererSession = await browser.newBrowserCDPSession();
    const {gpu} = await rendererSession.send('SystemInfo.getInfo');
    report.environment.renderer = {unavailable: false, gl_renderer: gpu.auxAttributes?.glRenderer ?? null,
      gl_implementation: gpu.auxAttributes?.glImplementationParts ?? null, gpu_compositing: gpu.featureStatus?.gpu_compositing ?? null};
  } catch {} finally {await rendererSession?.detach().catch(() => {});}
  for (let i = 0; i < activeCount; i++) {
    const context = await browser.newContext({baseURL: target.origin, viewport: {width: 1280, height: 1000}, locale: 'es-VE'});
    contexts.push(context); context.setDefaultTimeout(15000);
    await context.addInitScript({content: observerBundle});
    const page = await context.newPage(); pages.push(page); observe(page); failures.observe(page, i);
    const health = await page.goto('/health'), peer = await health.serverAddr();
    if (peer?.ipAddress !== '127.0.0.1' || peer.port !== target.port) throw new Error('owned_loopback_peer_required');
    const nativeFrame = await page.evaluate(() => new Promise(resolve => {
      const timer = setTimeout(() => resolve(false), 1500);
      requestAnimationFrame(() => {clearTimeout(timer);resolve(true);});
    }));
    if (nativeFrame !== true) throw new Error('native_browser_frame_unavailable');
    (report.native_frame_preflight ??= []).push({page: i, available: true, scope: 'untimed owned health page; actual native requestAnimationFrame'});
    await login(page, manifest.actors[i]);
  }
  const metrics = operator('metrics').metrics;
  if (metrics.run_id !== run || metrics.matches.length !== 0) throw new Error('fresh_owned_collector_required');
  const collectorAgeUpper = Date.parse(metrics.captured_at) - serverStarted;
  if (metrics.active !== true || metrics.window_ms !== 600000 || !Number.isFinite(collectorAgeUpper) ||
      collectorAgeUpper < 0 || collectorAgeUpper > 200000) throw new Error('collector_full_remaining_window_required');
  report.collector_preflight = {active: metrics.active, server_process_age_upper_ms: collectorAgeUpper,
    remaining_lower_bound_ms: metrics.window_ms - collectorAgeUpper, required_remaining_ms: 400000,
    provenance: 'collector starts after the recorded owned server process; same-host wall timestamps supply a conservative remaining bound'};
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
  const probe = createControlResponseProbe(), growthControls = pages.map((_, i) => latencyResource ? i === 0 ? createLatencyAwareResourceGrowthController({retainedTargetCompetition: competingResource, retainedTargetProgress: coilingResource}) : coilingResource ? createCoilingPeerController() : createLatencyAwareOuterOrbitController() : guardedResource ? i === 0 ? createGuardedResourceGrowthController() : createGuardedOuterOrbitController() : resource ? i === 0 ? createResourceGrowthController() : createOuterOrbitController() : extended ? createExtendedGrowthController() : createGrowthController()); let boost = false, sampled = 0;
  report.concurrency = [];
  const end = performance.now() + 325000;
  while (performance.now() < end) {
    const before = performance.now(), state = await pages[0].evaluate(responseMetric => window.__snakeProbe.intent(0, responseMetric), responseMetric);
    if (state.status && state.status !== 'running') break;
    if (growth && state.status === 'running') {
      for (let i = 0; i < pages.length; i++) {
        const observed = await pages[i].evaluate(() => ({snapshot: window.__snakeProbe.state(), transport: window.__snakeProbe.control()}));
        const snapshot = observed.snapshot;
        if (snapshot?.status === 'running') {
          const began = performance.now(), intent = growthControls[i](snapshot, manifest.actors[i].id, latencyResource ? observed.transport : undefined);
          if (latencyResource) {
            intent.diagnostic.decision_compute_ms = performance.now() - began;
            decisionMeasurements.observe(i === 0 ? 'main' : 'peer', intent.diagnostic.decision_compute_ms);
          }
          await pages[i].evaluate(value => window.__snakeProbe.requested(value), intent);
          await dispatchSnakeMouse(pages[i], await pages[i].locator('#game-canvas').boundingBox(), intent);
        }
      }
    } else if (state.status === 'running') {
      const intent = probe.intent(state, before);
      if (intent.boost !== boost) {await pages[0].keyboard[intent.boost ? 'down' : 'up']('Space'); boost = intent.boost;}
      await dispatchSnakeMouse(pages[0], await pages[0].locator('#game-canvas').boundingBox(), intent);
    }
    if (before >= sampled) {
      const clients = await Promise.all(pages.map((page, i) => page.evaluate(user => {
        const p = window.__snakeProbe.report(), s = window.__snakeProbe.state(), own = s?.players?.find(row => row.user_id === user);
        return {acked: p.acked, ack_age_ms: p.last_ack_age_ms, elapsed_ms: p.last_state_elapsed_ms, terminal: p.terminal,
          score: own?.score ?? null, body_points: own?.body.length ?? null,
          body_arc: own?.body.slice(1).reduce((n, row, index) => n + Math.hypot(row.x - own.body[index].x, row.y - own.body[index].y), 0) ?? null,
          deaths: own?.deaths ?? null, boosting: own?.boosting ?? null, food: s?.food?.length ?? null,
          invalid: p.invalid, timeouts: p.timeouts, native_errors: p.native_errors};
      }, manifest.actors[i].id)));
      report.concurrency.push({at: new Date().toISOString(), clients}); sampled = before + 5000;
      console.log(JSON.stringify({phase: 'competition', elapsed_ms: state.elapsed_ms, fresh: clients.filter(c => c.ack_age_ms !== null && c.ack_age_ms < 1000).length,
        score: clients.map(c => c.score), body_points: clients.map(c => c.body_points), body_arc: clients.map(c => c.body_arc),
        deaths: clients.map(c => c.deaths), boosting: clients.filter(c => c.boosting).length,
        invalid: clients.reduce((n, c) => n + c.invalid, 0), timeouts: clients.reduce((n, c) => n + c.timeouts, 0), native_errors: clients.reduce((n, c) => n + c.native_errors, 0)}));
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
  if (report.metrics_after.active !== true || report.metrics_after.run_id !== run) throw new Error('complete_active_collector_required');
  // The existing off-play metrics read gives final replies time to arrive.
  // Refresh only bounded input accounting before disposing the observers;
  // active-play histograms and control policy are unchanged.
  report.clients = withFinalInputObservations(report.clients, await Promise.all(pages.map(page => page.evaluate(() => window.__snakeProbe.report()))));
  for (const page of pages) await page.evaluate(() => window.__snakeProbe.stop());
  if (!report.clients.every(c => ['pending_settlement', 'settled'].includes(c.terminal))) throw new Error('all_twelve_finite_outcomes_required');
  let verified;
  for (let i = 0; i < 30; i++) {try {verified = operator(growth ? 'growth_verify' : 'snake_invariants'); break;} catch {await delay(500);}}
  if (!verified?.ok) throw new Error('exact_persisted_finances_required');
  const scores = rows => JSON.stringify(rows.map(p => [p.user_id, p.score, p.rank]).sort((a, b) => a[0] - b[0]));
  if (!report.clients.every(c => c.terminal_outcome && scores(c.terminal_outcome.players) === scores(verified.outcome.players))) throw new Error('saved_terminal_outcome_mismatch');
  if (guardedResource) {
    report.no_boost_policy = {rival_speed_bound: 90, actors: report.clients.map(c => ({sent_boost_commands: c.boost_commands, observed_boosting_snapshots: c.activity.prepaid_boost_observations}))};
    if (!report.no_boost_policy.actors.every(c => c.sent_boost_commands === 0 && c.observed_boosting_snapshots === 0)) throw new Error('declared_no_boost_workload_required');
  }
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
  const page = pages[0], wallet = await walletFacts(page, verified);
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
  report.practice.worker_exit_confirmed = true;
  page.off('request', requestListener); page.off('websocket', wsListener);
  await page.goto('/saldo'); const walletAfter = await walletFacts(page, verified);
  report.practice.wallet_unchanged = JSON.stringify(walletAfter) === JSON.stringify(wallet);
  report.practice.semantic_wallet_sha256 = {before: sha256(JSON.stringify(wallet)), after: sha256(JSON.stringify(walletAfter))};
  // Both synchronous readbacks are outside the timed active-Práctica interval.
  const practiceVerified = operator('snake_invariants');
  report.practice.persisted_financial_invariants_unchanged = JSON.stringify(persistedFacts(practiceVerified)) === JSON.stringify(persistedFacts(verified));
  report.practice.owned_complete_operation_count = practiceVerified.operation_ids.length;
  if (practiceTraffic.length || !report.practice.wallet_unchanged || !report.practice.persisted_financial_invariants_unchanged) throw new Error('practice_financial_isolation_required');
  }
  report.clients.forEach(c => {delete c.terminal_outcome;});
  report.ok = true;
} catch (error) {
  report.failures.push({phase: report.practice_started_at ? 'practice' : report.attached_at ? 'gameplay_or_readback' : 'setup', error: /^[a-z_]+$/.test(error.message) ? error.message : 'local_replay_failed', name: error.name});
  console.error(JSON.stringify(report.failures.at(-1)));
} finally {
  report.browser_failure_diagnostics = failures.freeze(report.ok ? 'gate' : 'catch');
  eventLoop.disable(); report.generator = {cpu_microseconds: process.cpuUsage(cpu), event_loop_p95_ms: eventLoop.percentile(95) / 1e6, event_loop_max_ms: eventLoop.max / 1e6, rss_bytes: process.memoryUsage().rss};
  if (decisionMeasurements) report.controller_decisions = decisionMeasurements.report();
  await browser?.close(); report.finished_at = new Date().toISOString();
  // Keep every observation; indentation must not consume the artifact budget.
  writeFileSync(output, JSON.stringify(report) + '\n', {mode: 0o600, flag: 'wx'});
  console.log(JSON.stringify({ok: report.ok, report: output})); if (!report.ok) process.exitCode = 1;
}
