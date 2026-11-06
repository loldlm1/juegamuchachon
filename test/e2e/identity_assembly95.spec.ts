import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW requires BASE_URL');
test.skip(!enabled, 'Standalone local identity package only');
const evidence = resolve(process.env.IDENTITY_ASSEMBLY_EVIDENCE_DIR || 'tmp/spec83-95');
if (enabled) mkdirSync(evidence, { recursive: true });
const root = (page: Page) => page.locator('#detail-ranking');
const summary = (page: Page) => root(page).locator('[data-ranking="summary"]');
const own = (page: Page) => root(page).getByRole('region', { name: 'Tu resultado en el ranking' });
async function controls(page: Page) { await page.getByText('Revisar estados', { exact: true }).click(); }
async function account(page: Page, value = 'signed-in') { await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption(value); }
async function scenario(page: Page, value: string) {
  await page.getByRole('combobox', { name: 'Escenario sintético del ranking', exact: true }).selectOption(value);
  await page.getByRole('button', { name: 'Cargar escenario del ranking', exact: true }).click();
}
const reads = (page: Page) => page.evaluate(() => (window as any).catalogRankingReview.reads);

test('Culebreo detail embeds the complete selected ranking with its actual account identity', async ({ page }) => {
  await page.goto('/#culebreo');
  await expect(summary(page)).toHaveText('12 de 14');
  await expect(root(page).locator('[data-ranking="rows"] tr')).toHaveCount(10);
  await expect(own(page)).toContainText('Sin sesión de ejemplo');
  await expect(own(page).locator('[data-ranking="own-net"]')).toHaveText('—');
  await controls(page); await account(page);
  await expect(page.locator('#account-button')).toHaveText('Arepita');
  await expect(own(page)).toContainText('Arepita · Tú');
  await expect(own(page)).toContainText('+10,00');
  await expect(own(page)).toContainText('Puesto 12');
  await expect(own(page)).toContainText('Fuera de los diez');
  await expect(root(page)).toContainText('America/Caracas');
  await expect(root(page).locator('[data-ranking="range"]')).toContainText('02/11/2026 al 08/11/2026');
  await page.getByLabel('Texto largo', { exact: true }).check();
  await expect(own(page)).toContainText('ArepitaConQuesoYGuasacacaDelÁvila · Tú');
  await expect(page.locator('#account-button')).toHaveText('ArepitaConQuesoYGuasacacaDelÁvila');
  await expect(root(page).getByRole('cell', { name: 'ArepitaConQuesoYGuasacacaDelÁvila', exact: true })).toHaveCount(0);
  await scenario(page, 'four');
  await expect(root(page).locator('tr[data-own="true"] td:first-of-type')).toHaveText('ArepitaConQuesoYGuasacacaDelÁvilaTú');
});

test('embedded full sums, population, own result and recovery remain one atomic read', async ({ page }) => {
  await page.goto('/#culebreo'); await controls(page); await account(page); await scenario(page, 'four');
  await expect(summary(page)).toHaveText('2 de 4');
  await expect(root(page).locator('[data-ranking="rows"] td:first-of-type')).toHaveText(['Bocadito', 'ArepitaTú']);
  await expect(own(page)).toContainText('Puesto 2');
  const stamp = await root(page).locator('[data-ranking="last"]').textContent();
  for (const outcome of ['partial', 'unknown', 'mismatch', 'error']) {
    await page.getByRole('combobox', { name: 'Próxima lectura del ranking', exact: true }).selectOption(outcome);
    await root(page).getByRole('button', { name: 'Actualizar ranking', exact: true }).click();
    await expect(root(page).locator('[data-ranking="feedback"]')).toContainText('datos anteriores');
    await expect(summary(page)).toHaveText('2 de 4');
    await expect(root(page).locator('[data-ranking="last"]')).toHaveText(stamp!);
  }
  await root(page).screenshot({ path: resolve(evidence, 'detail-ranking-stale.png') });
  await root(page).getByRole('button', { name: 'Hoy', exact: true }).click();
  await expect(root(page).getByRole('region', { name: 'Lectura no disponible' })).toBeVisible();
  await expect(summary(page)).toBeHidden(); await expect(own(page)).toBeHidden();
  await root(page).screenshot({ path: resolve(evidence, 'detail-ranking-unavailable.png') });
  await page.getByRole('combobox', { name: 'Próxima lectura del ranking', exact: true }).selectOption('ready');
  await root(page).getByRole('button', { name: 'Volver a intentar', exact: true }).click();
  await expect(summary(page)).toHaveText('2 de 4');
});

test('detail entry, selection and manual reads coalesce without polling or identity races', async ({ page }) => {
  await page.clock.install(); await page.goto('/'); expect(await reads(page)).toBe(0);
  await controls(page); await account(page);
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await expect(summary(page)).toHaveText('12 de 14'); expect(await reads(page)).toBe(1);
  await root(page).getByRole('button', { name: 'Esta semana', exact: true }).click();
  await page.getByLabel('Texto largo', { exact: true }).check();
  await page.clock.fastForward(120000); expect(await reads(page)).toBe(1);
  await page.getByRole('combobox', { name: 'Próxima lectura del ranking', exact: true }).selectOption('deferred');
  for (const name of ['Hoy', 'Histórico', 'Hoy']) await root(page).getByRole('button', { name, exact: true }).click();
  expect(await reads(page)).toBe(4);
  await page.evaluate(() => (window as any).catalogRankingReview.release(0));
  await expect(summary(page)).toBeHidden();
  await page.evaluate(() => (window as any).catalogRankingReview.release(1));
  await expect(summary(page)).toHaveText('12 de 14');
  const cutoff = await root(page).locator('[data-ranking="cutoff"]').textContent();
  await page.evaluate(() => (window as any).catalogRankingReview.release(0));
  await expect(root(page).locator('[data-ranking="cutoff"]')).toHaveText(cutoff!);
  await root(page).getByRole('button', { name: 'Actualizar ranking', exact: true }).click();
  await expect(root(page).getByRole('button', { name: 'Actualizar ranking', exact: true })).toBeDisabled();
  await account(page, 'signed-out');
  await page.evaluate(() => (window as any).catalogRankingReview.release(0));
  await expect(summary(page)).toBeHidden();
  await page.evaluate(() => (window as any).catalogRankingReview.release(0));
  await expect(summary(page)).toHaveText('12 de 14');
  await expect(own(page)).toContainText('Sin sesión de ejemplo');
  await expect(own(page).locator('[data-ranking="own-net"]')).toHaveText('—');
});

test('ranking inspection suspends the one preview and navigation preserves deliberate pause', async ({ page }) => {
  await page.goto('/'); await controls(page); await account(page);
  await page.locator('#catalog-preview').scrollIntoViewIfNeeded();
  await expect(page.locator('#catalog-preview')).toHaveAttribute('data-mode', 'running');
  await page.getByRole('button', { name: 'Pausar vista previa', exact: true }).click();
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await expect(page.locator('#detail-preview-slot #catalog-preview')).toHaveCount(1);
  await expect(page.locator('#catalog-preview')).toHaveAttribute('data-mode', 'paused');
  await page.getByRole('button', { name: 'Reanudar vista previa', exact: true }).click();
  await expect(page.locator('#catalog-preview')).toHaveAttribute('data-mode', 'running');
  await root(page).locator('[data-ranking="summary"]').scrollIntoViewIfNeeded();
  await expect(page.locator('#catalog-preview')).toHaveAttribute('data-mode', 'suspended');
  const count = await reads(page);
  await root(page).getByRole('link', { name: 'Explorar juegos', exact: true }).click();
  await expect(page.locator('#account-button')).toHaveText('Arepita');
  await page.locator('#catalog-preview').scrollIntoViewIfNeeded();
  await expect(page.locator('#catalog-preview-slot #catalog-preview')).toHaveCount(1);
  await expect(page.locator('#catalog-preview')).toHaveAttribute('data-mode', 'running');
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  expect(await reads(page)).toBe(count);
});

for (const [width, height] of [[1280,800],[390,844],[844,390],[320,812],[375,812]]) test(`assembled long detail at ${width}x${height} preserves exact values, focus and targets`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.keyboard.press('Tab'); await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page.locator('#main')).toBeFocused();
  await controls(page); await account(page); await page.getByLabel('Texto largo', { exact: true }).check();
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await expect(page.locator('#detail-title')).toBeFocused();
  await expect(summary(page)).toHaveText('12 de 14');
  await page.locator('.review-tools details').evaluate((node: HTMLDetailsElement) => { node.open = false; });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => { (document.activeElement as HTMLElement)?.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); });
  await page.screenshot({ path: resolve(evidence, `detail-long-${width}x${height}.png`), fullPage: true });
  await page.locator('.review-tools details').evaluate((node: HTMLDetailsElement) => { node.open = true; });
  await scenario(page, 'large'); await page.locator('.review-tools details').evaluate((node: HTMLDetailsElement) => { node.open = false; });
  await expect(root(page).locator('.ranking-amount')).toHaveText(['+1.650.000.000,00', '+1.650.000.000,00']);
  await expect(root(page).locator('[data-ranking="rows"] th')).toHaveText(['1 · empate', '1 · empate']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => { (document.activeElement as HTMLElement)?.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); });
  await page.screenshot({ path: resolve(evidence, `detail-ranking-large-${width}x${height}.png`), fullPage: true });
  await page.keyboard.press('Tab');
  for (const control of await root(page).locator('button:visible:not(:disabled),a:visible,summary:visible').all()) {
    const box = (await control.boundingBox())!; expect(box.height).toBeGreaterThanOrEqual(44); expect(box.width).toBeGreaterThanOrEqual(44);
    await control.focus(); const outline = await control.evaluate(element => getComputedStyle(element).outlineStyle); expect(outline).not.toBe('none');
  }
  const ratios = await root(page).locator('.ranking-game,.ranking-time-note,[data-ranking="summary"],.ranking-amount,[data-ranking="own-name"],.own-net,[data-ranking="feedback"],.button').evaluateAll(elements => elements.map(element => {
    const rgba = (s: string) => s.match(/[\d.]+/g)!.map(Number);
    const lum = (rgb: number[]) => rgb.slice(0,3).map(v => v/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4).reduce((sum,v,i) => sum+v*[.2126,.7152,.0722][i],0);
    let node: Element | null = element; while (node && rgba(getComputedStyle(node).backgroundColor)[3] === 0) node = node.parentElement;
    const a = lum(rgba(getComputedStyle(element).color)), b = lum(rgba(getComputedStyle(node!).backgroundColor));
    return { text: element.textContent, ratio: (Math.max(a,b)+.05)/(Math.min(a,b)+.05) };
  }));
  for (const ratio of ratios) expect(ratio.ratio, ratio.text!).toBeGreaterThanOrEqual(4.5);
  writeFileSync(resolve(evidence, `detail-contrast-${width}x${height}.json`), JSON.stringify(ratios, null, 2));
});

test('assembled catalog, detail and utility reads use local GET resources without storage or runtime errors', async ({ page }) => {
  const errors: string[] = [], requests: string[] = [];
  await page.addInitScript(() => {
    (window as any).storageWrites = [];
    for (const method of ['setItem','removeItem','clear']) {
      const original = (Storage.prototype as any)[method];
      (Storage.prototype as any)[method] = function (...args: any[]) { (window as any).storageWrites.push(method); return original.apply(this,args); };
    }
  });
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', r => errors.push(r.url())); page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.on('request', r => { if (r.method() !== 'GET' || new URL(r.url()).origin !== new URL(process.env.BASE_URL!).origin) requests.push(`${r.method()} ${r.url()}`); });
  for (const destination of ['/', '/#culebreo', '/ranking.html', '/chapitas.html?account=signed-in', '/account.html?view=login']) {
    await page.goto(destination); await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
    expect(await page.evaluate(() => (window as any).storageWrites)).toEqual([]);
  }
  expect(await page.context().cookies()).toEqual([]); expect(errors).toEqual([]); expect(requests).toEqual([]);
  writeFileSync(resolve(evidence, 'runtime-safety.json'), JSON.stringify({ errors, unintendedRequests: requests, storageWrites: [], cookies: [], browser: page.context().browser()!.version() }, null, 2));
});
