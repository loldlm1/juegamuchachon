// Finite local measurement convenience. No app, real profile or dependency install.
import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { artSources } from '../practice-art.js';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4193');
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)) throw new Error('Use an owned loopback static server.');
const target = process.argv[2] || 'chromium';
if (!['chromium', 'opera'].includes(target)) throw new Error('Select chromium or opera.');
const headed = process.env.RENDER_HEADED === '1';
const output = resolve(process.env.RENDER_RESULT_DIR || 'tmp/spec64-73-measurements');
await mkdir(output, { recursive: true });
const flags = ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--no-default-browser-check'];
const artifact = { target, startedAt: new Date().toISOString(), host: { cpu: os.cpus()[0].model, visibleMemoryBytes: os.totalmem(), os: `${os.platform()} ${os.release()}`, node: process.version, loadAverageAtStart: os.loadavg() },
  conditions: { headless: !headed, ...(headed ? { display: process.env.DISPLAY || null } : {}), viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, extraLaunchFlags: flags,
    profile: 'Playwright isolated temporary profile; never owner profile', artworkScope: 'Legacy lab body/frame with current v2 head assets; not matched revised-kit measurements until ticket94 adapter', contention: process.env.RENDER_CONDITIONS || 'Not controlled; normal user processes left untouched. Record observer context alongside results.' }, status: 'started' };
const artifactPath = resolve(output, `${target}${headed ? '-headed' : ''}.json`);
artifact.measurementToolSha256 = createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex');
artifact.sourceSha256 = {};
const assetRoot = fileURLToPath(new URL('../', import.meta.url));
for (const source of ['render-lab.js', 'render-model.mjs', 'practice-art.js', 'culebreo-art-model.mjs', ...Object.values(artSources).map(source => relative(assetRoot, fileURLToPath(source)))]) {
  artifact.sourceSha256[source] = createHash('sha256').update(await readFile(new URL(`../${source}`, import.meta.url))).digest('hex');
}
await writeFile(artifactPath, JSON.stringify(artifact, null, 2));
let browser, page;
try {
  browser = await chromium.launch({ headless: !headed, ...(target === 'opera' ? { executablePath: '/usr/bin/opera' } : {}), args: flags });
  artifact.engineVersion = browser.version();
  if (target === 'opera') artifact.productVersion = execFileSync('/usr/bin/opera', ['--version'], { encoding: 'utf8' }).trim();
  page = await browser.newPage({ viewport: artifact.conditions.viewport, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(new URL('/render-lab.html', base).href);
  await page.locator('#run').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('#run').disabled);
  artifact.graphics = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');
    return { userAgent: navigator.userAgent, hardwareConcurrency: navigator.hardwareConcurrency, visibility: document.visibilityState, hasFocus: document.hasFocus(), renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unavailable', vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : 'unavailable' };
  });
  await page.locator('#run').click();
  await page.waitForFunction(() => !document.querySelector('#run').disabled && !document.querySelector('#download').disabled, null, { timeout: 180000 });
  artifact.lab = await page.evaluate(() => window.renderLabReport);
  artifact.presentedStatus = await page.locator('#status').innerText();
  artifact.renderedRows = await page.locator('#results tr').count();
  artifact.finishedFocus = await page.evaluate(() => ({ visibility: document.visibilityState, hasFocus: document.hasFocus() }));
  artifact.pageErrors = errors;
  artifact.status = artifact.lab?.attempts?.length === 18 && artifact.lab.attempts.every(attempt => attempt.status === 'complete') && !errors.length ? 'complete' : 'partial-or-failed';
} catch (error) {
  artifact.status = 'failed'; artifact.error = String(error); process.exitCode = 1;
  if (page && !page.isClosed()) {
    try { artifact.lab = await page.evaluate(() => window.renderLabReport || null); } catch { /* Browser unavailable; initial failure record remains. */ }
  }
}
finally {
  artifact.finishedAt = new Date().toISOString();
  artifact.host.loadAverageAtEnd = os.loadavg();
  await writeFile(artifactPath, JSON.stringify(artifact, null, 2));
  await browser?.close();
}
console.log(JSON.stringify({ target, status: artifact.status, engine: artifact.engineVersion, attempts: artifact.lab?.attempts?.length, artifactPath }));
