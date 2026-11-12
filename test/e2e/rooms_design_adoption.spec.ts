import { execFileSync } from 'node:child_process';
import { expect, test } from './support/private';
import { passwordLogin } from './support/player';

test.setTimeout(90_000);
test.skip(process.env.E2E_REBULU !== '1' || process.env.E2E_DATABASE !== 'juegamuchachon_e2e_spec148_t10' || process.env.E2E_PORT !== '4042', 'Requires the owned T10 real room harness.');

for (const [width, key] of [[1280, 'rebulu'], [320, 'que-bolas']] as const) {
  test(`actual ${key} conditions and named lobby retain native commands at ${width}px`, async ({ page, browser, baseURL }) => {
    const output = execFileSync('bin/e2e-mix', ['run', '-r', 'test/support/fixtures/accounts_fixtures.ex', '-r', 'test/e2e/support/rooms_adoption_fixture.exs', '-e', `Juegamuchachon.RoomsAdoptionBrowserFixture.seed("${key}")`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const receipt = JSON.parse(output.match(/ROOM_ADOPTION:(\{[^\n]+\})/)![1]);
    console.log('T10_BROWSER', browser.version(), `${width}x900`, 'reduced-motion');
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await passwordLogin(page, receipt.users[0]);
    await page.goto('/salas');
    await expect(page.locator('.site-header')).toBeVisible();
    await page.locator(`#room-${receipt.room}`).getByRole('link', { name: 'Ver condiciones antes de entrar', exact: true }).click();
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    await expect(page.locator('#room-conditions')).toContainText('Leer estas condiciones no reserva');
    await expect(page.locator('#room-available')).toHaveText('1.000 chapitas');
    await expect(page.locator('#room-reserved')).toHaveText('0 chapitas');
    await expect(page.locator('#room-roster')).toHaveCount(0);
    await expect(page.locator('#game-instructions')).toContainText('180 segundos');
    await expect(page.locator('link[rel=stylesheet]')).toHaveCount(1);
    await expect(page.locator('link[rel=stylesheet]')).toHaveAttribute('href', /player\.css/);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Ir al contenido', exact: true })).toBeFocused();
    // Explicit focus also checks that native controls retain a visible ring.
    await page.locator('#room-refresh').focus();
    expect(await page.locator('#room-refresh').evaluate(node => getComputedStyle(node).outlineStyle)).not.toBe('none');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width === 320) {
      const schedules = page.locator('#adaptive-prize-schedules');
      await schedules.focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => schedules.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
    }
    await page.locator('main').screenshot({ path: `docs/work/spec148/evidence/t10-conditions-${width}.png` });
    await page.getByRole('link', { name: 'Consultar saldo', exact: true }).click();
    await expect(page.locator('link[rel=stylesheet]')).toHaveAttribute('href', /player\.css/);
    await expect(page.locator('#available-balance')).toHaveText('1.000 chapitas');
    await page.goto(`/salas/${receipt.room}`);
    await page.getByRole('button', { name: 'Reservar entrada y plaza', exact: true }).click();
    await expect(page.locator('#room-roster .room-members li')).toHaveCount(1);
    await expect(page.locator('#room-reserved')).toHaveText('100 chapitas');
    await expect(page.locator('#room-roster')).toContainText(`${receipt.users[0]} · Tú`);
    await page.locator('#room-ready').click();
    await expect(page.locator('#room-ready-status')).toHaveText('Listo');
    await expect(page.locator('#match-started')).toHaveCount(0);
    await page.getByRole('button', { name: 'Salir y liberar reserva', exact: true }).click();
    await expect(page).toHaveURL(/\/salas$/);
    await expect(page.locator('#room-reserved')).toHaveText('0 chapitas');
    await expect(page.locator('#room-available')).toHaveText('1.000 chapitas');
    await page.goto(`/salas/${receipt.room}`);
    await page.getByRole('button', { name: 'Reservar entrada y plaza', exact: true }).click();
    await expect(page.locator('#room-ready-status')).toHaveText('Sin marcar Listo');
    const other = await browser.newContext({ baseURL, locale: 'es-VE', viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    try {
      const second = await other.newPage();
      await passwordLogin(second, receipt.users[1]);
      await second.goto(`/salas/${receipt.room}`);
      await expect(second.locator('#room-roster')).toHaveCount(0);
      expect(await second.locator('main').innerText()).not.toContain(receipt.users[0]);
      await second.getByRole('button', { name: 'Reservar entrada y plaza', exact: true }).click();
      await expect(page.locator('#room-roster li')).toHaveCount(2);
      await expect(page.locator('#room-countdown')).toContainText(/Comienzo en \d+ segundos/);
      const keeper = await page.context().newPage();
      await keeper.goto(`/salas/${receipt.room}`);
      await expect(keeper.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
      await expect(keeper.locator('#room-roster li')).toHaveCount(2);
      await page.evaluate(() => (window as any).liveSocket.disconnect());
      await expect(page.locator('#room-roster-offline')).toBeVisible();
      await expect(page.locator('#room-roster')).toContainText(receipt.users[1]);
      await page.evaluate(() => (window as any).liveSocket.connect());
      await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
      await expect(page.locator('#room-roster-offline')).toBeHidden();
      await expect(page.locator('#room-reserved')).toHaveText('100 chapitas');
      await keeper.close();
      await page.locator('#room-ready').click();
      await expect(page.locator('#match-started')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.locator('main').screenshot({ path: `docs/work/spec148/evidence/t10-lobby-${width}.png` });
      await second.locator('#room-ready').click();
      await expect(page.locator('#match-started')).toBeVisible();
      await expect(page.locator('#room-roster')).toHaveAttribute('data-phase', 'running');
      await expect(page.locator('#room-reserved')).toHaveText('0 chapitas');
      await expect(page.locator('#room-available')).toHaveText('900 chapitas');
      await expect(page.locator('#open-game')).toHaveAttribute('href', /\/partidas\/[0-9a-f-]+$/);
      const href = await page.locator('#open-game').getAttribute('href');
      await page.reload();
      await expect(page.locator('#open-game')).toHaveAttribute('href', href!);
      await expect(page.locator('#room-ready')).toHaveCount(0);
      await expect(page.locator('#room-available')).toHaveText('900 chapitas');
      await expect.poll(() => page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px Montserrat'); })).toBe(true);
      expect(errors).toEqual([]);
    } finally { await other.close(); }
  });
}
