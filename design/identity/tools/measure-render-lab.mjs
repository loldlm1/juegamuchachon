// Finite local measurement convenience. No app, real profile or dependency install.
import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { previewSamples } from '../render-model.mjs';
import { installPreviewProbe } from './preview-probe.mjs';
import { artSources } from '../practice-art.js';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4193');
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)) throw new Error('Use an owned loopback static server.');
const target = process.argv[2] || 'chromium';
if (!['chromium', 'opera'].includes(target)) throw new Error('Select chromium or opera.');
const headed = process.env.RENDER_HEADED === '1';
const output = resolve(process.env.RENDER_RESULT_DIR || 'tmp/spec83-94-measurements');
await mkdir(output, { recursive: true });
const flags = ['--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--no-default-browser-check'];
const artifact = { target, startedAt: new Date().toISOString(), host: { cpu: os.cpus()[0].model, visibleMemoryBytes: os.totalmem(), os: `${os.platform()} ${os.release()}`, node: process.version, loadAverageAtStart: os.loadavg() },
  conditions: { headless: !headed, ...(headed ? { display: process.env.DISPLAY || null } : {}), viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, extraLaunchFlags: flags,
    profile: 'Playwright isolated temporary profile; never owner profile', artworkScope: 'Current v2 shared ribbon/material/mapping Canvas adapter and actual catalog-preview.js SVG controller', contention: process.env.RENDER_CONDITIONS || 'Not controlled; normal user processes left untouched. Record observer context alongside results.' }, status: 'started' };
const artifactPath = resolve(output, `${target}${headed ? '-headed' : ''}.json`);
artifact.measurementToolSha256 = createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex');
artifact.originalReviewBaseline = '7397594a8fcfbec40fad067218653678ead8c799';
artifact.historicalComparison = {revision:'7397594a8fcfbec40fad067218653678ead8c799',raw:'docs/work/spec64/render-lab/raw/',role:'Original art/adapter history only; unequal art detail, not a matched revised-art runtime baseline'};
artifact.sourceCommit = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
artifact.workingTree = execFileSync('git',['status','--short'],{encoding:'utf8'}).trim();
artifact.sourceSha256 = {};
artifact.sourceFileBytes = {};
const assetRoot = fileURLToPath(new URL('../', import.meta.url));
for (const source of ['render-lab.js', 'render-model.mjs', 'practice-art.js', 'culebreo-art-model.mjs', 'catalog-preview.js', 'catalog-preview-model.mjs', 'index.html', 'styles.css', 'render-lab.html', 'render-lab.css', 'tools/preview-probe.mjs', ...Object.values(artSources).map(source => relative(assetRoot, fileURLToPath(source)))]) {
  const bytes = await readFile(new URL(`../${source}`, import.meta.url));
  artifact.sourceSha256[source] = createHash('sha256').update(bytes).digest('hex');
  artifact.sourceFileBytes[source] = bytes.length;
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
  // First verify native scheduling; don't repeat a known unusable18-attempt batch.
  await page.goto(new URL('/render-lab.html', base).href);
  // Plain native scheduling smoke on this quiet lab; no Canvas run is active.
  artifact.graphics = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');
    return { userAgent: navigator.userAgent, hardwareConcurrency: navigator.hardwareConcurrency, visibility: document.visibilityState, hasFocus: document.hasFocus(), renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unavailable', vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : 'unavailable' };
  });
  await page.waitForTimeout(1500);
  artifact.schedulingSmoke = await page.evaluate(() => new Promise(resolve => {
    let frames=0, previous, raf; const intervals=[], start=performance.now();
    const end = status => { cancelAnimationFrame(raf); resolve({status,frames,intervals,elapsedMs:performance.now()-start,visible:document.visibilityState,hasFocus:document.hasFocus()}); };
    const deadline=setTimeout(()=>end('deadline'),8000);
    const tick = time => { if(previous !== undefined) intervals.push(time-previous); previous=time; if(++frames===120){clearTimeout(deadline);end('complete');}else raf=requestAnimationFrame(tick); }; raf=requestAnimationFrame(tick);
  }));
  if (artifact.schedulingSmoke.status !== 'complete') {
    artifact.status='scheduling-unavailable';
    throw new Error('Native120-callback/8s smoke failed; no full lab/preview batch attempted');
  }
  await page.locator('#run').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('#run').disabled);
  await page.locator('#run').click();
  await page.waitForFunction(() => !document.querySelector('#run').disabled && !document.querySelector('#download').disabled, null, { timeout: 180000, polling:25 });
  artifact.lab = await page.evaluate(() => window.renderLabReport);
  artifact.presentedStatus = await page.locator('#status').innerText();
  artifact.renderedRows = await page.locator('#results tr').count();
  artifact.finishedFocus = await page.evaluate(() => ({ visibility: document.visibilityState, hasFocus: document.hasFocus() }));
  artifact.pageErrors = errors;
  artifact.preview = {protocol:{warmupFrames:30,sampleFrames:90,repeats:3,order:['catalog','detail','detail','catalog','catalog','detail'],deadlineMs:8000}, attempts:[], collectorOverhead:'Timer polling25ms; two clock reads and wrapper bookkeeping per actual callback. Collector schedules zero rAF; callback CPU excludes post-callback array pushes, includes real controller scheduling. Not instrument-free paint cost.', metric:'Real catalog-preview tick callback CPU including two SVG transforms and scheduling; native callback cadence, not GPU frames', preparationIsolation:'SVG replacement→first visible update includes actual kit construction and initial transforms; probe overhead included; image decode recorded separately, resource timings include load/cache. Navigation→ready includes module/font/network work.'};
  const previewPage = await browser.newPage({viewport:artifact.conditions.viewport,deviceScaleFactor:1});
  previewPage.on('pageerror',error=>errors.push(error.message));
  await previewPage.addInitScript(installPreviewProbe);
  await previewPage.goto(new URL('/index.html',base).href);
  await previewPage.locator('#catalog-preview').scrollIntoViewIfNeeded();
  await previewPage.waitForFunction(()=>document.querySelector('#catalog-preview').dataset.mode==='running');
  artifact.preview.preparation = await previewPage.evaluate(()=>({decoded:window.previewProbe.decoded,construction:window.previewProbe.preparation,resources:performance.getEntriesByType('resource').map(r=>({url:r.name,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize,durationMs:r.duration})),canvasCount:document.querySelectorAll('canvas').length}));
  artifact.preview.localResourceManifest = {};
  for(const resource of artifact.preview.preparation.resources) {
    const url = new URL(resource.url); if(url.origin !== base.origin) continue;
    const path = url.pathname.slice(1); const bytes = await readFile(resolve(assetRoot,path));
    artifact.preview.localResourceManifest[path] = {bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  }
  for(let repeat=1;repeat<=3;repeat++) for(const context of repeat===2?['detail','catalog']:['catalog','detail']) {
    if(context==='detail') { if(await previewPage.locator('#view-game').isVisible()) await previewPage.locator('#view-game').click(); }
    else if(await previewPage.locator('#back-to-games').isVisible()) await previewPage.locator('#back-to-games').click();
    await previewPage.locator('#catalog-preview').scrollIntoViewIfNeeded();
    await previewPage.waitForFunction(()=>document.querySelector('#catalog-preview').dataset.mode==='running');
    const surface = await previewPage.locator('#catalog-preview svg').evaluate(svg=>{const r=svg.getBoundingClientRect();return {cssWidth:r.width,cssHeight:r.height,viewBox:svg.getAttribute('viewBox'),dpr:devicePixelRatio,canvasBacking:null,participants:svg.querySelectorAll('.arena-participant').length,natural:svg.querySelectorAll('.food-natural').length,collision:svg.querySelectorAll('.food-collision').length,figureCount:document.querySelectorAll('#catalog-preview').length,nodes:svg.querySelectorAll('*').length};});
    await previewPage.evaluate(()=>{Object.assign(window.previewProbe,{active:false,cpu:[],intervals:[]});});
    // A timer boundary lets the wrapper reset its previous native timestamp; no collector rAF.
    await previewPage.waitForTimeout(50);
    await previewPage.evaluate(()=>{window.previewProbe.active=true;});
    let reason=null;
    try {await previewPage.waitForFunction(()=>window.previewProbe.cpu.length>=120,null,{timeout:8000,polling:25});}catch(error){reason='8s native callback deadline';}
    const raw=await previewPage.evaluate(()=>{window.previewProbe.active=false;return {cpu:window.previewProbe.cpu,intervals:window.previewProbe.intervals,frames:window.previewProbe.cpu.length};});
    artifact.preview.attempts.push({context,repeat,surface,status:reason?'failed':'complete',reason,...previewSamples(raw)});
  }
  artifact.preview.finished = await previewPage.evaluate(()=>({mode:document.querySelector('#catalog-preview').dataset.mode,preparations:window.previewProbe.preparation.length,visibility:document.visibilityState,hasFocus:document.hasFocus()}));
  await previewPage.close();
  artifact.status = artifact.lab?.attempts?.length === 18 && artifact.lab.attempts.every(attempt => attempt.status === 'complete') && artifact.preview.attempts.every(a=>a.status==='complete') && !errors.length ? 'complete' : 'partial-or-failed';
} catch (error) {
  if(artifact.status !== 'scheduling-unavailable') artifact.status = 'failed'; artifact.error = String(error); process.exitCode = 1;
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
