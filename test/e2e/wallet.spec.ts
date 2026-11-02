import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(60_000);
test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    if (error.message) error.message = error.message.replace(/(\/users\/log-in\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
    if (error.stack) error.stack = error.stack.replace(/(\/users\/log-in\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
  }
});

test('a confirmed player recharges and sees a simulated withdrawal finish through durable background work', async ({ page }) => {
  const email = `wallet-${randomUUID()}@example.test`;
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario', { exact: true }).fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
  await page.getByLabel('Acepto los términos', { exact: true }).check();
  await page.getByLabel('Declaro que tengo 18 años o más', { exact: true }).check();
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  const mailbox = await page.context().newPage();
  await mailbox.goto('/dev/mailbox');
  if (!(await mailbox.locator('#email-details__to').textContent())?.includes(email)) {
    throw new Error('Expected the isolated wallet account confirmation email.');
  }
  const href = await mailbox.locator('#text-body-content a[href*="/users/log-in/"]').first().getAttribute('href');
  if (!href) throw new Error('Expected the isolated confirmation link.');
  await mailbox.close();
  await page.goto(new URL(href).pathname);
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.locator('#confirmation_form').getByRole('button').first().click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
  await page.goto('/saldo');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.locator('#recharge-amount').fill('12,34');
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#available-balance')).toContainText('Bs 12,34');
  await expect(page.getByText('No se transfiere dinero real.', { exact: false }).last()).toBeVisible();
  await page.locator('#withdrawal-amount').fill('2,34');
  const id = await page.locator('input[name="withdrawal[operation_id]"]').inputValue();
  await page.getByRole('button', { name: 'Solicitar retiro simulado', exact: true }).click();
  await expect(page.locator('#available-balance')).toContainText('Bs 10,00');
  await expect(page.locator('#reserved-balance')).toContainText('Bs 0,00');
  const request = page.locator('li').filter({ hasText: id });
  await expect(request).toContainText('Retiro simulado');
  await expect(request).toContainText('Completada');
  await page.reload();
  await expect(page.locator('#available-balance')).toContainText('Bs 10,00');
  await expect(page.locator('li').filter({ hasText: id })).toHaveCount(1);
});
