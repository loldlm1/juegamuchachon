import test from 'node:test';
import assert from 'node:assert/strict';
import {createProducerCapture} from '../../deployment/benchmark/culebreo-producer-capture.mjs';
import {snakeObserverSource} from '../../deployment/benchmark/snake-source.mjs';
import {localSceneObserverSource} from '../../deployment/benchmark/culebreo-local-observer.mjs';
import {chromium} from '@playwright/test';
import {mkdtempSync, mkdirSync, chmodSync, writeFileSync, readFileSync, rmSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {exportBrowserCapture} from '../../deployment/benchmark/producer-capture-export.mjs';
import {execFileSync} from 'node:child_process';
import {installSnakeObserver} from '../../deployment/benchmark/snake-observer.mjs';
import {installLocalSceneObserver} from '../../deployment/benchmark/culebreo-local-observer.mjs';

const config = {role: 'main', binding: 'b'.repeat(64), source: 'a'.repeat(40)};
const decode = bytes => {const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(0, 4096)).trim());
  const rows = Array.from({length: header.stored}, (_, i) => [0, 8, 16].map(n => view.getBigUint64(4096 + i * 24 + n, true)));
  return {header, rows};};

test('fixed browser capture records one numeric row across entry, canonical and local callbacks', () => {
  let time = 10;
  const h = createProducerCapture(config, () => time);
  time = 11; h.entry(); h.decoded(100, false); h.canonical(true);
  time = 13; h.finalize(true);
  const {header, rows} = decode(h.seal());
  assert.equal(header.complete, true); assert.equal(header.stored, 1);
  assert.equal(header.capacity, 8192); assert.equal(header.backing_bytes, 196608);
  assert.equal(rows[0][0] >> 32n, 100n);
  assert.equal(rows[0][1], 1000n); assert.equal(rows[0][2], 3000n);
  assert.equal(JSON.stringify(header).includes('user'), false);
  assert.equal(h.entry(), false);
});

test('duplicate, old and terminal markers remain numeric with explicit flags', () => {
  const h = createProducerCapture(config, () => 1);
  for (const [elapsed, accepted, terminal] of [[100, true, false], [100, true, false], [90, false, false], [300000, true, true]]) {
    h.entry(); h.decoded(elapsed, terminal); h.canonical(accepted); h.finalize(accepted);
  }
  const {rows} = decode(h.seal());
  const flags = rows.map(r => Number((r[0] >> 6n) & 63n));
  assert.equal(flags[0], 1); assert.equal(flags[1] & 4, 4);
  assert.equal(flags[2] & 2, 2); assert.equal(flags[3] & 16, 16);
});

test('missing final callback, exceptions, hard cap and invalid config fail completeness', () => {
  assert.throws(() => createProducerCapture({...config, role: 'foreign'}), /producer/);
  const h = createProducerCapture(config, () => 1);
  h.entry(); h.decoded(1, false); h.canonical(true);
  let value = decode(h.seal()); assert.equal(value.header.complete, false); assert.equal(value.header.missing, 1);
  const full = createProducerCapture(config, () => 1);
  for (let i = 0; i < 8193; i++) {full.entry(); full.decoded(i, false); full.canonical(true); full.finalize(true);}
  value = decode(full.seal()); assert.equal(value.header.stored, 8192); assert.equal(value.header.overflow, 1);
  assert.equal(value.header.complete, false); assert.equal(4096 + value.header.stored * 24, 200704);
  const broken = createProducerCapture(config, () => {throw new Error('isolated');});
  assert.doesNotThrow(() => {broken.entry(); broken.decoded(1, false); broken.canonical(true); broken.finalize(true); broken.seal();});
});

test('unsafe clock quantization cannot wrap into an apparently complete unsigned row', () => {
  let at = 0; const h = createProducerCapture(config, () => at);
  at = 1e20; h.entry(); h.decoded(1, false); h.canonical(true); h.finalize(true);
  const {header} = decode(h.seal());
  assert.equal(header.complete, false); assert.ok(header.errors > 0); assert.equal(header.missing, 1);
});

test('default-off sources omit capture publication and validate explicit opt-in', () => {
  assert.match(snakeObserverSource(), /installSnakeObserver\("original-0.2.0",false,false,false,null\)/);
  assert.throws(() => snakeObserverSource({producerCapture: config}), /producer/);
  assert.throws(() => localSceneObserverSource({producerCapture: 'true'}), /producer/);
  assert.match(snakeObserverSource({selection: 'feedback-0.5.2', producerCapture: config}), /createProducerCapture/);
});

test('actual entry listener precedes canonical decode and finalizes after local acceptance with one parse', async () => {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage(); await page.goto('about:blank');
    await page.evaluate(() => {window.WebSocket = class extends EventTarget {send() {}};});
    await page.evaluate(snakeObserverSource({selection: 'feedback-0.5.2', producerCapture: config}));
    await page.evaluate(localSceneObserverSource({snapshotAgeWindow: true, producerCapture: true}));
    const result = await page.evaluate(() => {
      window.__snakeProbe.configure(1, ['1', '2'], 'm');
      const socket = new WebSocket('https://example.test/game/websocket');
      const s = {status: 'running', rules_version: 'snake-configured-feedback-rules-v1', elapsed_ms: 100,
        duration_ms: 300000, arena_radius: 400, natural_introduced: 40, boost_enabled: true,
        sequences: {1: 0, 2: 0}, players: [1, 2].map(user_id => ({user_id, x: 0, y: 0, angle: 0, score: 0,
          body: [{x: 0, y: 0}], boosting: false, protected_ms: 0, deaths: 0, last_loss: 0, last_drop: 0, last_collision_ms: 0})),
        food: [], impulso: {user_id: 1, available: false, reason: 'no_resource', credit_ms: 0, boosting: false},
        encounter: {user_id: 1, cause: null, retained_mass: 0}};
      const packet = JSON.stringify(['1', null, 'game:m', 'state', s]);
      const parse = JSON.parse; let stateParses = 0;
      JSON.parse = function(value, ...rest) {if (value === packet) stateParses++; return parse.call(this, value, ...rest);};
      socket.dispatchEvent(new MessageEvent('message', {data: packet}));
      JSON.parse = parse;
      const scenes = window.__localScenes.report();
      const bytes = Array.from(window.__producerCapture.seal());
      window.__producerCapture.decoded = () => {throw new Error('capture-only');};
      socket.dispatchEvent(new MessageEvent('message', {data: JSON.stringify(['1', null, 'game:m', 'state', {...s, elapsed_ms: 200}])}));
      const afterCaptureFailure = window.__snakeProbe.state().elapsed_ms;
      window.__snakeProbe.stop();
      return {bytes, scenes, stateParses, afterCaptureFailure};
    });
    const {header, rows} = decode(Uint8Array.from(result.bytes));
    assert.equal(header.complete, true); assert.equal(header.stored, 1);
    assert.equal(Number((rows[0][0] >> 6n) & 63n), 1);
    assert.ok(rows[0][2] >= rows[0][1]); assert.equal(result.scenes.scenes.snapshots, 1);
    // Existing canonical decoder and local heartbeat parser each parse once;
    // producer capture introduces no parse of its own.
    assert.equal(result.stateParses, 2);
    assert.equal(result.afterCaptureFailure, 200);
  } finally {await browser.close();}
});

test('default-off legacy reports and every browser clock read equal the exact frozen observer', async () => {
  const frozen = path => execFileSync('git', ['show', `4586e36a4ef6852eae0d994443669f18c11010bf:${path}`], {encoding: 'utf8'});
  const oldSnake = frozen('deployment/benchmark/snake-observer.mjs').split('export function installSnakeObserver')[1];
  const oldLocal = frozen('deployment/benchmark/culebreo-local-observer.mjs').split('export function installLocalSceneObserver')[1].split('export function localSceneObserverSource')[0].trim();
  const currentSnake = snakeObserverSource(), currentLocal = localSceneObserverSource({snapshotAgeWindow: true});
  const originalSnake = currentSnake.replace(installSnakeObserver.toString(), 'function installSnakeObserver' + oldSnake.trimEnd());
  const originalLocal = currentLocal.replace(installLocalSceneObserver.toString(), 'function installLocalSceneObserver' + oldLocal);
  assert.notEqual(originalSnake, currentSnake); assert.notEqual(originalLocal, currentLocal);
  const browser = await chromium.launch({headless: true});
  try {
    const run = async (snake, local) => {
      const page = await browser.newPage(); await page.goto('about:blank');
      await page.evaluate(() => {window.WebSocket = class extends EventTarget {send() {}}; window.clockCalls = 0;
        Object.defineProperty(performance, 'now', {value: () => ++window.clockCalls});});
      await page.evaluate(snake); await page.evaluate(local);
      const value = await page.evaluate(() => {
        window.__snakeProbe.configure(1, ['1', '2'], 'm');
        const socket = new WebSocket('https://example.test/game/websocket');
        const state = {status: 'running', rules_version: 'snake-configured-steering-rules-v1', elapsed_ms: 0,
          duration_ms: 300000, arena_radius: 400, natural_introduced: 40, boost_enabled: true, sequences: {1: 0, 2: 0},
          players: [1, 2].map(user_id => ({user_id, x: 0, y: 0, angle: 0, score: 0, body: [{x: 0, y: 0}],
            boosting: false, protected_ms: 0, deaths: 0, last_loss: 0, last_drop: 0, last_collision_ms: 0})), food: []};
        for (const elapsed_ms of [0, 100, 100, 50]) socket.dispatchEvent(new MessageEvent('message', {
          data: JSON.stringify(['1', null, 'game:m', 'state', {...state, elapsed_ms}])}));
        const result = {probe: window.__snakeProbe.report(), local: window.__localScenes.report(), calls: window.clockCalls,
          capture: typeof window.__producerCapture}; window.__snakeProbe.stop(); return result;
      });
      await page.close(); return value;
    };
    assert.deepEqual(await run(currentSnake, currentLocal), await run(originalSnake, originalLocal));
  } finally {await browser.close();}
});

test('private browser export publishes only exact owned namespace and bound initial header', () => {
  const root = mkdtempSync(join(tmpdir(), 'jm-producer-export-')); chmodSync(root, 0o700);
  try {
    const run = randomUUID(), directory = join(root, run); mkdirSync(directory, {mode: 0o700});
    const h = createProducerCapture(config, () => 1); h.entry(); h.decoded(100, false); h.canonical(true); h.finalize(true);
    const bytes = h.seal(), initial = decode(bytes).header;
    initial.complete = false; initial.unfinished = true; initial.stored = 0; initial.attempted = 0;
    const initialBytes = Buffer.alloc(4096, 32); initialBytes.write(JSON.stringify(initial));
    writeFileSync(join(directory, 'main.bin'), initialBytes, {mode: 0o600});
    const namespace = {root, directory, run, ...config};
    assert.deepEqual(exportBrowserCapture(namespace, bytes), {ok: true});
    assert.deepEqual(readFileSync(join(directory, 'main.bin')), Buffer.from(bytes));
    assert.equal(exportBrowserCapture(namespace, bytes).ok, false);
    assert.equal(exportBrowserCapture({...namespace, binding: 'c'.repeat(64)}, bytes).ok, false);
    assert.equal(exportBrowserCapture({...namespace, directory: directory + '/../' + run}, bytes).ok, false);
    chmodSync(directory, 0o755); assert.equal(exportBrowserCapture(namespace, bytes).ok, false);
    chmodSync(directory, 0o700); const alias = root + '-alias'; symlinkSync(root, alias);
    try {assert.equal(exportBrowserCapture({...namespace, root: alias, directory: join(alias, run)}, bytes).ok, false);} finally {rmSync(alias);}
    assert.equal(exportBrowserCapture(namespace, new Uint8Array(200705)).ok, false);
  } finally {rmSync(root, {recursive: true, force: true});}
});
