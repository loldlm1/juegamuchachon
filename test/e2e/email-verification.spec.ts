import {fixturePassword, passwordLogin} from './support/player';
import {expect, test} from './support/private';
import {randomUUID} from 'node:crypto';

test.use({trace: 'off', screenshot: 'off', video: 'off'});
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1' && process.env.E2E_SNAKE_PREVIEW !== '1', 'Owned local fixture only.');
test.afterEach(async ({}, info) => {
  for (const error of info.errors) for (const key of ['message', 'stack'] as const) {
    if (error[key]) error[key] = error[key]!.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
  }
});

test('pending player practices locally, then explicitly verifies without an extra login or mail', async ({page, context}) => {
  const email = `verification-${randomUUID()}@example.test`;
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario', {exact:true}).fill(`v_${randomUUID().replaceAll('-', '').slice(0,16)}`);
  await page.getByLabel('Correo electrónico', {exact:true}).fill(email);
  await page.getByLabel('Contraseña', {exact:true}).fill(fixturePassword);
  await page.getByLabel('Acepto los términos', {exact:true}).check();
  await page.getByRole('button', {name:'Crear cuenta', exact:true}).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  const mailbox = await context.newPage();
  await mailbox.goto('/dev/mailbox');
  await expect(mailbox.locator('#email-details__to')).toContainText(email);
  const proof = await mailbox.locator('#text-body-content a[href*="/users/verify-email/"]').getAttribute('href');
  if (!proof) throw new Error('Expected the dedicated isolated verification credential.');
  await expect(mailbox.locator('#text-body-content a[href*="/users/log-in/"]')).toHaveCount(0);
  await mailbox.close();
  const inspection = await context.newPage();
  await inspection.goto(new URL(proof).pathname);
  await expect(inspection.getByRole('button', {name:'Confirmar correo', exact:true})).toBeVisible();
  await expect(inspection.locator('a[href="/users/settings"]')).toHaveCount(0);
  await inspection.close();
  await passwordLogin(page, email);
  expect((await page.goto('/saldo'))!.status()).toBe(403);
  const snake = process.env.E2E_SNAKE_PREVIEW === '1';
  await page.goto('/');
  await expect(page.getByText('Puedes explorar y practicar.', {exact:false})).toBeVisible();
  await page.goto(snake ? '/practica/serpientes' : '/practica/integracion');
  if (snake) {
    await expect(page.getByRole('heading', {name:'Culebreo · Práctica local · 0.5.0', exact:true})).toBeVisible();
    await expect(page.locator('#snake-practice')).toHaveAttribute('data-game-release', '0.5.0');
  }
  await page.locator('#practice-start').click();
  await expect(page.locator(snake ? '#snake-practice' : '#local-practice')).toHaveAttribute('data-status', 'running');
  if (!snake) {
    await page.locator('#practice-input').click();
    await expect(page.locator('#practice-state')).toContainText('Jugador: 1');
  }
  await page.locator('#practice-exit').click();
  await expect(page.locator(snake ? '#snake-practice' : '#local-practice')).toHaveAttribute('data-status', 'disposed');
  const unchangedMailbox = await context.newPage();
  await unchangedMailbox.goto('/dev/mailbox');
  await expect(unchangedMailbox.locator('#email-details__to')).toContainText(email);
  await expect(unchangedMailbox.locator('#text-body-content a[href*="/users/verify-email/"]')).toHaveAttribute('href', proof);
  await unchangedMailbox.close();
  await page.goto(new URL(proof).pathname);
  await page.getByRole('button', {name:'Confirmar correo', exact:true}).click();
  await expect(page).toHaveURL(/\/users\/verification$/);
  await expect(page.getByText('Tu correo está verificado.', {exact:false})).toBeVisible();
  await page.goto('/saldo');
  await expect(page.locator('#available-balance')).toHaveText('0 chapitas');
  await page.goto(new URL(proof).pathname);
  await expect(page.getByText('El enlace es inválido, caducó o ya fue usado.', {exact:false})).toBeVisible();
});
