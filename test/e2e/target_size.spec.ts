import { test, expect } from './support/private';
import { registerAndConfirm } from './support/player';

for (const width of [320, 1280]) {
  test(`real registration checkbox has a contiguous target and keyboard focus at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/users/register');
    await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
    const checkbox = page.getByRole('checkbox', { name: 'Acepto los términos', exact: true });
    await checkbox.scrollIntoViewIfNeeded();
    const target = await checkbox.evaluate((input: HTMLInputElement) => {
      const box = input.labels![0].getBoundingClientRect();
      return { x: box.x, y: box.y, width: box.width, height: box.height };
    });
    await testInfo.attach('checkbox-target.json', { body: JSON.stringify(target), contentType: 'application/json' });
    await page.screenshot({ path: testInfo.outputPath('registration-target.png'), fullPage: true });
    expect(target.width).toBeGreaterThanOrEqual(44);
    expect(target.height).toBeGreaterThanOrEqual(44);
    for (const y of [2, target.height / 2, target.height - 2]) {
      for (const x of [2, 28, target.width - 2]) {
        const point = { x: target.x + x, y: target.y + y };
        expect(await checkbox.evaluate((input: HTMLInputElement, point) => {
          const hit = document.elementFromPoint(point.x, point.y);
          return hit === input || [...input.labels!].some(label => label === hit || label.contains(hit));
        }, point)).toBe(true);
        const before = await checkbox.isChecked();
        await page.mouse.click(point.x, point.y);
        await expect(checkbox).toBeChecked({ checked: !before });
      }
    }
    await page.getByLabel('Contraseña', { exact: true }).focus();
    await page.keyboard.press('Tab');
    await expect(checkbox).toBeFocused();
    expect(await checkbox.evaluate(input => {
      const style = getComputedStyle(input);
      return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
    })).toBe(true);
    const before = await checkbox.isChecked();
    await page.keyboard.press('Space');
    await expect(checkbox).toBeChecked({ checked: !before });
    await expect(page.locator('#registration_form input[type=hidden][name="user[accept_terms]"]')).toHaveValue('false');
  });

  for (const game of ['rebulu', 'que-bolas']) {
    test(`${game} practice return is a hittable 44px link with keyboard navigation at ${width}px`, async ({ page }, testInfo) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await registerAndConfirm(page, 'target');
      await page.goto(`/practica/${game}`);
      await expect(page.locator('canvas')).toHaveCount(1);
      const prefix = game === 'que-bolas' ? 'bolas' : 'rebulu';
      await expect(page.locator(`#${prefix}-start`)).toBeEnabled();
      const link = page.getByRole('link', { name: 'Volver al catálogo', exact: true });
      await link.scrollIntoViewIfNeeded();
      const box = await link.boundingBox();
      if (!box) throw new Error('Missing actual practice return target');
      await testInfo.attach('practice-target.json', { body: JSON.stringify(box), contentType: 'application/json' });
      await page.screenshot({ path: testInfo.outputPath('practice-target.png'), fullPage: true });
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      for (const y of [2, box.height / 2, box.height - 2]) {
        for (const x of [2, box.width / 2, box.width - 2]) {
          expect(await link.evaluate((anchor, point) => {
            const hit = document.elementFromPoint(point.x, point.y);
            return hit === anchor || anchor.contains(hit);
          }, { x: box.x + x, y: box.y + y })).toBe(true);
        }
      }
      await link.click({ position: { x: 2, y: 2 } });
      await expect(page).toHaveURL(/\/$/);
      await page.goto(`/practica/${game}`);
      await expect(page.locator('canvas')).toHaveCount(1);
      await link.focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      expect(await link.evaluate(anchor => {
        const style = getComputedStyle(anchor);
        return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
      })).toBe(true);
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('canvas')).toHaveCount(0);
    });
  }
}
