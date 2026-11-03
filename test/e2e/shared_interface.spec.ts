import { randomUUID } from 'node:crypto';
import { expect, test, type Locator, type Page } from './support/private';
import { fixturePassword, passwordLogin, registerAndConfirm } from './support/player';

// Verification and private account data must not enter retained runner artifacts.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(90_000);
test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    const location = error.stack?.match(/shared_interface\.spec\.ts:\d+:\d+/)?.[0] || '';
    const measuredContrast = error.message?.match(/Measured text contrast: [^\n]+/)?.[0];
    error.message = measuredContrast || `Shared Spanish interface assertion failed at ${location}; private browser details omitted.`;
    error.stack = undefined;
    error.value = undefined;
    error.errorContext = undefined;
  }
});

async function fitsViewport(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

async function usableTarget(target: Locator, width: number) {
  await expect(target).toBeVisible();
  const box = await target.boundingBox();
  expect(box !== null && box.x >= 0 && box.x + box.width <= width + 1 && box.height >= 24).toBe(true);
  await target.click({ trial: true });
}

async function readableText(target: Locator, label: string) {
  const contrast = await target.evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished));
    const style = getComputedStyle(element);
    const context = document.createElement('canvas').getContext('2d')!;
    const pixel = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].map(value => value / 255);
    };
    const over = (front: number[], back: number[]) => {
      const alpha = front[3] + back[3] * (1 - front[3]);
      return [0, 1, 2].map(index => alpha === 0 ? 0 :
        (front[index] * front[3] + back[index] * back[3] * (1 - front[3])) / alpha).concat(alpha);
    };
    let background = [0, 0, 0, 0];
    for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
      background = over(background, pixel(getComputedStyle(ancestor).backgroundColor));
      if (background[3] === 1) break;
    }
    background = over(background, [1, 1, 1, 1]);
    const luminance = (color: number[]) => {
      const channels = color.slice(0, 3).map(channel => {
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const foregroundLuminance = luminance(over(pixel(style.color), background));
    const backgroundLuminance = luminance(background);
    return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
      (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
  });
  expect.soft(contrast, `Measured text contrast: ${label} is ${contrast.toFixed(2)}; minimum 4.5.`).toBeGreaterThanOrEqual(4.5);
}

async function readableThemes(page: Page, target: Locator, label: string) {
  for (const theme of ['dark', 'light']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-theme', value), theme);
    await readableText(target, `${label} (${theme})`);
  }
}

for (const width of [320, 375, 1280]) {
  test(`catalog, account and chapita navigation remain usable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await fitsViewport(page);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Ir al contenido', exact: true });
    await expect(skip).toBeFocused();
    expect(await skip.evaluate(element => {
      const style = getComputedStyle(element);
      return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
    })).toBe(true);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();

    const email = await registerAndConfirm(page, 'interface-long-private-email');
    const nav = page.getByRole('navigation', { name: 'Navegación principal', exact: true });
    await expect(nav).not.toContainText(email);
    await expect(nav.getByRole('link', { name: 'Administración', exact: true })).toHaveCount(0);
    await fitsViewport(page);
    for (const label of ['Catálogo', 'Ranking de ganancias', 'Mi cuenta', 'Chapitas de prueba', 'Cerrar sesión']) {
      await usableTarget(nav.getByRole('link', { name: label, exact: true }), width);
    }
    await nav.getByRole('link', { name: 'Ranking de ganancias', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Ranking de ganancias', exact: true })).toBeVisible();
    await fitsViewport(page);
    await nav.getByRole('link', { name: 'Mi cuenta', exact: true }).click();
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    const emailForm = page.locator('#email_form');
    await expect(emailForm.getByLabel('Correo electrónico', { exact: true })).toHaveValue(email);
    await fitsViewport(page);
    await usableTarget(emailForm.getByRole('button', { name: 'Cambiar correo', exact: true }), width);

    const now = Date.now();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now + 1000);
    await emailForm.getByLabel('Correo electrónico', { exact: true }).fill(`another-long-private-${randomUUID()}@example.test`);
    await emailForm.getByRole('button', { name: 'Cambiar correo', exact: true }).click();
    await expect(page.locator('#flash-info')).toBeVisible();
    await readableThemes(page, page.locator('#flash-info .alert'), 'info notice');
    await fitsViewport(page);
    await usableTarget(nav.getByRole('link', { name: 'Cerrar sesión', exact: true }), width);
    await nav.getByRole('link', { name: 'Chapitas de prueba', exact: true }).click();
    await page.clock.resume();
    await expect(page).toHaveURL(/\/saldo$/);
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    const amount = page.locator('#recharge-form').getByLabel('Importe en chapitas', { exact: true });
    await usableTarget(amount, width);
    await amount.fill('12');
    await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
    await expect(page.locator('#available-balance')).toHaveText('12 chapitas');
    await expect(page.getByRole('region', { name: 'Movimientos de saldo', exact: true })).toContainText('12 chapitas');
    await fitsViewport(page);
    for (const [kind, button, balance] of [
      ['recharge', 'Recarga simulada gratuita', '13 chapitas'],
      ['withdrawal', 'Solicitar retiro simulado', '12,99 chapitas'],
    ]) {
      await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
      const input = page.locator(`#${kind}-amount`);
      const identity = page.locator(`input[name="${kind}[operation_id]"]`);
      const id = await identity.inputValue();
      await input.fill('0,001');
      await page.getByRole('button', { name: button, exact: true }).click();
      await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(input).toHaveAccessibleDescription(/Importe inválido/);
      await expect(input).toHaveValue('0,001');
      await expect(identity).toHaveValue(id);
      await readableThemes(page, page.locator(`#${kind}-amount-errors p`), `${kind} inline error`);
      await expect(page.locator('#flash-error')).toContainText('Importe inválido');
      await readableThemes(page, page.locator('#flash-error .alert'), 'error notice');
      await page.clock.fastForward(6_000);
      await expect(input).toHaveAccessibleDescription(/Importe inválido/);
      await page.clock.resume();
      await fitsViewport(page);
      await input.fill(kind === 'recharge' ? '1' : '0,01');
      await expect(input).not.toHaveAttribute('aria-invalid', 'true');
      await expect(identity).toHaveValue(id);
      await page.getByRole('button', { name: button, exact: true }).click();
      await expect(page.locator('#available-balance')).toHaveText(balance);
      await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');
      await expect(input).toHaveValue('');
      await expect(page.locator(`#${kind}-amount-errors`)).toHaveCount(0);
    }
    await nav.getByRole('link', { name: 'Catálogo', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Catálogo de juegos', exact: true })).toBeVisible();
    const example = page.locator('#game-ejemplo-staging');
    await usableTarget(example.getByRole('button', { name: 'Entrar a competición', exact: true }), width);
    await example.getByRole('button', { name: 'Iniciar práctica', exact: true }).click();
    await expect(page).toHaveURL(/\/practica\/integracion$/);
    await usableTarget(page.getByRole('button', { name: 'Iniciar práctica', exact: true }), width);
    await fitsViewport(page);
  });
}

test('mobile registration explains and corrects a field error without losing other inputs', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  const form = page.locator('#registration_form');
  for (const theme of ['dark', 'light']) {
    await page.locator('html').evaluate((element, value) => element.setAttribute('data-theme', value), theme);
    await readableText(form.getByRole('button', { name: 'Crear cuenta', exact: true }), `primary action (${theme})`);
  }
  const username = form.getByLabel('Nombre de usuario', { exact: true });
  const email = form.getByLabel('Correo electrónico', { exact: true });
  const address = `long-private-address-${randomUUID()}@example.test`;
  await email.fill(address);
  await form.getByLabel('Contraseña', { exact: true }).fill(fixturePassword);
  await username.fill('áéí');
  await expect(username).toHaveAttribute('aria-invalid', 'true');
  await readableThemes(page, page.locator('#user_username-errors p'), 'inline field error');
  await expect(username).toHaveAccessibleDescription(/Será público.*entre 3 y 20 letras/s);
  await expect(email).toHaveValue(address);
  await fitsViewport(page);
  await username.fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await expect(username).not.toHaveAttribute('aria-invalid', 'true');
  await expect(username).toHaveAccessibleDescription(/Será público y no se podrá cambiar\.$/);
  await expect(email).toHaveValue(address);
  await form.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  const terms = form.getByLabel('Acepto los términos', { exact: true });
  await expect(terms).toHaveAttribute('aria-invalid', 'true');
  await expect(terms).toHaveAccessibleDescription('Debes aceptar los términos');
  await terms.focus();
  await page.keyboard.press('Space');
  await expect(terms).toBeChecked();
  await expect(terms).not.toHaveAttribute('aria-invalid', 'true');
  await form.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  await expect(page.locator('#login_form_password').getByRole('button')).toHaveCount(1);
  await fitsViewport(page);
  await passwordLogin(page, address);
  await page.goto('/users/verification');
  const resend = page.getByRole('button', { name: 'Reenviar verificación', exact: true });
  await page.mouse.move(0, 0);
  await readableThemes(page, resend, 'soft verification action');
  await resend.hover();
  await readableThemes(page, resend, 'hovered soft verification action');
  await page.mouse.move(0, 0);
  await resend.focus();
  await readableThemes(page, resend, 'focused soft verification action');
});
