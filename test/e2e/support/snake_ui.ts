import type {Page} from '@playwright/test';

// The running game keeps its fallback direction buttons in the native menu.
// Older fixture layouts still expose the same controls directly.
export async function steerButton(page: Page, selector: string, touch = false) {
  const menu = page.locator('#snake-game-menu');
  const open = await menu.count() > 0 && !(await menu.evaluate((element: HTMLDetailsElement) => element.open));
  if (open) await menu.locator('summary').click();
  if (touch) await page.locator(selector).tap(); else await page.locator(selector).click();
  if (open) await menu.locator('summary').click();
}
