import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const identityReview = process.env.IDENTITY_REVIEW === '1';
if (identityReview && !process.env.BASE_URL) {
  throw new Error('IDENTITY_REVIEW=1 requires BASE_URL for the standalone review server.');
}
test.skip(!identityReview, 'Standalone identity bundle only; opt in with IDENTITY_REVIEW=1 and BASE_URL.');

const evidence = resolve(process.env.IDENTITY_EVIDENCE_DIR || 'tmp/spec64-65-ui-evidence');
if (identityReview) mkdirSync(evidence, { recursive: true });

async function decoded(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => image.decode()));
  });
}

async function review(page: Page) {
  await page.getByText('Revisar estados', { exact: true }).click();
}

async function readable(target: Locator, colorProperty: 'color' | 'outlineColor' | 'borderTopColor' = 'color') {
  return target.evaluate((element, property) => {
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
    for (let node: Element | null = property === 'outlineColor' ? element.parentElement : element; node; node = node.parentElement) {
      background = over(background, pixel(getComputedStyle(node).backgroundColor));
      if (background[3] === 1) break;
    }
    const luminance = (color: number[]) => {
      const channels = color.slice(0, 3).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
      return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
    };
    const foreground = luminance(over(pixel(getComputedStyle(element)[property]), background));
    const back = luminance(background);
    return (Math.max(foreground, back) + .05) / (Math.min(foreground, back) + .05);
  }, colorProperty);
}

test.beforeEach(async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
});

test('catalog navigation presents truthful room and practice choices and returns to games', async ({ page }) => {
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Culebreo', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Saltar a los juegos', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#culebreo$/);
  await expect(page.getByRole('heading', { name: 'Culebreo', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();
  const practice = page.getByRole('button', { name: 'Practicar', exact: true });
  await practice.click();
  await expect(page.getByRole('dialog')).toContainText('sin entrada, premios ni cambios en tus chapitas o ranking');
  await page.keyboard.press('Escape');
  await expect(practice).toBeFocused();
  await page.getByRole('button', { name: 'Ver salas para jugar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('correo confirmado');
  await page.getByRole('button', { name: 'Volver al juego', exact: true }).click();
  await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tu próxima jugada.', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await page.getByRole('link', { name: 'Juegamuchachón, volver a juegos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tu próxima jugada.', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Ranking', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ranking de ganancias', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/ranking.html$/);
  await expect(page.getByRole('region', { name: 'Selección del ranking' })).toContainText('Culebreo');
  await expect(page.getByRole('button', { name: 'Esta semana', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#ranking-rules')).toContainText(/Práctica,[\s\S]*no cuentan/);
});


test('practice requires sign-in but accepts an unverified account without financial effects', async ({ page }) => {
  await page.getByRole('button', { name: 'Practicar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Inicia sesión para practicar');
  await expect(page.getByRole('dialog')).toContainText('sin entrada, premios ni cambios en tus chapitas o ranking');
  await page.keyboard.press('Escape');
  await review(page);
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('unverified');
  await page.getByRole('button', { name: 'Practicar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Puedes practicar aunque tu correo siga sin confirmar');
  await expect(page.getByRole('dialog')).toContainText('sin entrada, premios ni cambios en tus chapitas o ranking');
});

test('synthetic account states preserve unverified browsing and practice', async ({ page }) => {
  await review(page);
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('signed-in');
  await page.getByRole('button', { name: 'Perfil de Arepita', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Correo confirmado');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('unverified');
  await expect(page.getByRole('status', { name: 'Estado de la cuenta' })).toContainText('Confirma tu correo');
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await page.getByRole('button', { name: 'Ver salas para jugar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Confirma tu correo para competir');
  await page.getByRole('button', { name: 'Volver al juego', exact: true }).click();
  await page.getByRole('button', { name: 'Practicar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('sin entrada, premios ni cambios en tus chapitas o ranking');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('signed-out');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Inicia sesión para competir');
  await expect(page.getByRole('dialog').getByRole('checkbox')).toHaveCount(0);
});

test('empty, loading, partial, unavailable and error states offer safe recovery', async ({ page }) => {
  await review(page);
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('empty');
  await expect(page.getByRole('heading', { name: 'Todavía no hay juegos por aquí' })).toBeVisible();
  await page.getByRole('button', { name: 'Ver todos los juegos', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ver juego', exact: true })).toBeFocused();
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('error');
  await expect(page.getByRole('heading', { name: 'No pudimos mostrar los juegos' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver a intentar', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Estado del catálogo' })).toContainText('✓ Listo');
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('loading');
  await expect(page.getByRole('heading', { name: 'Buscando tu próxima partida…' })).toBeVisible();
  await page.getByRole('button', { name: 'Mostrar catálogo', exact: true }).click();
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('partial');
  await expect(page.getByRole('status', { name: 'Estado del catálogo' })).toContainText('siguen en proyecto');
  await expect(page.getByRole('button', { name: 'Ver juego', exact: true })).toBeEnabled();
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('unavailable');
  await expect(page.getByRole('button', { name: 'Aún no disponible', exact: true })).toHaveCount(2);
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Ver salas para jugar', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Practicar', exact: true })).toBeDisabled();
  await expect(page.getByText('Por ahora Culebreo no está disponible. Puedes volver al catálogo.')).toBeVisible();
  await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption('available');
  await page.getByLabel('Texto largo').check();
  await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('signed-in');
  await page.getByRole('button', { name: 'Perfil de ArepitaConQuesoYGuasacacaDelÁvila', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('ArepitaConQuesoYGuasacacaDelÁvila');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  await expect(page.getByText(/Encuentra tu espacio en la arena/)).toBeVisible();
});

test('local assets, font and browser effects stay inside the review bundle', async ({ page }) => {
  const faults: string[] = [];
  const external: string[] = [];
  const writes: string[] = [];
  const origin = new URL(page.url()).origin;
  page.on('pageerror', error => faults.push(error.message));
  page.on('console', message => { if (message.type() === 'error') faults.push(message.text()); });
  page.on('requestfailed', request => faults.push(request.url()));
  page.on('response', response => { if (response.status() >= 400) faults.push(`${response.status()} ${response.url()}`); });
  page.on('request', request => {
    if (new URL(request.url()).origin !== origin) external.push(request.url());
    if (request.method() !== 'GET') writes.push(request.method());
  });
  await page.reload();
  await decoded(page);
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Culebreo', level: 1, exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Practicar', exact: true }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ver salas para jugar', exact: true }).click();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => [...document.fonts].some(font => font.family === 'Montserrat' && font.status === 'loaded'))).toBe(true);
  expect(await page.locator('img').evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
  expect(faults).toEqual([]);
  expect(external).toEqual([]);
  expect(writes).toEqual([]);
});

for (const [width, height] of [[390, 844], [844, 390], [1280, 800], [320, 812], [375, 812]]) {
  test(`rendered ${width}x${height}: usable geometry, keyboard, contrast and reduced motion`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await decoded(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Saltar a los juegos' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const target of await page.locator('button:visible:not(:disabled), header a, summary').all()) {
      const box = await target.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      await target.click({ trial: true });
    }
    const openGame = page.getByRole('button', { name: 'Ver juego', exact: true });
    await openGame.focus();
    expect(await openGame.evaluate(element => parseFloat(getComputedStyle(element).outlineWidth))).toBeGreaterThanOrEqual(3);
    const contrast: Record<string, number> = {};
    for (const selector of ['#catalog-title', '#welcome-copy', '#game-description', '.availability', '#view-game', '.secondary', '.concept-label', '.play-note', '.art-label']) {
      contrast[selector] = await readable(page.locator(selector).first());
      expect(contrast[selector], selector).toBeGreaterThanOrEqual(4.5);
    }
    contrast.focus = await readable(openGame, 'outlineColor');
    contrast.controlBorder = await readable(page.locator('.secondary').first(), 'borderTopColor');
    expect(contrast.focus).toBeGreaterThanOrEqual(3);
    expect(contrast.controlBorder).toBeGreaterThanOrEqual(3);
    writeFileSync(`${evidence}/contrast-${width}x${height}.json`, JSON.stringify(contrast, null, 2));
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${evidence}/catalog-${width}x${height}.png`, fullPage: true });
    await review(page);
    await page.getByLabel('Texto largo').check();
    await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('unverified');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${evidence}/long-unverified-${width}x${height}.png`, fullPage: true });
    await openGame.click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Ver salas para jugar', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({ path: `${evidence}/permission-${width}x${height}.png`, fullPage: true });
  });
}

test('catalog demonstrations have measured Chromium V8 function and block coverage', async ({ page }) => {
  await page.coverage.startJSCoverage();
  await page.reload();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await review(page);
  // Cross-document Ranking navigation is covered by identity_results. Keep
  // this catalog-only coverage session in its original document.
  for (const account of ['signed-in', 'unverified', 'signed-out']) {
    await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption(account);
    await page.locator('#account-button').click();
    await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
    if (account !== 'signed-in') {
      await page.getByRole('button', { name: 'Chapitas', exact: true }).click();
      const access = page.getByRole('dialog').getByRole('link');
      await expect(access).toHaveAttribute('href', account === 'unverified' ? './account.html?view=verification&account=unverified' : './account.html?view=login');
      await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Culebreo', exact: true, level: 1 })).toBeVisible();
    // Confirmed room navigation is exercised by identity_rooms; keep this
    // coverage session within the catalog document for truthful V8 accounting.
    for (const action of account === 'signed-in' ? ['Practicar'] : ['Ver salas para jugar', 'Practicar']) {
      await page.getByRole('button', { name: action, exact: true }).click();
      await page.getByRole('button', { name: 'Volver al juego', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  }
  await page.getByLabel('Texto largo').check();
  await page.getByLabel('Texto largo').uncheck();
  for (const state of ['unavailable', 'partial', 'success', 'available', 'empty', 'error', 'loading']) {
    await page.getByRole('combobox', { name: 'Catálogo de muestra', exact: true }).selectOption(state);
    if (['empty', 'error', 'loading'].includes(state)) await page.locator('#catalog-recovery').click();
  }
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await page.getByRole('link', { name: 'Juegos', exact: true }).click();
  const entries = (await page.coverage.stopJSCoverage()).filter(entry => entry.url.endsWith('/catalog.js'));
  const functions = entries.flatMap(entry => entry.functions);
  const ranges = functions.flatMap(fn => fn.ranges);
  const covered = ranges.filter(range => range.count > 0).length;
  const percent = covered / ranges.length * 100;
  writeFileSync(`${evidence}/coverage.json`, JSON.stringify({ metric: 'executed V8 function/block ranges; nested ranges counted individually, not line or byte coverage', covered, total: ranges.length, percent, functionsCovered: functions.filter(fn => fn.ranges[0].count > 0).length, functionsTotal: functions.length, uncovered: functions.flatMap(fn => fn.ranges.filter(range => range.count === 0).map(range => ({ function: fn.functionName, ...range }))), entries }, null, 2));
  expect(entries).toHaveLength(1);
  expect(percent).toBeGreaterThanOrEqual(80);
});
