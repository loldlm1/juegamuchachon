import { randomUUID } from 'node:crypto';
import { expect, test } from './support/private';
import { fixturePassword, passwordLogin, verifyLatestRegistrationEmail } from './support/player';

test.setTimeout(60_000);

for (const width of [1280, 320]) {
  test(`pinned discovery and real accounts work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto('/');
    await expect(page.locator('.site-header')).toBeVisible();
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.locator('#main-content')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Ir al contenido', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await expect(page.locator('#game-serpientes-preview button[disabled]')).toHaveCount(2);
    await expect(page.locator('#game-serpientes-preview')).toContainText('Aún no está disponible');
    await expect(page.locator('#game-personalizado form')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('Datos ficticios');
    await expect(page.locator('.review-tools')).toHaveCount(0);
    await expect.poll(() => page.evaluate(async () => {
      await document.fonts.ready;
      return { font: document.fonts.check('16px Montserrat'), failedImages: [...document.images].filter(image => !image.complete || image.naturalWidth === 0).map(image => new URL(image.src).pathname) };
    })).toEqual({ font: true, failedImages: [] });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Public, signed-out screenshot contains no account/proof/session diagnostics.
    await page.screenshot({ path: `docs/work/spec148/evidence/t09-catalog-${width}.png`, fullPage: true });
    await page.getByRole('link', { name: 'Ver Rebulú', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Cómo se juega', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Practicar Rebulú', exact: true }).click();
    await expect(page).toHaveURL(/\/users\/log-in$/);
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await page.screenshot({ path: `docs/work/spec148/evidence/t09-login-${width}.png`, fullPage: true });
    await page.getByLabel('Usuario o correo', { exact: true }).fill('absent@example.test');
    await page.getByLabel('Contraseña', { exact: true }).fill(fixturePassword);
    await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
    await expect(page.locator('#flash-error')).toContainText('Usuario o contraseña inválidos');
    await page.locator('main').getByRole('link', { name: 'Crear cuenta', exact: true }).click();
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    const email = `design-${randomUUID()}@example.test`;
    const username = `design_${randomUUID().replaceAll('-', '').slice(0, 13)}`;
    await page.getByLabel('Nombre de usuario', { exact: true }).fill('inválido');
    await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
    await page.getByLabel('Contraseña', { exact: true }).fill(fixturePassword);
    await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
    await expect(page.locator('#user_username')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#user_accept_terms-errors')).toContainText('aceptar los términos');
    await page.getByLabel('Nombre de usuario', { exact: true }).fill(username);
    await page.getByLabel('Acepto los términos', { exact: true }).check();
    await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
    await expect(page).toHaveURL(/\/users\/log-in$/);
    await passwordLogin(page, email);
    await expect(page.locator('#public-username')).toHaveText(username);
    await expect(page.getByRole('main')).toContainText('Puedes explorar y practicar');
    await verifyLatestRegistrationEmail(page, email);
    await page.getByRole('link', { name: 'Mi cuenta', exact: true }).click();
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await expect(page.locator('.account-layout')).toBeVisible();
    await page.locator('#email_form').getByLabel('Correo electrónico', { exact: true }).fill('invalid');
    await expect(page.locator('#user_email-errors')).toContainText('debe incluir @');
    await expect(page.locator('#user_email')).toHaveAttribute('aria-invalid', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('link', { name: 'Cerrar sesión', exact: true }).click();
    await page.goto('/users/settings');
    await expect(page).toHaveURL(/\/users\/log-in$/);
    await page.getByRole('link', { name: 'Olvidé mi contraseña', exact: true }).click();
    await page.getByLabel('Usuario o correo', { exact: true }).fill('absent@example.test');
    await page.getByRole('button', { name: 'Enviar instrucciones', exact: true }).click();
    await expect(page.locator('#flash-info')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
