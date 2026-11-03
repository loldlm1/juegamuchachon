import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { expect, test } from './support/private';
import { registerAndConfirm } from './support/player';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(180_000);
test.skip(process.env.E2E_INTERNAL_FIXTURE !== '1', 'Requires the isolated private provider fixture.');
let ownedEmail: string | undefined;

function operator(code: string, values: Record<string, string> = {}) {
  // Only a local process, never a product endpoint or an admin winner/outcome control.
  return execFileSync('bin/e2e-mix', ['run', '-e', code], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PAYMENT_FIXTURE_EMAIL: ownedEmail, ...values },
  });
}
function receipt(id: string, kind: string, amount: number) {
  operator(`
    user = Juegamuchachon.Accounts.get_user_by_email(System.fetch_env!("PAYMENT_FIXTURE_EMAIL"))
    {:ok, _} = Juegamuchachon.Payments.MockControl.configure(System.fetch_env!("PAYMENT_FIXTURE_ID"), %{
      user_id: user.id, kind: System.fetch_env!("PAYMENT_FIXTURE_KIND"),
      amount_minor: String.to_integer(System.fetch_env!("PAYMENT_FIXTURE_AMOUNT")), outcome: "pending"
    })
  `, { PAYMENT_FIXTURE_ID: id, PAYMENT_FIXTURE_KIND: kind, PAYMENT_FIXTURE_AMOUNT: String(amount) });
}
function outcome(id: string, value: string) {
  operator(`{:ok, _} = Juegamuchachon.Payments.MockControl.set_outcome(System.fetch_env!("PAYMENT_FIXTURE_ID"), System.fetch_env!("PAYMENT_FIXTURE_OUTCOME"))`,
    { PAYMENT_FIXTURE_ID: id, PAYMENT_FIXTURE_OUTCOME: value });
}

test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    for (const key of ['message', 'stack'] as const) {
      if (error[key]) error[key] = error[key]!.replace(/(\/users\/(?:log-in|verify-email|reset-password)\/)[A-Za-z0-9_-]{20,}/g, '$1[redacted]');
    }
  }
  if (ownedEmail) operator(`
    import Ecto.Query
    alias Juegamuchachon.Repo
    email = System.fetch_env!("PAYMENT_FIXTURE_EMAIL")
    true = String.match?(email, ~r/^payment-browser-[0-9a-f-]{36}@example\\.test$/)
    user = Juegamuchachon.Accounts.get_user_by_email(email)
    if user do
      {:ok, :cleaned} = Repo.transact(fn ->
        Repo.delete_all(from op in Juegamuchachon.Wallets.Operation, where: op.user_id == ^user.id)
        Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id == ^user.id)
        Repo.delete!(user)
        {:ok, :cleaned}
      end)
    end
  `);
  ownedEmail = undefined;
});

test('pending recharge and withdrawal resolve once through durable private provider reconciliation', async ({ page }) => {
  ownedEmail = await registerAndConfirm(page, 'payment-browser');
  await page.goto('/saldo');
  await expect(page.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
  const recharge = await page.locator('input[name="recharge[operation_id]"]').inputValue();
  receipt(recharge, 'recharge', 1234);
  await page.locator('#recharge-amount').fill('12,34');
  await page.getByRole('button', { name: 'Recarga simulada gratuita', exact: true }).click();
  await expect(page.locator('#available-balance')).toHaveText('0 chapitas');
  await expect(page.locator('li').filter({ hasText: recharge })).toContainText('Pendiente');
  await page.reload();
  await expect(page.locator('#available-balance')).toHaveText('0 chapitas');
  outcome(recharge, 'completed');
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas', { timeout: 15_000 });
  await expect(page.locator('li').filter({ hasText: recharge })).toHaveCount(1);
  await expect(page.locator('li').filter({ hasText: recharge })).toContainText('Completada');

  const withdrawal = await page.locator('input[name="withdrawal[operation_id]"]').inputValue();
  receipt(withdrawal, 'withdrawal', 234);
  await page.locator('#withdrawal-amount').fill('2,34');
  await page.getByRole('button', { name: 'Solicitar retiro simulado', exact: true }).click();
  await expect(page.locator('#available-balance')).toHaveText('10 chapitas');
  await expect(page.locator('#reserved-balance')).toHaveText('2,34 chapitas');
  await expect(page.locator('li').filter({ hasText: withdrawal })).toContainText('Pendiente');
  await page.reload();
  await expect(page.locator('#reserved-balance')).toHaveText('2,34 chapitas');
  outcome(withdrawal, 'failed');
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas', { timeout: 15_000 });
  await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');
  await expect(page.locator('li').filter({ hasText: withdrawal })).toContainText('Fallida');

  // Contradictory late provider results and retries cannot reverse either terminal effect.
  outcome(recharge, 'failed'); outcome(withdrawal, 'completed');
  operator(`
    {:ok, %{status: "completed"}} = Juegamuchachon.Payments.process(System.fetch_env!("PAYMENT_RECHARGE_ID"))
    {:ok, %{status: "failed"}} = Juegamuchachon.Payments.process(System.fetch_env!("PAYMENT_WITHDRAWAL_ID"))
    import Ecto.Query
    alias Juegamuchachon.Repo
    user = Juegamuchachon.Accounts.get_user_by_email(System.fetch_env!("PAYMENT_FIXTURE_EMAIL"))
    %{available_minor: 1234, reserved_minor: 0, incoming_capacity_minor: 0} = Repo.get!(Juegamuchachon.Wallets.Wallet, user.id)
    [] = Repo.all(from e in Juegamuchachon.Wallets.Entry, join: op in Juegamuchachon.Wallets.Operation, on: op.id == e.operation_id, where: op.user_id == ^user.id, group_by: e.operation_id, having: sum(e.delta_minor) != 0, select: e.operation_id)
  `, { PAYMENT_RECHARGE_ID: recharge, PAYMENT_WITHDRAWAL_ID: withdrawal });
  await page.reload();
  await expect(page.locator('#available-balance')).toHaveText('12,34 chapitas');
  await expect(page.locator('#reserved-balance')).toHaveText('0 chapitas');
  await expect(page.locator('li').filter({ hasText: recharge })).toHaveCount(1);
  await expect(page.locator('li').filter({ hasText: withdrawal })).toHaveCount(1);
});
