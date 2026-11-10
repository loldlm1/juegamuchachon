import { randomUUID } from 'node:crypto';
import { expect, type Page, type Locator } from '@playwright/test';

export const fixturePassword = 'synthetic player password 2026';

export async function passwordLogin(page: Page, identifier: string, password = fixturePassword, activate?: (submit: Locator) => Promise<void>) {
  await page.goto('/users/log-in');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  const form = page.locator('#login_form_password');
  await form.getByLabel('Usuario o correo', {exact: true}).fill(identifier);
  await form.getByLabel('Contraseña', {exact: true}).fill(password);
  const submit = form.getByRole('button', {name: 'Iniciar sesión', exact: true});
  if (activate) await activate(submit);
  else await submit.click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
}

export async function registerAndConfirm(page: Page, prefix = 'fixture') {
  const email = `${prefix}-${randomUUID()}@example.test`;
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario', { exact: true }).fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(fixturePassword);
  await page.getByLabel('Acepto los términos', { exact: true }).check();
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  await passwordLogin(page, email);
  await verifyLatestRegistrationEmail(page, email);
  return email;
}

export async function verifyLatestRegistrationEmail(page: Page, email: string) {
  const inbox = await page.context().newPage();
  let proof: string;
  try {
    await inbox.goto('/dev/mailbox');
    if (!(await inbox.locator('#email-details__to').textContent())?.includes(email)) throw new Error('Expected the isolated verification recipient.');
    const href = await inbox.locator('#text-body-content a[href*="/users/verify-email/"]').first().getAttribute('href');
    if (!href) throw new Error('Expected a separate verification credential.');
    proof = new URL(href).pathname;
  } finally { await inbox.close(); }
  try { await page.goto(proof); } catch { throw new Error('Unable to open isolated verification.'); }
  await page.locator('#email_verification_form').getByRole('button').click();
  await expect(page).toHaveURL(/\/users\/verification$/);
  await page.getByRole('link', {name: 'Volver al catálogo', exact: true}).click();
  await expect(page).toHaveURL(/\/$/);
}
