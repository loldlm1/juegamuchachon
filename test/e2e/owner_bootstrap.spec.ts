import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(120_000);

const email = 'browser-configured-owner@example.test';
const password = 'synthetic browser owner password';

// Repo-only setup is confined by e2e-mix's owned database prefix. Credentials
// use stdin, never process arguments, logs, browser artifacts or public routes.
function operator(expression: string, input?: string) {
  try {
    const output = execFileSync('bin/e2e-mix', ['run', '--no-start', '-e', expression], {
      input,
      env: { ...process.env, E2E_INTERNAL_FIXTURE: '0', E2E_OWNER_EMAIL: email },
      stdio: ['pipe', 'pipe', 'pipe'],
      timeout: 30_000,
    }).toString();
    if (input && !output.includes('OWNER_BOOTSTRAP_JSON:{"ok":true,"status":')) {
      throw new Error('Owner bootstrap returned an unexpected result.');
    }
  } catch {
    throw new Error('The isolated owner operator setup or cleanup failed.');
  }
}

function cleanup() {
  operator('Application.ensure_all_started(:ssl); Application.ensure_loaded(:juegamuchachon); {:ok, _, _} = Ecto.Migrator.with_repo(Juegamuchachon.Repo, fn _ -> import Ecto.Query; Juegamuchachon.Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.email == "browser-configured-owner@example.test") end)');
}

async function confirmationLink(page: Page) {
  const inbox = await page.context().newPage();
  try {
    await inbox.goto('/dev/mailbox');
    if (!(await inbox.locator('#email-details__to').textContent())?.includes(email)) {
      throw new Error('The configured owner mail was not delivered in the isolated mailbox.');
    }
    const href = await inbox.locator('#text-body-content a[href*="/users/log-in/"]').first().getAttribute('href');
    if (!href) throw new Error('The isolated mailbox is missing its confirmation link.');
    return new URL(href).pathname;
  } finally {
    await inbox.close();
  }
}

function authenticatorCode(key: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...key].map(char => alphabet.indexOf(char).toString(2).padStart(5, '0')).join('');
  const secret = Buffer.from(bits.match(/.{8}/g)!.map(byte => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const mac = createHmac('sha1', secret).update(counter).digest();
  const offset = mac[mac.length - 1] & 15;
  return ((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
}

test('the configured password owner genuinely onboards, confirms in its password browser and enrolls MFA', async ({ page, browser, baseURL }) => {
  test.skip(!!process.env.BASE_URL, 'This journey provisions only the isolated local browser database.');
  cleanup();
  try {
    operator('Juegamuchachon.Release.bootstrap_owner()', JSON.stringify({ email, password }));
    await page.goto('/users/log-in');
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    const login = page.locator('#login_form_password');
    await login.getByLabel('Correo electrónico', { exact: true }).fill(email);
    await login.getByLabel('Contraseña', { exact: true }).fill(password);
    await login.getByRole('button', { name: 'Iniciar sesión y recordar este dispositivo' }).click();
    await expect(page).toHaveURL(/\/users\/onboarding$/);
    await expect(page.getByRole('heading', { name: 'Completa tu cuenta' })).toBeVisible();
    await expect(page.getByLabel('Acepto los términos', { exact: true })).not.toBeChecked();
    await expect(page.getByLabel('Declaro que tengo 18 años o más', { exact: true })).not.toBeChecked();
    const denied = await page.goto('/saldo');
    expect(denied?.status()).toBe(403);
    await page.goto('/users/onboarding');
    await page.getByLabel('Acepto los términos', { exact: true }).check();
    await page.getByLabel('Declaro que tengo 18 años o más', { exact: true }).check();
    const [declarations] = await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/users/onboarding') && response.request().method() === 'POST'),
      page.getByRole('button', { name: 'Guardar declaraciones' }).click(),
    ]);
    expect(declarations.headers()['cache-control']).toContain('no-store');
    await expect(page.getByRole('heading', { name: 'Confirma tu correo' })).toBeVisible();
    const link = await confirmationLink(page);
    const anonymous = await browser.newContext({ baseURL, locale: 'es-VE' });
    try {
      const outsider = await anonymous.newPage();
      await outsider.goto(link);
      await expect(outsider.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
      await outsider.locator('#confirmation_form').getByRole('button').last().click();
      await expect(outsider).toHaveURL(/\/users\/log-in$/);
      await expect(outsider.locator('#flash-error')).toBeVisible();
    } finally {
      await anonymous.close();
    }
    await page.goto(link);
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await page.locator('#confirmation_form').getByRole('button').last().click();
    await expect(page).toHaveURL(/\/admin\/mfa\/enroll$/);
    await expect(page.getByRole('heading', { name: 'Configurar Authenticator' })).toBeVisible();
    await page.getByRole('button', { name: 'Preparar Authenticator' }).click();
    const key = (await page.locator('#mfa-setup-key').innerText()).trim();
    await page.getByLabel('Código de Authenticator', { exact: true }).fill(authenticatorCode(key));
    await page.getByRole('button', { name: 'Confirmar Authenticator' }).click();
    await expect(page.getByRole('heading', { name: 'Guarda tus códigos de recuperación' })).toBeVisible();
    await expect(page.locator('#mfa-recovery-codes li')).toHaveCount(8);
    await page.getByRole('link', { name: 'Continuar a administración' }).click();
    await expect(page.getByRole('heading', { name: 'Administración', exact: true })).toBeVisible();
    operator('Juegamuchachon.Release.bootstrap_owner()', JSON.stringify({ email, password }));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Administración', exact: true })).toBeVisible();
  } finally {
    cleanup();
  }
});

test.afterEach(async ({}, testInfo) => {
  for (const error of testInfo.errors) {
    for (const key of ['message', 'stack', 'value'] as const) {
      error[key] = error[key]
        ?.replace(/\/users\/log-in\/[^\s"'<>]+/g, '/users/log-in/[REDACTED]')
        .replace(/\b[A-Z2-7]{26,32}\b/g, '[REDACTED MFA MATERIAL]')
        .replace(/\b[0-9]{6}\b/g, '[REDACTED CODE]');
    }
  }
});
