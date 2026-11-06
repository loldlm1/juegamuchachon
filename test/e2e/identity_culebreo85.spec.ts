import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('Identity review needs explicit BASE_URL');
test.skip(!enabled, 'Standalone identity review');
const evidence = resolve(process.env.IDENTITY_CULEBREO_EVIDENCE_DIR || 'tmp/spec83-85-raw/browser');
if (enabled) mkdirSync(evidence, { recursive: true });
async function start(page: Page) { await page.goto('/practice.html?account=signed-in'); await page.locator('#start').click(); }

test('body and head share a logical center and rotate together for every participant', async ({ page }) => {
  await start(page);
  await page.getByText('Revisar práctica', { exact: true }).click();
  await page.locator('#density').selectOption('crowded');
  const joins = await page.locator('.arena-participant').evaluateAll(groups => groups.map(group => {
    const path = group.querySelector('path') as SVGPathElement;
    const image = group.querySelector('image') as SVGImageElement;
    const start = path.getPointAtLength(0), next = path.getPointAtLength(.01);
    const center = { x: Number(image.getAttribute('x')) + Number(image.getAttribute('data-center-x') || 42), y: Number(image.getAttribute('y')) + Number(image.getAttribute('data-center-y') || 32) };
    const point = new DOMPoint(start.x,start.y).matrixTransform(path.getCTM()!);
    const mapped = new DOMPoint(center.x,center.y).matrixTransform(image.getCTM()!);
    const forward = new DOMPoint(center.x+1,center.y).matrixTransform(image.getCTM()!);
    const tail = new DOMPoint(next.x,next.y).matrixTransform(path.getCTM()!);
    const expected = Math.atan2(point.y-tail.y,point.x-tail.x), actual = Math.atan2(forward.y-mapped.y,forward.x-mapped.x);
    return { distance: Math.hypot(point.x - mapped.x, point.y - mapped.y), alignment:Math.abs(Math.atan2(Math.sin(actual-expected),Math.cos(actual-expected))), logical: group.getAttribute('data-head-center'), heading: image.getAttribute('transform') };
  }));
  expect(joins).toHaveLength(12);
  for (const join of joins) { expect(join.distance).toBeLessThan(.001); expect(join.alignment).toBeLessThan(.03); expect(join.logical).toBeTruthy(); expect(join.heading).toMatch(/^rotate/); }
});
test('held impulse cannot display acceleration without paid mass, with disabled rules or during protection', async ({ page }) => {
  await page.coverage.startJSCoverage();
  await start(page);
  await page.getByText('Revisar práctica', { exact: true }).click();
  await expect(page.locator('#boost-availability')).toHaveCount(1);
  for (const availability of ['empty', 'disabled']) {
    await page.locator('#boost-availability').selectOption(availability);
    await page.locator('#boost').click();
    await expect(page.locator('#owner-trail')).toBeHidden();
    await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#effect-label')).toContainText('Sin impulso');
    await expect(page.locator('#control-feedback')).toContainText(availability === 'empty' ? 'Sin masa pagada' : 'no permite impulso');
    await page.locator('#boost').click();
  }
  await page.locator('#boost-availability').selectOption('paid');
  await page.locator('#boost').click(); await expect(page.locator('#owner-trail')).toBeVisible();
  await page.locator('#effect').selectOption('protected');
  await page.locator('#boost').click(); await expect(page.locator('#owner-trail')).toBeHidden();
  await expect(page.locator('#owner-protection')).toBeVisible();
  await expect(page.locator('#control-feedback')).toContainText('no hay impulso');
  await page.locator('#menu-open').click(); await page.locator('#reset').click(); await page.locator('#start').click();
  await expect(page.locator('#score')).toHaveText('0'); await page.locator('#boost').click();
  await expect(page.locator('#owner-trail')).toBeHidden(); await expect(page.locator('#control-feedback')).toContainText('Sin masa pagada');
  const entries = (await page.coverage.stopJSCoverage()).filter(entry => ['/practice.js', '/practice-art.js', '/culebreo-art-model.mjs'].some(path => entry.url.endsWith(path)));
  const functions = entries.flatMap(entry => entry.functions), ranges = functions.flatMap(fn => fn.ranges);
  writeFileSync(`${evidence}/availability-v8.json`, JSON.stringify({ metric:'V8 executed function/block ranges, not line/branch coverage', covered:ranges.filter(range => range.count > 0).length, total:ranges.length, entries }, null, 2));
});
test('straight-neck kit proof covers both expressions, patterns, backgrounds, scales and incoming tangents', async ({ page }) => {
  await page.goto('/culebreo-kit.html');
  await expect(page.getByRole('heading', { name: 'Un solo personaje, de cabeza a cola', exact: true })).toBeVisible();
  const proof = page.locator('[data-join-proof]'); await expect(proof).toHaveCount(32);
  for (const expression of ['focused', 'relaxed']) for (const own of ['true', 'false']) for (const size of ['96', '48']) for (const ground of ['navy', 'light']) {
    await expect(page.locator(`[data-expression="${expression}"][data-own="${own}"][data-size="${size}"][data-ground="${ground}"]`)).toHaveCount(2);
  }
  const scaleProof = [];
  for (const [width,height] of [[1280,800],[390,844],[844,390],[320,812],[375,812]]) {
    await page.setViewportSize({ width,height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const sizes = await proof.evaluateAll(figures => figures.map(figure => {
      const matrix = (figure.querySelector('image') as SVGImageElement).getScreenCTM()!;
      return { expected:Number((figure as HTMLElement).dataset.size), observed:Math.hypot(matrix.a,matrix.b)*96 };
    }));
    for (const size of sizes) expect(size.observed, `${width}: actual transformed head frame`).toBeCloseTo(size.expected,4);
    scaleProof.push({ width,height,sizes });
  }
  writeFileSync(`${evidence}/actual-frame-sizes.json`,JSON.stringify(scaleProof,null,2));
  await page.setViewportSize({ width:1280,height:800 });
  const loaded = await page.locator('image').evaluateAll(async images => Promise.all(images.map(image => new Promise<boolean>(resolve => { const probe = new Image(); probe.onload = () => resolve(true); probe.onerror = () => resolve(false); probe.src = image.getAttribute('href')!; }))));
  expect(loaded.every(Boolean)).toBe(true);
  await page.screenshot({ path: `${evidence}/joined-kit.png`, fullPage: true });
  await page.locator('#future-sheet').scrollIntoViewIfNeeded();
  await expect(page.locator('#future-sheet')).toContainText('No están disponibles');
  await expect(page.locator('#future-sheet img')).toHaveJSProperty('complete', true);
  await page.locator('#future-sheet').screenshot({ path: `${evidence}/future-items.png` });
});
test('native tube keeps the raster neck cyan light above and violet shade below', async ({ page }) => {
  await page.goto('/culebreo-kit.html');
  for (const [ground,angle] of [['navy',0],['light',45]] as const) {
  const colors = await page.locator(`[data-expression="focused"][data-own="true"][data-size="96"][data-ground="${ground}"]`).first().locator('svg').evaluate(async (svg, degrees) => {
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.querySelectorAll('image').forEach(image => image.remove());
    const image = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type:'image/svg+xml' }));
    try {
      image.src=url; await image.decode();
      const canvas=document.createElement('canvas'); canvas.width=240; canvas.height=180;
      const context=canvas.getContext('2d')!; context.drawImage(image,0,0,240,180);
      const a=degrees*Math.PI/180, point=(y:number) => ({ x:Math.round(120-40*Math.cos(a)-y*Math.sin(a)), y:Math.round(90-40*Math.sin(a)+y*Math.cos(a)) });
      const upper=point(-7), lower=point(7);
      return { upper:[...context.getImageData(upper.x,upper.y,1,1).data], lower:[...context.getImageData(lower.x,lower.y,1,1).data] };
    } finally { URL.revokeObjectURL(url); }
  }, angle);
  expect(colors.upper[1], 'upper tube is cyan, matching the upper raster neck').toBeGreaterThan(colors.lower[1]+60);
  expect(colors.lower[0], 'underside carries the violet material').toBeGreaterThan(colors.upper[0]+60);
  }
});
test('current food values and local practice gates preserve meaning and expose no writes or workers', async ({ page }) => {
  const faults: string[] = [], forbidden: string[] = [];
  page.on('pageerror', error => faults.push(error.message));
  page.on('response', response => { if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`); });
  page.on('worker', worker => forbidden.push(worker.url())); page.on('websocket', socket => forbidden.push(socket.url()));
  page.on('request', request => { if (request.method() !== 'GET' || new URL(request.url()).origin !== new URL(process.env.BASE_URL!).origin) forbidden.push(request.url()); });
  await page.goto('/practice.html'); await expect(page.locator('#access-gate')).toBeVisible();
  await page.getByRole('link', { name: 'Explorar acceso', exact: true }).click(); await expect(page).toHaveURL(/account.html\?view=login$/);
  await page.goto('/practice.html?account=unverified'); await expect(page.locator('#verification-note')).toBeVisible(); await page.locator('#start').click();
  await expect(page.locator('.food-natural')).toHaveCount(12); await expect(page.locator('.food-natural').first()).toHaveAttribute('data-mass', '1');
  const values = await page.locator('.food-collision').evaluateAll(groups => groups.map(group => ({ mass: group.getAttribute('data-mass'), label: group.querySelector('text')!.textContent })));
  expect(values).toEqual([{ mass: '12', label: '12' }, { mass: '5', label: '5' }]);
  await page.goto('/culebreo-kit.html'); await expect(page.locator('#future-sheet')).toBeVisible();
  expect(faults).toEqual([]); expect(forbidden).toEqual([]);
  writeFileSync(`${evidence}/local-validation.json`, JSON.stringify({ faults, forbidden }, null, 2));
});

for (const [width,height] of [[390,844],[844,390]]) {
  test(`practice touch ${width}x${height} follows instructions, controls and opposite-side placement`, async ({ browser }) => {
    const context = await browser.newContext({ viewport:{ width,height }, hasTouch:true, isMobile:true });
    const page = await context.newPage(); await page.goto(`${process.env.BASE_URL}/practice.html?account=unverified`);
    await page.locator('#start').tap(); await page.locator('#joystick').tap();
    await expect(page.locator('#control-feedback')).toContainText('Dirección: derecha');
    await page.locator('#boost').tap(); await expect(page.locator('#owner-trail')).toBeVisible();
    await page.locator('#menu-open').tap(); await page.locator('#hand').selectOption('right');
    await page.locator('#boost-position').selectOption('upper'); await page.locator('#resume').tap();
    const joystick = (await page.locator('#joystick').boundingBox())!, boost = (await page.locator('#boost').boundingBox())!;
    expect(joystick.x).toBeGreaterThan(boost.x); expect(boost.y).toBeLessThan(joystick.y);
    await page.screenshot({ path:`${evidence}/touch-${width}x${height}.png` }); await context.close();
  });
}

test('curated current-art proofs retain complete practice state explanations', async ({ page }) => {
  await page.goto('/practice.html?account=unverified');
  await page.getByRole('dialog').screenshot({ path:`${evidence}/instructions.png` }); await page.locator('#start').click();
  await page.screenshot({ path:`${evidence}/active-1280x800.png` });
  await page.locator('#menu-open').click(); await page.getByRole('dialog').screenshot({ path:`${evidence}/menu.png` }); await page.locator('#resume').click();
  await page.getByText('Revisar práctica', { exact:true }).click();
  for (const state of ['completed','error']) {
    await page.locator('#sample-state').selectOption(state);
    await expect(page.getByRole('dialog')).toContainText('ranking');
    await page.getByRole('dialog').screenshot({ path:`${evidence}/${state}.png` }); await page.keyboard.press('Escape');
  }
  await page.locator('#sample-state').selectOption('active'); await page.locator('#density').selectOption('crowded');
  await page.locator('#long-names').check(); await page.locator('#effect').selectOption('protected');
  await page.setViewportSize({ width:390,height:844 }); await page.evaluate(() => scrollTo(0,0));
  await page.screenshot({ path:`${evidence}/protected-390x844.png` });
});
