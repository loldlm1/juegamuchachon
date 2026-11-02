import {expect, test} from '@playwright/test';
import {randomUUID} from 'node:crypto';

test.use({trace: 'off', screenshot: 'off', video: 'off'});
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Owned local fixture only.');
test.afterEach(async ({}, info) => {
  for (const error of info.errors) for (const key of ['message', 'stack'] as const) {
    if (error[key]) error[key] = error[key]!.replace(/(\/users\/(?:log-in|verify-email)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
  }
});

test('pending player practices locally, then explicitly verifies without an extra login or mail', async ({page, context}) => {
  const email = `verification-${randomUUID()}@example.test`;
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario', {exact:true}).fill(`v_${randomUUID().replaceAll('-', '').slice(0,16)}`);
  await page.getByLabel('Correo electrónico', {exact:true}).fill(email);
  await page.getByLabel('Acepto los términos', {exact:true}).check();
  if (await page.getByLabel('Declaro que tengo 18 años o más', {exact:true}).count()) await page.getByLabel('Declaro que tengo 18 años o más', {exact:true}).check();
  await page.getByRole('button', {name:'Crear cuenta', exact:true}).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  const mailbox = await context.newPage();
  await mailbox.goto('/dev/mailbox');
  await expect(mailbox.locator('#email-details__to')).toContainText(email);
  const access = await mailbox.locator('#text-body-content a[href*="/users/log-in/"]').getAttribute('href');
  const proof = await mailbox.locator('#text-body-content a[href*="/users/verify-email/"]').getAttribute('href');
  if (!access || !proof) throw new Error('Expected separate isolated account credentials.');
  await mailbox.close();
  const inspection = await context.newPage();
  await inspection.goto(new URL(proof).pathname);
  await expect(inspection.getByRole('button', {name:'Confirmar correo', exact:true})).toBeVisible();
  await expect(inspection.locator('a[href="/users/settings"]')).toHaveCount(0);
  await inspection.close();
  await page.goto(new URL(access).pathname);
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.locator('#confirmation_form').getByRole('button').first().click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
  expect((await page.goto('/saldo'))!.status()).toBe(403);
  await page.goto('/practica/integracion');
  await page.locator('#practice-start').click();
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'running');
  await page.locator('#practice-input').click();
  await expect(page.locator('#practice-state')).toContainText('Jugador: 1');
  await page.locator('#practice-exit').click();
  await expect(page.locator('#local-practice')).toHaveAttribute('data-status', 'disposed');
  await page.goto(new URL(proof).pathname);
  await page.getByRole('button', {name:'Confirmar correo', exact:true}).click();
  await expect(page).toHaveURL(/\/users\/verification$/);
  await expect(page.getByText('Tu correo está verificado.', {exact:false})).toBeVisible();
  await page.goto('/saldo');
  await expect(page.locator('#available-balance')).toHaveText('0 chapitas');
  await page.goto(new URL(proof).pathname);
  await expect(page.getByText('El enlace es inválido, caducó o ya fue usado.', {exact:false})).toBeVisible();
});
