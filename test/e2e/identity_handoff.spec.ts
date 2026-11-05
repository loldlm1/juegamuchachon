import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const identityReview = process.env.IDENTITY_REVIEW === '1';
if (identityReview && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!identityReview, 'Standalone identity bundle only; opt in with IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_HANDOFF_EVIDENCE_DIR || 'tmp/spec64-74-ui');
if (identityReview) mkdirSync(evidence, { recursive: true });

for (const [account, action, target, heading] of [
  ['signed-out', 'A practicar', './account.html?view=login', 'Qué bueno verte de vuelta'],
  ['signed-out', 'Ver salas para jugar', './account.html?view=login', 'Qué bueno verte de vuelta'],
  ['unverified', 'Ver salas para jugar', './account.html?view=verification&account=unverified', 'Tu correo, un paso más cerca'],
]) {
  test(`${account} ${action} gate connects its actual account next step`, async ({ page }) => {
    await page.goto('/');
    await page.getByText('Revisar estados', { exact: true }).click();
    await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption(account);
    await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Culebreo', exact: true, level: 1 })).toBeVisible();
    await page.getByRole('button', { name: action, exact: true }).click();
    const link = page.getByRole('dialog').getByRole('link', { name: account === 'unverified' ? 'Confirmar correo' : 'Explorar acceso', exact: true });
    await expect(link).toHaveAttribute('href', target);
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(page.locator('.sample-banner')).toBeVisible();
  });
}

test('standalone practice gate connects login without enabling the scene', async ({ page }) => {
  await page.goto('/practice.html');
  await expect(page.locator('#practice-content')).toBeHidden();
  const login = page.locator('#access-gate').getByRole('link', { name: 'Explorar acceso', exact: true });
  await expect(login).toHaveAttribute('href', './account.html?view=login');
  await login.click();
  await expect(page.getByRole('heading', { name: 'Qué bueno verte de vuelta', exact: true })).toBeVisible();
});

test('changing catalog dialogs clears the previous gated next step', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'A practicar', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.getByText('Revisar estados', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('unverified');
  await page.getByRole('button', { name: 'A practicar', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(1);
  await expect(page.getByRole('dialog').getByRole('link')).toHaveAttribute('href', './practice.html?account=unverified');
});

for (const [width, height] of [[1280, 800], [390, 844], [844, 390], [320, 812], [375, 812]]) {
  test(`review entry and assembled local destinations at ${width}x${height}`, async ({ page, browser }) => {
    const errors: string[] = [];
    const resources = new Set<string>();
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { resources.add(request.url()); if (new URL(request.url()).origin !== new URL(process.env.BASE_URL!).origin || request.method() !== 'GET') errors.push(`${request.method()} ${request.url()}`); });
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('requestfailed', request => errors.push(request.url()));
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const entry = page.getByRole('link', { name: 'Revisar paquete visual', exact: true });
    expect((await entry.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await entry.click();
    await expect(page.getByRole('heading', { name: 'Una mirada al paquete completo', exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('500 16px Montserrat'))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('link', { name: 'Saltar a la revisión', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await page.getByRole('main').evaluate(element => (element as HTMLElement).blur());
    const destinations = await page.locator('main a[href$=".html"], main a[href*=".html?"]').evaluateAll(links => links.map(link => (link as HTMLAnchorElement).getAttribute('href')!));
    expect(destinations.length).toBeGreaterThanOrEqual(10);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${evidence}/review-${width}x${height}.png`, fullPage: true });
    for (const destination of destinations) {
      const response = await page.goto(new URL(destination, `${process.env.BASE_URL}/review.html`).href);
      expect(response?.status(), destination).toBe(200);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(image => image.decode()));
      });
      expect(await page.locator('h1').count(), destination).toBeGreaterThan(0);
    }
    writeFileSync(`${evidence}/runtime-${width}x${height}.json`, JSON.stringify({ browser: browser.version(), viewport: { width, height }, baseURL: process.env.BASE_URL, destinations, resources: [...resources].sort(), errors, font: 'Local Montserrat loaded; images decoded on every destination' }, null, 2));
    expect(errors).toEqual([]);
  });
}
