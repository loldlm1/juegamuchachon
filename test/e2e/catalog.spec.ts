import { expect, test } from './support/private';

test('a visitor sees the Spanish catalog with unavailable modes and test-balance terms', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-VE');
  await expect(page.getByRole('heading', { name: 'Catálogo de juegos', exact: true })).toBeVisible();
  const culebreo = page.locator('#game-serpientes-preview');
  await expect(culebreo.getByRole('heading', {name: 'Culebreo', exact: true})).toBeVisible();
  await expect(culebreo).toContainText('Antes llamado Serpientes');
  await expect(culebreo).toContainText('En proyecto');
  await expect(culebreo.getByRole('button', {name: /competición/i})).toBeDisabled();
  await expect(culebreo.getByRole('button', {name: /práctica/i})).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'Juego personalizado', exact: true })).toBeVisible();
  const custom = page.locator('article').filter({has: page.getByRole('heading', {name: 'Juego personalizado', exact: true})});
  await expect(custom.getByText('Competición: No disponible', { exact: true })).toBeVisible();
  await expect(custom.getByText('Práctica: No disponible', { exact: true })).toBeVisible();
  await expect(custom.getByRole('button', { name: /competición/i })).toBeDisabled();
  await expect(custom.getByRole('button', { name: /práctica/i })).toBeDisabled();

  const content = page.getByRole('main');
  await expect(content).toContainText('Chapitas de prueba');
  await expect(content).toContainText('sin valor monetario');
  await expect(content).toContainText('0 chapitas');
  await expect(content).toContainText(/no (?:se )?puede(?:n)? .*compra.*canjea.*retira.*convert/is);

  for (const asset of ['/assets/js/app.js', '/assets/css/app.css']) {
    const assetResponse = await page.request.get(asset);
    expect(assetResponse.status(), `${asset} must be served locally`).toBe(200);
  }

  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
