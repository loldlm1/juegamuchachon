import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {installLocalSceneObserver, localSceneObserverSource} from '../../deployment/benchmark/culebreo-local-observer.mjs';

test('local observer measures real Canvas completion and heartbeat RTT separately, with bounded numeric receipts', async () => {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage();
    await page.goto('about:blank');
    await page.evaluate(() => {window.WebSocket = class extends EventTarget {send() {}};});
    await page.evaluate(localSceneObserverSource());
    const receipt = await page.evaluate(async () => {
      document.body.innerHTML = '<div id="authoritative-game" data-user-id="1"><canvas id="game-canvas" width="100" height="100" data-camera-x="0" data-camera-y="0" data-camera-css-scale="1"></canvas></div>';
      window.__snakeProbe = {state: () => ({status: 'running', elapsed_ms: 10, food: [],
        players: [{user_id: 1, x: 0, y: 0, score: 0, body: [{x: 0, y: 0}]}]})};
      const socket = new WebSocket('https://example.test/game/websocket');
      socket.dispatchEvent(new MessageEvent('message', {data: 'not-json'}));
      socket.send(JSON.stringify([null, 'secret-ref', 'phoenix', 'heartbeat', {}]));
      socket.dispatchEvent(new MessageEvent('message', {data: JSON.stringify([null, 'wrong', 'phoenix', 'phx_reply', {status: 'ok', response: {}}])}));
      socket.dispatchEvent(new MessageEvent('message', {data: JSON.stringify([null, 'secret-ref', 'phoenix', 'phx_reply', {status: 'ok', response: {}}])}));
      const ctx = document.querySelector('canvas').getContext('2d');
      for (let i = 0; i < 3; i++) {ctx.clearRect(0, 0, 100, 100); ctx.save(); ctx.fillRect(0, 0, 10, 10); ctx.restore(); await new Promise(r => setTimeout(r, 2));}
      return window.__localScenes.report();
    });
    assert.equal(receipt.draws, 3);
    assert.equal(receipt.histograms.heartbeat_rtt.count, 1);
    assert.equal(receipt.histograms.draw_cpu.count, 3);
    assert.equal(receipt.histograms.draw_interval.count, 2);
    assert.equal(receipt.scenes.snapshots, 1);
    assert.equal(JSON.stringify(receipt).includes('secret-ref'), false);
  } finally {await browser.close();}
});

test('practice observer accepts only its worker run and measures actual draw work without competitive traffic', () => {
  const names = ['window', 'location', 'document', 'WebSocket', 'Worker', 'CanvasRenderingContext2D'];
  const saved = names.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  class Socket extends EventTarget {send() {}}
  class Worker extends EventTarget {postMessage() {}}
  class Canvas {clearRect() {} restore() {}}
  try {
    globalThis.window = globalThis; globalThis.location = {href: 'http://127.0.0.1:4498/'};
    globalThis.document = {visibilityState: 'visible'};
    globalThis.WebSocket = Socket; globalThis.Worker = Worker; globalThis.CanvasRenderingContext2D = Canvas;
    installLocalSceneObserver();
    const worker = new globalThis.Worker('blob:owned');
    worker.postMessage({type: 'start', run_id: 'owned-run', profile: {duration_ms: 300000, rules_version: 'snake-configured-steering-rules-v1'}});
    const state = {status: 'running', rules_version: 'snake-configured-steering-rules-v1', elapsed_ms: 100, duration_ms: 300000, arena_radius: 400, natural_introduced: 40, boost_enabled: true, sequences: {1: 0, 2: 0}, food: [],
      players: [1, 2].map(user_id => ({user_id, x: 0, y: 0, angle: 0, score: 0, body: [{x: 0, y: 0}], boosting: false, protected_ms: 0, deaths: 0, last_loss: 0, last_drop: 0, last_collision_ms: 0}))};
    const message = run_id => new MessageEvent('message', {data: {v: 1, type: 'view_state', run_id, state}});
    worker.dispatchEvent(message('foreign-run')); assert.equal(globalThis.__localScenes.state(), null);
    worker.dispatchEvent(message('owned-run')); assert.equal(globalThis.__localScenes.state().elapsed_ms, 100);
    worker.postMessage({type: 'input', run_id: 'foreign-run'}); worker.postMessage({type: 'input', run_id: 'owned-run'});
    const ctx = new Canvas(); ctx.canvas = {id: 'practice-canvas', width: 10, height: 10, dataset: {cameraX: '0', cameraY: '0', cameraCssScale: '1'}, getBoundingClientRect: () => ({width: 10, height: 10})};
    ctx.clearRect(); ctx.restore(); ctx.clearRect(); ctx.restore();
    const report = globalThis.__localScenes.report();
    assert.equal(report.draws, 2); assert.equal(report.practice_inputs, 1);
    assert.equal(report.histograms.heartbeat_rtt.count, 0); assert.equal(report.scenes.snapshots, 1);
    new globalThis.WebSocket('http://127.0.0.1:4498/live/websocket');
    const socket = new globalThis.WebSocket('http://127.0.0.1:4498/game/websocket');
    socket.send('malformed'); socket.send(JSON.stringify([null, 'x', 'phoenix', 'heartbeat', {}]));
    socket.dispatchEvent(new MessageEvent('message', {data: 'malformed'}));
    socket.dispatchEvent(new MessageEvent('message', {data: JSON.stringify([null, 'x', 'phoenix', 'phx_reply', {status: 'ok'}])}));
    assert.equal(globalThis.__localScenes.report().histograms.heartbeat_rtt.count, 1);
    document.visibilityState = 'hidden'; ctx.clearRect(); ctx.restore();
    assert.equal(globalThis.__localScenes.report().draws, 2);
  } finally {
    delete globalThis.__localScenes;
    for (const [name, descriptor] of saved) {if (descriptor) Object.defineProperty(globalThis, name, descriptor); else delete globalThis[name];}
  }
});

test('private snapshot-age source option is boolean and default-off', () => {
  assert.throws(() => localSceneObserverSource({snapshotAgeWindow: '1'}), /boolean_snapshot_age_window_required/);
  assert.throws(() => localSceneObserverSource({snapshotAgeWindow: null}), /boolean_snapshot_age_window_required/);
  assert.match(localSceneObserverSource(), /installLocalSceneObserver\(false\)/);
});
