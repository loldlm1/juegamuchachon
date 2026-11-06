import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const enabled = process.env.IDENTITY_REVIEW === '1';
if (enabled && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
test.skip(!enabled, 'Standalone identity bundle only; opt in with IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_ACCOUNT_EVIDENCE_DIR || 'tmp/spec64-70-evidence');
if (enabled) mkdirSync(evidence, { recursive: true });

test('catalog account action reaches the local login specimen and keeps profile information', async ({ page }) => {
  expect((await page.goto('/'))?.status()).toBe(200);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Inicia sesión para competir');
  await page.getByRole('link', { name: 'Explorar acceso', exact: true }).click({ timeout: 3000 });
  await expect(page.getByRole('heading', { name: 'Entra a tu cuenta', exact: true })).toBeVisible();
  await page.goto('/');
  await page.getByText('Revisar estados', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('unverified');
  await page.getByLabel('Texto largo', { exact: true }).check();
  await page.getByRole('button', { name: /^Perfil de/ }).click();
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('ArepitaConQuesoYGuasacacaDelÁvila');
  await page.getByRole('link', { name: 'Explorar mi cuenta', exact: true }).click();
  await expect(page).toHaveURL(/account\.html\?view=settings&account=unverified&long=1/);
});

async function open(page: Page, view: string, suffix = '') {
  expect((await page.goto(`/account.html?view=${view}${suffix}`))?.status()).toBe(200);
}
async function state(page: Page, value: string) {
  if (!await page.locator('#account-state').isVisible()) await page.getByText('Revisar cuenta', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Estado de muestra', exact: true }).selectOption(value);
}
async function password(page: Page, form: string, value = 'muestra_sin_mayusculas') {
  await page.locator(form).getByLabel('Nueva contraseña', { exact: true }).fill(value);
  await page.locator(form).getByLabel('Confirmar nueva contraseña', { exact: true }).fill(value);
}

test('registration retains input, associates errors and accepts only one terms decision', async ({ page }) => {
  await open(page, 'register');
  const form = page.locator('#register-form');
  await expect(form.getByRole('checkbox')).toHaveCount(1);
  await form.getByLabel('Nombre de usuario', { exact: true }).fill('aa');
  await form.getByLabel('Correo electrónico', { exact: true }).fill('arepita@example.invalid');
  await form.getByLabel('Contraseña', { exact: true }).fill('muestra_sin_mayusculas');
  await form.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  const name = form.getByLabel('Nombre de usuario', { exact: true });
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  const description = (await name.getAttribute('aria-describedby'))!.split(' ');
  expect(description).toContain('register-username-error');
  await expect(page.locator('#register-username-error')).toBeVisible();
  await expect(form.getByLabel('Correo electrónico', { exact: true })).toHaveValue('arepita@example.invalid');
  await name.fill('Arepita_07');
  await form.getByLabel('Acepto los términos', { exact: true }).check();
  await form.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.locator('#account-feedback')).toContainText('No se creó una cuenta');
  await form.getByRole('button', { name: 'Leer términos de uso', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(form.getByRole('button', { name: 'Leer términos de uso', exact: true })).toBeFocused();
});

test('password boundaries preserve byte limits without inventing a complexity policy', async ({ page }) => {
  await open(page, 'reset');
  const form = page.locator('#reset-form');
  for (const value of ['corta', 'ñ'.repeat(37)]) {
    await password(page, '#reset-form', value);
    await form.getByRole('button', { name: 'Guardar contraseña', exact: true }).click();
    await expect(form.getByLabel('Nueva contraseña', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  }
  await password(page, '#reset-form');
  await form.getByLabel('Confirmar nueva contraseña', { exact: true }).fill('otra_muestra_distinta');
  await form.getByRole('button', { name: 'Guardar contraseña', exact: true }).click();
  await expect(form.getByLabel('Confirmar nueva contraseña', { exact: true })).toBeFocused();
  await password(page, '#reset-form', 'a'.repeat(72));
  await form.getByRole('button', { name: 'Guardar contraseña', exact: true }).click();
  await expect(page.locator('#account-feedback')).toContainText('Inicia sesión con tu nueva contraseña');
  await expect(page.locator('#account-feedback')).toContainText('sesiones anteriores');
});

test('login failure retains identifier and unverified access stays separate from verification', async ({ page }) => {
  await open(page, 'login');
  const form = page.locator('#login-form');
  await form.getByLabel('Usuario o correo', { exact: true }).fill('arepita@example.invalid');
  await form.getByLabel('Contraseña', { exact: true }).fill('solo_muestra');
  await state(page, 'error');
  await expect(page.locator('#account-feedback')).toContainText('Usuario o contraseña');
  await expect(form.getByLabel('Usuario o correo', { exact: true })).toHaveValue('arepita@example.invalid');
  await state(page, 'idle');
  await form.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.locator('#account-feedback')).toContainText('No se inició sesión');
  await page.getByRole('link', { name: 'Revisar verificación', exact: true }).click();
  await expect(page.locator('#verification-panel')).toContainText('explorar y practicar');
  await expect(page.locator('#verification-panel')).toContainText('competir');
});

test('verification resend, failure, expired and confirmation never imply password reset or login', async ({ page }) => {
  await open(page, 'verification');
  const form = page.locator('#verification-form');
  await form.getByRole('button', { name: 'Reenviar verificación', exact: true }).click();
  await expect(page.locator('#account-feedback')).toContainText('7 días');
  await expect(page.locator('#account-feedback')).toContainText('Si la cuenta necesita');
  await state(page, 'error');
  await expect(page.locator('#account-feedback')).toContainText('enlace anterior');
  await state(page, 'expired');
  await expect(page.locator('#account-feedback')).toContainText('inválido, caducó o ya fue usado');
  await state(page, 'confirm');
  await page.getByRole('button', { name: 'Confirmar correo', exact: true }).click();
  await expect(page.locator('#account-feedback')).toContainText('no inicia sesión ni cambia tu contraseña');
  await expect(page.locator('#verification-panel').getByRole('checkbox')).toHaveCount(0);
});

test('recovery uses a verified address and distinct fifteen minute link with safe generic feedback', async ({ page }) => {
  await open(page, 'recovery');
  const form = page.locator('#recovery-form');
  await form.getByLabel('Usuario o correo', { exact: true }).fill('usuario_ficticio');
  await form.getByRole('button', { name: 'Enviar instrucciones', exact: true }).click();
  await expect(page.locator('#account-feedback')).toContainText('Si la cuenta tiene un correo verificado');
  await expect(page.locator('#account-feedback')).toContainText('15 minutos');
  await expect(form.getByLabel('Usuario o correo', { exact: true })).toHaveValue('usuario_ficticio');
  await state(page, 'error');
  await expect(page.locator('#account-feedback')).toContainText('enlace anterior');
  await open(page, 'reset', '&state=expired');
  await expect(page.locator('#reset-form')).toBeHidden();
  await page.getByRole('link', { name: 'Solicitar otro enlace', exact: true }).click();
  await expect(page.locator('#recovery-panel')).toBeVisible();
});

test('settings distinguish accepted terms, immutable username, email confirmation and sensitive access', async ({ page }) => {
  await open(page, 'settings', '&account=older-terms');
  await expect(page.locator('#accepted-terms')).toContainText('2026-10-01');
  await expect(page.locator('#latest-terms')).toContainText('2026-11-02');
  await expect(page.locator('#settings-panel').getByRole('checkbox')).toHaveCount(0);
  await expect(page.locator('#settings-panel').getByLabel('Nombre de usuario', { exact: true })).toHaveCount(0);
  const current = page.locator('#current-email');
  await page.locator('#email-form').getByLabel('Nuevo correo electrónico', { exact: true }).fill('otra.arepita@example.invalid');
  await page.getByRole('button', { name: 'Cambiar correo', exact: true }).click();
  await expect(current).toHaveText('arepita@example.invalid');
  await expect(page.locator('#account-feedback')).toContainText('Abrir el enlace no cambia tu correo');
  await state(page, 'confirm');
  await page.getByRole('button', { name: 'Confirmar nuevo correo', exact: true }).click();
  await expect(current).toHaveText('otra.arepita@example.invalid');
  await password(page, '#settings-password-form');
  await page.getByRole('button', { name: 'Guardar contraseña', exact: true }).click();
  await expect(page.locator('#account-feedback')).toContainText('Contraseña actualizada');
  await state(page, 'reauthenticate');
  await expect(page.getByRole('button', { name: 'Cambiar correo', exact: true })).toBeDisabled();
  await page.getByRole('link', { name: 'Confirmar mi acceso', exact: true }).click();
  await expect(page.locator('#login-panel')).toBeVisible();
});

test('incomplete username validates public immutable choice without repeating consent', async ({ page }) => {
  await open(page, 'username');
  const form = page.locator('#username-form');
  await expect(page.locator('#username-panel').getByRole('checkbox')).toHaveCount(0);
  for (const value of ['ab', 'ArepitaConQuesoYGuasacacaDelÁvila', 'José']) {
    await form.getByLabel('Nombre de usuario', { exact: true }).fill(value);
    await form.getByRole('button', { name: 'Guardar nombre', exact: true }).click();
    await expect(form.getByLabel('Nombre de usuario', { exact: true })).toHaveAttribute('aria-invalid', 'true');
  }
  await form.getByLabel('Nombre de usuario', { exact: true }).fill('a'.repeat(20));
  await form.getByRole('button', { name: 'Guardar nombre', exact: true }).click();
  await expect(page.locator('#account-feedback')).toContainText('Nombre guardado');
});

test('submitting fixtures are fixed, disabled, keyboard recoverable and retain input', async ({ page }) => {
  await open(page, 'register');
  const field = page.locator('#register-email');
  await field.fill('arepita@example.invalid');
  await state(page, 'submitting');
  await expect(page.locator('#register-form')).toHaveAttribute('aria-busy', 'true');
  await expect(page.getByRole('button', { name: 'Creando cuenta…', exact: true })).toBeDisabled();
  await expect(page.locator('#fixture-status')).toContainText('No hay una solicitud');
  await state(page, 'idle');
  await expect(field).toHaveValue('arepita@example.invalid');
  await page.keyboard.press('Tab');
  await page.getByRole('link', { name: 'Saltar a mi cuenta', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('review validation keeps valid representative input without inventing a field error', async ({ page }) => {
  for (const view of ['verification', 'recovery', 'username']) {
    await open(page, view);
    const field = page.locator(`[data-panel=${view}] input[data-rule]`);
    await expect(field).toHaveValue('Arepita_07');
    await state(page, 'invalid');
    await expect(field).toHaveAttribute('aria-invalid', 'false');
    await expect(field).toHaveValue('Arepita_07');
    await expect(page.locator('#account-feedback')).toBeHidden();
    await expect(page.locator('#account-state')).toHaveValue('idle');
  }
  await open(page, 'verification', '&state=invalid');
  await expect(page.locator('#account-feedback')).toBeHidden();
  await open(page, 'register', '&state=invalid');
  await expect(page.locator('#register-password')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#register-password-error')).toBeVisible();
});

test('explicit new-email confirmation verifies the selected destination for an unverified sample', async ({ page }) => {
  await open(page, 'settings', '&account=unverified');
  await expect(page.locator('#email-proof')).toContainText('sin confirmar');
  await page.locator('#settings-email').fill('confirmada@example.invalid');
  await state(page, 'confirm');
  await page.getByRole('button', { name: 'Confirmar nuevo correo', exact: true }).click();
  await expect(page.locator('#current-email')).toHaveText('confirmada@example.invalid');
  await expect(page.locator('#email-proof')).toContainText('✓ Correo confirmado');
});

test('account settings connect verified chapitas and route unverified access to confirmation', async ({ page }) => {
  await open(page, 'settings');
  const chapitas = page.getByRole('link', { name: 'Explorar mis chapitas', exact: true });
  await expect(chapitas).toHaveAttribute('href', './chapitas.html?account=signed-in', { timeout: 3000 });
  await chapitas.click();
  await expect(page).toHaveURL(/\/chapitas\.html\?account=signed-in$/);
  await expect(page.getByRole('main')).toContainText(/chapitas de prueba/i);

  await open(page, 'settings', '&account=unverified');
  await expect(chapitas).toHaveCount(0);
  const verification = page.getByRole('link', { name: 'Confirmar correo para usar chapitas', exact: true });
  await expect(verification).toHaveAttribute('href', './account.html?view=verification&account=unverified');
  await verification.click();
  await expect(page.locator('#verification-panel')).toBeVisible();
  await expect(page.locator('#account-fixture')).toHaveValue('unverified');

  await open(page, 'settings', '&account=unverified');
  await state(page, 'confirm');
  await page.getByRole('button', { name: 'Confirmar nuevo correo', exact: true }).click();
  await expect(chapitas).toHaveAttribute('href', './chapitas.html?account=signed-in');
  await expect(page.locator('#email-proof')).toHaveText('✓ Correo confirmado');
});

test('login identifier enforces the actual UTF-8 byte ceiling', async ({ page }) => {
  await open(page, 'login');
  const field = page.locator('#login-identifier');
  await field.fill('ñ'.repeat(81));
  await page.locator('#login-password').fill('solo_muestra');
  await page.locator('#login-form button[type=submit]').click();
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#login-identifier-error')).toContainText('160 bytes');
});

test('registration email uses the source character limit separately from login identifier bytes', async ({ page }) => {
  await open(page, 'register');
  const form = page.locator('#register-form');
  await form.getByLabel('Correo electrónico', { exact: true }).fill(`${'🍞'.repeat(80)}@example.invalid`);
  await form.getByLabel('Contraseña', { exact: true }).fill('solo_muestra_12345');
  await form.getByLabel('Acepto los términos', { exact: true }).check();
  await form.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.locator('#register-email')).toHaveAttribute('aria-invalid', 'false');
  await expect(page.locator('#account-feedback')).toContainText('No se creó una cuenta');
});

test('registration next step keeps the fictitious address without copying a password or granting access', async ({ page }) => {
  await open(page, 'register', '&account=unverified&long=1');
  await page.locator('#register-email').fill('direccion.ficticia@example.invalid');
  await page.locator('#register-password').fill('solo_muestra_12345');
  await page.locator('#register-terms').check();
  await page.locator('#register-form button[type=submit]').click();
  const next = page.getByRole('navigation', { name: 'Siguiente paso de cuenta', exact: true });
  await next.getByRole('link', { name: 'Iniciar sesión con contraseña', exact: true }).click({ timeout: 3000 });
  await expect(page.locator('#login-identifier')).toHaveValue('direccion.ficticia@example.invalid');
  await expect(page.locator('#login-password')).toHaveValue('');
  await expect(page).toHaveURL(/view=login&account=unverified&long=1/);
  await page.getByRole('link', { name: 'Olvidé mi contraseña', exact: true }).click();
  await expect(page.locator('#recovery-identifier')).toHaveValue('direccion.ficticia@example.invalid');
  await expect(page.locator('#account-fixture')).toHaveValue('unverified');
  await page.goBack();
  await expect(page.locator('#login-panel')).toBeVisible();
  await expect(page.locator('#login-identifier')).toHaveValue('direccion.ficticia@example.invalid');
});

test('an invalid settings action identifies only its own fields and keeps the other form untouched', async ({ page }) => {
  await open(page, 'settings');
  await page.locator('#settings-email').fill('correo sin arroba');
  await page.locator('#email-form button[type=submit]').click();
  await expect(page.locator('#settings-email')).toBeFocused();
  await expect(page.locator('#settings-email-error')).toBeVisible();
  await expect(page.locator('#settings-password-error')).toBeHidden();
  await expect(page.locator('#settings-confirmation-error')).toBeHidden();
  await expect(page.locator('#current-email')).toHaveText('arepita@example.invalid');
  await page.locator('#settings-email').fill('nueva@example.invalid');
  await page.locator('#email-form button[type=submit]').click();
  await expect(page.locator('#settings-email-error')).toBeHidden();
  await expect(page.locator('#settings-password-error')).toBeHidden();
  await expect(page.locator('#account-feedback')).toContainText('Tu correo actual se conserva');
});

test('confirmed local access exposes truthful practice and competition next steps without verifying the fixture', async ({ page }) => {
  await open(page, 'login', '&account=unverified');
  await page.locator('#login-password').fill('solo_muestra');
  await page.locator('#login-form button[type=submit]').click();
  const next = page.getByRole('navigation', { name: 'Siguiente paso de cuenta', exact: true });
  await expect(next.getByRole('link', { name: 'Explorar práctica de muestra', exact: true })).toHaveAttribute('href', './practice.html?account=unverified');
  await next.getByRole('link', { name: 'Confirmar correo para competir', exact: true }).click();
  await expect(page.locator('#verification-panel')).toBeVisible();
  await expect(page.locator('#account-fixture')).toHaveValue('unverified');
  await state(page, 'confirmed');
  await expect(page.locator('#account-fixture')).toHaveValue('unverified');
  await expect(page.locator('#account-feedback')).toContainText('no inicia sesión');
  await expect(page.locator('#account-next')).toContainText('Iniciar sesión con contraseña');
});

test('wrong-account verification and expired email-change examples preserve proof and the current address', async ({ page }) => {
  await open(page, 'verification', '&state=reauthenticate&account=unverified');
  await expect(page.locator('#account-feedback')).toContainText('No se ha consumido');
  await expect(page.locator('#confirm-verification')).toBeHidden();
  await expect(page.locator('#account-next')).toContainText('Iniciar sesión con contraseña');
  await open(page, 'settings', '&state=expired&account=older-terms');
  await expect(page.locator('#account-feedback')).toContainText('enlace de cambio de correo');
  await expect(page.locator('#account-feedback')).toContainText('7 días');
  await expect(page.locator('#current-email')).toHaveText('arepita@example.invalid');
  await expect(page.locator('#confirm-email')).toBeHidden();
  await expect(page.locator('#accepted-terms')).toContainText('2026-10-01');
});

async function contrast(page: Page, selector: string, property = 'color') {
  return page.locator(selector).evaluate((element, property) => {
    const rgba = (value: string) => value.match(/[\d.]+/g)!.map(Number);
    const linear = (value: number) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    const light = (color: number[]) => color.slice(0, 3).map(v => linear(v / 255)).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    const style = getComputedStyle(element);
    let node: Element | null = property === 'outlineColor' ? element.parentElement : element;
    while (node && rgba(getComputedStyle(node).backgroundColor)[3] === 0) node = node.parentElement;
    const front = light(rgba(style[property]));
    const back = light(rgba(getComputedStyle(node!).backgroundColor));
    return (Math.max(front, back) + .05) / (Math.min(front, back) + .05);
  }, property);
}

for (const [width, height] of [[320, 812], [375, 812], [390, 844], [844, 390], [1280, 800]]) {
  test(`account forms and long identity remain readable at ${width}x${height}`, async ({ page, browser }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'register');
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#register-username').fill('aa');
    await page.locator('#register-form button[type=submit]').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const measured: Record<string, number> = {};
    for (const selector of ['#register-heading', '#username-help', '#register-username-error', '#register-form button[type=submit]', '#register-username']) {
      measured[selector] = await contrast(page, selector);
      expect(measured[selector]).toBeGreaterThanOrEqual(4.5);
    }
    for (const selector of ['#username-help', '#password-help', '#register-username-error', '.sample-banner']) {
      expect(await page.locator(selector).evaluate(node => parseFloat(getComputedStyle(node).fontSize)), `${selector}: essential copy follows the shared body minimum`).toBeGreaterThanOrEqual(14);
    }
    measured.inputBorder = await contrast(page, '#register-email', 'borderTopColor');
    expect(measured.inputBorder).toBeGreaterThanOrEqual(3);
    await page.locator('#register-username').focus();
    measured.focus = await contrast(page, '#register-username', 'outlineColor');
    expect(measured.focus).toBeGreaterThanOrEqual(3);
    for (const control of await page.locator('#register-panel button, #register-panel input:not([type=checkbox]), #register-panel .check-target').all()) {
      const box = (await control.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
      await control.click({ trial: true });
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${evidence}/register-errors-${width}x${height}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Leer términos de uso', exact: true }).click();
    const heading = page.getByRole('dialog').getByRole('heading');
    await expect(heading).toBeFocused();
    const box = (await heading.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    await page.screenshot({ path: `${evidence}/terms-${width}x${height}.png` });
    await page.keyboard.press('Escape');
    await open(page, 'settings', '&account=older-terms&long=1');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const name = page.locator('#public-username');
    expect(await name.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await expect(name).toContainText('ArepitaConQuesoYGuasacacaDelÁvila');
    await expect(page.locator('#current-email')).toContainText('example.invalid');
    await page.screenshot({ path: `${evidence}/settings-long-${width}x${height}.png`, fullPage: true });
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    writeFileSync(`${evidence}/contrast-${width}x${height}.json`, JSON.stringify(measured, null, 2));
    if (width === 390 || width === 844) {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
      const touch = await context.newPage();
      await touch.goto(`${process.env.BASE_URL}/account.html?view=register`);
      await touch.getByLabel('Acepto los términos', { exact: true }).tap();
      await expect(touch.getByLabel('Acepto los términos', { exact: true })).toBeChecked();
      await touch.getByRole('button', { name: 'Leer términos de uso', exact: true }).tap();
      await touch.getByRole('button', { name: 'Volver al registro', exact: true }).tap();
      await context.close();
    }
  });
}

test('local account controls never transmit or store fields and union per-document V8 coverage', async ({ page }) => {
  test.setTimeout(120000);
  const faults: string[] = [], external: string[] = [], writes: string[] = [];
  const origin = new URL(process.env.BASE_URL!).origin;
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => { if (message.type() === 'error') faults.push(message.text()); });
  page.on('requestfailed', request => faults.push(request.url()));
  page.on('response', response => { if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`); });
  page.on('request', request => {
    if (new URL(request.url()).origin !== origin) external.push(request.url());
    if (request.method() !== 'GET') writes.push(request.method());
  });
  const captures: any[] = [];
  for (const view of ['login', 'register', 'verification', 'recovery', 'reset', 'settings', 'username']) {
    await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await open(page, view);
    const options = await page.locator('#account-state option').evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));
    for (const value of options) {
      if (value === 'invalid' && ['verification', 'recovery', 'username'].includes(view)) {
        await page.locator(`[data-panel=${view}] input[data-rule]`).fill(view === 'username' ? 'ab' : '');
      }
      await state(page, value);
      const retained = { login: ['error'], register: ['sent', 'error'], verification: ['sent', 'expired', 'confirmed'], recovery: ['sent'], reset: ['expired', 'confirmed'], settings: ['sent', 'confirm', 'reauthenticate'], username: ['invalid'] };
      if (retained[view].includes(value)) {
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({ path: `${evidence}/${view}-${value}-1280.png`, fullPage: true });
      }
    }
    await state(page, 'idle');
    for (const form of await page.locator('[data-panel]:visible form').all()) {
      for (const field of await form.locator('[data-rule]').all()) {
        const rule = await field.getAttribute('data-rule');
        if (rule === 'terms') await field.check();
        else {
          const fixture = rule === 'username' ? 'Arepita_07' : rule === 'email' ? 'otra@example.invalid' : rule === 'identifier' ? 'Arepita_07' : 'solo_muestra_12345';
          await field.fill('');
          await form.locator('button[type=submit]').click();
          await field.fill(fixture);
        }
      }
      await form.locator('button[type=submit]').click();
    }
    if (view === 'register') {
      await page.getByRole('button', { name: 'Leer términos de uso', exact: true }).click();
      await page.getByRole('button', { name: 'Volver al registro', exact: true }).click();
    }
    if (view === 'verification') {
      await state(page, 'confirm');
      await page.getByRole('button', { name: 'Confirmar correo', exact: true }).click();
    }
    if (view === 'settings') {
      await page.getByRole('combobox', { name: 'Cuenta de ejemplo', exact: true }).selectOption('unverified');
      await page.getByRole('combobox', { name: 'Cuenta de ejemplo', exact: true }).selectOption('older-terms');
      await page.getByLabel('Texto largo', { exact: true }).check();
      await page.getByLabel('Texto largo', { exact: true }).uncheck();
      await state(page, 'confirm');
      await page.locator('#settings-email').fill('arepita@example.invalid');
      await page.getByRole('button', { name: 'Confirmar nuevo correo', exact: true }).click();
      await state(page, 'confirm');
      await page.locator('#settings-email').fill('otra@example.invalid');
      await page.getByRole('button', { name: 'Confirmar nuevo correo', exact: true }).click();
    }
    await page.getByRole('link', { name: 'Saltar a mi cuenta', exact: true }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('navigation', { name: 'Vistas de cuenta', exact: true }).getByRole('link', { name: 'Acceso', exact: true }).click();
    await page.goBack();
    captures.push({ document: view, entries: (await page.coverage.stopJSCoverage()).filter(entry => entry.url.endsWith('/account.js')) });
  }
  await open(page, 'untrusted', '&state=untrusted&account=untrusted&long=untrusted');
  await expect(page.locator('#login-panel')).toBeVisible();
  await expect(page.locator('#account-state')).toHaveValue('idle');
  expect(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length, cookies: document.cookie }))).toEqual({ local: 0, session: 0, cookies: '' });
  const sources = new Set(captures.flatMap(capture => capture.entries.map((entry: any) => entry.source)));
  expect(sources.size).toBe(1);
  const functions = new Map<string, boolean>();
  const observations = new Map<string, any[]>();
  const ranges = new Map<string, { functionKey: string, start: number, end: number }>();
  for (const capture of captures) for (const entry of capture.entries) for (const fn of entry.functions) {
    const root = fn.ranges[0];
    const functionKey = `${root.startOffset}:${root.endOffset}`;
    functions.set(functionKey, functions.get(functionKey) || root.count > 0);
    observations.set(functionKey, [...observations.get(functionKey) || [], fn]);
    for (const range of fn.ranges) {
      ranges.set(`${functionKey}/${range.startOffset}:${range.endOffset}`, { functionKey, start: range.startOffset, end: range.endOffset });
    }
  }
  // V8 omits a nested range when its count equals its enclosing range. An absent
  // exact offset is not a miss: use the most-specific containing observation in
  // the same function, preserving an explicit nested zero when present.
  const hits = [...ranges.entries()].map(([offset, range]) => {
    const hit = observations.get(range.functionKey)!.some(fn => {
      const enclosing = fn.ranges.filter(item => item.startOffset <= range.start && item.endOffset >= range.end)
        .sort((a, b) => (a.endOffset - a.startOffset) - (b.endOffset - b.startOffset))[0];
      return enclosing.count > 0;
    });
    return { offset, hit };
  });
  const covered = hits.filter(range => range.hit).length;
  const result = { metric: 'union of identical-source V8 function/block entry offsets across captured journeys, all navigations retained; absent nested offsets use the most-specific enclosing count in the same function; not native line/branch/byte coverage', covered, total: ranges.size, percent: covered / ranges.size * 100, functionsCovered: [...functions.values()].filter(Boolean).length, functionsTotal: functions.size, uncoveredOffsets: hits.filter(range => !range.hit).map(range => range.offset), captures };
  writeFileSync(`${evidence}/coverage.json`, JSON.stringify(result, null, 2));
  writeFileSync(`${evidence}/browser-safety.json`, JSON.stringify({ faults, external, writes, sourceCount: sources.size }, null, 2));
  expect(faults).toEqual([]);
  expect(external).toEqual([]);
  expect(writes).toEqual([]);
  expect(result.percent).toBeGreaterThanOrEqual(80);
});
