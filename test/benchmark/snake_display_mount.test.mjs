import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

// Use the repository's pinned Mix esbuild binary, not an installed/global bundler.
const root = fileURLToPath(new URL('../..', import.meta.url));
const bundle = execFileSync(`${root}/_build/esbuild-${process.platform}-${process.arch}`,
  ['assets/js/snake/index.ts', '--bundle', '--format=iife', '--global-name=SnakeMount', '--log-level=error'],
  {cwd: root, encoding: 'utf8'});

for (const count of [2, 12]) test(`0.5.2 native DOM/Canvas mount preserves stable output and repairs exact text/shape (N${count})`, async () => {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1000, height: 1000}});
    await page.goto('about:blank');
    await page.addScriptTag({content: bundle});
    const result = await page.evaluate(count => {
      document.head.innerHTML = '<meta name="csrf-token" content="synthetic-csrf">';
      document.body.innerHTML = '<main id="mount"><canvas id="game-canvas" width="880" height="880"></canvas><p id="game-status" aria-live="polite"></p><p id="game-time"></p><p id="game-state"></p><p id="snake-score"></p><p id="snake-impulso"></p><p id="snake-encounter"></p><p id="snake-performance"></p><ul id="game-roster"></ul><details id="snake-game-menu"></details><button data-snake-angle="0" disabled>Girar</button></main>';
      const root = document.querySelector('#mount'), ids = Array.from({length: count}, (_, i) => i + 1);
      const names = Object.fromEntries(ids.map(id => [id, id === 1 ? '<img src=x onerror=alert(1)>' : `Jugador ${id}`]));
      Object.assign(root.dataset, {matchId: 'synthetic-match', userId: '1', gameRelease: '0.5.2', playerNames: JSON.stringify(names)});
      const roster = root.querySelector('#game-roster'), button = root.querySelector('button');
      for (const id of ids) {const li = document.createElement('li'); li.textContent = names[id]; roster.append(li);}
      const frames = new Map();let frameId = 0, creates = 0;
      const create = document.createElement.bind(document);
      document.createElement = (...args) => {if (args[0] === 'li') creates++;return create(...args);};
      window.requestAnimationFrame = callback => {frames.set(++frameId, callback);return frameId;};
      window.cancelAnimationFrame = id => frames.delete(id);
      const handlers = {}, joins = {}, reply = {receive(status, callback) {joins[status] = callback;return this;}};
      class Socket {
        channel() {return {on(event, callback) {handlers[event] = callback;}, onError(callback) {handlers.error = callback;}, onClose() {}, join: () => reply, push: () => reply, leave() {}};}
        connect() {} disconnect() {}
      }
      SnakeMount.mountSnake(root, Socket);
      const state = {status: 'running', elapsed_ms: 100, duration_ms: 300000, arena_radius: Math.round(400 * Math.sqrt(count / 2) * 1000) / 1000,
        natural_introduced: 20 * count, sequences: Object.fromEntries(ids.map(id => [id, 0])), food: [], rules_version: 'snake-configured-feedback-rules-v1', boost_enabled: true,
        impulso: {user_id: 1, available: true, reason: 'earned_mass', credit_ms: 0, boosting: false}, encounter: {user_id: 1, cause: null, retained_mass: 0},
        players: ids.map(user_id => ({user_id, x: 0, y: 0, angle: 0, score: user_id === 1 ? 1 : 0, body: [{x: 0, y: 0}], boosting: false, protected_ms: 0, deaths: 0, last_loss: 0, last_drop: 0, last_collision_ms: 0}))};
      joins.ok(state);
      const hud = root.querySelector('#snake-performance').textContent;
      const selectors = ['#game-status', '#game-time', '#game-state', '#snake-score', '#snake-impulso'];
      const outputs = selectors.map(selector => root.querySelector(selector));
      const texts = outputs.map(node => node.textContent), textNodes = outputs.map(node => node.firstChild), rows = [...roster.childNodes];
      const observer = new MutationObserver(() => {});
      for (const node of [...outputs, roster, button]) observer.observe(node, {childList: true, subtree: true, characterData: true, attributes: true});
      const beforeCreates = creates;
      handlers.state(structuredClone(state));
      state.elapsed_ms = 101;state.sequences['1'] = 1;state.players[0].x = 3;state.players[0].body[0].x = 3;
      handlers.state(structuredClone(state));
      const unchanged = {mutations: observer.takeRecords().length, created: creates - beforeCreates,
        sameTexts: outputs.every((node, i) => node.textContent === texts[i] && node.firstChild === textNodes[i]),
        sameRows: [...roster.childNodes].every((node, i) => node === rows[i]), elapsed: root.dataset.elapsed, sequence: root.dataset.sequence};
      const callback = [...frames.values()][0];frames.clear();callback(performance.now() + 1000);
      const canvas = root.querySelector('canvas'), pixel = [...canvas.getContext('2d').getImageData(440, 440, 1, 1).data];
      state.elapsed_ms = 200;handlers.state(structuredClone(state));
      const time = root.querySelector('#game-time').textContent;
      const timeOnly = observer.takeRecords().every(record => record.target === root.querySelector('#game-time'));
      // Same aggregate text in hidden markup is not equivalent to the plain-text output.
      for (const node of outputs) {const hidden = create('span');hidden.hidden = true;hidden.textContent = node.textContent;node.replaceChildren(hidden);}
      roster.firstChild.setAttribute('aria-hidden', 'true');
      handlers.state(structuredClone(state));
      const repaired = outputs.every(node => node.childNodes.length === 1 && node.firstChild.nodeType === Node.TEXT_NODE) &&
        [...roster.children].every(node => node.tagName === 'LI' && node.attributes.length === 0 && node.childNodes.length === 1 && node.firstChild.nodeType === Node.TEXT_NODE);
      const liveRegion = root.querySelector('#game-status').getAttribute('aria-live');
      handlers.error();const disabled = button.disabled;joins.ok(structuredClone(state));
      const restored = !button.disabled && root.querySelector('#game-status').textContent === texts[0];
      const safeName = !root.querySelector('img') && roster.firstChild.textContent === `${names[1]}: 1 puntos (tú)`;
      observer.disconnect();root.gameCleanup();
      return {unchanged, hud, pixel, camera: canvas.dataset.cameraX, time, timeOnly, repaired, liveRegion, disabled, restored, safeName, frames: frames.size};
    }, count);
    assert.deepEqual(result.unchanged, {mutations: 0, created: 0, sameTexts: true, sameRows: true, elapsed: '101', sequence: '1'});
    assert.equal(result.hud, '— dibujos/s · RTT — ms');
    assert.equal(result.camera, '3');assert.equal(result.pixel[3], 255);
    assert.equal(result.time, 'Tiempo restante: 299,8 s');assert.equal(result.timeOnly, true);
    assert.equal(result.repaired, true);assert.equal(result.liveRegion, 'polite');assert.equal(result.safeName, true);
    assert.equal(result.disabled, true);assert.equal(result.restored, true);assert.equal(result.frames, 0);
  } finally {await browser.close();}
});
