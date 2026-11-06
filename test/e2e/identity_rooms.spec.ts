import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!enabled, 'Standalone identity bundle only; set IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_ROOMS_EVIDENCE_DIR || 'tmp/spec83-87-ui-evidence');
if (enabled) mkdirSync(evidence, { recursive: true });

async function review(page: Page) {
  await page.getByText('Revisar estados', { exact: true }).click();
}
async function openRooms(page: Page) { await page.goto('/rooms.html'); }
async function conditions(page: Page, room = '01') {
  await page.getByRole('article', { name: new RegExp(`Sala ${room}`) }).getByRole('button', { name: 'Ver condiciones', exact: true }).click();
}
async function reserve(page: Page) {
  await conditions(page);
  await page.getByRole('button', { name: 'Reservar 100 chapitas y mi plaza', exact: true }).click();
}
async function balance(page: Page, available: string, reserved: string) {
  await expect(page.getByTestId('available-balance')).toHaveText(`${available} chapitas`);
  await expect(page.getByTestId('reserved-balance')).toHaveText(`${reserved} chapitas`);
}
async function decoded(page: Page) {
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
}
async function contrast(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas').getContext('2d')!;
    const pixel = (color: string) => {
      canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data].map(value => value / 255);
    };
    const over = (front: number[], back: number[]) => {
      const alpha = front[3] + back[3] * (1 - front[3]);
      return [0, 1, 2].map(i => (front[i] * front[3] + back[i] * back[3] * (1 - front[3])) / (alpha || 1)).concat(alpha);
    };
    const luminance = (color: number[]) => {
      const c = color.slice(0, 3).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      return c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
    };
    return Object.fromEntries(['#view-title', '#view-intro', '.status-chip', '#available-balance', '.room-footnote', '.condition-numbers dt', '#game-rules summary', '#game-rules p', '#lobby-saved-terms h3', '#lobby-saved-terms p', '#reserve', '#lobby-status', '.participant-text span', '.seat-caption', '.lobby-reading', '#lobby-counts', '.participant-badge'].flatMap(selector => {
      const el = [...document.querySelectorAll(selector)].find(node => (node as HTMLElement).offsetWidth > 0);
      if (!el) return [];
      let background = [0, 0, 0, 0];
      for (let node: Element | null = el; node; node = node.parentElement) {
        background = over(background, pixel(getComputedStyle(node).backgroundColor));
        if (background[3] === 1) break;
      }
      const foreground = luminance(over(pixel(getComputedStyle(el).color), background)), back = luminance(background);
      return [[selector, (Math.max(foreground, back) + .05) / (Math.min(foreground, back) + .05)]];
    }));
  });
}

test('confirmed catalog visitor browses room conditions without reserving', async ({ page }) => {
  await page.goto('/');
  await review(page);
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('signed-in');
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  // Await the new view before resolving an action also present in the catalog.
  await expect(page.getByRole('heading', { name: 'Culebreo', exact: true, level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Ver salas para jugar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Escoge tu sala', exact: true })).toBeVisible();
  await balance(page, '500', '0');
  await conditions(page);
  await expect(page.getByRole('heading', { name: 'Antes de reservar', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Condiciones de esta sala' })).toContainText('15% del bote');
  await expect(page.getByRole('region', { name: 'Condiciones de esta sala' })).toContainText('180 segundos');
  await page.getByText('Cómo se reparte el bote', { exact: true }).click();
  await expect(page.getByRole('table')).toContainText('120 / 50');
  await expect(page.getByRole('row', { name: /^4 / })).toContainText('122 / 98 / 75 / 45');
  await balance(page, '500', '0');
});

test('saved gameplay rules can be inspected before reserving an entry', async ({ page }) => {
  await openRooms(page);
  await conditions(page);
  const summary = page.getByText('Cómo se juega esta partida', { exact: true });
  await expect(summary).toBeVisible({ timeout: 3000 });
  await summary.focus();
  await page.keyboard.press('Enter');
  const rules = page.locator('#game-rules');
  for (const meaning of ['puntuación final', 'no son chapitas', 'arcos más amplios', '90 a 150', '250 ms', 'pagado antes', 'sin otra entrada', 'dos segundos de protección']) {
    await expect(rules).toContainText(meaning);
  }
  await expect(rules).toContainText(/0%.*20%.*40%.*60%.*70%/);
  await expect(rules).not.toContainText(/snake-|rules_version|adapter/);
  await balance(page, '500', '0');
  await expect(page.getByRole('button', { name: 'Reservar 100 chapitas y mi plaza', exact: true })).toBeEnabled();
});

test('full and unavailable rooms explain the boundary before offering another room', async ({ page }) => {
  await openRooms(page);
  await expect(page.getByRole('article', { name: /Sala 02/ })).toContainText('Llena · 4 de 4');
  await conditions(page, '02');
  await expect(page.getByRole('button', { name: 'Reservar 100 chapitas y mi plaza' })).toBeDisabled();
  await expect(page.getByRole('status', { name: 'Disponibilidad de la sala' })).toContainText('Sala llena');
  await page.getByRole('button', { name: 'Volver a salas', exact: true }).click();
  await conditions(page, '03');
  await expect(page.getByRole('status', { name: 'Disponibilidad de la sala' })).toContainText('No admite nuevas reservas');
  await expect(page.getByRole('button', { name: 'Reservar 100 chapitas y mi plaza' })).toBeDisabled();
  await balance(page, '500', '0');
});

test('reservation, readiness and release preserve the accounting and start rules', async ({ page }) => {
  await openRooms(page);
  await reserve(page);
  await expect(page.getByRole('heading', { name: 'Tu plaza está reservada', exact: true })).toBeVisible();
  await balance(page, '400', '100');
  await expect(page.getByRole('status', { name: 'Momento de la sala' })).toContainText('Falta otra persona conectada');
  await page.getByRole('button', { name: 'Marcar Listo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Quitar Listo', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status', { name: 'Momento de la sala' })).toContainText('Falta otra persona conectada');
  await page.getByRole('button', { name: 'Quitar Listo', exact: true }).click();
  await review(page);
  await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption('countdown');
  await expect(page.getByRole('status', { name: 'Momento de la sala' })).toContainText('02:35');
  await expect(page.getByText('Listo puede adelantar el inicio; no autoriza otro cobro.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Marcar Listo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'La partida ya comenzó', exact: true })).not.toBeVisible();
  await page.getByRole('button', { name: 'Salir y liberar reserva', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reserva liberada', exact: true })).toBeVisible();
  await balance(page, '500', '0');
  await expect(page.getByRole('status', { name: 'Momento de la sala' })).toContainText('No es un premio ni una devolución de entrada');
  await page.getByRole('button', { name: 'Buscar otra sala', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Escoge tu sala' })).toBeVisible();
});

test('started/rejoin and cancellation distinguish committed entry from released hold', async ({ page }) => {
  await openRooms(page);
  await review(page);
  await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption('started');
  await balance(page, '400', '0');
  await expect(page.getByText('Entrada comprometida: 100 chapitas.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Salir y liberar reserva', exact: true })).not.toBeVisible();
  await page.getByRole('button', { name: 'Volver a mi partida', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Volviendo a tu partida', exact: true })).toBeVisible();
  await page.getByRole('dialog').getByRole('link', { name: 'Volver a las salas', exact: true }).click();
  await review(page);
  await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption('cancelled');
  await expect(page.getByRole('heading', { name: 'La sala fue cancelada', exact: true })).toBeVisible();
  await balance(page, '500', '0');
  await expect(page.getByRole('status', { name: 'Momento de la sala' })).toContainText('antes de comenzar');
});

test('loading, empty, error, partial and reservation failure have truthful local recovery', async ({ page }) => {
  await openRooms(page);
  await review(page);
  for (const [state, title, action] of [
    ['empty', 'Todavía no hay salas', 'Volver a consultar'],
    ['loading', 'Buscando sala para ti…', 'Mostrar salas'],
    ['error', 'No pudimos mostrar las salas', 'Volver a intentar'],
  ]) {
    await page.getByRole('combobox', { name: 'Lista de muestra', exact: true }).selectOption(state);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await page.getByRole('button', { name: action, exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Escoge tu sala', exact: true })).toBeVisible();
  }
  await page.getByRole('combobox', { name: 'Lista de muestra', exact: true }).selectOption('partial');
  await expect(page.getByRole('status', { name: 'Estado de las salas' })).toContainText('Solo pudimos mostrar parte');
  await page.getByRole('combobox', { name: 'Resultado de reserva', exact: true }).selectOption('error');
  await reserve(page);
  await expect(page.getByRole('alert')).toContainText('No se completó la reserva');
  await balance(page, '500', '0');
  await page.getByRole('combobox', { name: 'Resultado de reserva', exact: true }).selectOption('success');
  await page.getByRole('button', { name: 'Reservar 100 chapitas y mi plaza', exact: true }).click();
  await balance(page, '400', '100');
});

test('rooms stay local with loaded assets and no browser errors or writes', async ({ page }) => {
  const faults: string[] = [], outside: string[] = [], writes: string[] = [];
  const origin = new URL(process.env.BASE_URL!).origin;
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => { if (message.type() === 'error') faults.push(message.text()); });
  page.on('requestfailed', request => faults.push(request.url()));
  page.on('response', response => { if (response.status() >= 400) faults.push(String(response.status())); });
  page.on('request', request => {
    if (new URL(request.url()).origin !== origin) outside.push(request.url());
    if (request.method() !== 'GET') writes.push(request.method());
  });
  await openRooms(page);
  await decoded(page);
  await reserve(page);
  await page.getByRole('button', { name: 'Salir y liberar reserva', exact: true }).click();
  expect(await page.evaluate(() => [...document.fonts].some(font => font.family === 'Montserrat' && font.status === 'loaded'))).toBe(true);
  expect(await page.locator('img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  expect(faults).toEqual([]); expect(outside).toEqual([]); expect(writes).toEqual([]);
});

for (const [width, height] of [[320, 812], [375, 812], [390, 844], [844, 390], [1280, 800]]) {
  test(`rooms render ${width}x${height} with long content, keyboard focus and touch targets`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openRooms(page);
    await decoded(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Saltar a las salas', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${evidence}/normal-list-${width}x${height}.png`, fullPage: true });
    await review(page);
    await page.getByLabel('Texto largo', { exact: true }).check();
    for (const stage of ['list', 'before', 'countdown', 'stale', 'started', 'connection-lost', 'cancelled']) {
      if (stage === 'stale') await page.getByRole('combobox', { name: 'Lectura del lobby', exact: true }).selectOption('stale');
      else if (stage !== 'list') await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption(stage);
      if (stage === 'countdown') {
        await page.getByText('Ver condiciones guardadas', { exact: true }).click();
        await page.getByText('Ver reglas de esta partida', { exact: true }).click();
      }
      if (stage === 'before') {
        await page.getByText('Cómo se juega esta partida', { exact: true }).click();
        await page.getByText('Cómo se reparte el bote', { exact: true }).click();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const ratios = await contrast(page);
      for (const [selector, ratio] of Object.entries(ratios)) expect(ratio, `${stage} ${selector}`).toBeGreaterThanOrEqual(4.5);
      writeFileSync(`${evidence}/contrast-${stage}-${width}x${height}.json`, JSON.stringify(ratios, null, 2));
      for (const target of await page.locator('button:visible:not(:disabled), a:visible:not(.skip-link), select:visible, summary:visible').all()) {
        const box = await target.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44); expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
        await target.click({ trial: true });
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: `${evidence}/${stage}-${width}x${height}.png`, fullPage: true });
    }
    const action = page.getByRole('button', { name: 'Buscar otra sala', exact: true });
    await action.focus();
    expect(await action.evaluate(el => parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThanOrEqual(3);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });
}

test('room demonstrations measure meaningful Chromium V8 ranges', async ({ page }) => {
  await page.coverage.startJSCoverage();
  await openRooms(page);
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  await review(page);
  await page.getByLabel('Texto largo', { exact: true }).check();
  await page.getByLabel('Texto largo', { exact: true }).uncheck();
  for (const room of ['02', '03', '01']) { await conditions(page, room); await page.getByRole('button', { name: 'Volver a salas', exact: true }).click(); }
  for (const state of ['empty', 'loading', 'error', 'partial', 'success', 'available']) {
    await page.getByRole('combobox', { name: 'Lista de muestra', exact: true }).selectOption(state);
    if (['empty', 'loading', 'error'].includes(state)) await page.locator('#list-recovery').click();
  }
  await conditions(page);
  await page.getByRole('combobox', { name: 'Resultado de reserva', exact: true }).selectOption('error');
  await page.locator('#reserve').click();
  await page.getByRole('combobox', { name: 'Resultado de reserva', exact: true }).selectOption('success');
  await page.locator('#reserve').click();
  await page.locator('#ready').click(); await page.locator('#ready').click();
  for (const phase of ['countdown', 'started', 'cancelled', 'released', 'connection-lost', 'before', 'waiting']) {
    await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption(phase);
  }
  for (const read of ['loading', 'partial', 'stale', 'error']) {
    await page.getByRole('combobox', { name: 'Lectura del lobby', exact: true }).selectOption(read);
    await page.locator('#lobby-recovery').click();
  }
  await page.locator('#leave').click(); await page.locator('#find-room').click();
  const entries = (await page.coverage.stopJSCoverage()).filter(entry => entry.url.endsWith('/rooms.js'));
  const functions = entries.flatMap(entry => entry.functions), ranges = functions.flatMap(fn => fn.ranges);
  const covered = ranges.filter(range => range.count > 0).length, percent = covered / ranges.length * 100;
  writeFileSync(`${evidence}/coverage.json`, JSON.stringify({ metric: 'executed V8 function/block ranges; nested ranges counted individually, not line/branch/byte coverage', covered, total: ranges.length, percent, functionsCovered: functions.filter(fn => fn.ranges[0].count > 0).length, functionsTotal: functions.length, uncovered: functions.flatMap(fn => fn.ranges.filter(range => !range.count).map(range => ({ function: fn.functionName, ...range }))), entries }, null, 2));
  expect(entries).toHaveLength(1); expect(percent).toBeGreaterThanOrEqual(80);
});


test('seat diagrams distinguish available occupied and closed places at native size', async ({ page }) => {
  await openRooms(page);
  const available = page.getByRole('article', { name: /Sala 01/ });
  const full = page.getByRole('article', { name: /Sala 02/ });
  const closed = page.getByRole('article', { name: /Sala 03/ });
  await expect(available.locator('.seat-open')).toHaveCount(4);
  await expect(full.locator('.seat-occupied')).toHaveCount(4);
  await expect(closed.locator('.seat-closed')).toHaveCount(4);
  await expect(available).toContainText('0 ocupadas · 4 libres');
  await page.locator('#room-grid').screenshot({ path: `${evidence}/seat-diagrams-actual-size.png` });
  await reserve(page);
  await expect(page.getByRole('list', { name: 'Participantes de ejemplo' })).toContainText('Arepita · Tú');
  await expect(page.locator('#lobby-counts')).toHaveText('1 de 4 plazas · 1 conectado · 0 listos');
  await page.getByRole('button', { name: 'Marcar Listo', exact: true }).click();
  await expect(page.locator('#lobby-counts')).toContainText('1 listo');
  await page.locator('#participant-list').screenshot({ path: `${evidence}/participant-badges-actual-size.png` });
  await expect(page.getByRole('status', { name: 'Momento de la sala' })).toContainText('Falta otra persona conectada');
});

test('uncertain lobby reads keep last confirmed amounts and recover without a new reservation', async ({ page }) => {
  await openRooms(page);
  await reserve(page);
  await review(page);
  const reading = page.getByRole('combobox', { name: 'Lectura del lobby', exact: true });
  for (const [state, phrase] of [['partial', 'No pudimos confirmar toda la sala'], ['stale', 'Última vista confirmada'], ['error', 'No pudimos actualizar tu sala'], ['loading', 'Consultando el estado de tu sala']]) {
    await reading.selectOption(state);
    await expect(page.getByRole('status', { name: 'Lectura de la sala' })).toContainText(phrase);
    if (state === 'stale') await page.screenshot({ path: `${evidence}/lobby-stale-1280.png`, fullPage: true });
    await expect(page.getByRole('button', { name: 'Marcar Listo', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Salir y liberar reserva', exact: true })).toBeDisabled();
    await balance(page, '400', '100');
    await page.getByRole('button', { name: 'Volver a consultar sala', exact: true }).click();
    await expect(page.getByRole('status', { name: 'Lectura de la sala' })).toContainText('Sala de ejemplo actualizada');
    await expect(page.getByRole('button', { name: 'Marcar Listo', exact: true })).toBeEnabled();
    await balance(page, '400', '100');
    await expect(page.getByRole('status', { name: 'Lectura de la sala' })).toBeFocused();
  }
  await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption('connection-lost');
  await balance(page, '500', '0');
  await expect(page.getByRole('button', { name: 'Volver a mi partida', exact: true })).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Buscar otra sala', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption('started');
  await expect(page.getByRole('list', { name: 'Participantes de ejemplo' })).toContainText('Sin conexión · plantel fijado');
  await expect(page.locator('#lobby-seat-diagram .seat-occupied')).toHaveCount(2);
  await expect(page.locator('#lobby-seat-diagram .seat-closed')).toHaveCount(2);
  await expect(page.locator('#lobby-seat-diagram .seat-open')).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Participantes de ejemplo' })).not.toContainText(/@|account_id|user_id/);
  await balance(page, '400', '0');
});


test('reserved participants can read the same saved rules and offer terms without changing their hold or readiness', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openRooms(page);
  await reserve(page);
  await page.getByText('Ver reglas de esta partida', { exact: true }).click();
  const saved = page.locator('#lobby-saved-rules');
  await expect(saved).toBeVisible();
  await expect(saved.locator('p')).toHaveText(await page.locator('#game-rules p').allTextContents());
  await expect(page.getByRole('definition').filter({ hasText: 'De 2 a 4' }).last()).toBeVisible();
  await page.getByRole('button', { name: 'Marcar Listo', exact: true }).click();
  await page.getByText('Ver condiciones guardadas', { exact: true }).click();
  const terms = page.locator('#lobby-saved-terms');
  await expect(terms).toBeVisible();
  for (const meaning of ['180 segundos', 'si todos están listos o se llena la sala', '30 segundos', 'última conexión', 'otra sigue conectada']) {
    await expect(terms).toContainText(meaning);
  }
  await expect(terms.locator('p')).toHaveText(await page.locator('#offer-terms p').allTextContents());
  await expect(page.getByRole('heading', { name: 'Tu plaza está reservada', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Quitar Listo', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#lobby-counts')).toHaveText('1 de 4 plazas · 1 conectado · 1 listo');
  await balance(page, '400', '100');
  await decoded(page);
  await page.screenshot({ path: `${evidence}/lobby-saved-terms-390.png`, fullPage: true });
});
