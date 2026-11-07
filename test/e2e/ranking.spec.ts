import {execFileSync} from 'node:child_process';
import {expect, test} from './support/private';
import {registerAndConfirm} from './support/player';

test.use({viewport: {width: 390, height: 844}, trace: 'off', screenshot: 'off', video: 'off'});

test('weekly Culebreo view has complete simulated counts, deliberate read-only refresh and private own absence', async ({page}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  const reads: string[] = [];
  page.on('websocket', socket => socket.on('framesent', event => {
    if (event.payload.toString().includes('"event":"refresh"')) reads.push('refresh');
  }));
  page.on('pageerror', error => errors.push(error.name));
  await page.goto('/');
  await page.getByRole('link', {name: 'Ranking de ganancias', exact: true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#ranking')).toHaveAttribute('data-game', 'snake-primitive');
  await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'weekly');
  await expect(page.getByRole('heading', {name: 'Ranking de Culebreo', exact: true})).toBeVisible();
  await expect(page.locator('#ranking-weekly')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#ranking-provenance')).toContainText('No son Bs reales');
  await expect(page.locator('#ranking-counts')).toContainText('0 de 0');
  await expect(page.locator('#ranking-own')).toHaveCount(0);
  await expect(page.locator('#ranking-period')).toContainText('La semana empieza el lunes');
  await page.locator('#ranking-historical').click();
  await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'historical');
  await expect(page.locator('#ranking-history')).toContainText('No hay historial elegible disponible');
  await page.locator('#ranking-weekly').click();
  await page.locator('#ranking').screenshot({path: test.info().outputPath('weekly-ranking.png')});
  await page.locator('#ranking-daily').click();
  await expect(page).toHaveURL(/\/ranking\?period=daily$/);
  await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'daily');
  await page.goBack();
  await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'weekly');
  await registerAndConfirm(page, 'weekly-ranking');
  await page.goto('/saldo');
  await page.locator('#recharge-amount').fill('200');
  await page.getByRole('button', {name: 'Recarga simulada gratuita', exact: true}).click();
  await expect(page.locator('#available-balance')).toHaveText('200 chapitas');
  await page.goto('/ranking?user_id=1&game=internal-integration');
  await expect(page.locator('#ranking-own-empty')).toBeVisible();
  await expect(page.locator('#ranking')).toHaveAttribute('data-state', 'complete');
  await page.getByRole('button', {name: 'Actualizar ranking', exact: true}).click();
  await expect.poll(() => reads.length).toBe(1);
  await expect(page.locator('#ranking-freshness')).toContainText('Última lectura completa');
  // A quiet period is an explicit no-polling assertion, not a readiness sleep.
  await page.waitForTimeout(1600);
  expect(reads).toHaveLength(1);
  await expect(page.locator('#ranking')).not.toContainText('@');
  await page.goto('/saldo');
  await expect(page.locator('#available-balance')).toHaveText('200 chapitas');
  expect(errors).toEqual([]);
});


test('actual settled history, earlier periods and refresh retain coherent signed own results', async ({page, browser, baseURL}) => {
  test.setTimeout(180_000);
  test.skip(process.env.E2E_SNAKE_PREVIEW !== '1' || process.env.E2E_RECOVERY !== '0' || process.env.E2E_SETTLEMENT_WORKER !== '0', 'Requires the explicit owned snake harness with separate-process worker controls.');
  if (!/^juegamuchachon_e2e_spec97_[a-z0-9_]+$/.test(process.env.E2E_DATABASE || '')) throw new Error('Expected an isolated spec97 ranking database');
  const secondContext = await browser.newContext({baseURL, locale: 'es-VE'});
  const second = await secondContext.newPage();
  const emails: string[] = [];
  const command = (action: 'seed' | 'cleanup') => {
    try {
      const output = execFileSync('bin/e2e-mix', ['run', '-r', 'test/e2e/support/ranking_harness.exs', '-e', `Juegamuchachon.RankingBrowserHarness.${action}()`], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, RANKING_BROWSER_EMAILS: emails.join('\n')},
      });
      return action === 'cleanup' || output.includes('RANKING_BROWSER_SEEDED');
    } catch (error) {
      const details = error as {stderr?: Buffer};
      const privateError = details.stderr?.toString() || '';
      const kind = privateError.match(/\*\* \(([A-Za-z.]+)\)/)?.[1] || 'unknown';
      const source = privateError.match(/test\/e2e\/support\/ranking_harness\.exs:[0-9]+/)?.[0] || 'source unavailable';
      throw new Error(`Isolated ranking ${action} failed: ${kind} at ${source}; private command output withheld.`);
    }
  };
  const errors: string[] = [];
  const refreshes: string[] = [];
  page.on('pageerror', error => errors.push(error.name));
  page.on('websocket', socket => socket.on('framesent', event => {
    if (event.payload.toString().includes('"event":"refresh"')) refreshes.push('refresh');
  }));
  try {
    emails.push(await registerAndConfirm(page, 'ranking-one'));
    emails.push(await registerAndConfirm(second, 'ranking-two'));
    expect(command('seed')).toBe(true);
    await page.goto('/ranking');
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await expect(page.locator('#ranking-counts')).toContainText('1 de 2');
    await expect(page.locator('#ranking-own')).toContainText('Pérdida neta acumulada');
    await expect(page.locator('#ranking-own')).toContainText('-50 chapitas');
    const balanceBefore = await page.context().newPage();
    await balanceBefore.goto('/saldo');
    const balance = await balanceBefore.locator('#available-balance').innerText();
    await balanceBefore.close();
    await page.locator('#ranking-historical').click();
    await expect(page.locator('#ranking-historical')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#ranking-counts')).toContainText('1 de 2');
    await expect(page.locator('#ranking-own')).toContainText('Beneficio neto positivo');
    await expect(page.locator('#ranking-own')).toContainText('10 chapitas');
    await expect(page.locator('#ranking-history')).toContainText('No acredita una historia completa anterior');
    await expect(page.locator('#ranking-next')).toHaveCount(0);
    const tableFits = () => page.locator('#ranking-top').evaluate(table => table.scrollWidth <= table.clientWidth && table.getBoundingClientRect().right <= table.parentElement!.getBoundingClientRect().right + 1);
    expect(await tableFits()).toBe(true);
    await page.locator('#ranking').screenshot({path: test.info().outputPath('historical-ranking.png')});
    await page.setViewportSize({width: 320, height: 844});
    expect(await tableFits()).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('#ranking').screenshot({path: test.info().outputPath('historical-ranking-320.png')});
    await page.setViewportSize({width: 390, height: 844});
    await page.locator('#ranking-weekly').click();
    await page.locator('#ranking-previous').click();
    await expect(page.locator('#ranking-counts')).toContainText('0 de 0');
    await page.locator('#ranking-previous').click();
    await expect(page.locator('#ranking-own')).toContainText('60 chapitas');
    await expect(page.locator('#ranking-own')).toContainText('Beneficio neto positivo');
    await expect(page.locator('#ranking-previous')).toHaveCount(0);
    const earlierWeek = await page.locator('#ranking-period').innerText();
    await page.locator('#ranking-refresh').click();
    await expect.poll(() => refreshes.length).toBe(1);
    await expect(page.locator('#ranking-period')).toHaveText(earlierWeek);
    await expect(page.locator('#ranking-own')).toContainText('60 chapitas');
    await page.locator('#ranking-daily').click();
    await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'daily');
    await expect(page.locator('#ranking-own')).toContainText('-50 chapitas');
    const earlierPath = await page.locator('#ranking-previous').getAttribute('href');
    if (!earlierPath) throw new Error('Expected a bounded earlier-day link');
    await page.locator('#ranking-previous').click();
    await expect(page).toHaveURL(new URL(earlierPath, baseURL).href);
    await expect(page.locator('#ranking-empty')).toContainText('No hay partidas elegibles');
    await expect(page.locator('#ranking-own-empty')).toBeVisible();
    const earlierURL = page.url();
    const earlierRange = await page.locator('#ranking-period').innerText();
    await page.locator('#ranking-refresh').click();
    await expect.poll(() => refreshes.length).toBe(2);
    await expect(page).toHaveURL(earlierURL);
    await expect(page.locator('#ranking-period')).toHaveText(earlierRange);
    await expect(page.locator('#ranking-counts')).toContainText('0 de 0');
    for (const selector of ['historical', 'weekly', 'daily', 'historical']) {
      await page.locator(`#ranking-${selector}`).click();
      await expect(page.locator('#ranking')).toHaveAttribute('data-period', selector);
    }
    await expect(page.locator('#ranking-counts')).toContainText('1 de 2');
    await expect(page.locator('#ranking-own')).toContainText('10 chapitas');
    // Deliberate quiet observation checks the no-polling contract.
    await page.waitForTimeout(1600);
    expect(refreshes).toHaveLength(2);
    await expect(page.locator('#ranking')).not.toContainText('@');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/saldo');
    await expect(page.locator('#available-balance')).toHaveText(balance);
    expect(errors).toEqual([]);
  } finally {
    await secondContext.close();
    if (emails.length === 2) command('cleanup');
  }
});
