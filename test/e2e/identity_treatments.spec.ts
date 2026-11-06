import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const review = process.env.IDENTITY_REVIEW === '1';
if (review && !process.env.BASE_URL) throw new Error('IDENTITY_REVIEW=1 requires the standalone BASE_URL.');
test.skip(!review, 'Standalone treatment candidates; opt in with IDENTITY_REVIEW=1 and BASE_URL.');
const evidence = resolve(process.env.IDENTITY_TREATMENTS_EVIDENCE_DIR || 'tmp/spec83-84-ui-evidence');
if (review) mkdirSync(evidence, { recursive: true });

async function open(page: Page, treatment = 'illustrated') {
  const response = await page.goto(`/treatments/?treatment=${treatment}`);
  expect(response?.status()).toBe(200);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => image.decode()));
  });
}
async function fixtures(page: Page) { await page.getByText('Revisar la muestra', { exact: true }).click(); }

test('default desktop catalog keeps direct actions in the first screen and name growth above its anchor', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const checks = [];
  for (const candidate of ['illustrated', 'clean']) {
    await open(page, candidate);
    const action = (await page.getByRole('button', { name: 'Ver salas', exact: true }).boundingBox())!;
    expect(action.y + action.height, `${candidate} direct action bottom`).toBeLessThanOrEqual(800);
    await page.locator('#catalog').screenshot({ path: `${evidence}/catalog-${candidate}-1280.png` });
    await fixtures(page);
    const short = (await page.locator('#owner-name').boundingBox())!;
    const shortArena = (await page.locator('#arena').boundingBox())!;
    await page.getByLabel('Texto largo').check();
    const long = (await page.locator('#owner-name').boundingBox())!;
    const longArena = (await page.locator('#arena').boundingBox())!;
    const shortBottom = short.y + short.height - shortArena.y, longBottom = long.y + long.height - longArena.y;
    expect(shortBottom).toBeCloseTo(longBottom, 1);
    checks.push({ candidate, actionBottom: action.y + action.height, ownerBottomWithinArenaShort: shortBottom, ownerBottomWithinArenaLong: longBottom, ownerLabelWidth: long.width });
  }
  writeFileSync(`${evidence}/display-checks.json`, JSON.stringify({ browser: browser.version(), viewport: { width: 1280, height: 800 }, checks }, null, 2));
});

async function contrast(page: Page, selector: string, property = 'color') {
  return page.locator(selector).first().evaluate((element, prop) => {
    const canvas = document.createElement('canvas').getContext('2d')!;
    const rgb = (color: string) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = color; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data]; };
    let ancestor: Element | null = prop === 'color' ? element : element.parentElement;
    while (ancestor && rgb(getComputedStyle(ancestor).backgroundColor)[3] !== 255) ancestor = ancestor.parentElement;
    const background = rgb(getComputedStyle(ancestor!).backgroundColor);
    const foreground = rgb(getComputedStyle(element)[prop as 'color']);
    const luminance = (value: number[]) => value.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    const a = luminance(background), b = luminance(foreground);
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  }, property);
}

test('rendered shared seed has measured text, outline and control-border contrast', async ({ page }) => {
  await open(page);
  const measured: Record<string, number> = {};
  for (const label of ['A · Ilustración viva', 'B · Formas claras']) {
    await page.getByRole('button', { name: label, exact: true }).click();
    for (const selector of ['h1', '#welcome-copy', '#game-description', '.available', '.primary', '.secondary', '.review-status', '#effect-copy', '.quiet']) {
      measured[`${label}:${selector}`] = await contrast(page, selector);
      expect(measured[`${label}:${selector}`], selector).toBeGreaterThanOrEqual(4.5);
    }
    await page.keyboard.press('Tab');
    await page.getByRole('button', { name: 'Ver salas', exact: true }).focus();
    measured[`${label}:focus`] = await contrast(page, '.primary', 'outlineColor');
    measured[`${label}:border`] = await contrast(page, '.secondary', 'borderTopColor');
    expect(measured[`${label}:focus`]).toBeGreaterThanOrEqual(3);
    expect(measured[`${label}:border`]).toBeGreaterThanOrEqual(3);
  }
  writeFileSync(`${evidence}/contrast.json`, JSON.stringify(measured, null, 2));
});

for (const [width, height] of [[390, 844], [844, 390]]) {
  test(`touch ${width}×${height} opens and leaves the native gate through its real local destination`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await open(page);
    await page.getByRole('button', { name: 'B · Formas claras', exact: true }).tap();
    await page.getByRole('button', { name: 'Practicar', exact: true }).tap();
    await expect(page.getByRole('dialog').getByRole('heading')).toBeInViewport();
    await page.getByRole('button', { name: 'Volver', exact: true }).tap();
    await page.getByRole('button', { name: 'Ver salas', exact: true }).tap();
    await page.getByRole('link', { name: 'Iniciar sesión', exact: true }).tap();
    await expect(page).toHaveURL(/account\.html\?view=login$/);
    await expect(page.getByRole('main')).toBeVisible();
    await context.close();
  });
}

test('actual treatments switch artwork, preserve navigation and never imply owner selection', async ({ page }) => {
  expect((await page.goto('/review.html'))?.status()).toBe(200);
  await page.getByRole('link', { name: 'Comparar tratamientos 0.2.0', exact: true }).click({ timeout: 3000 });
  await expect(page.getByRole('status', { name: 'Estado de revisión' })).toContainText('Pendiente de elección del propietario');
  const artA = await page.locator('#cover').getAttribute('src');
  await page.getByRole('button', { name: 'B · Formas claras', exact: true }).click();
  await expect(page.locator('#cover')).not.toHaveAttribute('src', artA!);
  await expect(page.getByRole('button', { name: 'B · Formas claras', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Una vuelta con intención', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tu próxima jugada.', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'A · Ilustración viva', exact: true }).click();
  await expect(page.locator('#cover')).toHaveAttribute('src', artA!);
  await expect(page.getByRole('link', { name: 'Ranking', exact: true })).toHaveAttribute('href', '../ranking.html');
});

test('same access gates keep practice, competition and actual local destinations distinct', async ({ page }) => {
  await open(page);
  await fixtures(page);
  const practice = page.getByRole('button', { name: 'Practicar', exact: true });
  const rooms = page.getByRole('button', { name: 'Ver salas', exact: true });
  for (const treatment of ['B · Formas claras', 'A · Ilustración viva']) {
    await page.getByRole('button', { name: treatment, exact: true }).click();
    for (const account of ['signed-out', 'unverified', 'signed-in']) {
      await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption(account);
      await practice.click();
      await expect(page.getByRole('dialog')).toContainText('sin entrada, premios ni cambios en tus chapitas o ranking');
      await expect(page.locator('#access-next')).toHaveAttribute('href', account === 'signed-out' ? '../account.html?view=login' : `../practice.html?account=${account}`);
      await page.keyboard.press('Escape');
      await expect(practice).toBeFocused();
      await rooms.click();
      await expect(page.locator('#access-next')).toHaveAttribute('href', account === 'signed-out' ? '../account.html?view=login' : account === 'unverified' ? '../account.html?view=verification&account=unverified' : '../rooms.html?account=signed-in');
      await page.getByRole('button', { name: 'Volver', exact: true }).click();
      await expect(rooms).toBeFocused();
    }
  }
});

test('food, non-color participant cues and exclusive existing effects survive both treatments', async ({ page }) => {
  await open(page);
  await fixtures(page);
  for (const treatment of ['B · Formas claras', 'A · Ilustración viva']) {
    await page.getByRole('button', { name: treatment, exact: true }).click();
    await expect(page.locator('#arena')).toHaveAttribute('role', 'img');
    await expect(page.locator('#arena')).toHaveAccessibleName(/Tú.*bandas.*rival 1.*puntos.*comida natural.*colisión.*12/i);
    await page.getByRole('button', { name: 'Impulso', exact: true }).click();
    await expect(page.locator('#effect-copy')).toContainText('consume masa ganada, nunca chapitas');
    await expect(page.locator('#boost-trails')).toBeVisible();
    await page.getByRole('button', { name: 'Reaparición protegida', exact: true }).click();
    await expect(page.locator('#protection-ring')).toBeVisible();
    await expect(page.locator('#boost-trails')).toBeHidden();
    await expect(page.locator('#effect-copy')).toContainText('no hay impulso durante la protección');
    await page.getByRole('button', { name: 'Sin efecto', exact: true }).click();
    await expect(page.locator('#protection-ring')).toBeHidden();
    await page.getByLabel('Mostrar ancla de dibujo').check();
    await expect(page.locator('#anchor-proof')).toBeVisible();
    await page.getByLabel('Mostrar ancla de dibujo').uncheck();
    await expect(page.locator('#anchor-proof')).toBeHidden();
    await page.getByText('Cabeza, cuerpo y tamaños de revisión', { exact: true }).click();
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.locator('#art-sample').screenshot({ path: `${evidence}/art-${treatment.startsWith('A') ? 'illustrated' : 'clean'}.png` });
    await page.getByText('Cabeza, cuerpo y tamaños de revisión', { exact: true }).click();
  }
});

test('local resources decode without remote calls, writes, game workers or console errors', async ({ page }) => {
  const errors: string[] = [], forbidden: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', r => errors.push(r.url()));
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  page.on('request', r => { if (new URL(r.url()).origin !== new URL(process.env.BASE_URL!).origin || r.method() !== 'GET' || /worker|socket|phoenix/.test(r.url())) forbidden.push(r.url()); });
  page.on('worker', w => forbidden.push(w.url()));
  page.on('websocket', s => forbidden.push(s.url()));
  for (const candidate of ['illustrated', 'clean', 'unknown']) {
    await open(page, candidate);
    await page.getByRole('button', { name: 'B · Formas claras', exact: true }).click();
    await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
    expect(await page.evaluate(() => [...document.fonts].some(f => f.family === 'Montserrat' && f.status === 'loaded'))).toBe(true);
  }
  expect(errors).toEqual([]);
  expect(forbidden).toEqual([]);
});

for (const [width, height] of [[1280, 800], [390, 844], [844, 390], [320, 812], [375, 812]]) {
  test(`both treatments fit ${width}×${height}, long Spanish, keyboard focus and touch targets`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Saltar al catálogo' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await fixtures(page);
    for (const [candidate, label] of [['illustrated', 'A · Ilustración viva'], ['clean', 'B · Formas claras']]) {
      await page.getByRole('button', { name: label, exact: true }).click();
      await page.getByLabel('Texto largo').check();
      await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption('unverified');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      for (const control of await page.locator('button:visible, select:visible, summary, header a').all()) {
        const box = await control.boundingBox();
        expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      }
      const action = page.getByRole('button', { name: 'Ver salas', exact: true });
      await page.keyboard.press('Tab');
      await action.focus();
      expect(await action.evaluate(e => parseFloat(getComputedStyle(e).outlineWidth))).toBeGreaterThanOrEqual(3);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
      await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
      await page.getByRole('button', { name: 'Reaparición protegida', exact: true }).click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `${evidence}/${candidate}-${width}x${height}.png`, fullPage: true });
      await action.click();
      await expect(page.getByRole('dialog').getByRole('heading')).toBeInViewport();
      await page.keyboard.press('Escape');
    }
  });
}

test('new candidate interactions have measured V8 function/block range coverage', async ({ page }) => {
  await page.coverage.startJSCoverage();
  await open(page, 'invalid');
  await fixtures(page);
  for (const label of ['B · Formas claras', 'A · Ilustración viva']) {
    await page.getByRole('button', { name: label, exact: true }).click();
    for (const account of ['signed-out', 'unverified', 'signed-in']) {
      await page.getByRole('combobox', { name: 'Cuenta de muestra', exact: true }).selectOption(account);
      for (const action of ['Practicar', 'Ver salas']) {
        await page.getByRole('button', { name: action, exact: true }).click();
        await page.getByRole('button', { name: 'Volver', exact: true }).click();
      }
    }
    for (const effect of ['Impulso', 'Reaparición protegida', 'Sin efecto']) await page.getByRole('button', { name: effect, exact: true }).click();
    await page.getByLabel('Texto largo').check();
    await page.getByLabel('Texto largo').uncheck();
    await page.getByLabel('Mostrar ancla de dibujo').check();
    await page.getByLabel('Mostrar ancla de dibujo').uncheck();
    await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
    await page.getByRole('button', { name: 'Volver a juegos', exact: true }).click();
    await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
    await page.getByRole('link', { name: 'Juegos', exact: true }).click();
    await page.getByRole('button', { name: 'Ver juego', exact: true }).click();
    await page.getByRole('link', { name: 'Juegamuchachón, volver a juegos' }).click();
  }
  const entries = (await page.coverage.stopJSCoverage()).filter(e => /treatments\/(treatments|art)\.js$/.test(e.url));
  const functions = entries.flatMap(e => e.functions), ranges = functions.flatMap(f => f.ranges);
  const covered = ranges.filter(r => r.count > 0).length, percent = covered / ranges.length * 100;
  writeFileSync(`${evidence}/coverage.json`, JSON.stringify({ metric: 'V8 function/block ranges, nested ranges counted separately; not line/byte coverage', covered, total: ranges.length, percent, functionsCovered: functions.filter(f => f.ranges[0].count > 0).length, functionsTotal: functions.length, entries }, null, 2));
  expect(entries).toHaveLength(2);
  expect(percent).toBeGreaterThanOrEqual(80);
});
