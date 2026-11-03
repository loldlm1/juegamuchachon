import { amountMatches } from '../../deployment/benchmark/amounts.mjs';
import { registerAndConfirm } from './support/player';
import { expect, test } from './support/private';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(60_000);
test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    if (error.message) error.message = error.message.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
    if (error.stack) error.stack = error.stack.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
  }
});

test('a confirmed player recharges and sees a simulated withdrawal finish through durable background work', async ({ page }) => {
  await registerAndConfirm(page, 'wallet');
  await page.goto('/saldo');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.getByRole('heading', { name: 'Chapitas de prueba', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('Referencia simulada: 1 chapita = Bs 1');
  await expect(page.getByRole('main')).toContainText('No se compran, canjean, retiran como dinero real ni se convierten');
  await expect(page.locator('#recharge-form').getByLabel('Importe en chapitas', { exact: true })).toBeVisible();
  await expect(page.locator('#recharge-form')).toContainText('chapitas enteras');
  await expect(page.locator('#withdrawal-form')).toContainText('hasta dos decimales');
  await page.locator('#recharge-amount').fill('12');
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#available-balance')).toHaveText('12 chapitas');
  await expect(page.getByText('No se transfiere dinero real.', { exact: false }).last()).toBeVisible();
  await page.locator('#withdrawal-amount').fill('2,34');
  const id = await page.locator('input[name="withdrawal[operation_id]"]').inputValue();
  await page.getByRole('button', { name: 'Solicitar retiro simulado', exact: true }).click();
  await expect(page.locator('#available-balance')).toHaveText('9,66 chapitas');
  await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');
  expect(amountMatches(await page.content(), 'available-balance', 966)).toBe(true);
  expect(amountMatches(await page.content(), 'reserved-balance', 0)).toBe(true);
  const request = page.locator('li').filter({ hasText: id });
  await expect(request).toContainText('Retiro simulado');
  await expect(request).toContainText('2,34 chapitas');
  await expect(request).toContainText('Completada');
  await page.reload();
  await expect(page.locator('#available-balance')).toHaveText('9,66 chapitas');
  await expect(page.locator('li').filter({ hasText: id })).toHaveCount(1);
  await page.locator('#recharge-amount').fill('0.01');
  const rechargeId = await page.locator('input[name="recharge[operation_id]"]').inputValue();
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#recharge-amount')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#recharge-amount-errors')).toContainText('chapitas enteras');
  await expect(page.locator('#available-balance')).toHaveText('9,66 chapitas');
  await expect(page.locator('li').filter({ hasText: rechargeId })).toHaveCount(0);
  await page.locator('#recharge-amount').fill('1,50');
  await expect(page.locator('#recharge-amount')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#recharge-amount').fill('1.00');
  await expect(page.locator('#recharge-amount')).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('input[name="recharge[operation_id]"]')).toHaveValue(rechargeId);
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#available-balance')).toHaveText('10,66 chapitas');
  await expect(page.locator('li').filter({ hasText: rechargeId })).toHaveCount(1);
  await page.locator('#recharge-amount').fill('0,001');
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#flash-error')).toContainText('Importe inválido');
  await expect(page.locator('#available-balance')).toHaveText('10,66 chapitas');
});
