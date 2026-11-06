import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const identityReview = process.env.IDENTITY_REVIEW === '1';
if (identityReview && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!identityReview, 'Standalone identity bundle only; opt in with IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_PRACTICE_EVIDENCE_DIR || process.env.IDENTITY_EVIDENCE_DIR || 'tmp/spec64-66-evidence');
if (identityReview) mkdirSync(evidence, { recursive: true });

async function ready(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => image.decode()));
  });
}

test('catalog opens the practice sample only for signed-in fixtures, including unverified accounts', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'A practicar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Inicia sesión para practicar');
  await expect(page.getByRole('link', { name: 'Explorar práctica', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByText('Revisar estados', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('unverified');
  await page.getByRole('button', { name: 'A practicar', exact: true }).click();
  await page.getByRole('link', { name: 'Explorar práctica', exact: true }).click({ timeout: 3000 });
  await expect(page).toHaveURL(/practice.html\?account=unverified$/);
  await expect(page.getByRole('heading', { name: 'Agárrale el truco', exact: true })).toBeVisible();
  await expect(page.getByText('Tu correo puede seguir sin confirmar.')).toBeVisible();
});

async function start(page: Page) {
  await page.goto('/practice.html?account=unverified');
  await page.getByRole('button', { name: 'Ver la escena', exact: true }).click();
}
async function tools(page: Page) {
  await page.getByText('Revisar práctica', { exact: true }).click();
}

test('practice gives instructions, control feedback, menu, completion, reset and error recovery', async ({ page }) => {
  await start(page);
  await expect(page.getByRole('status', { name: 'Estado de práctica' })).toContainText('Escena activa');
  await page.getByRole('button', { name: 'Palanca de dirección', exact: true }).press('ArrowUp');
  await expect(page.getByRole('status', { name: 'Respuesta de controles' })).toContainText('Dirección: arriba');
  await page.getByRole('button', { name: 'Impulso', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Impulso', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status', { name: 'Respuesta de controles' })).toContainText('consume masa ganada');
  await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Práctica a tu ritmo');
  await page.getByRole('combobox', { name: 'Lado de la palanca', exact: true }).selectOption('right');
  await page.getByRole('combobox', { name: 'Altura de Impulso', exact: true }).selectOption('upper');
  await page.screenshot({ path: `${evidence}/menu-1280.png`, fullPage: true });
  await page.getByRole('button', { name: 'Volver a la escena', exact: true }).click();
  await expect(page.locator('#practice-stage')).toHaveAttribute('data-hand', 'right');
  await expect(page.locator('#practice-stage')).toHaveAttribute('data-boost-position', 'upper');
  await tools(page);
  await page.getByRole('combobox', { name: 'Estado de muestra', exact: true }).selectOption('completed');
  await expect(page.getByRole('heading', { name: '¡Buena vuelta!', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('248 puntos');
  await expect(page.getByRole('dialog')).toContainText('Tus chapitas y tu ranking siguen igual');
  await page.getByRole('button', { name: 'Volver a practicar', exact: true }).click();
  await expect(page.locator('#score')).toHaveText('0');
  await expect(page.getByRole('status', { name: 'Respuesta de controles' })).toContainText('Empezamos de cero');
  await page.screenshot({ path: `${evidence}/reset-1280.png`, fullPage: true });
  await page.getByRole('combobox', { name: 'Estado de muestra', exact: true }).selectOption('error');
  await expect(page.getByRole('heading', { name: 'La práctica tropezó', exact: true })).toBeVisible();
  await page.screenshot({ path: `${evidence}/error-1280.png`, fullPage: true });
  await page.getByRole('button', { name: 'Volver a intentar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Agárrale el truco', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ver la escena', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir menú', exact: true })).toBeFocused();
  await expect(page.getByRole('status', { name: 'Estado de práctica' })).toContainText('Escena activa');
});

test('access fixture is allowlisted and can return safely to the catalog', async ({ page }) => {
  await page.goto('/practice.html?account=invalid');
  await expect(page.getByRole('heading', { name: 'Entra para practicar', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir menú', exact: true })).toBeDisabled();
  await tools(page);
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('signed-in');
  await page.getByRole('button', { name: 'Ver la escena', exact: true }).click();
  await page.getByRole('link', { name: 'Volver a juegos', exact: true }).click();
  await expect(page).toHaveURL(/index.html#culebreo$/);
});

test('scene density, ownership, food values and current effects stay distinct from future concepts', async ({ page }) => {
  await start(page);
  await ready(page);
  await page.screenshot({ path: `${evidence}/sparse-1280.png`, fullPage: true });
  await tools(page);
  await expect(page.locator('#density-note')).toContainText('2 participantes');
  await page.getByRole('combobox', { name: 'Densidad de arte', exact: true }).selectOption('crowded');
  await expect(page.locator('#density-note')).toContainText('12 participantes');
  await expect(page.locator('.arena-participant')).toHaveCount(12);
  await expect(page.locator('.food-natural')).toHaveCount(70);
  await expect(page.locator('.food-collision')).toHaveCount(10);
  await page.getByLabel('Nombres largos').check();
  await expect(page.locator('#player-name')).toHaveText('TÚ · ArepitaConQuesoYGuasacacaDelÁvila');
  await page.getByRole('combobox', { name: 'Señal actual', exact: true }).selectOption('protected');
  await expect(page.locator('#effect-label')).toContainText('Reaparición protegida');
  await expect(page.locator('#owner-protection')).toBeVisible();
  await page.getByRole('button', { name: 'Impulso', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Respuesta de controles' })).toContainText('no hay impulso');
  await page.getByRole('combobox', { name: 'Señal actual', exact: true }).selectOption('boost');
  await expect(page.locator('#effect-label')).toContainText('Impulso');
  await expect(page.getByRole('status', { name: 'Respuesta de controles' })).toContainText('Señal: Impulso');
  await expect(page.locator('#owner-trail')).toBeVisible();
  await page.getByRole('link', { name: 'Ver arte y referencias', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ideas de la referencia · a futuro', exact: true })).toBeVisible();
  await expect(page.locator('#future-concepts')).toContainText('No son objetos disponibles');
  await ready(page);
  await page.screenshot({ path: `${evidence}/art-proof-1280.png`, fullPage: true });
});

for (const [width, height] of [[390, 844], [844, 390], [1280, 800], [320, 812], [375, 812]]) {
  test(`practice rendered ${width}x${height}: fit, labels, focus, controls and reduced motion`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/practice.html?account=unverified');
    await ready(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `${evidence}/instructions-${width}x${height}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Ver la escena', exact: true }).click();
    await tools(page);
    await page.getByRole('combobox', { name: 'Densidad de arte', exact: true }).selectOption('crowded');
    await page.getByLabel('Nombres largos').check();
    await page.getByRole('combobox', { name: 'Señal actual', exact: true }).selectOption('protected');
    await page.locator('#practice-stage').scrollIntoViewIfNeeded();
    const cameraError = await page.locator('#practice-stage').evaluate(stage => {
      const svg = stage.querySelector('svg')!;
      const own = svg.querySelector('[data-owner="true"]')!;
      const [x, y] = own.getAttribute('data-head-center')!.split(',').map(Number);
      const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()!);
      const box = stage.getBoundingClientRect();
      return { x: Math.abs(point.x - box.x - box.width / 2), y: Math.abs(point.y - box.y - box.height / 2) };
    });
    expect(cameraError.x).toBeLessThan(1); expect(cameraError.y).toBeLessThan(1);
    const labelBox = (await page.locator('.owner-label').boundingBox())!;
    const headBox = (await page.locator('.arena-participant[data-owner="true"] image').boundingBox())!;
    const protectionBox = (await page.locator('#owner-protection').boundingBox())!;
    expect(labelBox.y + labelBox.height, 'wrapped owner label stays above head and protection').toBeLessThanOrEqual(Math.min(headBox.y, protectionBox.y) - 4);
    await page.screenshot({ path: `${evidence}/protected-${width}x${height}.png`, fullPage: true });
    await page.getByRole('combobox', { name: 'Señal actual', exact: true }).selectOption('normal');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const label of ['Palanca de dirección', 'Impulso', 'Abrir menú']) {
      const target = page.getByRole('button', { name: label, exact: true });
      const box = await target.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      await target.click({ trial: true });
      await target.focus();
      expect(await target.evaluate(element => parseFloat(getComputedStyle(element).outlineWidth))).toBeGreaterThanOrEqual(3);
    }
    const contrast = await page.evaluate(() => {
      const luminance = (rgb: number[]) => rgb.map(channel => { const v = channel / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
      const color = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const ratio = (front: string, back: string) => { const a = luminance(color(front)), b = luminance(color(back)); return (Math.max(a,b) + .05) / (Math.min(a,b) + .05); };
      const measured: Record<string, number> = {};
      for (const selector of ['.hud strong', '.hud small', '#effect-label', '.owner-label', '#control-feedback', '#practice-status', '.practice-note', '.legend']) {
        const target = document.querySelector(selector)!;
        let background = target;
        while (getComputedStyle(background).backgroundColor === 'rgba(0, 0, 0, 0)') background = background.parentElement!;
        measured[selector] = ratio(getComputedStyle(target).color, getComputedStyle(background).backgroundColor);
      }
      const control = document.getElementById('boost')!;
      measured.focus = ratio(getComputedStyle(control).outlineColor, 'rgb(10, 21, 48)');
      measured.controlBorder = ratio(getComputedStyle(control).borderTopColor, getComputedStyle(control).backgroundColor);
      return measured;
    });
    for (const [name, value] of Object.entries(contrast)) expect(value, name).toBeGreaterThanOrEqual(['focus', 'controlBorder'].includes(name) ? 3 : 4.5);
    writeFileSync(`${evidence}/contrast-${width}x${height}.json`, JSON.stringify(contrast, null, 2));
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${evidence}/crowded-${width}x${height}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
    await page.getByRole('combobox', { name: 'Lado de la palanca', exact: true }).selectOption('right');
    await page.getByRole('combobox', { name: 'Altura de Impulso', exact: true }).selectOption('upper');
    await page.getByRole('button', { name: 'Volver a la escena', exact: true }).click();
    const stick = await page.locator('#joystick').boundingBox();
    const boost = await page.locator('#boost').boundingBox();
    expect(stick!.x).toBeGreaterThan(boost!.x);
    expect(boost!.y).toBeLessThan(stick!.y);
    await page.getByRole('combobox', { name: 'Estado de muestra', exact: true }).selectOption('completed');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `${evidence}/completed-${width}x${height}.png`, fullPage: true });
  });
}

test('practice keeps all browser effects local and measures Chromium V8 executable ranges', async ({ page }) => {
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
  await page.coverage.startJSCoverage();
  await start(page);
  await ready(page);
  await page.getByRole('button', { name: 'Palanca de dirección', exact: true }).click();
  for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter']) await page.locator('#joystick').press(key);
  await page.locator('#boost').click();
  await page.locator('#boost').click();
  await tools(page);
  for (const density of ['crowded', 'sparse']) await page.locator('#density').selectOption(density);
  for (const effect of ['protected', 'boost', 'normal']) {
    await page.locator('#effect').selectOption(effect);
    await page.locator('#boost').click();
  }
  await page.getByLabel('Nombres largos').check();
  await page.getByLabel('Nombres largos').uncheck();
  for (const hand of ['right', 'left']) {
    await page.locator('#menu-open').click();
    await page.locator('#hand').selectOption(hand);
    for (const position of ['upper', 'lower']) await page.locator('#boost-position').selectOption(position);
    await page.getByRole('button', { name: 'Volver a la escena', exact: true }).click();
  }
  await page.locator('#menu-open').click();
  await page.keyboard.press('Escape');
  await page.locator('#menu-open').click();
  await page.getByRole('button', { name: 'Empezar de cero', exact: true }).click();
  await page.getByRole('button', { name: 'Ver la escena', exact: true }).click();
  for (const state of ['completed', 'error', 'instructions']) {
    await page.locator('#sample-state').selectOption(state);
    if (state === 'completed') await page.getByRole('button', { name: 'Volver a practicar', exact: true }).click();
    else {
      if (state === 'error') await page.getByRole('button', { name: 'Volver a intentar', exact: true }).click();
      await page.getByRole('button', { name: 'Ver la escena', exact: true }).click();
    }
  }
  for (const account of ['signed-out', 'signed-in']) {
    await page.locator('#practice-account').selectOption(account);
    if (account === 'signed-in') await page.getByRole('button', { name: 'Ver la escena', exact: true }).click();
  }
  await page.locator('#sample-state').selectOption('active');
  expect(await page.evaluate(() => [...document.fonts].some(font => font.family === 'Montserrat' && font.status === 'loaded'))).toBe(true);
  expect(await page.locator('img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  expect(faults).toEqual([]); expect(external).toEqual([]); expect(writes).toEqual([]);
  writeFileSync(`${evidence}/frontend-validation.json`, JSON.stringify({ faults, external, writes, localFontLoaded: true, imagesDecoded: true }, null, 2));
  const entries = (await page.coverage.stopJSCoverage()).filter(entry => ['/practice.js', '/practice-art.js'].some(path => entry.url.endsWith(path)));
  const functions = entries.flatMap(entry => entry.functions), ranges = functions.flatMap(fn => fn.ranges);
  const covered = ranges.filter(range => range.count > 0).length, percent = covered / ranges.length * 100;
  writeFileSync(`${evidence}/coverage.json`, JSON.stringify({ metric: 'Executed V8 function/block ranges; nested ranges counted individually, not line/branch/byte coverage', covered, total: ranges.length, percent, functionsCovered: functions.filter(fn => fn.ranges[0].count > 0).length, functionsTotal: functions.length, uncovered: functions.flatMap(fn => fn.ranges.filter(range => range.count === 0).map(range => ({ function: fn.functionName, ...range }))), entries }, null, 2));
  expect(entries).toHaveLength(2); expect(percent).toBeGreaterThanOrEqual(80);
});

test('Escape dismisses every practice panel and returns focus to the menu', async ({ page }) => {
  await page.goto('/practice.html?account=signed-in');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir menú', exact: true })).toBeFocused();
  await page.getByRole('link', { name: 'Saltar a práctica', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await tools(page);
  for (const state of ['completed', 'error', 'instructions']) {
    await page.locator('#sample-state').selectOption(state);
    const score = await page.locator('#score').textContent();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByRole('status', { name: 'Estado de práctica' })).toContainText(state === 'completed' ? 'Práctica completada' : state === 'error' ? 'Error local' : 'Escena activa');
    await expect(page.locator('#score')).toHaveText(score!);
  }
});

test('short landscape instructions open with their heading visible before scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/practice.html?account=signed-in');
  await ready(page);
  const dialog = (await page.getByRole('dialog').boundingBox())!;
  const heading = (await page.getByRole('heading', { name: 'Agárrale el truco', exact: true }).boundingBox())!;
  expect(heading.y, 'opening instructions retain their heading inside the dialog viewport').toBeGreaterThanOrEqual(dialog.y);
  expect(heading.y + heading.height).toBeLessThanOrEqual(dialog.y + dialog.height);
  await page.getByRole('button', { name: 'Ver la escena', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Estado de práctica' })).toContainText('Escena activa');
});
