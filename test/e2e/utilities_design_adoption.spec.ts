import { execFileSync } from 'node:child_process';
import { expect, test } from './support/private';
import { passwordLogin } from './support/player';

test.setTimeout(100_000);
test.skip(process.env.E2E_DATABASE !== 'juegamuchachon_e2e_spec148_t11' || process.env.E2E_PORT !== '4044' || process.env.E2E_REBULU !== '1' || process.env.E2E_RECOVERY !== '0', 'Requires the owned T11 real utility harness.');

let seededMatch: string | undefined;
test.afterEach(() => {
  if (seededMatch) {
    execFileSync('bin/e2e-mix', ['run', '-r', 'test/e2e/support/utilities_adoption_fixture.exs', '-e', `Juegamuchachon.UtilitiesAdoptionBrowserFixture.cleanup("${seededMatch}")`], { stdio: ['ignore', 'pipe', 'pipe'] });
    seededMatch = undefined;
  }
});

for (const width of [1280, 320]) {
  test(`actual bounded activity, private receipt and scoped signed ranking at ${width}px`, async ({ page, browser, baseURL }) => {
    const output = execFileSync('bin/e2e-mix', ['run', '-r', 'test/support/fixtures/accounts_fixtures.ex', '-r', 'test/e2e/support/utilities_adoption_fixture.exs', '-e', 'Juegamuchachon.UtilitiesAdoptionBrowserFixture.seed()'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const receipt = JSON.parse(output.match(/UTILITY_ADOPTION:(\{[^\n]+\})/)![1]);
    seededMatch = receipt.match;
    console.log('T11_BROWSER', browser.version(), `${width}x900`, 'reduced-motion');
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await passwordLogin(page, receipt.own);
    await page.goto('/saldo');
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await expect(page.locator('.site-header')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Ir al contenido', exact: true })).toBeFocused();
    await expect(page.locator('link[rel=stylesheet]')).toHaveCount(1);
    await expect(page.locator('link[rel=stylesheet]')).toHaveAttribute('href', /player\.css/);
    await expect(page.locator('#available-balance')).toHaveText('1.014,50 chapitas');
    await expect(page.locator('#wallet-movements > li')).toHaveCount(25);
    const recentMovements = await page.locator('#wallet-movements').innerText();
    await page.locator('#wallet-older').click();
    await expect(page.locator('#wallet-history')).toContainText('Fin de esta consulta');
    await expect(page.locator('#wallet-history')).toContainText('no determina tu saldo');
    expect(recentMovements + await page.locator('#wallet-movements').innerText()).toContain('86,50 chapitas');
    await page.locator('#wallet-refresh').click();
    await expect(page.locator('#wallet-movements > li')).toHaveCount(25);
    await page.locator('#recharge-amount').fill('1,25');
    await page.locator('#recharge-form button').click();
    await expect(page.locator('#recharge-amount')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#recharge-amount')).toHaveAttribute('aria-describedby', /recharge-amount-errors/);
    await expect(page.locator('#available-balance')).toHaveText('1.014,50 chapitas');
    await page.locator('#recharge-amount').fill('2');
    await page.locator('#recharge-form button').click();
    await expect(page.locator('#available-balance')).toHaveText('1.016,50 chapitas');
    await page.locator('#withdrawal-amount').fill('0,25');
    await page.locator('#withdrawal-form button').click();
    await expect(page.locator('#wallet-movements')).toContainText('Retiro simulado');
    await expect(page.locator('#wallet-current')).toContainText('máximo de 50 en seguimiento');
    await page.locator('#wallet-current-refresh').focus();
    expect(await page.locator('#wallet-current-refresh').evaluate(node => getComputedStyle(node).outlineStyle)).not.toBe('none');
    for (const control of await page.locator('main button, main input:not([type=hidden])').all()) {
      if (await control.isVisible()) expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('main').screenshot({ path: `docs/work/spec148/evidence/t11-wallet-${width}.png` });
    await page.goto(`/partidas/${receipt.match}/resultado`);
    await expect(page.locator('#match-result')).toHaveAttribute('data-finality', 'settled');
    await expect(page.locator('#match-prize')).toHaveText('86,50 chapitas');
    await expect(page.locator('#match-net')).toHaveText('-13,50 chapitas');
    await expect(page.locator('#result-players')).toContainText('puesto compartido');
    await expect(page.locator('main')).toContainText('recuperación parcial con pérdida neta');
    for (const link of await page.locator('main a').all()) {
      if (await link.isVisible()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await page.locator('#result-refresh').click();
    await expect(page.locator('#match-net')).toHaveText('-13,50 chapitas');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('main').screenshot({ path: `docs/work/spec148/evidence/t11-result-${width}.png` });
    await page.locator('#result-ranking').click();
    await expect(page.locator('#ranking')).toHaveAttribute('data-game', 'rebulu');
    await expect(page.locator('#ranking-own')).toContainText('Pérdida neta acumulada');
    await expect(page.locator('#ranking-own')).toContainText('-13,50 chapitas');
    await expect(page.locator('#ranking-top')).toContainText(receipt.winner);
    await expect(page.locator('#ranking-top')).not.toContainText(receipt.own);
    await page.locator('#ranking-historical').click();
    await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'historical');
    await page.locator('#ranking-game-bolas').click();
    await expect(page.locator('#ranking')).toHaveAttribute('data-game', 'que-bolas');
    await expect(page.locator('#ranking-own-empty')).toBeVisible();
    await page.locator('#ranking-game-rebulu').click();
    await page.locator('#ranking-daily').click();
    await expect(page.locator('#ranking-period')).toContainText('Hora de Caracas');
    await page.locator('#ranking-own').screenshot({ path: `docs/work/spec148/evidence/t11-ranking-own-${width}.png` });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const publicContext = await browser.newContext({ baseURL, locale: 'es-VE', viewport: { width, height: 900 } });
    try {
      const publicPage = await publicContext.newPage();
      await publicPage.goto('/ranking?game=rebulu&period=historical');
      await expect(publicPage.locator('#ranking-top')).toContainText(receipt.winner);
      await expect(publicPage.locator('#ranking-own')).toHaveCount(0);
      await expect(publicPage.locator('main')).not.toContainText(receipt.own);
      await publicPage.goto(`/partidas/${receipt.match}/resultado`);
      await expect(publicPage).toHaveURL(/\/users\/log-in$/);
    } finally { await publicContext.close(); }
    await page.goto('/practica/rebulu');
    await expect(page.locator('head link[rel=stylesheet]')).toHaveCount(1);
    await expect(page.locator('head link[rel=stylesheet]')).toHaveAttribute('href', /app\.css/);
    await expect(page.locator('link[href$=\"rebulu.css\"]')).toHaveCount(1);
    await page.goto('/saldo');
    await expect(page.locator('link[rel=stylesheet]')).toHaveAttribute('href', /player\.css/);
    await expect.poll(() => page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px Montserrat'); })).toBe(true);
    expect(errors).toEqual([]);
  });
}
