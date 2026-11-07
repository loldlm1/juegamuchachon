import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {snakeObserverSource} from '../../deployment/benchmark/snake-source.mjs';
import {localSceneObserverSource} from '../../deployment/benchmark/culebreo-local-observer.mjs';
import {headlessBrowserLaunch, localReplayPolicy} from '../../deployment/benchmark/culebreo-replay-policy.mjs';

test('injected observer binds public death windows to actual transport angle and matching ACK without raw frame retention', async () => {
  const target = localReplayPolicy({selection: 'original-0.2.0', database: 'juegamuchachon_e2e_spec97_i98_trace107', port: '4498'});
  const browser = await chromium.launch(headlessBrowserLaunch(target, process.env).launch);
  try {
    const page = await browser.newPage();await page.goto('about:blank');
    await page.evaluate(() => {window.WebSocket = class extends EventTarget {send() {}};});
    await page.evaluate(snakeObserverSource({deathTransitions: true}) + '\n' + localSceneObserverSource());
    const result = await page.evaluate(() => {
      window.__snakeProbe.configure(1, ['1', '2'], 'm');
      document.body.innerHTML = '<div id="authoritative-game" data-user-id="1"><canvas id="game-canvas" data-camera-x="0" data-camera-y="0" data-camera-css-scale="1"></canvas></div>';
      const ws = new WebSocket('http://example.test/game/websocket');
      const s = {status: 'running', rules_version: 'snake-configured-steering-rules-v1', elapsed_ms: 0, duration_ms: 300000,
        arena_radius: 400, natural_introduced: 40, boost_enabled: true, sequences: {1: 0, 2: 0},
        players: [1, 2].map(i => ({user_id: i, x: i * 100, y: 0, angle: 0, score: 20, body: [{x: i * 100, y: 0}],
          boosting: false, protected_ms: 0, deaths: 0, last_loss: 0, last_drop: 0, last_collision_ms: 0})), food: []};
      const receive = frame => ws.dispatchEvent(new MessageEvent('message', {data: JSON.stringify(frame)}));
      window.__snakeProbe.requested({angle: 1, boost: false, diagnostic: {mode: 'safe_turn', turn_sign: 1}});
      for (let i = 0; i < 9; i++) {s.elapsed_ms = i * 100;receive(['1', null, 'game:m', 'state', s]);}
      ws.send(JSON.stringify(['1', '2', 'game:m', 'input', {seq: 1, angle: .9, boost: false}]));
      receive(['1', '2', 'game:m', 'phx_reply', {status: 'ok', response: {seq: 1}}]);
      s.elapsed_ms = 900;s.players[0].deaths = 1;receive(['1', null, 'game:m', 'state', s]);
      s.elapsed_ms = 1000;receive(['1', null, 'game:m', 'state', s]);
      const beforeBoost = window.__snakeProbe.report().boost_commands;
      ws.send(JSON.stringify(['1', '3', 'game:m', 'input', {seq: 2, angle: .9, boost: true}]));
      receive(['1', '3', 'game:m', 'phx_reply', {status: 'ok', response: {seq: 2}}]);
      const canvas = document.querySelector('canvas'), drawing = canvas.getContext('2d');drawing.clearRect(0, 0, 10, 10);drawing.save();drawing.restore();
      const result = window.__snakeProbe.report();result.before_boost_commands = beforeBoost;result.scenes = window.__localScenes.report().scenes;
      result.control = window.__snakeProbe.control();new WebSocket('http://example.test/game/websocket');
      result.reconnected_control = window.__snakeProbe.control();window.__snakeProbe.stop();return result;
    });
    assert.equal(result.invalid, 0);assert.equal(result.death_transitions.events.length, 1);
    assert.equal(result.before_boost_commands, 0);assert.equal(result.boost_commands, 1);
    assert.equal(result.control.epoch, 1);assert.equal(result.control.latest_sent.seq, 2);assert.equal(result.control.latest_sent.angle, .9);
    assert.equal(result.control.acknowledged_seq, 2);assert.ok(result.control.snapshot_arrival_age_ms >= 0);
    assert.equal(result.reconnected_control.epoch, 2);assert.equal(result.reconnected_control.latest_sent, null);
    assert.equal(result.reconnected_control.acknowledged_seq, null);
    assert.equal(result.scenes.samples[0].controller.mode, 'safe_turn');
    const event = result.death_transitions.events[0];assert.equal(event.before.length, 8);assert.equal(event.after.length, 2);
    assert.equal(event.after[0].requested.angle, 1);assert.equal(event.after[0].sent.angle, .9);
    assert.equal(event.after[0].sent.seq, 1);assert.equal(event.after[0].acknowledged_seq, 1);
    assert.equal(JSON.stringify(result.death_transitions).includes('game:m'), false);
  } finally {await browser.close();}
});

test('bounded loss tracing requires a real explicit boolean opt-in and is disabled by default', async () => {
  assert.throws(() => snakeObserverSource({deathTransitions: 'true'}), /boolean_death_trace/);
  const target = localReplayPolicy({selection: 'original-0.2.0', database: 'juegamuchachon_e2e_spec97_i98_trace107', port: '4498'});
  const browser = await chromium.launch(headlessBrowserLaunch(target, process.env).launch);
  try {
    const page = await browser.newPage();await page.goto('about:blank');await page.evaluate(snakeObserverSource());
    assert.equal(await page.evaluate(() => window.__snakeProbe.report().death_transitions), undefined);
  } finally {await browser.close();}
});
