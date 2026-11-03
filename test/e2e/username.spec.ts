import { expect, test } from './support/private';
import { randomUUID } from 'node:crypto';
import { fixturePassword, registerAndConfirm } from './support/player';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test('registration explains username conflicts and preserves the entered private email', async ({ page, browser, baseURL }) => {
  await registerAndConfirm(page, 'username');
  const name = await page.locator('#public-username').textContent();
  expect(name).toMatch(/^player_/);
  const second = await browser.newContext({ baseURL });
  try {
    const form = await second.newPage();
    await form.goto('/users/register');
    await expect(form.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    const email = `username-${randomUUID()}@example.test`;
    await form.getByLabel('Nombre de usuario', { exact: true }).fill(name!.toUpperCase());
    await form.getByLabel('Correo electrónico', { exact: true }).fill(email);
    await form.getByLabel('Contraseña', { exact: true }).fill(fixturePassword);
    await form.getByLabel('Acepto los términos', { exact: true }).check();
    await form.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
    await expect(form.locator('#registration_form')).toContainText('nombre de usuario ya está en uso');
    await expect(form.getByLabel('Correo electrónico', { exact: true })).toHaveValue(email);
    await form.getByLabel('Nombre de usuario', { exact: true }).fill('áéí');
    await expect(form.locator('#registration_form')).toContainText('entre 3 y 20 letras de la A a la Z');
  } finally {
    await second.close();
  }
});
