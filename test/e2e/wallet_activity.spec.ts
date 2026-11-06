import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { expect, test } from './support/private';
import { registerAndConfirm } from './support/player';

test.use({ viewport: { width: 390, height: 844 } });
test.setTimeout(180_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Requires the owned local simulated provider harness.');
let email: string | undefined;
function operator(code: string, values: Record<string, string> = {}) {
  return execFileSync('bin/e2e-mix', ['run', '-e', code], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, WALLET_ACTIVITY_EMAIL: email, ...values },
  });
}

test.afterEach(() => {
  if (email) operator(`
    import Ecto.Query
    alias Juegamuchachon.Repo
    email = System.fetch_env!("WALLET_ACTIVITY_EMAIL")
    true = String.match?(email, ~r/^wallet-activity-[0-9a-f-]{36}@example\\.test$/)
    user = Juegamuchachon.Accounts.get_user_by_email(email)
    if user do
      {:ok, :cleaned} = Repo.transact(fn ->
        Repo.delete_all(from o in Juegamuchachon.Wallets.Operation, where: o.user_id == ^user.id)
        Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id == ^user.id)
        Repo.delete!(user)
        {:ok, :cleaned}
      end)
    end
  `);
  email = undefined;
});

test('mobile owner keeps an older page while new activity and authoritative payment status update', async ({ page, context }) => {
  email = await registerAndConfirm(page, 'wallet-activity');
  await page.goto('/saldo');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  mkdirSync('/tmp/jm-spec97-102-browser', { recursive: true });
  await page.screenshot({ path: '/tmp/jm-spec97-102-browser/wallet-initial-mobile.png' });

  const pending = randomUUID();
  operator(`
    import Ecto.Query
    alias Juegamuchachon.{Accounts, Payments, Repo, Wallets}
    user = Accounts.get_user_by_email(System.fetch_env!("WALLET_ACTIVITY_EMAIL"))
    scope = Accounts.Scope.for_user(user)
    for _ <- 1..107 do
      {:ok, _} = Wallets.recharge(scope, %{"amount" => "1", "operation_id" => Ecto.UUID.generate()})
    end
    id = System.fetch_env!("WALLET_ACTIVITY_PENDING")
    {:ok, _} = Payments.MockControl.configure(id, %{user_id: user.id, kind: "withdrawal", amount_minor: 234, outcome: "pending"})
    {:ok, _} = Payments.request_withdrawal(scope, %{"amount" => "2,34", "operation_id" => id})
    Repo.update_all(from(o in Wallets.Operation, where: o.user_id == ^user.id), set: [inserted_at: ~U[2026-11-01 10:00:00Z]])
  `, { WALLET_ACTIVITY_PENDING: pending });
  await page.reload();
  await expect(page.locator('#wallet-history')).toHaveAttribute('data-total', '108');
  await expect(page.locator('#wallet-current [data-status-id="' + pending + '"]')).toContainText('Pendiente');
  await page.locator('#wallet-older').click();
  await expect(page.locator('#wallet-history')).toHaveAttribute('data-first', '26');
  const rows = await page.locator('#wallet-movements').innerText();
  const historyAt = await page.locator('#wallet-history').getAttribute('data-read-at');
  await page.locator('#wallet-history-region').screenshot({ path: '/tmp/jm-spec97-102-browser/wallet-older-mobile.png' });

  const second = await context.newPage();
  await second.goto('/saldo');
  await expect(second.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  await second.locator('#recharge-amount').fill('1');
  await second.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#wallet-new-activity')).toContainText('1 movimiento nuevo');
  await page.locator('#wallet-new-activity').scrollIntoViewIfNeeded();
  await expect(page.locator('#wallet-new-activity')).toBeInViewport();
  await expect(page.locator('#available-balance')).toHaveText('105,66 chapitas');
  expect(await page.locator('#wallet-movements').innerText()).toBe(rows);
  expect(await page.locator('#wallet-history').getAttribute('data-read-at')).toBe(historyAt);
  await second.close();

  operator(`
    {:ok, _} = Juegamuchachon.Payments.MockControl.set_outcome(System.fetch_env!("WALLET_ACTIVITY_PENDING"), "failed")
  `, { WALLET_ACTIVITY_PENDING: pending });
  await expect(page.locator('#wallet-current [data-status-id="' + pending + '"]')).toContainText('Fallida', { timeout: 15_000 });
  await expect(page.locator('#available-balance')).toHaveText('108 chapitas');
  await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');
  expect(await page.locator('#wallet-movements').innerText()).toBe(rows);
  await page.locator('#wallet-current [data-status-id="' + pending + '"]').scrollIntoViewIfNeeded();
  await expect(page.locator('#wallet-current [data-status-id="' + pending + '"]')).toBeInViewport();
  await page.locator('#wallet-current').screenshot({ path: '/tmp/jm-spec97-102-browser/wallet-current-mobile.png' });
  await page.locator('#wallet-refresh').click();
  await expect(page.locator('#wallet-history')).toHaveAttribute('data-first', '1');
  await expect(page.locator('#wallet-history')).toHaveAttribute('data-total', '110');
  await expect(page.locator('#wallet-new-activity')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('header')).toBeVisible();
  await page.locator('#wallet-refresh').scrollIntoViewIfNeeded();
  await expect(page.locator('#wallet-refresh')).toBeInViewport();
});
