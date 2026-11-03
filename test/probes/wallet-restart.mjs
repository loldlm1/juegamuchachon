import { chromium, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { chmodSync, closeSync, cpSync, existsSync, mkdtempSync, openSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

// Operator-level local probe: keep one real browser session while its isolated
// backend VM stops and starts. No restart hook is exposed by the application.
const reservation = createServer();
await new Promise((resolve, reject) => reservation.once('error', reject).listen(0, '127.0.0.1', resolve));
const port = reservation.address().port;
await new Promise(resolve => reservation.close(resolve));
const baseURL = `http://127.0.0.1:${port}`;
const directory = mkdtempSync(join(tmpdir(), 'juegamuchachon-wallet-restart-'));
chmodSync(directory, 0o700);
const logPath = join(directory, 'backend.log');
const log = openSync(logPath, 'a', 0o600);
const buildPath = join(directory, 'build');
if (existsSync('_build/dev')) cpSync('_build/dev', buildPath, { recursive: true });
let backend;
let browser;
let phase = 'startup';

async function startBackend() {
  backend = spawn('bin/e2e-server', [], {
    detached: true,
    stdio: ['ignore', log, log],
    env: { ...process.env, MIX_BUILD_PATH: buildPath, E2E_PORT: String(port), E2E_DATABASE: 'juegamuchachon_e2e_wallet_restart' },
  });
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (backend.exitCode !== null || backend.signalCode !== null) throw new Error('Isolated backend failed to start.');
    try {
      if ((await fetch(baseURL, { signal: AbortSignal.timeout(1_000) })).status === 200) return backend.pid;
    } catch { /* Wait only for the owned local process to become ready. */ }
    await pause(250);
  }
  throw new Error('Isolated backend readiness timed out.');
}

async function stopBackend() {
  const child = backend;
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  backend = undefined;
  const exited = new Promise(resolve => child.once('exit', resolve));
  process.kill(-child.pid, 'SIGTERM');
  const timer = setTimeout(() => { if (child.exitCode === null && child.signalCode === null) process.kill(-child.pid, 'SIGKILL'); }, 10_000);
  await exited;
  clearTimeout(timer);
}

try {
  const originalPid = await startBackend();
  browser = await chromium.launch();
  const context = await browser.newContext({ baseURL, locale: 'es-VE' });
  const page = await context.newPage();
  phase = 'normal registration and confirmation';
  const email = `wallet-restart-${randomUUID()}@example.test`;
  const password = 'synthetic restart password 2026';
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario', { exact: true }).fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await page.getByLabel('Correo electrónico', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByLabel('Acepto los términos', { exact: true }).check();
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  const inbox = await context.newPage();
  await inbox.goto('/dev/mailbox');
  await expect(inbox.locator('#email-details__to')).toContainText(email);
  const proof = await inbox.locator('#text-body-content a[href*="/users/verify-email/"]').first().getAttribute('href');
  await inbox.close();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  const login = page.locator('#login_form_password');
  await login.getByLabel('Usuario o correo', { exact: true }).fill(email);
  await login.getByLabel('Contraseña', { exact: true }).fill(password);
  await login.getByRole('button', { name: 'Iniciar sesión', exact: true }).click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
  await page.goto(new URL(proof).pathname);
  await page.locator('#email_verification_form').getByRole('button').click();
  await expect(page).toHaveURL(/\/users\/verification$/);
  await page.goto('/saldo');
  phase = 'normal free recharge';
  await expect(page.locator('#available-balance')).toHaveText('0 chapitas');
  await page.locator('#recharge-form').getByLabel('Importe en chapitas').fill('12,34');
  const [acceptedRequest] = await Promise.all([
    page.waitForRequest(request => request.method() === 'POST' && new URL(request.url()).pathname === '/saldo/recargas'),
    page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click(),
  ]);
  const operationId = new URLSearchParams(acceptedRequest.postData() || '').get('recharge[operation_id]');
  if (!operationId) throw new Error('accepted_recharge_identity_missing');
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas');
  await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');

  await stopBackend();
  phase = 'backend restart and persisted balance';
  const restartedPid = await startBackend();
  expect(restartedPid).not.toBe(originalPid);
  await page.goto('/saldo');
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas');
  phase = 'persisted accepted operation identity';
  await expect(page.getByText(operationId, { exact: true })).toBeVisible();

  const csrf = await page.locator('meta[name="csrf-token"]').getAttribute('content');
  phase = 'identity-preserving retry and invalid amount';
  const retry = await context.request.post('/saldo/recargas', {
    form: { _csrf_token: csrf, 'recharge[operation_id]': operationId, 'recharge[amount]': '12,34' },
  });
  expect(retry.status()).toBe(200);
  await page.goto('/saldo');
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas');
  phase = 'single accepted recharge in movement history';
  await expect(page.getByRole('region', { name: 'Movimientos de saldo' }).getByText('Recarga simulada', { exact: true })).toHaveCount(1);
  phase = 'invalid precision rejection';
  await page.locator('#recharge-form').getByLabel('Importe en chapitas').fill('1,001');
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#flash-error')).toContainText('Importe inválido');
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas');
  console.log(JSON.stringify({ result: 'passed', backend_restarted: true, persisted_minor: 1234, reserved_minor: 0, retry_effects: 1, invalid_amount_rejected: true }));
} catch (error) {
  // Keep the phase and exit status without retaining credential-bearing browser errors.
  writeFileSync(join(directory, 'failure.txt'), `Probe phase: ${phase}\nLocation: ${String(error.stack || '').match(/wallet-restart\.mjs:\d+:\d+/)?.[0] || 'unknown'}\nFailure details withheld because browser errors may contain credentials or private DOM.`, { mode: 0o600 });
  console.error(`Wallet restart probe failed during ${phase}. Private diagnostics: ${directory}`);
  process.exitCode = 1;
} finally {
  let cleanupFailed = false;
  try { await browser?.close(); } catch { cleanupFailed = true; }
  try { await stopBackend(); } catch { cleanupFailed = true; }
  try { closeSync(log); } catch { cleanupFailed = true; }
  try { rmSync(buildPath, { recursive: true, force: true }); } catch { cleanupFailed = true; }
  if (cleanupFailed) { console.error('Owned wallet probe cleanup failed.'); process.exitCode = 1; }
}
