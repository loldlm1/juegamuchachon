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
  await expect(page.getByRole('button', {name: 'Histórico', exact: true})).toBeDisabled();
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
