import {expect, test, type Page} from './support/private';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';

test.use({trace: 'off', screenshot: 'off', video: 'off'});
test.setTimeout(150_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1' || !!process.env.BASE_URL, 'Owned local fixture only.');
test.afterEach(async ({}, info) => {
  for (const error of info.errors) for (const key of ['message', 'stack'] as const) {
    if (error[key]) error[key] = error[key]!.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
  }
});

// This represents an existing passwordless account, without fake ownership proof.
// The ordinary browser must obtain verification and reset separately. The wrapper
// confines repo-only setup to this test's owned database; no public helper exists.
function legacyAccount(email: string, username: string) {
  try {
    execFileSync('bin/e2e-mix', ['run', '--no-start', '-e', `
      Application.ensure_all_started(:ssl)
      Application.ensure_loaded(:juegamuchachon)
      {:ok, _, _} = Ecto.Migrator.with_repo(Juegamuchachon.Repo, fn _ ->
        {:ok, user} = Juegamuchachon.Accounts.register_user(%{password: "synthetic migration placeholder", email: System.fetch_env!("RESET_FIXTURE_EMAIL"), username: System.fetch_env!("RESET_FIXTURE_USERNAME"), accept_terms: true, terms_version: Juegamuchachon.Accounts.User.terms_version()})
        Juegamuchachon.Repo.update!(Ecto.Changeset.change(user, hashed_password: nil))
      end)
    `], {env: {...process.env, E2E_INTERNAL_FIXTURE: '0', RESET_FIXTURE_EMAIL: email, RESET_FIXTURE_USERNAME: username}, stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000});
  } catch { throw new Error('Unable to prepare the isolated legacy account.'); }
}

async function latestLink(page: Page, email: string, path: string) {
  const mailbox = await page.context().newPage();
  try {
    await mailbox.goto('/dev/mailbox');
    await expect(mailbox.locator('#email-details__to')).toContainText(email);
    const href = await mailbox.locator(`#text-body-content a[href*="${path}"]`).getAttribute('href');
    if (!href) throw new Error('Expected the dedicated isolated credential.');
    return new URL(href).pathname;
  } finally { await mailbox.close(); }
}

test('logged-out legacy player verifies, sets a password separately, then logs in normally', async ({page, context}) => {
  const email = `reset-${randomUUID()}@example.test`;
  const username = `r_${randomUUID().replaceAll('-', '').slice(0,16)}`;
  const password = 'synthetic replacement password';
  legacyAccount(email, username);
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/users/log-in');
  await page.getByRole('link', {name: 'Olvidé mi contraseña', exact:true}).click();
  await page.getByRole('link', {name: 'Verificar o reenviar verificación', exact:true}).click();
  await page.getByLabel('Usuario o correo', {exact:true}).fill(username);
  const sentAt = Date.now();
  await page.getByRole('button', {name:'Reenviar verificación', exact:true}).click();
  const proof = await latestLink(page, email, '/users/verify-email/');
  await page.goto(proof);
  await page.getByRole('button', {name:'Confirmar correo', exact:true}).click();
  await expect(page.locator('a[href="/users/settings"]')).toHaveCount(0);
  await page.getByRole('link', {name:'Crear o recuperar contraseña', exact:true}).click();
  await page.getByLabel('Usuario o correo', {exact:true}).fill(email);
  // Observe the real shared 60-second mail budget, not an application bypass.
  await new Promise(resolve => setTimeout(resolve, Math.max(0, sentAt + 61_000 - Date.now())));
  await page.getByRole('button', {name:'Enviar instrucciones', exact:true}).click();
  const reset = await latestLink(page, email, '/users/reset-password/');
  const preview = await context.newPage();
  await preview.goto(reset);
  await expect(preview.getByLabel('Nueva contraseña', {exact:true})).toBeVisible();
  await preview.close();
  await page.goto(reset);
  await page.getByLabel('Nueva contraseña', {exact:true}).fill(password);
  await page.getByLabel('Confirmar nueva contraseña', {exact:true}).fill(password);
  await page.getByRole('button', {name:'Guardar contraseña', exact:true}).click();
  await expect(page).toHaveURL(/\/users\/log-in$/);
  await expect(page.locator('a[href="/users/settings"]')).toHaveCount(0);
  const login = page.locator('#login_form_password');
  await login.getByLabel('Usuario o correo', {exact:true}).fill(email);
  await login.getByLabel('Contraseña', {exact:true}).fill(password);
  await login.getByRole('button').first().click();
  await expect(page.locator('a[href="/users/settings"]')).toBeVisible();
  await page.goto('/saldo');
  await expect(page.locator('#available-balance')).toHaveText('0 chapitas');
  await page.goto(reset);
  await expect(page.getByText('El enlace es inválido, caducó, ya fue usado', {exact:false})).toBeVisible();
});
