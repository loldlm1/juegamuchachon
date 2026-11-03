import {expect, test} from './support/private';

test.use({viewport: {width: 390, height: 844}, trace: 'off', screenshot: 'off', video: 'off'});

test('public mobile navigation selects daily and Monday weekly rankings and preserves browser history', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.name));
  await page.goto('/');
  await page.getByRole('link', {name: 'Ranking de ganancias', exact: true}).click();
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'daily');
  await expect(page.getByRole('heading', {name: 'Ranking de ganancias', exact: true})).toBeVisible();
  await expect(page.locator('#ranking-daily')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#ranking-own')).toHaveCount(0);
  await page.getByRole('link', {name: 'Esta semana', exact: true}).click();
  await expect(page).toHaveURL(/\/ranking\?period=weekly$/);
  await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'weekly');
  await expect(page.locator('#ranking-weekly')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#ranking-period')).toContainText('La semana empieza el lunes');
  await page.reload();
  await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'weekly');
  await page.goBack();
  await expect(page.locator('#ranking')).toHaveAttribute('data-period', 'daily');
  await expect(page.locator('#ranking')).not.toContainText('@');
  expect(errors).toEqual([]);
});
