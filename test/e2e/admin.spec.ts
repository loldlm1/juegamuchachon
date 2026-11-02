import { createHmac, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(120_000);

// Normal browser mail delivery plus the real operator CLI; no public fixture or
// promotion endpoint exists. Only the isolated browser database is eligible.
const operator = (args: string[], email?: string) => {
  try {
    execFileSync('bin/e2e-mix', args, {
      env: { ...process.env, MFA_SMOKE_EMAIL: email || '' },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 30_000,
    });
  } catch {
    throw new Error('The isolated MFA operator setup or cleanup failed.');
  }
};

async function emailedLink(page: Page, email: string) {
  const inbox = await page.context().newPage();
  try {
    await inbox.goto('/dev/mailbox');
    if (!(await inbox.locator('#email-details__to').textContent())?.includes(email)) {
      throw new Error('The expected isolated MFA account mail was not delivered.');
    }
    const link = await inbox.locator('#text-body-content a[href*="/users/log-in/"]').first().getAttribute('href');
    if (!link) throw new Error('The isolated mail is missing its account-access link.');
    return new URL(link).pathname;
  } finally {
    await inbox.close();
  }
}

async function register(page: Page, email: string) {
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario', { exact: true }).fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
  await page.getByLabel('Acepto los términos', { exact: true }).check();
  await page.getByLabel('Declaro que tengo 18 años o más', { exact: true }).check();
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  await page.goto(await emailedLink(page, email));
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.locator('#confirmation_form').getByRole('button').last().click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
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

test('the explicitly promoted owner enrolls Authenticator and challenges a new normal login', async ({ page, browser, baseURL }) => {
  const email = `browser-mfa-${randomUUID()}@example.test`;
  const playerEmail = `browser-mfa-player-${randomUUID()}@example.test`;
  const created: string[] = [];

  try {
    await register(page, email);
    created.push(email);
    operator(['admin.promote', email]);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Configurar Authenticator' })).toBeVisible();
    await page.getByRole('button', { name: 'Preparar Authenticator' }).click();
    const key = (await page.locator('#mfa-setup-key').innerText()).trim();
    const enrollmentStep = Math.floor(Date.now() / 30_000);
    const code = authenticatorCode(key);
    await page.getByLabel('Código de Authenticator', { exact: true }).fill(code);
    const response = await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/admin/mfa/enroll') && response.request().method() === 'POST'),
      page.getByRole('button', { name: 'Confirmar Authenticator' }).click(),
    ]);
    expect(response[0].headers()['cache-control']).toContain('no-store');
    await expect(page.getByRole('heading', { name: 'Guarda tus códigos de recuperación' })).toBeVisible();
    await expect(page.locator('#mfa-recovery-codes li')).toHaveCount(8);
    await page.getByRole('link', { name: 'Continuar a administración' }).click();
    await expect(page.getByRole('heading', { name: 'Administración', exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('Juego personalizado');
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);

    await page.locator('a[href="/users/log-out"]').click();
    await page.goto('/users/log-in');
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await page.locator('#login_form_magic').getByLabel('Correo electrónico', { exact: true }).fill(email);
    await page.locator('#login_form_magic').getByRole('button').click();
    await expect(page.locator('#flash-info')).toContainText('recuperar');
    await page.goto(await emailedLink(page, email));
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await page.locator('#login_form').getByRole('button').last().click();
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Verificación de administración' })).toBeVisible();
    await page.getByLabel('Código de Authenticator', { exact: true }).fill(code);
    await page.getByRole('button', { name: 'Verificar código' }).click();
    await expect(page.locator('#flash-error')).toContainText(/inválido|utilizado|caducado/);
    await expect.poll(() => Math.floor(Date.now() / 30_000), { timeout: 35_000 }).toBeGreaterThan(enrollmentStep);
    await page.getByLabel('Código de Authenticator', { exact: true }).fill(authenticatorCode(key));
    await page.getByRole('button', { name: 'Verificar código' }).click();
    await expect(page.getByRole('heading', { name: 'Administración', exact: true })).toBeVisible();
    await page.goto('/admin/mfa/enroll');
    await expect(page.getByRole('heading', { name: 'Verificación de administración' })).toBeVisible();
    await expect(page.locator('#mfa-setup-key')).toHaveCount(0);

    const otherContext = await browser.newContext({ baseURL, locale: 'es-VE' });
    try {
      const player = await otherContext.newPage();
      await register(player, playerEmail);
      created.push(playerEmail);
      const denied = await player.goto('/admin');
      expect(denied?.status()).toBe(403);
      await expect(player.getByText('No tienes acceso a la administración.')).toBeVisible();
    } finally {
      await otherContext.close();
    }
  } finally {
    for (const account of created) {
      operator(['run', '-e', 'import Ecto.Query; email = System.fetch_env!("MFA_SMOKE_EMAIL"); Juegamuchachon.Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.email == ^email)'], account);
    }
  }
});

const redactMfaFailure = (value?: string) => value
  ?.replace(/\/users\/log-in\/[^\s"'<>]+/g, '/users/log-in/[REDACTED]')
  .replace(/\b[A-Z2-7]{26,32}\b/g, '[REDACTED MFA MATERIAL]')
  .replace(/\b[0-9]{6}\b/g, '[REDACTED CODE]');

test.afterEach(async ({}, testInfo) => {
  for (const error of testInfo.errors) {
    error.message = redactMfaFailure(error.message);
    error.stack = redactMfaFailure(error.stack);
    error.value = redactMfaFailure(error.value);
  }
});

async function normalEmailLogin(page: Page, email: string) {
  await page.goto('/users/log-in');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.locator('#login_form_magic').getByLabel('Correo electrónico', { exact: true }).fill(email);
  await page.locator('#login_form_magic').getByRole('button').click();
  await expect(page.locator('#flash-info')).toContainText('recuperar');
  await page.goto(await emailedLink(page, email));
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.locator('#login_form').getByRole('button').last().click();
}

async function enrollAuthenticator(page: Page) {
  await expect(page.getByRole('heading', { name: 'Configurar Authenticator' })).toBeVisible();
  await page.getByRole('button', { name: 'Preparar Authenticator' }).click();
  const key = (await page.locator('#mfa-setup-key').innerText()).trim();
  const step = Math.floor(Date.now() / 30_000);
  await page.getByLabel('Código de Authenticator', { exact: true }).fill(authenticatorCode(key));
  const [response] = await Promise.all([
    page.waitForResponse(response => response.url().endsWith('/admin/mfa/enroll') && response.request().method() === 'POST'),
    page.getByRole('button', { name: 'Confirmar Authenticator' }).click(),
  ]);
  expect(response.headers()['cache-control']).toContain('no-store');
  await expect(page.getByRole('heading', { name: 'Guarda tus códigos de recuperación' })).toBeVisible();
  await expect(page.locator('#mfa-recovery-codes li')).toHaveCount(8);
  const codes = await page.locator('#mfa-recovery-codes li').allTextContents();
  return { key, step, codes };
}

test('the owner recovers once, reenrolls and must challenge a subsequent normal login', async ({ page }) => {
  const email = `browser-mfa-recovery-${randomUUID()}@example.test`;
  try {
    await register(page, email);
    operator(['admin.promote', email]);
    await page.goto('/admin');
    const old = await enrollAuthenticator(page);
    await page.locator('a[href="/users/log-out"]').click();
    await normalEmailLogin(page, email);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Verificación de administración' })).toBeVisible();
    await page.getByRole('link', { name: 'Usar un código de recuperación' }).click();
    await page.getByLabel('Código de recuperación', { exact: true }).fill(old.codes[0]);
    await page.getByRole('button', { name: 'Verificar recuperación' }).click();
    await expect(page).toHaveURL(/\/admin\/mfa\/enroll$/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/mfa\/enroll$/);
    const replacement = await enrollAuthenticator(page);
    await page.getByRole('link', { name: 'Continuar a administración' }).click();
    await expect(page.getByRole('heading', { name: 'Administración', exact: true })).toBeVisible();
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await page.locator('a[href="/users/log-out"]').click();
    await normalEmailLogin(page, email);
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Verificación de administración' })).toBeVisible();
    await page.getByRole('link', { name: 'Usar un código de recuperación' }).click();
    await page.getByLabel('Código de recuperación', { exact: true }).fill(old.codes[1]);
    await page.getByRole('button', { name: 'Verificar recuperación' }).click();
    await expect(page.locator('#flash-error')).toContainText('inválido');
    await page.goto('/admin');
    await expect.poll(() => Math.floor(Date.now() / 30_000), { timeout: 35_000 }).toBeGreaterThan(replacement.step);
    // Avoid even a coincidental six-digit equality between independent secrets.
    if (authenticatorCode(old.key) === authenticatorCode(replacement.key)) {
      const step = Math.floor(Date.now() / 30_000);
      await expect.poll(() => Math.floor(Date.now() / 30_000), { timeout: 35_000 }).toBeGreaterThan(step);
    }
    await page.getByLabel('Código de Authenticator', { exact: true }).fill(authenticatorCode(old.key));
    await page.getByRole('button', { name: 'Verificar código' }).click();
    await expect(page.locator('#flash-error')).toContainText(/inválido|utilizado|caducado/);
    await page.getByLabel('Código de Authenticator', { exact: true }).fill(authenticatorCode(replacement.key));
    await page.getByRole('button', { name: 'Verificar código' }).click();
    await expect(page.getByRole('heading', { name: 'Administración', exact: true })).toBeVisible();
  } finally {
    operator(['run', '-e', 'import Ecto.Query; email = System.fetch_env!("MFA_SMOKE_EMAIL"); Juegamuchachon.Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.email == ^email)'], email);
  }
});
