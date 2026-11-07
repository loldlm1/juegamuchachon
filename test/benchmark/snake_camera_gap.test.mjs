import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium} from '@playwright/test';

const renderer = stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/render.ts', import.meta.url), 'utf8'))
  .replace(/^import .*\n/gm, '').replace(/\bexport /g, '');

async function cameraSamples(gaps, release = '0.5.1', speed = 90) {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
    await page.goto('about:blank');
    await page.evaluate(`${renderer}\nwindow.__renderer = {draw, interpolate, worldPoint};`);
    return await page.evaluate(({gaps, release, speed}) => {
      document.body.style.margin = '0';
      document.body.innerHTML = '<canvas data-viewport="immersive" data-camera-span="520" style="width:1280px;height:1000px"></canvas>';
      const canvas = document.querySelector('canvas');
      const own = {user_id: 1, x: 100, y: -40, angle: 0, score: 10, boosting: speed === 150, protected_ms: 0, deaths: 0,
        body: Array.from({length: 12}, (_, i) => ({x: 100 - 4 * i, y: -40}))};
      const current = {status: 'running', rules_version: 'snake-configured-steering-rules-v1', arena_radius: 400,
        elapsed_ms: 10000, duration_ms: 300000, players: [own], food: []};
      return gaps.flatMap(gap => [0, .1, 1].map(progress => {
        // Controlled unchanged-life snapshots at the saved ordinary speed, not a replay of a measured episode.
        const distance = speed * gap / 1000;
        const previous = {...current, elapsed_ms: current.elapsed_ms - gap, players: [{...own, x: own.x - distance,
          body: own.body.map(point => ({...point, x: point.x - distance}))}]};
        const rendered = window.__renderer.interpolate(previous, current, progress, release);
        const drawn = window.__renderer.draw(canvas, rendered, '1', {1: 'Uno'});
        const rect = canvas.getBoundingClientRect();
        const center = window.__renderer.worldPoint(canvas, rect.left + rect.width / 2, rect.top + rect.height / 2);
        const pixel = Array.from(canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data);
        return {gap_ms: gap, progress, drawn, center, camera_offset: Math.hypot(own.x - center.x, own.y - center.y),
          drawn_head: {x: rendered.players[0].x, y: rendered.players[0].y}, pixel, score: rendered.players[0].score,
          elapsed_ms: rendered.elapsed_ms, deaths: rendered.players[0].deaths};
      }));
    }, {gaps, release, speed});
  } finally {
    await browser.close();
  }
}

function validDraw(samples) {
  for (const sample of samples) {
    assert.equal(sample.drawn, true);
    assert.equal(sample.pixel[3], 255);
    assert.deepEqual(sample.center, sample.drawn_head);
    assert.equal(sample.score, 10);
    assert.equal(sample.elapsed_ms, 10000);
    assert.equal(sample.deaths, 0);
  }
}

test('ordinary 100ms snapshots draw a coherent own camera within one ordinary step', async () => {
  const samples = await cameraSamples([100]);
  validDraw(samples);
  assert.ok(samples.every(sample => sample.camera_offset <= 9.000001), JSON.stringify(samples));
  assert.ok(Math.abs(samples[0].camera_offset - 9) < 1e-8);
  assert.ok(Math.abs(samples[1].camera_offset - 8.1) < 1e-8);
  assert.equal(samples.at(-1).camera_offset, 0);
});

test('first Canvas draws after realistic same-life snapshot gaps keep the camera within 35 world units', async () => {
  const samples = await cameraSamples([450, 500]);
  validDraw(samples);
  assert.ok(samples.every(sample => sample.camera_offset <= 35), JSON.stringify(samples));
  assert.ok(samples.every(sample => sample.camera_offset === 0), "stale pairs draw actual latest geometry");
});

test('saved 0.5.0 keeps its previous same-life gap presentation', async () => {
  const samples = await cameraSamples([500], '0.5.0');
  validDraw(samples);
  assert.equal(samples[0].camera_offset, 45);
  assert.equal(samples[1].camera_offset, 40.5);
});

test('a two-window boosted pair still interpolates ordinary geometry within the regional camera limit', async () => {
  const samples = await cameraSamples([200], '0.5.1', 150);
  validDraw(samples);
  assert.equal(samples[0].camera_offset, 30);
  assert.equal(samples[1].camera_offset, 27);
  assert.equal(samples[2].camera_offset, 0);
});

for (const release of ['0.5.1','0.5.2']) test(`${release} compatible patch inherits the >200ms camera correction and exact 200ms interpolation`, async () => {
 const stale = await cameraSamples([201,450,500],release);validDraw(stale);assert.ok(stale.every(sample=>sample.camera_offset===0));
 const ordinary = await cameraSamples([200],release,150);validDraw(ordinary);assert.equal(ordinary[0].camera_offset,30);assert.equal(ordinary[1].camera_offset,27);
});
