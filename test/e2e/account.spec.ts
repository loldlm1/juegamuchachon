import { randomUUID } from 'node:crypto';
import { verifyLatestRegistrationEmail } from './support/player';
import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';

// Email links and authenticated state must not be retained in browser artifacts.
test.use({
  trace: 'off',
  screenshot: 'off',
  video: 'off',
  actionTimeout: 10_000,
  navigationTimeout: 15_000,
});
test.setTimeout(60_000);

const newEmail = () => `browser-${randomUUID()}@example.test`;
const redactTokens = (text: string) =>
  text
    .replace(/(\/users\/(?:log-in|verify-email)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]')
    .replace(/(data-csrf=")[^"]+/g, '$1[redacted]');

test.afterEach(async ({}, testInfo) => {
  for (const error of testInfo.errors) {
    if (error.message) error.message = redactTokens(error.message);
    if (error.stack) error.stack = redactTokens(error.stack);
  }
});

async function waitForLiveView(page: Page) {
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
}

async function latestEmailLink(page: Page, email: string, subject: RegExp) {
  const mailbox = await page.context().newPage();

  try {
    await mailbox.goto('/dev/mailbox');
    const recipient = await mailbox.locator('#email-details__to').textContent();
    const deliveredSubject = await mailbox.locator('#email-details__subject').textContent();

    if (!recipient?.includes(email) || !subject.test(deliveredSubject || '')) {
      throw new Error('The expected isolated account email was not delivered in Spanish.');
    }

    const href = await mailbox
      .locator('#text-body-content a[href*="/users/log-in/"]')
      .first()
      .getAttribute('href');

    if (!href) throw new Error('The isolated account email has no sign-in link.');

    // Retain the normal emailed token while using this run's configured local origin.
    return new URL(href).pathname;
  } finally {
    await mailbox.close();
  }
}

async function visitEmailLink(page: Page, link: string) {
  try {
    await page.goto(link);
  } catch {
    throw new Error('Unable to open the isolated email sign-in screen.');
  }
}

async function registerAndConfirm(page: Page, email: string) {
  await page.goto('/users/register');
  await expect(page.getByRole('heading', { name: 'Crear cuenta', exact: true })).toBeVisible();
  await waitForLiveView(page);

  const terms = page.getByLabel('Acepto los términos', { exact: true });

  await expect(terms).not.toBeChecked();
  await expect(page.locator('#registration_form input[type=checkbox]')).toHaveCount(1);
  await expect(page.locator('input[name="user[terms_version]"]')).toHaveValue('2026-11-02');
  const termsPagePromise = page.context().waitForEvent('page');
  await page.getByRole('link', { name: 'Leer términos de uso', exact: true }).click();
  const termsPage = await termsPagePromise;
  await expect(termsPage.getByRole('heading', { name: 'Términos de uso', exact: true })).toBeVisible();
  await expect(termsPage.getByRole('main')).toContainText('sin valor monetario');
  await expect(termsPage.getByRole('main')).not.toContainText('declaras que tienes 18');
  await termsPage.close();
  await page.getByLabel('Nombre de usuario', { exact: true }).fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
  await terms.check();
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();

  await expect(page).toHaveURL(/\/users\/log-in$/);
  await expect(page.locator('a[href="/users/settings"]')).toHaveCount(0);
  await page.goto('/users/settings');
  await expect(page).toHaveURL(/\/users\/log-in$/);

  const confirmationLink = await latestEmailLink(page, email, /Verifica/i);
  await visitEmailLink(page, confirmationLink);
  await waitForLiveView(page);
  await page.locator('#confirmation_form').getByRole('button').first().click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
  const confirmationMessage = page.locator('#flash-info');
  await expect(confirmationMessage).toContainText(/confirmado/i);
  await confirmationMessage.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(confirmationMessage).toBeHidden();

  await verifyLatestRegistrationEmail(page, email);
  return confirmationLink;
}

test('a player confirms once and repeated account mail is suppressed with retry guidance', async ({ page }) => {
  const email = newEmail();
  const usedConfirmation = await test.step('Register and confirm through the local mailbox', () =>
    registerAndConfirm(page, email),
  );

  await test.step('Sign out and reject the consumed confirmation link', async () => {
    await page.locator('a[href="/users/log-out"]').click();
    await expect(page.locator('a[href="/users/settings"]')).toHaveCount(0);
    await visitEmailLink(page, usedConfirmation);
    await expect.poll(() => new URL(page.url()).pathname === '/users/log-in').toBe(true);
    await expect(page.locator('#flash-error')).toContainText(/inválido|no es válido/i);
  });

  await test.step('An immediate recovery request preserves the mailbox and gives bounded guidance', async () => {
    await waitForLiveView(page);
    const emailLogin = page.locator('#login_form_magic');
    await emailLogin.getByLabel('Correo electrónico', { exact: true }).fill(email);
    await emailLogin.getByRole('button').click();
    await expect(page.locator('#flash-info')).toContainText(/Espera al menos un minuto/i);

    const retainedLink = await latestEmailLink(page, email, /Verifica/i);
    if (retainedLink !== usedConfirmation) {
      throw new Error('An immediate duplicate request unexpectedly replaced the account email.');
    }
    await visitEmailLink(page, retainedLink);
    await expect.poll(() => new URL(page.url()).pathname === '/users/log-in').toBe(true);
    await expect(page.locator('#flash-error')).toContainText(/inválido|no es válido/i);
    await expect(page.locator('a[href="/users/settings"]')).toHaveCount(0);
  });
});

test('an invalid or expired email link displays a Spanish recovery message', async ({ page }) => {
  await page.goto('/users/log-in/enlace-invalido');

  await expect(page).toHaveURL(/\/users\/log-in$/);
  await expect(page.locator('#flash-error')).toContainText(/inválido|no es válido/i);
  await expect(page.locator('#flash-error')).toContainText(/caducado|expirado/i);
  await expect(page.locator('#login_form_magic').getByLabel('Correo electrónico', { exact: true })).toBeVisible();
});

test('separate confirmed players see their own settings and recover a lost connection', async ({
  page,
  browser,
  baseURL,
}) => {
  const firstEmail = newEmail();
  const secondEmail = newEmail();
  let disconnected = false;
  let transport: WebSocketRoute | undefined;

  await page.routeWebSocket('**/live/websocket**', (socket) => {
    if (disconnected) {
      void socket.close({ code: 1012 });
    } else {
      socket.connectToServer();
      transport = socket;
    }
  });

  await registerAndConfirm(page, firstEmail);

  const secondContext = await browser.newContext({ baseURL, locale: 'es-VE' });

  try {
    const secondPage = await secondContext.newPage();
    await registerAndConfirm(secondPage, secondEmail);
    await page.goto('/users/settings');
    await secondPage.goto('/users/settings');

    await expect(page.locator('#email_form').getByLabel('Correo electrónico', { exact: true })).toHaveValue(firstEmail);
    await expect(secondPage.locator('#email_form').getByLabel('Correo electrónico', { exact: true })).toHaveValue(secondEmail);
    await expect(page.getByRole('main')).not.toContainText(secondEmail);
    await expect(secondPage.getByRole('main')).not.toContainText(firstEmail);

    await waitForLiveView(page);
    if (!transport) throw new Error('The normal LiveView transport did not connect.');
    disconnected = true;
    await transport.close({ code: 1012 });
    await expect(page.locator('#client-error')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#client-error')).toContainText(/conexión|reconectando/i);
    disconnected = false;
    await waitForLiveView(page);
    await expect(page.locator('#client-error')).toBeHidden();
  } finally {
    disconnected = false;
    await secondContext.close();
  }
});
