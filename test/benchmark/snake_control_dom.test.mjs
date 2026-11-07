import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {chromium} from '@playwright/test';

// Reuse the existing native-controls component seam; no server or fake DOM.
const source = ['render', 'preferences', 'controls'].map(name =>
  stripTypeScriptTypes(readFileSync(new URL(`../../assets/js/snake/${name}.ts`, import.meta.url), 'utf8'))
    .replace(/^import .*\n/gm, '').replace(/\bexport /g, '')).join('\n');

async function scenario(browser, release, holdouts = false) {
  const page = await browser.newPage({viewport: {width: 800, height: 600}});
  try {
    await page.goto('about:blank');
    await page.evaluate(source + '\nwindow.__controls = controls;');
    return await page.evaluate(({release, holdouts}) => {
      document.body.innerHTML = '<main><canvas width="320" height="200"></canvas><button id="snake-boost" aria-pressed="false">Impulso</button><button data-snake-angle="0.75">Girar</button><p id="snake-controls-feedback" aria-live="polite"></p><details id="snake-game-menu"><summary>Menú</summary></details></main>';
      const root = document.querySelector('main'), canvas = root.querySelector('canvas');
      root.dataset.gameRelease = release;
      const boost = root.querySelector('#snake-boost'), feedback = root.querySelector('#snake-controls-feedback');
      const menu = root.querySelector('details'), head = {x: 0, y: 0, angle: 0}, commands = [];
      const control = window.__controls(root, canvas, () => head, (angle, boost) => commands.push({angle, boost}),
        {version: 1, left: 'KeyA', right: 'KeyD', boost: 'KeyW', mouseBoost: 2, joystick: 'right', boostPosition: 'upper'});
      const key = (type, code) => document.dispatchEvent(new KeyboardEvent(type, {code, key: code.slice(3).toLowerCase(), bubbles: true, cancelable: true}));
      root.querySelector('[data-snake-angle]').click();
      key('keydown', 'KeyW');
      const observer = new MutationObserver(() => {});
      observer.observe(boost, {attributes: true, attributeFilter: ['aria-pressed']});
      observer.observe(feedback, {childList: true, subtree: true, characterData: true});
      const snapshot = () => ({text: feedback.textContent, pressed: boost.getAttribute('aria-pressed'),
        plain: feedback.childNodes.length === 1 && feedback.firstChild.nodeType === Node.TEXT_NODE,
        live: feedback.getAttribute('aria-live')});
      const consume = () => {
        const records = observer.takeRecords();
        return {attributes: records.filter(row => row.type === 'attributes').length,
          childList: records.filter(row => row.type === 'childList').length,
          characterData: records.filter(row => row.type === 'characterData').length};
      };
      const before = snapshot(), textNode = feedback.firstChild;
      commands.length = 0;
      const started = performance.now();
      for (let i = 0; i < 1000; i++) control.step(.016);
      const milliseconds = performance.now() - started;
      const stable = {mutations: consume(), milliseconds, sameNode: feedback.firstChild === textNode,
        outputUnchanged: JSON.stringify(snapshot()) === JSON.stringify(before), commands: commands.slice()};
      const checks = [];
      if (holdouts) {
        // Independent changes must still publish immediately and every emit must queue a command.
        key('keyup', 'KeyW'); checks.push({boundary: 'release', output: snapshot(), mutations: consume()});
        key('keydown', 'KeyW'); checks.push({boundary: 'press', output: snapshot(), mutations: consume()});
        for (const shape of ['wrong-text', 'hidden-span', 'split-text', 'comment']) {
          const text = feedback.textContent;
          if (shape === 'wrong-text') feedback.textContent = 'externally altered';
          if (shape === 'hidden-span') {const span = document.createElement('span'); span.hidden = true; span.textContent = text; feedback.replaceChildren(span);}
          if (shape === 'split-text') feedback.replaceChildren(document.createTextNode(text.slice(0, 5)), document.createTextNode(text.slice(5)));
          if (shape === 'comment') feedback.append(document.createComment('external'));
          consume();
          control.step(.016); checks.push({boundary: shape, output: snapshot(), mutations: consume()});
        }
        const currentTextNode = feedback.firstChild;
        boost.setAttribute('aria-pressed', 'false'); consume();
        control.step(.016); checks.push({boundary: 'aria-only', output: snapshot(),
          sameNode: feedback.firstChild === currentTextNode, mutations: consume()});
        control.reset(); checks.push({boundary: 'reset', output: snapshot(), mutations: consume()});
        control.configure({...control.preferences(), boost: 'KeyB'});
        key('keydown', 'KeyW'); checks.push({boundary: 'old-binding', output: snapshot(), mutations: consume()});
        key('keydown', 'KeyB'); checks.push({boundary: 'new-binding', output: snapshot(), mutations: consume()});
        menu.open = true; menu.dispatchEvent(new Event('toggle')); consume();
        key('keydown', 'KeyB'); control.step(.016);
        checks.push({boundary: 'menu', output: snapshot(), mutations: consume()});
        menu.open = false; menu.dispatchEvent(new Event('toggle')); consume();
        key('keydown', 'KeyB'); consume();
        control.dispose(); checks.push({boundary: 'dispose', output: snapshot(), mutations: consume()});
        const disposedCount = commands.length;
        control.step(.016); key('keydown', 'KeyB'); control.dispose();
        checks.push({boundary: 'disposed', output: snapshot(), commandsAdded: commands.length - disposedCount, mutations: consume()});
      }
      observer.disconnect();
      const result = {stable, checks, commands};
      control.dispose();
      return result;
    }, {release, holdouts});
  } finally {await page.close();}
}

test('prepared 0.5.2 avoids stable DOM mutations across 1000 identical held-control steps while 0.5.1 stays exact', async t => {
  const browser = await chromium.launch({headless: true});
  try {
    const trials = [];
    for (let trial = 1; trial <= 3; trial++) {
      const baseline = await scenario(browser, '0.5.1'), candidate = await scenario(browser, '0.5.2');
      trials.push({baseline, candidate});
      t.diagnostic(JSON.stringify({trial, browser: browser.version(), viewport: '800x600', dpr: 1,
        baseline: {...baseline.stable, commands: baseline.stable.commands.length},
        candidate: {...candidate.stable, commands: candidate.stable.commands.length}}));
    }
    for (const {baseline, candidate} of trials) {
      assert.deepEqual(baseline.stable.mutations, {attributes: 1000, childList: 1000, characterData: 0});
      assert.equal(baseline.stable.sameNode, false, 'legacy text replacement remains unchanged');
      assert.equal(baseline.stable.outputUnchanged, true);
      assert.equal(candidate.stable.outputUnchanged, true);
      assert.equal(candidate.stable.commands.length, 1000);
      assert.deepEqual(candidate.stable.commands, Array.from({length: 1000}, () => ({angle: .75, boost: true})));
      assert.deepEqual(candidate.stable.commands, baseline.stable.commands);
      assert.deepEqual(candidate.stable.mutations, {attributes: 0, childList: 0, characterData: 0});
      assert.equal(candidate.stable.sameNode, true, 'stable feedback retains its actual text node');
    }
  } finally {await browser.close();}
});

test('prepared controls preserve changed boost, external-output repair, reset, configure, menu and disposal commands', async () => {
  const browser = await chromium.launch({headless: true});
  try {
    const baseline = await scenario(browser, '0.5.1', true), candidate = await scenario(browser, '0.5.2', true);
    assert.deepEqual(candidate.commands, baseline.commands, 'every public controls send remains queued in order');
    assert.deepEqual(candidate.checks.map(row => row.output), baseline.checks.map(row => row.output));
    for (const row of candidate.checks) {
      assert.equal(row.output.plain, true, row.boundary);
      assert.equal(row.output.live, 'polite', row.boundary);
      if (['release', 'reset', 'old-binding', 'menu', 'dispose', 'disposed'].includes(row.boundary)) assert.equal(row.output.pressed, 'false', row.boundary);
      else assert.equal(row.output.pressed, 'true', row.boundary);
      if (['wrong-text', 'hidden-span', 'split-text', 'comment'].includes(row.boundary))
        assert.deepEqual(row.mutations, {attributes: 0, childList: 1, characterData: 0}, row.boundary);
      else if (row.boundary === 'aria-only') {
        assert.equal(row.sameNode, true, row.boundary);
        assert.deepEqual(row.mutations, {attributes: 1, childList: 0, characterData: 0}, row.boundary);
      } else if (['release', 'press', 'reset', 'new-binding', 'dispose'].includes(row.boundary))
        assert.deepEqual(row.mutations, {attributes: 1, childList: 1, characterData: 0}, row.boundary);
      else assert.deepEqual(row.mutations, {attributes: 0, childList: 0, characterData: 0}, row.boundary);
    }
    assert.equal(candidate.checks.at(-1).commandsAdded, 0);
  } finally {await browser.close();}
});
