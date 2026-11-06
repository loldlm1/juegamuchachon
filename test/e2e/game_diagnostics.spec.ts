import {execFileSync} from 'node:child_process';
import {expect, test} from './support/private';
import {registerAndConfirm} from './support/player';

test.skip(process.env.E2E_SNAKE_PREVIEW !== '1', 'Requires the owned local snake harness.');
test.setTimeout(180_000);
const emails: string[] = [];
let roomId = '';
test.afterEach(() => {
  if (!emails.length) return;
  execFileSync('bin/e2e-mix', ['run', '-e', `
    import Ecto.Query
    alias Juegamuchachon.Repo
    emails = System.fetch_env!("INCIDENT_EMAILS") |> String.split("\\n", trim: true)
    true = Enum.all?(emails, &String.match?(&1, ~r/^incident-[0-9a-f-]{36}@example\\.test$/))
    ids = Repo.all(from u in Juegamuchachon.Accounts.User, where: u.email in ^emails, select: u.id)
    room = System.fetch_env!("INCIDENT_ROOM")
    true = room == "" or match?({:ok, _}, Ecto.UUID.cast(room))
    {:ok, :clean} = Repo.transact(fn ->
      Juegamuchachon.Rooms.lock_gate!()
      if room != "", do: Repo.delete_all(from r in Juegamuchachon.Rooms.Room, where: r.id == ^room)
      Repo.delete_all(from o in Juegamuchachon.Wallets.Operation, where: o.user_id in ^ids)
      Repo.delete_all(from w in Juegamuchachon.Wallets.Wallet, where: w.user_id in ^ids)
      Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id in ^ids)
      {:ok, :clean}
    end)
  `], {stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, INCIDENT_EMAILS: emails.join('\n'), INCIDENT_ROOM: roomId}});
  emails.length = 0; roomId = '';
});

test('real browser reports bounded practice and competitive arrival/validation/drawing observations with normal CSRF', async ({page, browser, baseURL}) => {
  if (!['juegamuchachon_e2e_stab_diagnostics', 'juegamuchachon_e2e_spec97_i108'].includes(process.env.E2E_DATABASE || '')) throw new Error('Expected owned diagnostics database');
  const phases: string[] = [], statuses: number[] = [], errors: string[] = [];
  page.on('pageerror', error => errors.push(error.name));
  page.on('response', response => {
    if (new URL(response.url()).pathname === '/juegos/incidencias') {
      statuses.push(response.status());
      const body = response.request().postDataJSON();
      if (typeof body.phase === 'string') phases.push(body.phase);
    }
  });
  const other = await browser.newContext({baseURL});
  try {
    const peer = await other.newPage();
    emails.push(await registerAndConfirm(page, 'incident'));
    emails.push(await registerAndConfirm(peer, 'incident'));
    await page.goto('/practica/serpientes');
    await expect(page.locator('#snake-practice')).toHaveAttribute('data-game-release', '0.5.0');
    await page.locator('#practice-start').click();
    await expect(page.locator('#snake-practice')).toHaveAttribute('data-status', 'running');
    await expect.poll(() => phases.includes('first_draw')).toBe(true);
    await expect(page.locator('#snake-performance')).toHaveText(/\d+ dibujos\/s · Local/);
    await page.locator('#practice-exit').click();
    phases.length = 0;
    const output = execFileSync('bin/e2e-mix', ['run', '-e', '{:ok,r}=Juegamuchachon.Rooms.open_game_room("snake-primitive"); IO.puts("INCIDENT_ROOM:"<>r.id)'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
    roomId = output.match(/INCIDENT_ROOM:([a-f0-9-]{36})/)?.[1] || '';
    expect(roomId.length).toBe(36);
    for (const player of [page, peer]) {
      await player.goto('/saldo'); await player.locator('#recharge-amount').fill('200');
      await player.getByRole('button', {name: 'Recarga simulada gratuita', exact: true}).click();
      await expect(player.locator('#available-balance')).toHaveText('200 chapitas');
      await player.goto(`/salas/${roomId}`);
      await expect(player.locator('[data-phx-main]')).toHaveClass(/phx-connected/);
      await player.getByRole('button', {name: 'Reservar entrada y plaza', exact: true}).click();
      await expect(player.locator('#room-ready')).toBeEnabled();
    }
    await page.locator('#room-ready').click(); await peer.locator('#room-ready').click();
    await expect(page.locator('#open-game')).toBeVisible();
    await page.goto((await page.locator('#open-game').getAttribute('href'))!);
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-status', 'running');
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-game-release', '0.5.0');
    await expect(page.locator('#authoritative-game')).toHaveAttribute('data-game-adapter', 'snake-configured-feedback-v1');
    await expect(page.locator('#snake-performance')).toHaveText(/\d+ dibujos\/s · RTT \d+ ms/);
    await expect.poll(() => phases.includes('first_draw')).toBe(true);
    for (const phase of ['mount', 'join_start', 'reply_received', 'valid_state', 'first_draw']) expect(phases).toContain(phase);
    expect(statuses.every(status => status === 202)).toBe(true);
    expect(phases.length).toBeLessThanOrEqual(10);
    // Existing operator eval reads only the safe journal, never cookies or tokens.
    const proof = execFileSync('bin/mix-local', ['run', '--no-start', '-e', `
      {:ok, events} = Juegamuchachon.Diagnostics.Journal.read(limit: 1000, max_bytes: 65536)
      phases = Enum.map(events, & &1["phase"]) |> Enum.uniq() |> Enum.sort()
      IO.puts("INCIDENT_PHASES:" <> Enum.join(phases, ","))
    `], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, MIX_ENV: 'dev'}});
    for (const phase of ['auth_start', 'auth_ok', 'authorized', 'subscribe_start', 'subscribed', 'reply_queued', 'reply_received', 'valid_state', 'first_draw']) expect(proof).toContain(phase);
    expect(errors).toEqual([]);
  } finally {await other.close();}
});
