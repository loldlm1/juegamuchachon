import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!enabled, 'Standalone identity bundle only; opt in with IDENTITY_REVIEW=1 and BASE_URL.');
test.use({ hasTouch: true });
const evidence = resolve(process.env.IDENTITY_FUTURE_EVIDENCE_DIR || 'tmp/spec83-93-ui-evidence');
if (enabled) mkdirSync(evidence, { recursive: true });
const concepts = [
  { key: 'corredera', name: 'Corredera', genre: 'Carreras de obstáculos' },
  { key: 'pinta-la-zona', name: 'Pinta la Zona', genre: 'Captura de territorio' },
];
async function ready(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => image.decode()));
  });
}
async function review(page: Page) { await page.getByText('Revisar estados', { exact: true }).click(); }
async function targets(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  for (const control of await page.locator('.future-game a:visible, #future-view a:visible, #future-view button:visible').all()) {
    const box = (await control.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual((await page.viewportSize())!.width + 1);
    await control.click({ trial: true });
  }
}
async function contrast(target: Locator) {
  return target.evaluate(element => {
    const rgba = (value: string) => value.match(/[\d.]+/g)!.map(Number);
    const linear = (value: number) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    const light = (color: number[]) => color.slice(0, 3).map(v => linear(v / 255)).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    const style = getComputedStyle(element);
    let node: Element | null = element;
    while (node && rgba(getComputedStyle(node).backgroundColor)[3] === 0) node = node.parentElement;
    const foreground = light(rgba(style.color));
    const background = light(rgba(getComputedStyle(node!).backgroundColor));
    return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
  });
}

test('each finished cover opens an honest concept and returns through available Culebreo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  for (const concept of concepts) {
    const card = page.getByRole('article', { name: concept.name, exact: true });
    await expect(card.locator('.future-art img')).toBeVisible();
    await expect(card).toContainText('En proyecto');
    await expect(card.getByRole('button', { name: 'Aún no disponible', exact: true })).toBeDisabled();
    await card.getByRole('link', { name: `Ver propuesta de ${concept.name}`, exact: true }).tap();
    await expect(page).toHaveURL(new RegExp(`#${concept.key}$`));
    const destination = page.locator('#future-view');
    await expect(destination.getByRole('heading', { name: concept.name, exact: true })).toBeFocused();
    await expect(destination).toContainText(concept.genre);
    await expect(destination.getByRole('status')).toContainText('Aún no disponible');
    await expect(destination).toContainText('ilustración de la propuesta');
    await expect(destination.locator('#future-title-art')).toHaveAttribute('src', `./exports/${concept.key}-title.svg`);
    await expect(destination.getByRole('button', { name: /jugar|practicar|reservar|anotarme/i })).toHaveCount(0);
    await destination.getByRole('link', { name: 'Ver Culebreo', exact: true }).tap();
    await expect(page.getByRole('heading', { name: 'Culebreo', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).tap();
  }
});

test('failed concept artwork keeps readable names, honest status and the route to Culebreo', async ({ page }) => {
  await page.route(/\/exports\/(corredera|pinta-la-zona)-(cover(?:-small)?\.webp|title\.svg)$/, route => route.fulfill({ status: 200, contentType: 'image/webp', body: 'invalid local image specimen' }));
  await page.goto('/');
  for (const concept of concepts) {
    const card = page.getByRole('article', { name: concept.name, exact: true });
    await expect(card.getByText('No pudimos cargar esta ilustración. La propuesta sigue en proyecto.', { exact: true })).toBeVisible();
    await expect(card.getByRole('heading', { name: concept.name, exact: true })).toBeVisible();
    await card.getByRole('link', { name: `Ver propuesta de ${concept.name}`, exact: true }).click();
    const destination = page.locator('#future-view');
    await expect(destination.getByText('No pudimos cargar esta ilustración. La propuesta sigue en proyecto.', { exact: true })).toBeVisible();
    await expect(destination.locator('#future-title-text')).toBeVisible();
    await expect(destination.getByRole('heading', { name: concept.name, exact: true })).toBeFocused();
    await expect(destination.getByRole('status')).toContainText('Aún no disponible');
    await destination.getByRole('link', { name: 'Ver Culebreo', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Culebreo', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  }
});

test('direct links, history, account and unavailable/empty demonstrations keep concept boundaries', async ({ page }) => {
  for (const concept of concepts) {
    await page.goto(`/#${concept.key}`);
    await expect(page.locator('#future-detail-title')).toHaveText(concept.name);
    await expect(page.locator('#future-detail-title')).toBeFocused();
    await expect(page).toHaveTitle(`${concept.name} · Juegamuchachón`);
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
    await page.goBack();
    await expect(page.locator('#future-detail-title')).toHaveText(concept.name);
    await page.getByRole('link', { name: 'Juegos', exact: true }).click();
  }
  await review(page);
  for (const account of ['signed-in', 'unverified', 'signed-out']) {
    await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption(account);
    await page.getByRole('link', { name: 'Ver propuesta de Corredera', exact: true }).click();
    await expect(page.locator('#future-view').getByRole('status')).toContainText('Aún no disponible');
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  }
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('unavailable');
  await page.getByRole('link', { name: 'Ver propuesta de Pinta la Zona', exact: true }).click();
  await expect(page.locator('#future-view')).toContainText('Culebreo tampoco está disponible por ahora');
  await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('empty');
  await expect(page.getByRole('heading', { name: 'Todavía no hay juegos por aquí' })).toBeVisible();
  await page.getByRole('button', { name: 'Ver todos los juegos', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Ver propuesta de Pinta la Zona', exact: true })).toBeVisible();
  for (const hash of ['otra-cosa', '__proto__', 'constructor', '%3Cscript%3E', 'corredera/../../else']) {
    await page.goto(`/#${hash}`);
    await expect(page.getByRole('heading', { name: 'Tu próxima jugada.', exact: true })).toBeVisible();
    await expect(page.locator('#future-view')).toBeHidden();
  }
});

test('new covers/titles/font are delivered locally without errors, requests or writes outside the bundle', async ({ page }) => {
  const faults: string[] = [], external: string[] = [], writes: string[] = [];
  const origin = new URL(process.env.BASE_URL!).origin;
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => { if (message.type() === 'error') faults.push(message.text()); });
  page.on('requestfailed', request => faults.push(request.url()));
  page.on('response', response => { if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`); });
  page.on('request', request => {
    if (new URL(request.url()).origin !== origin) external.push(request.url());
    if (request.method() !== 'GET') writes.push(request.method());
  });
  await page.goto('/');
  await ready(page);
  for (const concept of concepts) {
    await page.getByRole('link', { name: `Ver propuesta de ${concept.name}`, exact: true }).click();
    await ready(page);
    expect(await page.locator('#future-cover').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThanOrEqual(640);
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/future-catalog-proof.html');
  await ready(page);
  await expect(page.getByRole('heading', { name: 'Ideas con personalidad propia', exact: true })).toBeVisible();
  await page.screenshot({ path: `${evidence}/future-catalog-proof-1280x800.png`, fullPage: true });
  expect(await page.evaluate(() => [...document.fonts].some(font => font.family === 'Montserrat' && font.status === 'loaded'))).toBe(true);
  expect(faults).toEqual([]);
  expect(external).toEqual([]);
  expect(writes).toEqual([]);
});

for (const [width, height] of [[320, 812], [375, 812], [390, 844], [844, 390], [1280, 800]]) {
  test(`future concepts render at ${width}x${height}: crops, long copy, focus, touch and contrast`, async ({ page }) => {
    // Multiple full-page captures need time on the older shared review host.
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await ready(page);
    await targets(page);
    const ratios: Record<string, number> = {};
    for (const concept of concepts) {
      const card = page.getByRole('article', { name: concept.name, exact: true });
      await card.screenshot({ path: `${evidence}/${concept.key}-card-${width}x${height}.png` });
      const link = card.getByRole('link');
      await link.focus();
      expect(await link.evaluate(element => parseFloat(getComputedStyle(element).outlineWidth))).toBeGreaterThanOrEqual(3);
      ratios[`${concept.key}.status`] = await contrast(card.locator('.concept-label'));
      ratios[`${concept.key}.copy`] = await contrast(card.locator('[data-future-description]'));
      ratios[`${concept.key}.action`] = await contrast(link);
      await page.keyboard.press('Enter');
      await expect(page.locator('#future-detail-title')).toBeFocused();
      await expect(page.locator('#future-detail-title')).toBeInViewport();
      await ready(page);
      await targets(page);
      ratios[`${concept.key}.detail-status`] = await contrast(page.locator('#future-status'));
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: `${evidence}/${concept.key}-detail-${width}x${height}.png`, fullPage: true });
      await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
    }
    await review(page);
    await page.getByLabel('Texto largo').check();
    await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('unverified');
    await targets(page);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${evidence}/catalog-long-${width}x${height}.png`, fullPage: true });
    for (const concept of concepts) {
      await page.getByRole('link', { name: `Ver propuesta de ${concept.name}`, exact: true }).click();
      await targets(page);
      await expect(page.locator('#future-description')).toContainText('con calma');
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: `${evidence}/${concept.key}-long-${width}x${height}.png`, fullPage: true });
      await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
    }
    expect(Object.values(ratios).every(value => value >= 4.5)).toBe(true);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    writeFileSync(`${evidence}/contrast-${width}x${height}.json`, JSON.stringify(ratios, null, 2));
  });
}

test('future-concept navigation has measured V8 function/block range coverage', async ({ page }) => {
  await page.coverage.startJSCoverage();
  await page.goto('/#corredera');
  await review(page);
  await page.getByLabel('Texto largo').check();
  await page.getByLabel('Texto largo').uncheck();
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('unavailable');
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('available');
  for (const concept of concepts) {
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
    await page.getByRole('link', { name: `Ver propuesta de ${concept.name}`, exact: true }).click();
    await page.locator('#future-culebreo-link').click();
    await expect(page.getByRole('heading', { name: 'Culebreo', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
    await page.getByRole('link', { name: `Ver propuesta de ${concept.name}`, exact: true }).click();
  }
  await page.getByRole('link', { name: 'Juegos', exact: true }).click();
  await page.route(/\/exports\/pinta-la-zona-(cover(?:-small)?\.webp|title\.svg)$/, route => route.fulfill({ status: 200, contentType: 'image/webp', body: 'invalid local image specimen' }));
  await page.getByRole('link', { name: 'Ver propuesta de Pinta la Zona', exact: true }).click();
  await expect(page.locator('#future-view .future-art-error')).toBeVisible();
  await expect(page.locator('#future-title-text')).toBeVisible();
  await page.unrouteAll();
  await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  await page.getByRole('link', { name: 'Ver propuesta de Corredera', exact: true }).click();
  await ready(page);
  await expect(page.locator('#future-title-art')).toBeVisible();
  const entries = (await page.coverage.stopJSCoverage()).filter(entry => entry.url.endsWith('/catalog.js'));
  const names = ['bindFutureArtwork', 'renderFutureConcept', 'showView'];
  const allFunctions = entries.flatMap(entry => entry.functions);
  const owners = allFunctions.filter(fn => names.includes(fn.functionName));
  const functions = allFunctions.filter(fn => owners.some(owner => fn.ranges[0].startOffset >= owner.ranges[0].startOffset && fn.ranges[0].endOffset <= owner.ranges[0].endOffset) || fn.functionName === 'returnFromFutureConcept');
  const ranges = functions.flatMap(fn => fn.ranges);
  const covered = ranges.filter(range => range.count > 0).length;
  const percent = covered / ranges.length * 100;
  writeFileSync(`${evidence}/coverage.json`, JSON.stringify({ metric: 'executed Chromium V8 function/block ranges, nested ranges counted separately; not line/byte coverage', scope: [...names, 'nested card-description callback', 'returnFromFutureConcept'], covered, total: ranges.length, percent, functionsCovered: functions.filter(fn => fn.ranges[0].count > 0).length, functionsTotal: functions.length, entries }, null, 2));
  expect(owners.map(fn => fn.functionName).sort()).toEqual(names.sort());
  expect(functions.some(fn => fn.functionName === 'returnFromFutureConcept')).toBe(true);
  expect(percent).toBeGreaterThanOrEqual(80);
});
