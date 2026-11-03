import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { expect, test } from './support/private';
import { registerAndConfirm } from './support/player';

// The pinned runner otherwise retains a page snapshot on failure, including MFA setup pages.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(120_000);

function operator(args: string[], email?: string) {
  try {
    execFileSync('bin/e2e-mix', args, {
      env: { ...process.env, INSPECTION_SMOKE_EMAIL: email || '' },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 30_000,
    });
  } catch {
    throw new Error('The isolated administrator inspection setup or cleanup failed.');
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

test('the MFA administrator searches a private account and follows its read-only movement sources', async ({ page, browser, baseURL }) => {
  const created: string[] = [];
  const playerContext = await browser.newContext({ baseURL });
  try {
    const player = await playerContext.newPage();
    const target = await registerAndConfirm(player, 'inspection-player');
    created.push(target);
    const owner = await registerAndConfirm(page, 'inspection-owner');
    created.push(owner);
    operator(['admin.promote', owner]);
    await page.goto('/admin');
    await page.getByRole('button', { name: 'Preparar Authenticator' }).click();
    const key = (await page.locator('#mfa-setup-key').innerText()).trim();
    await page.getByLabel('Código de Authenticator', { exact: true }).fill(authenticatorCode(key));
    await page.getByRole('button', { name: 'Confirmar Authenticator' }).click();
    await page.getByRole('link', { name: 'Continuar a administración' }).click();
    await expect(page.getByRole('heading', { name: 'Resumen', exact: true })).toBeVisible();
    await expect(page.locator('#summary-available')).toContainText('chapitas');
    await page.getByRole('navigation', { name: 'Administración', exact: true }).getByRole('link', { name: 'Usuarios', exact: true }).click();
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await page.getByLabel('Buscar por usuario, correo o ID de cuenta', { exact: true }).fill('no-account-matches-this-query');
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await expect(page.locator('#users-empty')).toBeVisible();
    await page.getByLabel('Buscar por usuario, correo o ID de cuenta', { exact: true }).fill(target.toUpperCase());
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await expect(page.locator('#admin-users tbody tr')).toHaveCount(1);
    await expect(page.locator('#admin-users tbody')).toContainText(target);
    await page.locator('#admin-users tbody').getByRole('link', { name: 'Ver cuenta' }).click();
    await expect(page.locator('#admin-user-detail')).toContainText(target);
    await expect(page.locator('#user-wallet')).toContainText('Sin saldo creado');
    await expect(page.locator('#user-available')).toContainText('0 chapitas');
    await expect(page.locator('#user-reserved')).toContainText('0 chapitas');
    await expect(page.locator('#user-verification')).toContainText('Verificación de prueba');
    const detailPath = new URL(page.url()).pathname;
    await page.getByRole('button', { name: 'Actualizar estado', exact: true }).click();
    await expect(page.locator('#user-wallet')).toContainText('Sin saldo creado');
    await expect(page.locator('#flash-error')).toHaveCount(0);
    await expect(page.locator('#movements-empty')).toBeVisible();

    // Real player HTTP forms create the financial facts; admin navigation only reads them.
    await player.goto('/saldo');
    await player.locator('#recharge-amount').fill('12,34');
    // Financial identities are deliberately retained in this isolated browser database.
    created.splice(created.indexOf(target), 1);
    await player.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
    await expect(player.locator('#available-balance')).toHaveText('12,34 chapitas');
    await player.locator('#withdrawal-amount').fill('2,34');
    const [withdrawalRequest] = await Promise.all([
      player.waitForRequest(request => request.method() === 'POST' && new URL(request.url()).pathname === '/saldo/retiros'),
      player.getByRole('button', { name: 'Solicitar retiro simulado', exact: true }).click(),
    ]);
    const withdrawal = new URLSearchParams(withdrawalRequest.postData() || '').get('withdrawal[operation_id]');
    if (!withdrawal) throw new Error('The accepted withdrawal request has no operation identity.');
    await expect(player.locator('#available-balance')).toHaveText('10 chapitas');
    await expect(player.locator('#reserved-balance')).toHaveText('0 chapitas');
    await page.getByRole('button', { name: 'Actualizar estado', exact: true }).click();
    await expect(page.locator('#user-available')).toContainText('10 chapitas');
    await page.getByRole('combobox', { name: 'Tipo de movimiento', exact: true }).selectOption('withdrawal_completion');
    await page.getByRole('button', { name: 'Filtrar movimientos', exact: true }).click();
    await expect(page.locator('#admin-movements tbody tr')).toHaveCount(1);
    await expect(page.locator('#admin-movements')).toContainText('Retiro completado');
    await page.locator('#admin-movements').getByRole('link', { name: 'Origen', exact: true }).click();
    await expect(page.locator('#operation-detail')).toContainText(withdrawal);
    await expect(page.locator('#operation-detail')).toContainText('Reserva para retiro');
    await page.locator('#related-operations').getByRole('link', { name: 'Retiro completado', exact: true }).click();
    await expect(page.locator('#operation-detail')).toContainText('Retiro completado');
    await expect(page.locator('#operation-detail .movement-available')).toHaveText('0 chapitas');
    await expect(page.locator('#operation-detail .movement-reserved')).toHaveText('-2,34 chapitas');
    const sourcePath = new URL(page.url()).pathname;
    await page.getByRole('button', { name: 'Actualizar estado', exact: true }).click();
    await expect(page.locator('#operation-detail')).toContainText('Retiro completado');
    expect((await player.goto(sourcePath))?.status()).toBe(403);
    await expect(player.locator('#operation-detail')).toHaveCount(0);
    const denied = await player.goto(detailPath);
    expect(denied?.status()).toBe(403);
    await expect(player.getByText('No tienes acceso a la administración.')).toBeVisible();
    await expect(player.getByText(owner, { exact: true })).toHaveCount(0);
    await page.getByRole('navigation', { name: 'Administración', exact: true }).getByRole('link', { name: 'Juegos', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Juegos', exact: true })).toBeVisible();
  } finally {
    await playerContext.close();
    for (const email of created) {
      operator(['run', '-e', 'import Ecto.Query; email = System.fetch_env!("INSPECTION_SMOKE_EMAIL"); Juegamuchachon.Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.email == ^email)'], email);
    }
  }
});

const redact = (value?: string) => value
  ?.replace(/\/users\/(?:log-in|verify-email|reset-password)\/[^\s"'<>]+/g, '/users/credential/[REDACTED]')
  .replace(/\b[A-Z2-7]{26,32}\b/g, '[REDACTED MFA MATERIAL]')
  .replace(/\b[0-9]{6}\b/g, '[REDACTED CODE]');

test.afterEach(async ({}, testInfo) => {
  for (const error of testInfo.errors) {
    error.message = redact(error.message);
    error.stack = redact(error.stack);
    error.value = redact(error.value);
    error.errorContext = undefined;
  }
});
