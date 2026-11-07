// Functional bridge: only states/accepted ordinals produced by the real-PG journey enter here.
// The local WebSocket replays association for the existing observer; it is not a network-latency run.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium} from '@playwright/test';
import {snakeObserverSource} from '../../deployment/benchmark/snake-source.mjs';

const fixture = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const source = ['render', 'protocol'].map(name => stripTypeScriptTypes(readFileSync(new URL(`../../assets/js/snake/${name}.ts`, import.meta.url), 'utf8'))
  .replace(/^import .*\n/gm, '').replace(/\bexport /g, '')).join('\n');
const browser = await chromium.launch({headless: true});
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
  await page.goto('about:blank');
  await page.evaluate(() => {window.WebSocket = class extends EventTarget {send() {}};});
  await page.evaluate(snakeObserverSource({selection: fixture.release.startsWith("0.5.") ? `feedback-${fixture.release}` : "original-0.2.0", visibleTimeline: true}));
  await page.evaluate(`${source}\nwindow.__draw = draw; window.__parseRunning = parseRunning;`);
  const baseline = await page.evaluate(fixture => {
    document.body.style.margin = '0';
    document.body.innerHTML = '<div id="authoritative-game"><canvas id="game-canvas" data-viewport="immersive" data-camera-span="520" style="width:1280px;height:1000px"></canvas></div>';
    document.querySelector('#authoritative-game').dataset.playerNames = JSON.stringify({1: 'Uno', 2: 'Dos'});
    const socket = new WebSocket('https://example.test/game/websocket');
    const receive = (event, payload, ref = null) => socket.dispatchEvent(new MessageEvent('message', {data: JSON.stringify(['1', ref, 'game:local', event, payload])}));
    const send = (seq, boost) => socket.send(JSON.stringify(['1', String(seq), 'game:local', 'input', {seq, angle: 0, boost}]));
    const ack = seq => receive('phx_reply', {status: 'ok', response: {seq}}, String(seq));
    const canvas = document.querySelector('canvas');
    const pixels = () => Array.from({length: 16}, (_, i) => {
      const angle = i * Math.PI / 8, radius = 13 * Number(canvas.dataset.cameraScale);
      const p = canvas.getContext('2d').getImageData(Math.round(canvas.width / 2 + Math.cos(angle) * radius), Math.round(canvas.height / 2 + Math.sin(angle) * radius), 1, 1).data;
      return p[0] >= 245 && p[1] >= 230 && p[2] >= 140 && p[2] <= 190 && p[3] >= 240;
    });
    window.__snakeProbe.configure(1, ['1', '2'], 'local');
    if (!window.__parseRunning(fixture.baseline, ['1', '2'], '1')) throw new Error('actual baseline violates current public reader');
    if (!window.__parseRunning(fixture.reboost, ['1', '2'], '1')) throw new Error('actual reboost violates current public reader');
    receive('state', fixture.baseline); send(3, false); ack(3);
    if (!window.__draw(canvas, fixture.baseline, '1', {1: 'Uno', 2: 'Dos'})) throw new Error('baseline Canvas did not draw');
    window.__case = {fixture, receive, send, ack, canvas, pixels};
    return {pixels: pixels(), readiness: window.__snakeProbe.intent(0).response_probe};
  }, fixture);
  assert.equal(baseline.readiness.ready, true, JSON.stringify(baseline.readiness));
  assert.equal(baseline.pixels.some(Boolean), false);
  await page.keyboard.down('Space');
  const result = await page.evaluate(before => {
    const c = window.__case;
    c.send(4, true); c.ack(4); c.receive('state', c.fixture.reboost);
    const drawn = window.__draw(c.canvas, c.fixture.reboost, '1', {1: 'Uno', 2: 'Dos'});
    const after = c.pixels(), report = window.__snakeProbe.report();
    const changed = after.filter((yellow, i) => yellow && !before[i]).length;
    window.__snakeProbe.stop();
    return {drawn, changed_halo_pixels: changed, strict_samples: report.input_to_visible_response.samples,
      strict_pending: report.input_to_visible_response.pending, paid_samples: report.input_to_paid_visible_response?.samples,
      paid_pending: report.input_to_paid_visible_response?.pending, paid_histogram: report.histograms.control_event_to_paid_visible_response, paid_readbacks: report.input_to_paid_visible_response?.readbacks, observer_readbacks: report.input_to_visible_response.readbacks,
      timeline: report.visible_response_timeline, baseline_score: c.fixture.baseline.players[0].score,
      boosted_score: c.fixture.reboost.players[0].score, boosted: c.fixture.reboost.players[0].boosting};
  }, baseline.pixels);
  assert.equal(result.drawn, true);
  assert.ok(result.changed_halo_pixels >= 3, JSON.stringify(result));
  assert.equal(result.boosted, true);
  assert.equal(result.boosted_score, result.baseline_score);
  assert.equal(result.paid_samples, 1);
  assert.equal(result.paid_pending, 0);
  assert.equal(result.paid_histogram.count, 1);
  assert.equal(result.strict_samples, 0);
  assert.equal(result.strict_pending, 1);
  process.stdout.write(JSON.stringify(result));
} finally {
  await browser.close();
}
