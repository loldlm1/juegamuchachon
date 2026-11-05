import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!enabled, 'Standalone identity bundle only; set IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_RESULTS_EVIDENCE_DIR || 'tmp/spec64-69-evidence');
if (enabled) mkdirSync(evidence, { recursive: true });

async function review(page: Page) { await page.getByText('Revisar estados', { exact: true }).click(); }
async function result(page: Page, state: string) { await page.getByRole('combobox', { name: 'Resultado de muestra', exact: true }).selectOption(state); }
async function data(page: Page, state: string) { await page.getByRole('combobox', { name: 'Datos de muestra', exact: true }).selectOption(state); }
async function decoded(page: Page) { await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); }); }
async function readable(target: Locator, property = 'color') {
  return target.evaluate((element, property) => {
    const context = document.createElement('canvas').getContext('2d')!;
    const pixel = (color: string) => { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data].map(value => value / 255); };
    const over = (front: number[], back: number[]) => { const alpha = front[3] + back[3] * (1 - front[3]); return [0, 1, 2].map(i => (front[i] * front[3] + back[i] * back[3] * (1 - front[3])) / (alpha || 1)).concat(alpha); };
    const luminance = (color: number[]) => { const c = color.slice(0, 3).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return c[0] * .2126 + c[1] * .7152 + c[2] * .0722; };
    let background = [0, 0, 0, 0];
    for (let node: Element | null = property === 'outlineColor' ? element.parentElement : element; node; node = node.parentElement) { background = over(background, pixel(getComputedStyle(node).backgroundColor)); if (background[3] === 1) break; }
    const foreground = luminance(over(pixel(getComputedStyle(element)[property as 'color']), background)), back = luminance(background);
    return (Math.max(foreground, back) + .05) / (Math.min(foreground, back) + .05);
  }, property);
}

test('catalog Ranking opens the real local ranking master', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ranking', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ranking de ganancias', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/ranking\.html/);
  await expect(page.getByText('Beneficio neto acumulado', { exact: false }).first()).toBeVisible();
});

test('competition end opens the later pending receipt without confirming settlement', async ({ page }) => {
  await page.goto('/competition.html');
  await expect(page.getByRole('heading', { name: 'Volviendo a tu partida', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByText('Revisar competencia', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Momento de muestra', exact: true }).selectOption('ended');
  await page.getByRole('link', { name: 'Ver estado del resultado', exact: true }).click();
  await expect(page).toHaveURL(/results\.html\?state=pending/);
  await expect(page.getByRole('region', { name: 'Tu resultado' })).toContainText('Liquidación pendiente');
  await expect(page.getByTestId('prize')).toHaveText('Por confirmar');
  await page.getByRole('button', { name: 'Volver a consultar', exact: true }).click();
  await expect(page.getByTestId('net')).toHaveText('Por confirmar');
});

test('receipt reconciles entry prize net and the complete source payout', async ({ page }) => {
  await page.goto('/results.html');
  const summary = page.getByRole('region', { name: 'Tu resultado' });
  await expect(summary).toContainText('Beneficio neto positivo');
  await expect(page.getByTestId('entry')).toHaveText('100,00');
  await expect(page.getByTestId('prize')).toHaveText('122,00');
  await expect(page.getByTestId('net')).toHaveText('+22,00');
  await expect(page.getByRole('table', { name: 'Clasificación de la partida' })).toContainText('98,00');
  await expect(page.getByTestId('pot')).toHaveText('400,00');
  await expect(page.getByTestId('fee')).toHaveText('60,00');
  await expect(page.getByTestId('pool')).toHaveText('340,00');
  await review(page);
  await result(page, 'partial');
  await expect(summary).toContainText('Recuperación parcial de la entrada');
  await expect(page.getByTestId('prize')).toHaveText('98,00');
  await expect(page.getByTestId('net')).toHaveText('−2,00');
  await expect(summary).toContainText('Pérdida neta');
  await expect(summary).not.toContainText(/¡Ganaste|Beneficio neto positivo/);
});

test('occupied tie prizes and a valid zero-fee tie keep exact hundredths', async ({ page }) => {
  await page.goto('/results.html?state=tied');
  const rows = page.getByRole('table', { name: 'Clasificación de la partida' }).locator('tbody tr');
  await expect(rows.locator('th')).toHaveText(['1', '2 · empate', '2 · empate', '4']);
  await expect(page.getByTestId('prize')).toHaveText('86,50');
  await expect(page.getByTestId('net')).toHaveText('−13,50');
  await expect(page.getByText('98,00 + 75,00 = 173,00; entre 2: 86,50 por persona.', { exact: true })).toBeVisible();
  await review(page);
  await result(page, 'zero');
  await expect(page.getByRole('region', { name: 'Tu resultado' })).toContainText('Sin beneficio ni pérdida');
  await expect(page.getByTestId('prize')).toHaveText('100,00');
  await expect(page.getByTestId('net')).toHaveText('0,00');
  await expect(page.getByTestId('fee')).toHaveText('0,00');
  await expect(page.getByText('Condiciones de esta muestra: 2 participantes, entrada de 100,00 y comisión de 0%.', { exact: true })).toBeVisible();
});

test('pending review and interruption refund never impersonate a settled prize', async ({ page }) => {
  await page.goto('/results.html?state=pending');
  const summary = page.getByRole('region', { name: 'Tu resultado' });
  await expect(summary).toContainText('Liquidación pendiente');
  await expect(page.getByTestId('prize')).toHaveText('Por confirmar');
  await expect(page.getByTestId('net')).toHaveText('Por confirmar');
  await expect(page.getByRole('table', { name: 'Clasificación de la partida' })).not.toBeVisible();
  await page.getByRole('button', { name: 'Volver a consultar', exact: true }).click();
  await expect(summary).toContainText('Liquidación pendiente');
  await expect(page.getByRole('status', { name: 'Consulta del resultado' })).toContainText('Sigue pendiente');
  await review(page);
  await result(page, 'review');
  await expect(summary).toContainText('Resultado en revisión');
  await expect(summary).toContainText('No hay una liquidación confirmada');
  await result(page, 'refund');
  await expect(summary).toContainText('Entrada devuelta completa');
  await expect(page.getByTestId('refund')).toHaveText('100,00');
  await expect(page.getByTestId('prize')).toHaveText('No aplica');
  await expect(page.getByTestId('net')).toHaveText('0,00');
  await expect(summary).toContainText('sin comisión');
  await expect(page.locator('#settled-content')).not.toBeVisible();
});

test('receipt and ranking data states offer bounded recovery without fake settlement', async ({ page }) => {
  for (const route of ['results.html?state=pending', 'ranking.html']) {
    await page.goto(`/${route}`);
    await review(page);
    for (const [state, title] of [['loading', 'Cargando la muestra…'], ['error', 'No pudimos mostrar los datos'], ['unavailable', 'Estos datos no están disponibles']]) {
      await data(page, state);
      await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
      await expect(page.locator('#data-content')).not.toBeVisible();
      await page.getByRole('button', { name: 'Volver a mostrar la muestra', exact: true }).click();
      await expect(page.locator('#data-content')).toBeVisible();
    }
    await data(page, 'partial');
    await expect(page.getByRole('status', { name: 'Estado de los datos' })).toContainText('Vista parcial');
    if (route.startsWith('results')) await expect(page.getByTestId('net')).toHaveText('Por confirmar');
    else await expect(page.locator('#ranking-table tbody tr')).toHaveCount(2);
    await page.getByRole('button', { name: 'Ver la muestra completa', exact: true }).click();
    await expect(page.getByRole('status', { name: 'Estado de los datos' })).toContainText('Muestra completa');
  }
});

test('daily weekly tied ranks own position and empty periods preserve ranking meaning', async ({ page }) => {
  await page.goto('/ranking.html');
  await expect(page.getByRole('button', { name: 'Hoy', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#period-copy')).toContainText('05/11/2026');
  await expect(page.locator('#ranking-table tbody th')).toHaveText(['1', '2 · empate', '2 · empate', '4', '5', '6', '7', '8', '9', '10']);
  await expect(page.getByRole('region', { name: 'Tu posición' })).toContainText('Puesto 12');
  await expect(page.getByRole('region', { name: 'Tu posición' })).toContainText('−55,00');
  await page.getByRole('button', { name: 'Esta semana', exact: true }).click();
  await expect(page.locator('#period-copy')).toContainText('02/11/2026 al 08/11/2026');
  await expect(page.locator('#period-copy')).toContainText('America/Caracas');
  await expect(page.locator('#ranking-rules')).toContainText('La semana empieza el lunes');
  await expect(page.locator('#ranking-rules')).toContainText('fecha de finalización');
  await expect(page.locator('#ranking-rules')).toContainText('no el saldo disponible');
  await decoded(page);
  await page.screenshot({ path: resolve(evidence, 'ranking-weekly-1280.png'), fullPage: true });
  await review(page);
  await data(page, 'empty');
  await expect(page.getByRole('heading', { name: 'Todavía no hay partidas liquidadas', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Tu posición' })).toContainText('Aún no tienes partidas liquidadas');
  await page.evaluate(() => scrollTo({ top: 0, left: 0, behavior: 'instant' }));
  await page.screenshot({ path: resolve(evidence, 'ranking-empty-1280.png'), fullPage: true });
  await page.getByRole('button', { name: 'Volver a mostrar la muestra', exact: true }).click();
  await expect(page.locator('#ranking-table')).toBeVisible();
});

for (const viewport of [{ width: 320, height: 812 }, { width: 375, height: 812 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 800 }]) {
  test(`results and rankings fit long content at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const route of ['results', 'ranking']) {
      await page.goto(`/${route}.html`);
      await review(page);
      await page.getByLabel('Texto y cifras largas', { exact: true }).check();
      await decoded(page);
      const explanation = route === 'results' ? '#result-explanation, #conditions-copy, .table-explanation' : '.ranking-rules p';
      const bodySizes = await page.locator(explanation).evaluateAll(nodes => nodes.map(node => parseFloat(getComputedStyle(node).fontSize)));
      expect(bodySizes.every(size => size >= 14), 'Essential financial explanations follow the shared body minimum').toBe(true);
      if (route === 'results') {
        const netLines = await page.getByTestId('net').evaluate(node => node.clientHeight / parseFloat(getComputedStyle(node).lineHeight));
        expect(netLines, 'The complete long net amount stays on one readable line').toBeLessThan(1.1);
      } else {
        const lines = await page.locator('#ranking-table tbody td:last-child').evaluateAll(nodes => nodes.map(node => { const range = document.createRange(); range.selectNodeContents(node.firstChild!); return range.getClientRects().length; }));
        expect(lines.every(count => count === 1), 'Ranking amounts keep their complete hundredths on one line').toBe(true);
        const tieLabels = await page.locator('#ranking-table tbody th').evaluateAll(nodes => nodes.filter(node => node.textContent!.includes('empate')).map(node => {
          const text = node.firstChild!;
          const start = text.textContent!.indexOf('empate');
          const range = document.createRange();
          range.setStart(text, start); range.setEnd(text, start + 6);
          return range.getClientRects().length;
        }));
        expect(tieLabels).toHaveLength(2);
        expect(tieLabels.every(count => count === 1), 'The tie label stays readable as a complete word').toBe(true);
      }
      await expect(page.getByRole('heading', { name: route === 'results' ? 'Cada chapita, clara' : 'Ranking de ganancias', exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const sizes = await page.locator('a:visible, button:visible, select:visible, summary:visible, .checkbox-label:visible').evaluateAll(nodes => nodes.map(node => ({ text: node.textContent, height: node.getBoundingClientRect().height })));
      for (const control of sizes) expect(control.height, `${control.text}: touch height`).toBeGreaterThanOrEqual(44);
      await page.locator('#long-form summary').focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('#long-form p').first()).toBeVisible();
      const contrasts = {};
      for (const selector of ['h1', '.specimen-label', 'td small', '#long-form p', '.button.primary']) {
        const sample = page.locator(selector).first();
        if (await sample.isVisible()) { contrasts[selector] = await readable(sample); expect(contrasts[selector]).toBeGreaterThanOrEqual(4.5); }
      }
      writeFileSync(resolve(evidence, `${route}-contrast-${viewport.width}x${viewport.height}.json`), JSON.stringify(contrasts, null, 2));
      await page.evaluate(() => scrollTo({ top: 0, left: 0, behavior: 'instant' }));
      await page.screenshot({ path: resolve(evidence, `${route}-long-${viewport.width}x${viewport.height}.png`), fullPage: true });
      const fit = await page.locator('td, th, dd, #long-form p').evaluateAll(nodes => nodes.filter(node => (node as HTMLElement).offsetWidth > 0).every(node => node.scrollWidth <= node.clientWidth + 1));
      expect(fit).toBe(true);
    }
  });
}

test('keyboard touch status contrasts and local GET-only behavior are observable', async ({ page, browser }) => {
  test.setTimeout(60000);
  const errors: string[] = [], requests: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(`Failed request: ${request.url()}`));
  page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`); });
  page.on('request', request => { if (request.method() !== 'GET' || new URL(request.url()).origin !== new URL(process.env.BASE_URL!).origin) requests.push(request.url()); });
  await page.goto('/results.html');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saltar al contenido', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await review(page);
  const colors = [];
  for (const state of ['settled', 'partial', 'zero', 'pending', 'review', 'refund']) {
    await result(page, state);
    const sample = await page.locator('#result-status').evaluate(node => ({ state: node.textContent, fg: getComputedStyle(node).color, bg: getComputedStyle(node).backgroundColor }));
    const contrast = await readable(page.locator('#result-status')); expect(contrast).toBeGreaterThanOrEqual(4.5);
    colors.push({ ...sample, contrast });
    await expect(page.locator('#result-summary')).toHaveAttribute('aria-describedby', 'result-explanation');
    await page.evaluate(() => scrollTo({ top: 0, left: 0, behavior: 'instant' }));
    await page.screenshot({ path: resolve(evidence, `receipt-${state}-390x844.png`), fullPage: true });
  }
  await page.locator('#result-state').focus(); await page.keyboard.press('Tab');
  await expect(page.locator('#data-state')).toBeFocused();
  const focus = await readable(page.locator('#data-state'), 'outlineColor'); expect(focus).toBeGreaterThanOrEqual(3);
  const border = await readable(page.locator('#data-state'), 'borderTopColor'); expect(border).toBeGreaterThanOrEqual(3);
  writeFileSync(resolve(evidence, 'nontext-contrast.json'), JSON.stringify({ focus, border }, null, 2));
  writeFileSync(resolve(evidence, 'status-colors.json'), JSON.stringify(colors, null, 2));
  await decoded(page);
  expect(errors).toEqual([]); expect(requests).toEqual([]);
  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const touchPage = await touch.newPage();
  await touchPage.goto(`${process.env.BASE_URL}/ranking.html`);
  await touchPage.getByRole('button', { name: 'Esta semana', exact: true }).tap();
  await expect(touchPage.getByRole('button', { name: 'Esta semana', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await touch.close();
});

test('new shared results script has measured V8 executable coverage', async ({ page }) => {
  test.setTimeout(60000);
  await page.coverage.startJSCoverage();
  await page.goto('/results.html?state=unknown');
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  await review(page);
  for (const state of ['settled', 'partial', 'tied', 'zero', 'pending', 'review', 'refund']) {
    await result(page, state);
    await page.getByLabel('Texto y cifras largas', { exact: true }).check();
    await page.getByLabel('Texto y cifras largas', { exact: true }).uncheck();
    if (['pending', 'review'].includes(state)) await page.getByRole('button', { name: 'Volver a consultar', exact: true }).click();
  }
  for (const state of ['loading', 'error', 'unavailable', 'empty', 'partial', 'success']) {
    await data(page, state);
    const action = page.getByRole('button', { name: /Volver a mostrar la muestra|Ver la muestra completa/ });
    if (await action.isVisible()) await action.click();
  }
  const receiptCoverage = await page.coverage.stopJSCoverage();
  await page.coverage.startJSCoverage();
  await page.goto('/ranking.html?period=weekly');
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  await review(page);
  for (const period of ['Hoy', 'Esta semana']) await page.getByRole('button', { name: period, exact: true }).click();
  await page.getByLabel('Texto y cifras largas', { exact: true }).check();
  for (const state of ['loading', 'error', 'unavailable', 'empty', 'partial', 'success']) {
    await data(page, state);
    const action = page.getByRole('button', { name: /Volver a mostrar la muestra|Ver la muestra completa/ });
    if (await action.isVisible()) await action.click();
  }
  const scripts = [...receiptCoverage, ...await page.coverage.stopJSCoverage()].filter(entry => entry.url.endsWith('/results.js'));
  const rangeCounts = new Map<string, number>(), functionCounts = new Map<string, number>();
  for (const script of scripts) for (const fn of script.functions) {
    const root = fn.ranges[0], key = `${root.startOffset}:${root.endOffset}`;
    functionCounts.set(key, (functionCounts.get(key) || 0) + root.count);
    for (const range of fn.ranges) {
      const key = `${range.startOffset}:${range.endOffset}`;
      rangeCounts.set(key, (rangeCounts.get(key) || 0) + range.count);
    }
  }
  const report = { metric: 'Union of source-identical V8 nested function/block offsets from separate receipt and ranking sessions; not line, branch or byte coverage', browserVersion: page.context().browser()!.version(), executedRanges: [...rangeCounts.values()].filter(count => count > 0).length, totalRanges: rangeCounts.size, executedFunctions: [...functionCounts.values()].filter(count => count > 0).length, totalFunctions: functionCounts.size, uncoveredRanges: [...rangeCounts].filter(([, count]) => count === 0).map(([offsets]) => offsets), scripts };
  writeFileSync(resolve(evidence, 'coverage.json'), JSON.stringify(report, null, 2));
  expect(report.totalRanges).toBeGreaterThan(0);
  expect(scripts).toHaveLength(2);
  expect(scripts[0].source).toBe(scripts[1].source);
  expect(report.executedRanges / report.totalRanges).toBeGreaterThanOrEqual(.8);
  expect(report.executedFunctions / report.totalFunctions).toBeGreaterThanOrEqual(.8);
});
