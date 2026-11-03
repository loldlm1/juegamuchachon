import { randomUUID } from 'node:crypto';
import { expect, test, type Page, type WebSocketRoute } from './support/private';
import { registerAndConfirm } from './support/player';

// Account credentials and mailbox links must not be retained in artifacts.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
test.use({ trace: 'off', screenshot: 'off', video: 'off', actionTimeout: 10_000, navigationTimeout: 15_000 });
test.setTimeout(60_000);
test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    const location = error.stack?.match(/notices\.spec\.ts:\d+:\d+/)?.[0] || '';
    error.message = `Notice assertion failed at ${location}; private browser details omitted.`;
    error.stack = undefined;
    error.value = undefined;
    error.errorContext = undefined;
  }
});

async function connected(page: Page) {
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
}

async function settings(page: Page) {
  await registerAndConfirm(page, 'notices');
  await page.goto('/users/settings');
  await connected(page);
}

async function pauseClock(page: Page) {
  // Let the real transport connect before freezing UI timers.
  const time = Date.now();
  await page.clock.install({ time });
  await page.clock.pauseAt(time + 1000);
}

async function requestEmailChange(page: Page) {
  const form = page.locator('#email_form');
  await form.getByLabel('Correo electrónico', { exact: true }).fill(`notice-${randomUUID()}@example.test`);
  await form.getByRole('button', { name: 'Cambiar correo', exact: true }).click();
  await expect(page.locator('#flash-info')).toContainText('Enviamos un enlace de confirmación al nuevo correo.');
}

test('an ordinary controller notice lasts five seconds and can be dismissed with the keyboard', async ({ page }) => {
  await settings(page);
  await pauseClock(page);
  await page.getByRole('link', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('[data-phx-main]')).toHaveCount(0);
  const notice = page.locator('#flash-info');
  await expect(notice).toContainText('Sesión cerrada.');
  await expect(notice).toHaveRole('status');
  await page.clock.runFor(4999);
  await expect(notice).toBeVisible();
  await page.clock.runFor(1);
  await expect(notice).toBeHidden();

  await page.clock.resume();
  await settings(page);
  await page.getByRole('link', { name: 'Cerrar sesión', exact: true }).click();
  await expect(notice).toBeVisible();
  await notice.getByRole('button', { name: 'Cerrar', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(notice).toBeHidden();
});

test('hover and focus independently pause the remaining lifetime, including when they overlap', async ({ page }) => {
  await settings(page);
  await pauseClock(page);
  await requestEmailChange(page);
  const notice = page.locator('#flash-info');
  const close = notice.getByRole('button', { name: 'Cerrar', exact: true });
  await page.clock.runFor(2000);
  await notice.hover();
  await page.clock.runFor(6000);
  await expect(notice).toBeVisible();
  await close.focus();
  await page.clock.runFor(6000);
  await expect(notice).toBeVisible();
  await page.mouse.move(0, 0);
  await page.clock.runFor(6000);
  await expect(notice).toBeVisible();
  await notice.hover();
  await page.locator('#email_form').getByLabel('Correo electrónico', { exact: true }).focus();
  await page.clock.runFor(6000);
  await expect(notice).toBeVisible();
  await page.mouse.move(0, 0);
  // Both interactions have ended; the original three seconds remain.
  await page.clock.runFor(2999);
  await expect(notice).toBeVisible();
  await page.clock.runFor(1);
  await expect(notice).toBeHidden();

  // A later LiveView patch must not resurrect a dismissed notice.
  await page.locator('#password_form').getByLabel('Nueva contraseña', { exact: true }).fill('short');
  await expect(page.locator('#password_form')).toContainText('al menos');
  await expect(notice).toBeHidden();
});

test('a new message with the same notice id gets a full lifetime and navigation cleans up the old one', async ({ page }) => {
  await settings(page);
  await pauseClock(page);
  const passwords = page.locator('#password_form');
  await passwords.getByLabel('Nueva contraseña', { exact: true }).fill('notices-password-safe-2026');
  await passwords.getByLabel('Confirmar nueva contraseña', { exact: true }).fill('notices-password-safe-2026');
  await passwords.getByRole('button', { name: 'Guardar contraseña', exact: true }).click();
  await connected(page);
  const notice = page.locator('#flash-info');
  await expect(notice).toContainText('Contraseña actualizada.');
  await page.clock.runFor(4000);
  await requestEmailChange(page);
  await expect(notice).toHaveCount(1);
  await page.clock.runFor(1000);
  await expect(notice).toBeVisible();
  await page.clock.runFor(3000);
  // Sending to another new address emits a fresh notice with identical wording.
  const oldId = await notice.getAttribute('data-notice-id');
  await requestEmailChange(page);
  await expect(notice).not.toHaveAttribute('data-notice-id', oldId ?? '');
  await page.clock.runFor(4999);
  await expect(notice).toBeVisible();
  await page.clock.runFor(1);
  await expect(notice).toBeHidden();

  // Navigate while another notice still has a pending expiry callback.
  await requestEmailChange(page);
  await page.clock.runFor(4000);
  // The visible notice leaves logout directly reachable while its expiry is pending.
  await page.getByRole('link', { name: 'Cerrar sesión', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(notice).toContainText('Sesión cerrada.');
  await page.clock.runFor(4999);
  await expect(notice).toBeVisible();
  await page.clock.runFor(1);
  await expect(notice).toBeHidden();
});

test('inline validation and actionable failure messages remain available until corrected or dismissed', async ({ page }) => {
  await settings(page);
  await pauseClock(page);
  const passwords = page.locator('#password_form');
  await passwords.getByLabel('Nueva contraseña', { exact: true }).fill('short');
  await expect(passwords).toContainText('al menos');
  await page.clock.runFor(15_000);
  await expect(passwords).toContainText('al menos');
  await requestEmailChange(page);
  await page.locator('#email_form').getByRole('button', { name: 'Cambiar correo', exact: true }).click();
  const error = page.locator('#flash-error');
  await expect(error).toContainText('No pudimos confirmar el envío');
  await expect(error).toHaveRole('alert');
  await page.clock.runFor(15_000);
  await expect(error).toBeVisible();
  await error.getByRole('button', { name: 'Cerrar', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(error).toBeHidden();
});

test('connection status persists beyond five seconds and disappears after reconnection', async ({ page }) => {
  let offline = false;
  let transport: WebSocketRoute | undefined;
  await page.routeWebSocket('**/live/websocket**', socket => {
    if (offline) void socket.close({ code: 1012 });
    else { socket.connectToServer(); transport = socket; }
  });
  // Prevent fallback HTTP polling from silently restoring the connection under test.
  await page.route('**/live/longpoll**', route => offline ? route.abort() : route.continue());
  await page.goto('/users/log-in');
  await connected(page);
  if (!transport) throw new Error('The ordinary LiveView transport did not connect.');
  offline = true;
  await transport.close({ code: 1012 });
  const status = page.locator('#client-error');
  await expect(status).toBeVisible({ timeout: 10_000 });
  await expect(status).toContainText('Intentando reconectar');
  // Real transport time: freezing socket heartbeats would not test reconnection.
  await page.waitForTimeout(6000);
  await expect(status).toBeVisible();
  offline = false;
  await connected(page);
  await expect(status).toBeHidden();
});
