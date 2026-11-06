import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!enabled, 'Standalone identity bundle only; set IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_COMPETITION_EVIDENCE_DIR || 'tmp/spec83-88-evidence');
if (enabled) mkdirSync(evidence, { recursive: true });

async function tools(page: Page) { await page.getByText('Revisar competencia', { exact: true }).click(); }
async function state(page: Page, value: string) { await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption(value); }
async function ready(page: Page) {
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
}

test('started room rejoin opens the competitive connecting specimen', async ({ page }) => {
  await page.goto('/rooms.html');
  await page.getByText('Revisar estados', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption('started');
  await expect(page.getByText('Entrada comprometida: 100 chapitas.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Volver a mi partida', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Volviendo a tu partida', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('status', { name: 'Estado de competencia', exact: true })).toContainText('Conectando');
  await ready(page);
  await page.screenshot({ path: `${evidence}/connecting-1280.png`, fullPage: true });
});

test('competition keeps connection, menu and result meanings truthful across local moments', async ({ page }) => {
  await page.goto('/competition.html');
  await expect(page.getByRole('heading', { name: 'Volviendo a tu partida', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Ver escena activa', exact: true }).click();
  await expect(page.locator('#match-clock')).toHaveText('02:14');
  await expect(page.getByRole('status', { name: 'Respuesta de controles', exact: true })).toContainText('Prueba los controles');
  await page.getByRole('button', { name: 'Palanca de dirección', exact: true }).press('ArrowRight');
  await expect(page.getByRole('status', { name: 'Respuesta de controles', exact: true })).toContainText('derecha');
  await page.locator('#boost').focus(); await page.keyboard.down('Space');
  await expect(page.locator('#effect-label')).toContainText('gasta masa');
  await page.keyboard.up('Space');
  await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('El tiempo de la partida continúa');
  await page.getByRole('combobox', { name: 'Lado de la palanca', exact: true }).selectOption('right');
  await page.getByRole('combobox', { name: 'Altura de Impulso', exact: true }).selectOption('upper');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir menú', exact: true })).toBeFocused();
  await expect(page.locator('#competition-stage')).toHaveAttribute('data-hand', 'right');
  await expect(page.locator('#competition-stage')).toHaveAttribute('data-boost-position', 'upper');
  await tools(page);
  await page.locator('#effect').selectOption('boost');
  await state(page, 'reconnecting');
  await expect(page.getByRole('heading', { name: 'Se perdió la conexión', exact: true })).toBeFocused();
  await expect(page.getByRole('dialog')).toContainText('No hay devolución automática ni reemplazo por un bot');
  await page.screenshot({ path: `${evidence}/reconnecting-1280.png`, fullPage: true });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('status', { name: 'Estado de competencia', exact: true })).toContainText('Reconectando');
  await expect(page.locator('#boost')).toBeDisabled();
  await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
  await page.getByRole('button', { name: 'Volver a la escena', exact: true }).click();
  await state(page, 'partial');
  await expect(page.getByRole('status', { name: 'Estado de competencia', exact: true })).toContainText('Datos parciales');
  await expect(page.getByRole('status', { name: 'Datos de la partida', exact: true })).toContainText('última vista');
  await state(page, 'error');
  await expect(page.getByRole('heading', { name: 'No pudimos recuperar la vista', exact: true })).toBeVisible();
  await page.screenshot({ path: `${evidence}/error-1280.png`, fullPage: true });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('status', { name: 'Estado de competencia', exact: true })).toContainText('Vista no disponible');
  await expect(page.locator('#score')).toHaveText('248');
  await expect(page.locator('#effect-label')).toContainText('Impulso');
  await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
  await page.getByRole('button', { name: 'Reintentar conexión', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Volviendo a tu partida', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ver escena activa', exact: true }).click();
  await state(page, 'ended');
  await expect(page.locator('#match-clock')).toHaveText('00:00');
  await expect(page.locator('#score')).toHaveText('312');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('status', { name: 'Estado de competencia', exact: true })).toContainText('Tiempo terminado');
  await expect(page.locator('#effect-label')).toContainText('Impulso');
  await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
  await page.getByRole('link', { name: 'Ver estado del resultado', exact: true }).click();
  await expect(page).toHaveURL(/results\.html\?state=pending/);
  await expect(page.getByRole('region', { name: 'Tu resultado', exact: true })).toContainText('Liquidación pendiente');
  await expect(page.getByTestId('prize')).toHaveText('Por confirmar');
  await page.screenshot({ path: `${evidence}/pending-receipt-1280.png`, fullPage: true });
});

test('competition distinguishes requested boost, available mass and last known effects through recovery', async ({ page }) => {
  await page.goto('/competition.html');
  await page.getByRole('button', { name: 'Ver escena activa', exact: true }).click();
  await tools(page);
  for (const availability of ['empty', 'disabled']) {
    await page.getByRole('combobox', { name: 'Disponibilidad de Impulso', exact: true }).selectOption(availability);
    await page.locator('#boost').focus(); await page.keyboard.down('Space');
    await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#owner-trail')).toBeHidden();
    await expect(page.locator('#effect-label')).toContainText('Sin impulso');
    await expect(page.locator('#control-feedback')).toContainText(availability === 'empty' ? 'Sin masa pagada ni crédito' : 'Este perfil no permite');
    await page.keyboard.up('Space');
    await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'false');
  }
  await page.locator('#boost-availability').selectOption('paid');
  await page.locator('#boost').focus(); await page.keyboard.down('Space');
  await expect(page.locator('#owner-trail')).toBeVisible();
  await page.keyboard.up('Space');
  await expect(page.locator('#owner-trail')).toBeHidden();
  await page.locator('#boost').dispatchEvent('pointerdown', { pointerId: 1 });
  await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#boost').dispatchEvent('pointercancel', { pointerId: 1 });
  await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#boost').focus(); await page.keyboard.down('Space');
  await page.locator('#joystick').focus();
  await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.up('Space');
  await page.locator('#effect').selectOption('protected');
  await page.locator('#boost').focus(); await page.keyboard.down('Space');
  await expect(page.locator('#owner-protection')).toBeVisible();
  await expect(page.locator('#owner-trail')).toBeHidden();
  await page.keyboard.up('Space');
  await page.locator('#effect').selectOption('boost');
  await state(page, 'reconnecting'); await page.keyboard.press('Escape');
  await expect(page.locator('#effect-label')).toContainText('Última señal');
  await expect(page.locator('#snapshot-freshness')).toHaveText('Última vista');
  await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#menu-open').click();
  await page.getByRole('button', { name: 'Ver conexión recuperada', exact: true }).click();
  await expect(page.locator('#competition-status')).toContainText('Conexión recuperada');
  await expect(page.locator('#data-notice')).toContainText('misma partida');
  await expect(page.locator('#roster-count')).toHaveText('2 participantes');
  await expect(page.locator('#snapshot-freshness')).toHaveText('Muestra recuperada');
  await expect(page.locator('#match-clock')).toHaveText('02:06');
  await expect(page.locator('#boost')).toBeEnabled();
  await page.screenshot({ path: `${evidence}/recovered-1280.png`, fullPage: true });
});

test('crowded art review stays visibly separate from the frozen competitive roster', async ({ page }) => {
  await page.goto('/competition.html');
  await page.getByRole('button', { name: 'Ver escena activa', exact: true }).click();
  await tools(page);
  await page.getByLabel('Mostrar lámina concurrida', { exact: true }).check();
  const plate = page.getByRole('region', { name: 'Lámina concurrida de arte', exact: true });
  await expect(plate).toBeVisible();
  await expect(plate).toContainText('No modifica la partida de 2 participantes');
  await expect(page.locator('#competition-stage .arena-participant')).toHaveCount(2);
  await expect(plate.locator('.arena-participant')).toHaveCount(12);
  await expect(plate.locator('.food-natural')).toHaveCount(70);
  await expect(plate.locator('.food-collision')).toHaveCount(10);
  await expect(page.locator('#roster-count')).toHaveText('2 participantes');
  await page.getByLabel('Mostrar lámina concurrida', { exact: true }).uncheck();
  await expect(plate).toBeHidden();
});

for (const [width, height] of [[320, 812], [375, 812], [390, 844], [844, 390], [1280, 800]]) {
  test(`competition renders ${width}x${height} with safe controls and long names`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/competition.html');
    await ready(page);
    const heading = page.getByRole('heading', { name: 'Volviendo a tu partida', exact: true });
    await expect(heading).toBeFocused();
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Tab');
    await page.getByRole('link', { name: 'Saltar a competencia', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await tools(page); await state(page, 'active');
    await page.getByLabel('Nombres largos', { exact: true }).check();
    await page.getByRole('combobox', { name: 'Señal actual', exact: true }).selectOption('protected');
    await page.locator('#competition-stage').scrollIntoViewIfNeeded();
    const cameraError = await page.locator('#competition-stage').evaluate(stage => {
      const svg = stage.querySelector('svg')!;
      const own = svg.querySelector('[data-owner="true"]')!;
      const [x, y] = own.getAttribute('data-head-center')!.split(',').map(Number);
      const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM()!);
      const box = stage.getBoundingClientRect();
      return { x: Math.abs(point.x - box.x - box.width / 2), y: Math.abs(point.y - box.y - box.height / 2) };
    });
    expect(cameraError.x).toBeLessThan(1); expect(cameraError.y).toBeLessThan(1);
    const label = (await page.locator('.owner-label').boundingBox())!;
    const head = (await page.locator('#competition-stage .arena-participant[data-owner="true"] image').boundingBox())!;
    const protection = (await page.locator('#owner-protection').boundingBox())!;
    expect(label.y + label.height).toBeLessThanOrEqual(Math.min(head.y, protection.y) - 4);
    await page.getByRole('button', { name: 'Impulso', exact: true }).click();
    await expect(page.getByRole('status', { name: 'Respuesta de controles', exact: true })).toContainText('no hay impulso');
    for (const name of ['Palanca de dirección', 'Impulso', 'Abrir menú']) {
      const target = page.getByRole('button', { name, exact: true });
      const box = (await target.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
      await target.click({ trial: true }); await target.focus();
      expect(await target.evaluate(el => parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThanOrEqual(3);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const contrast = await page.evaluate(() => {
      const luminance = (rgb: number[]) => rgb.map(v => { const x = v / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }).reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0);
      const rgb = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const measured = Object.fromEntries(['.hud strong', '.hud small', '#effect-label', '.owner-label', '#competition-status', '#control-feedback', '.competition-note', '.legend'].map(selector => {
        const target = document.querySelector(selector)!;
        let background = target;
        while (getComputedStyle(background).backgroundColor === 'rgba(0, 0, 0, 0)') background = background.parentElement!;
        const front = luminance(rgb(getComputedStyle(target).color)), back = luminance(rgb(getComputedStyle(background).backgroundColor));
        return [selector, (Math.max(front, back) + .05) / (Math.min(front, back) + .05)];
      }));
      const ratio = (front: string, back: string) => { const a = luminance(rgb(front)), b = luminance(rgb(back)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
      const control = document.getElementById('boost')!;
      measured.focus = ratio(getComputedStyle(control).outlineColor, 'rgb(10, 21, 48)');
      measured.controlBorder = ratio(getComputedStyle(control).borderTopColor, getComputedStyle(control).backgroundColor);
      return measured;
    });
    for (const [selector, ratio] of Object.entries(contrast)) expect(ratio, selector).toBeGreaterThanOrEqual(['focus', 'controlBorder'].includes(selector) ? 3 : 4.5);
    writeFileSync(`${evidence}/contrast-${width}x${height}.json`, JSON.stringify(contrast, null, 2));
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${evidence}/protected-long-${width}x${height}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Abrir menú', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Tu partida sigue', exact: true })).toBeFocused();
    expect((await page.locator('#dialog-title').boundingBox())!.y).toBeGreaterThanOrEqual(0);
    await page.getByRole('combobox', { name: 'Lado de la palanca', exact: true }).selectOption('right');
    await page.getByRole('combobox', { name: 'Altura de Impulso', exact: true }).selectOption('upper');
    await page.screenshot({ path: `${evidence}/menu-${width}x${height}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Volver a la escena', exact: true }).click();
    const stick = (await page.locator('#joystick').boundingBox())!, boost = (await page.locator('#boost').boundingBox())!;
    expect(stick.x).toBeGreaterThan(boost.x); expect(boost.y).toBeLessThan(stick.y);
    const stage = (await page.locator('#competition-stage').boundingBox())!;
    expect(boost.y).toBeGreaterThanOrEqual(stage.y); expect(stick.y + stick.height).toBeLessThanOrEqual(stage.y + stage.height);
    await page.getByLabel('Mostrar lámina concurrida', { exact: true }).check();
    await page.locator('#crowded-plate').screenshot({ path: `${evidence}/crowded-${width}x${height}.png` });
    await page.getByLabel('Mostrar lámina concurrida', { exact: true }).uncheck();
    await state(page, 'ended');
    await page.screenshot({ path: `${evidence}/ended-${width}x${height}.png`, fullPage: true });
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
}

test('touch taps reach existing controls and contextual settings in portrait and landscape', async ({ browser }) => {
  test.setTimeout(60_000);
  for (const [width, height] of [[390, 844], [844, 390]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    try {
      const page = await context.newPage();
      await page.goto(`${process.env.BASE_URL}/competition.html`);
      await page.getByRole('button', { name: 'Ver escena activa', exact: true }).tap();
      await page.getByRole('button', { name: 'Palanca de dirección', exact: true }).tap();
      await expect(page.getByRole('status', { name: 'Respuesta de controles', exact: true })).toContainText('Dirección: derecha');
      await page.getByRole('button', { name: 'Impulso', exact: true }).tap();
      await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'false');
      await expect(page.locator('#owner-trail')).toBeHidden();
      await page.getByRole('button', { name: 'Abrir menú', exact: true }).tap();
      await page.getByRole('combobox', { name: 'Lado de la palanca', exact: true }).selectOption('right');
      await page.getByRole('combobox', { name: 'Altura de Impulso', exact: true }).selectOption('upper');
      await page.getByRole('button', { name: 'Volver a la escena', exact: true }).tap();
      await page.getByRole('button', { name: 'Impulso', exact: true }).tap();
      await expect(page.locator('#boost')).toHaveAttribute('aria-pressed', 'false');
    } finally { await context.close(); }
  }
});

test('competitive local controls and recoveries stay local and have measured V8 coverage', async ({ page }) => {
  test.setTimeout(60_000);
  const faults: string[] = [], outside: string[] = [], writes: string[] = [], transports: string[] = [];
  page.on('websocket', socket => transports.push(socket.url()));
  page.on('worker', worker => transports.push(worker.url()));
  const origin = new URL(process.env.BASE_URL!).origin;
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => { if (message.type() === 'error') faults.push(message.text()); });
  page.on('requestfailed', request => faults.push(request.url()));
  page.on('response', response => { if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`); });
  page.on('request', request => {
    if (new URL(request.url()).origin !== origin) outside.push(request.url());
    if (request.method() !== 'GET') writes.push(request.method());
  });
  await page.coverage.startJSCoverage();
  await page.goto('/competition.html?state=invalid'); await ready(page);
  await page.getByRole('button', { name: 'Ver escena activa', exact: true }).click();
  await tools(page);
  await page.locator('#joystick').click();
  for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter']) await page.locator('#joystick').press(key);
  await page.locator('#boost').click();
  for (const key of ['Space', 'Enter']) { await page.locator('#boost').focus(); await page.keyboard.down(key); await page.keyboard.up(key); }
  await page.locator('#boost').dispatchEvent('pointerdown', { pointerId: 1 });
  await page.locator('#boost').dispatchEvent('lostpointercapture', { pointerId: 1 });
  await page.locator('#boost').dispatchEvent('keydown', { key: 'Escape' });
  await page.locator('#boost').dispatchEvent('keyup', { key: 'Escape' });
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  for (const value of ['empty', 'disabled', 'paid']) {
    await page.locator('#boost-availability').selectOption(value);
    await page.locator('#boost').focus(); await page.keyboard.down('Space'); await page.keyboard.up('Space');
  }
  await page.locator('#crowded').check(); await page.locator('#crowded').uncheck();
  await page.getByLabel('Nombres largos', { exact: true }).check(); await page.getByLabel('Nombres largos', { exact: true }).uncheck();
  for (const effect of ['protected', 'boost', 'normal']) {
    await page.locator('#effect').selectOption(effect); await page.locator('#boost').click();
  }
  await page.locator('#menu-open').click();
  for (const hand of ['right', 'left']) await page.locator('#hand').selectOption(hand);
  for (const position of ['upper', 'lower']) await page.locator('#boost-position').selectOption(position);
  await page.locator('#resume').click();
  for (const value of ['partial', 'recovered', 'reconnecting', 'error', 'ended', 'connecting', 'active']) {
    await state(page, value);
    if (['reconnecting', 'error'].includes(value)) {
      await page.getByRole('button', { name: 'Reintentar conexión', exact: true }).click();
      await page.keyboard.press('Escape');
      await page.locator('#menu-open').click(); await page.keyboard.press('Escape');
    } else if (value === 'ended') {
      // Native receipt navigation is covered by the journey above and identity_results.
      // Keep the competition-only coverage session in this document.
      await page.keyboard.press('Escape');
    } else if (value === 'connecting') await page.keyboard.press('Escape');
  }
  await page.getByRole('link', { name: 'Saltar a competencia', exact: true }).focus(); await page.keyboard.press('Enter');
  expect(await page.locator('#competition-stage .arena-participant').count()).toBe(2);
  expect(await page.locator('#competition-stage .food-natural').count()).toBe(12);
  expect(await page.locator('#competition-stage .food-collision').count()).toBe(2);
  expect(await page.evaluate(() => [...document.fonts].some(font => font.family === 'Montserrat' && font.status === 'loaded'))).toBe(true);
  expect(await page.locator('img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  expect(faults).toEqual([]); expect(outside).toEqual([]); expect(writes).toEqual([]); expect(transports).toEqual([]);
  const entries = (await page.coverage.stopJSCoverage()).filter(entry => entry.url.endsWith('/competition.js'));
  const functions = entries.flatMap(entry => entry.functions), ranges = functions.flatMap(fn => fn.ranges);
  const covered = ranges.filter(range => range.count > 0).length, percent = covered / ranges.length * 100;
  writeFileSync(`${evidence}/coverage.json`, JSON.stringify({ metric: 'executed V8 function/block ranges; nested ranges counted individually, not line/branch/byte coverage', covered, total: ranges.length, percent, functionsCovered: functions.filter(fn => fn.ranges[0].count > 0).length, functionsTotal: functions.length, uncovered: functions.flatMap(fn => fn.ranges.filter(range => !range.count).map(range => ({ function: fn.functionName, ...range }))), entries }, null, 2));
  expect(entries).toHaveLength(1); expect(percent).toBeGreaterThanOrEqual(80);
});
