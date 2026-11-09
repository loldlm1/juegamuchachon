import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { expect, test } from './support/private';
import { registerAndConfirm } from './support/player';

// Pinned Playwright can retain automatic ARIA error snapshots even with traces off.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test.setTimeout(180_000);
test.skip(process.env.E2E_SNAKE_PREVIEW !== '1', 'Requires the guarded isolated fixture server.');

function operator(code: string, values: Record<string, string> = {}) {
  try {
    return execFileSync('bin/e2e-mix', ['run', '-e', code], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000,
      env: { ...process.env, ...values },
    });
  } catch { throw new Error('The isolated future-room operator setup or cleanup failed.'); }
}

function authenticatorCode(key: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...key].map(char => alphabet.indexOf(char).toString(2).padStart(5, '0')).join('');
  const secret = Buffer.from(bits.match(/.{8}/g)!.map(byte => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const mac = createHmac('sha1', secret).update(counter).digest();
  const offset = mac[mac.length - 1] & 15;
  return ((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
}

test.afterEach(async ({}, info) => {
  for (const error of info.errors) {
    for (const key of ['message', 'stack', 'value'] as const) {
      error[key] = error[key]
        ?.replace(/\/users\/(?:log-in|verify-email|reset-password)\/[^\s"'<>]+/g, '/users/log-in/[REDACTED]')
        .replace(/\b[A-Z2-7]{26,32}\b/g, '[REDACTED MFA MATERIAL]')
        .replace(/\b[0-9]{6}\b/g, '[REDACTED CODE]');
    }
    error.errorContext = undefined;
  }
});

test('owner selects snake conditions while player retains original quote and fixture settings stay independent', async ({page,browser,baseURL}) => {
  const database = process.env.E2E_DATABASE!;
  if (!['juegamuchachon_e2e_spec46_57','juegamuchachon_e2e_spec46_53','juegamuchachon_e2e_spec97_i108'].includes(database)) throw new Error('Expected the isolated settings browser database');
  const emails: string[] = [], roomIds: string[] = [];
  const context = await browser.newContext({baseURL,locale:'es-VE'});
  try {
    const email = await registerAndConfirm(page,'future-owner'); emails.push(email);
    operator('Juegamuchachon.Admin.promote_owner(System.fetch_env!("FUTURE_OWNER_EMAIL")) |> then(fn {:ok, _} -> :ok end)',{FUTURE_OWNER_EMAIL:email});
    await page.goto('/admin');
    await page.getByRole('button',{name:'Preparar Authenticator'}).click();
    const key = (await page.locator('#mfa-setup-key').innerText()).trim();
    await page.getByLabel('Código de Authenticator',{exact:true}).fill(authenticatorCode(key));
    await page.getByRole('button',{name:'Confirmar Authenticator'}).click();
    await expect(page.locator('#mfa-recovery-codes li')).toHaveCount(8);
    await page.getByRole('link',{name:'Continuar a administración'}).click();
    await page.getByRole('navigation',{name:'Administración',exact:true}).getByRole('link',{name:'Juegos',exact:true}).click();
    await page.setViewportSize({width:390,height:844});
    await page.getByLabel('Juego a configurar').selectOption('snake-primitive');
    await page.getByRole('button',{name:'Seleccionar juego',exact:true}).click();
    await expect(page.locator('#selected-game-title')).toContainText('Culebreo');
    await expect(page.locator('#future-entry')).toHaveValue('100,00');
    await expect(page.locator('#future-duration')).toHaveValue('300');
    await expect(page.getByRole('heading',{name:'Puerta de acceso de la plataforma',exact:true})).toBeVisible();
    await page.locator('#maximum-players').fill('6');
    await page.locator('#future-entry').fill('25');
    await page.locator('#future-fee').fill('20');
    await page.locator('#future-duration').fill('60');
    await page.getByRole('button',{name:'Guardar para nuevas ofertas'}).click();
    await expect(page.locator('#future-duration')).toHaveValue('60');
    await expect(page.locator('#flash-info')).toContainText('nuevas ofertas');
    const output = operator('{:ok, room} = Juegamuchachon.Rooms.open_game_room("snake-primitive"); true = room.game_release == "0.5.2"; true = room.rules_version == "snake-configured-feedback-rules-v1"; IO.puts("FUTURE_ROOM:" <> room.id)');
    const id = output.match(/FUTURE_ROOM:([0-9a-f-]{36})/)?.[1];
    if (!id) throw new Error('The configured game offer was not created.'); roomIds.push(id);
    const player = await context.newPage(); const playerEmail = await registerAndConfirm(player,'future-player'); emails.push(playerEmail);
    await player.goto('/saldo'); await player.locator('#recharge-amount').fill('100');
    await player.getByRole('button',{name:'Recarga simulada gratuita',exact:true}).click();
    await player.goto(`/salas/${id}`);
    await expect(player.getByRole('main')).toContainText('Duración: 60 segundos');
    await expect(player.getByRole('main')).toContainText('Comisión de prueba: 20,00%');
    await expect(player.locator('#prize-schedule-6')).toBeVisible();
    await expect(player.getByRole('button',{name:'Reservar entrada y plaza',exact:true})).toBeDisabled();
    // Set up a real pre-retirement held admission through the retained backend.
    // Public commands and remembered mounts remain unavailable.
    operator(`
      email = System.fetch_env!("RETAINED_PLAYER")
      true = String.match?(email, ~r/^future-player-[0-9a-f-]{36}@example\\.test$/)
      {:ok, id} = Ecto.UUID.cast(System.fetch_env!("RETAINED_ROOM"))
      Application.put_env(:juegamuchachon, :game_runtime_enabled, true)
      :ok = Supervisor.terminate_child(Juegamuchachon.Supervisor, Juegamuchachon.GameRuntime.Supervisor)
      {:ok, _} = Supervisor.restart_child(Juegamuchachon.Supervisor, Juegamuchachon.GameRuntime.Supervisor)
      user = Juegamuchachon.Repo.get_by!(Juegamuchachon.Accounts.User, email: email)
      {:ok, _} = Juegamuchachon.Rooms.join(Juegamuchachon.Accounts.Scope.for_user(user), id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => id})
    `, {RETAINED_PLAYER: playerEmail, RETAINED_ROOM: id});
    await player.reload();
    await expect(player.locator('#room-reserved')).toHaveText('25 chapitas');
    // Reading history must not acquire a lease or start this retired game.
    const discovery = await context.newPage();
    try {
      await discovery.goto('/');
      await expect(discovery.getByRole('link',{name:'Volver a mi sala',exact:true})).toHaveAttribute('href',`/salas/${id}`);
      await discovery.getByRole('link',{name:'Volver a mi sala',exact:true}).click();
      await expect(discovery.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
      await expect(discovery.locator('#room-reserved')).toHaveText('25 chapitas');
    } finally { await discovery.close(); }
    await page.locator('#future-entry').fill('1'); await page.locator('#future-fee').fill('100');
    await page.getByRole('button',{name:'Guardar para nuevas ofertas'}).click();
    await expect(page.getByRole('group',{name:'Entrada y comisión',exact:true})).toContainText('todos los planteles');
    await page.locator('#future-entry').fill('200'); await page.locator('#future-fee').fill('15'); await page.locator('#future-duration').fill('30');
    await page.getByRole('button',{name:'Guardar para nuevas ofertas'}).click();
    await expect(page.locator('#future-entry')).toHaveValue('200,00');
    await expect(player.getByRole('main')).toContainText('Duración: 60 segundos');
    await expect(player.locator('#room-reserved')).toHaveText('25 chapitas');
    await page.getByLabel('Juego a configurar').selectOption('internal-integration');
    await page.getByRole('button',{name:'Seleccionar juego',exact:true}).click();
    await expect(page.locator('#future-entry')).toHaveValue('10,00'); await expect(page.locator('#future-fee')).toHaveValue('15,00');
    await expect(page.locator('#game-stat-rooms')).toHaveText('0');
    await page.getByLabel('Juego a configurar').selectOption('snake-primitive');
    await page.getByRole('button',{name:'Seleccionar juego',exact:true}).click();
    await expect(page.locator('#game-stat-rooms')).toHaveText('1'); await expect(page.locator('#game-stat-participations')).toHaveText('1');
    await page.locator('#competition-enabled').uncheck(); await page.locator('#practice-enabled').uncheck();
    await page.getByRole('button',{name:'Guardar disponibilidad',exact:true}).click();
    await expect(page.locator('#admin-mode-status')).toContainText('Competición deshabilitada');
    await expect(player.getByRole('main')).toContainText('cancelada');
    await player.goto('/saldo'); await expect(player.locator('#available-balance')).toHaveText('100 chapitas');
    await expect(page.locator('#game-stat-fee_minor')).toHaveText('0 chapitas');
    await page.locator('#platform-competition-enabled').uncheck(); await page.locator('#platform-practice-enabled').uncheck();
    await page.getByRole('button',{name:'Guardar puerta de la plataforma',exact:true}).click();
    await expect(page.locator('#platform-competition-enabled')).not.toBeChecked();
    await page.locator('#platform-competition-enabled').check(); await page.locator('#platform-practice-enabled').check();
    await page.getByRole('button',{name:'Guardar puerta de la plataforma',exact:true}).click();
    await expect(page.locator('#competition-enabled')).not.toBeChecked();
    await expect(page.locator('#admin-mode-status')).toContainText('Competición deshabilitada');
    // The removed Canvas match/draining segment is covered independently by
    // PerGameSettingsTest's retained configured runtime and exact receipt checks.
    await player.goto(`/salas/${id}`);
    await expect(player.locator('#competition-status')).toContainText('no disponible');
    await expect(player.locator('canvas, #authoritative-game, #open-game')).toHaveCount(0);
  } finally {
    await context.close();
    operator(`
      import Ecto.Query
      alias Juegamuchachon.{Repo, Rooms}
      room_ids = System.fetch_env!("FUTURE_ROOM_IDS") |> Jason.decode!()
      emails = System.fetch_env!("FUTURE_EMAILS") |> Jason.decode!()
      true = Enum.all?(room_ids, &match?({:ok, _}, Ecto.UUID.cast(&1)))
      true = Enum.all?(emails, &String.match?(&1, ~r/^future-(owner|player)-[0-9a-f-]{36}@example\\.test$/))
      Enum.each(room_ids, fn id ->
        case Rooms.cancel_fixture_room(id) do
          {:ok, _} -> :ok
          {:error, :already_started} -> :ok
        end
      end)
      ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
      {:ok, :cleaned} = Repo.transact(fn ->
        Rooms.lock_gate!()
        Repo.delete_all(from r in Rooms.Room, where: r.id in ^room_ids)
        Repo.delete_all(from op in Juegamuchachon.Wallets.Operation, where: op.user_id in ^ids)
        Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
        Repo.delete_all(Rooms.GameSettings)
        {:ok, :cleaned}
      end)
    `,{FUTURE_ROOM_IDS:JSON.stringify(roomIds),FUTURE_EMAILS:JSON.stringify(emails)});
  }
});
