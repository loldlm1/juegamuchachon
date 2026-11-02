import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

export async function registerAndConfirm(page: Page, prefix = 'fixture') {
  const email = `${prefix}-${randomUUID()}@example.test`;
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario', { exact: true }).fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
  await page.getByLabel('Acepto los términos', { exact: true }).check();
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  const mailbox = await page.context().newPage();
  let link: string;
  let verification: string;
  try {
    await mailbox.goto('/dev/mailbox');
    if (!(await mailbox.locator('#email-details__to').textContent())?.includes(email)) {
      throw new Error('Expected the isolated account confirmation email.');
    }
    const href = await mailbox.locator('#text-body-content a[href*="/users/log-in/"]').first().getAttribute('href');
    if (!href) throw new Error('Expected the isolated confirmation link.');
    link = new URL(href).pathname;
    const proof = await mailbox.locator('#text-body-content a[href*="/users/verify-email/"]').first().getAttribute('href');
    if (!proof) throw new Error('Expected the isolated verification-only link.');
    verification = new URL(proof).pathname;
  } finally { await mailbox.close(); }
  try { await page.goto(link); } catch { throw new Error('Unable to open isolated confirmation.'); }
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.locator('#confirmation_form').getByRole('button').first().click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
  try { await page.goto(verification); } catch { throw new Error('Unable to open isolated verification.'); }
  await page.locator('#email_verification_form').getByRole('button').click();
  await expect(page).toHaveURL(/\/users\/verification$/);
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
