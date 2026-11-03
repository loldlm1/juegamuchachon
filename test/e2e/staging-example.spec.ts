import {randomUUID} from 'node:crypto';
import {expect, test} from './support/private';
import {fixturePassword, passwordLogin} from './support/player';

test.use({trace: 'off', screenshot: 'off', video: 'off', viewport: {width: 390, height: 844}});
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Requires the guarded isolated example.');

test('unverified mobile player discovers local practice while competition and finances remain denied', async ({page}) => {
  await page.goto('/');
  const example = page.locator('#game-ejemplo-staging');
  await expect(example).toContainText('temporal');
  await example.getByRole('button', {name: 'Iniciar práctica', exact: true}).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);

  const email = `example-${randomUUID()}@example.test`;
  await page.goto('/users/register');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await page.getByLabel('Nombre de usuario', {exact: true}).fill(`player_${randomUUID().replaceAll('-', '').slice(0, 13)}`);
  await page.getByLabel('Correo electrónico', {exact: true}).fill(email);
  await page.getByLabel('Contraseña', {exact: true}).fill(fixturePassword);
  await page.getByLabel('Acepto los términos', {exact: true}).check();
  await page.getByRole('button', {name: 'Crear cuenta', exact: true}).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  await passwordLogin(page, email);
  await page.goto('/');
  await example.getByRole('button', {name: 'Iniciar práctica', exact: true}).click();
  await expect(page).toHaveURL(/\/practica\/integracion$/);
  await page.locator('#practice-start').click();
  await page.locator('#practice-input').click();
  await expect(page.locator('#practice-state')).toContainText('Jugador: 1');
  await expect(page.getByRole('main')).toContainText('sin premios');
  await page.getByRole('link', {name: 'Volver al catálogo', exact: true}).click();
  await example.getByRole('button', {name: 'Entrar a competición', exact: true}).click();
  await expect(page.locator('body')).toContainText('Verifica tu correo');
  for (const path of ['/salas', '/saldo']) expect((await page.request.get(path)).status()).toBe(403);
  await page.goto('/');
  const csrf = await page.locator('meta[name="csrf-token"]').getAttribute('content');
  expect((await page.request.post('/saldo/recargas', {form: {_csrf_token: csrf!, 'recharge[amount]': '100', 'recharge[operation_id]': randomUUID()}})).status()).toBe(403);
  expect((await page.request.post('/practica/integracion/completar', {data: {winner: 'self', prize: '100'}})).status()).toBe(404);
});
