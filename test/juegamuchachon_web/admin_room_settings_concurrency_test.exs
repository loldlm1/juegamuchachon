defmodule JuegamuchachonWeb.AdminRoomSettingsConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Phoenix.ConnTest
  import Plug.Conn
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Admin, Clock, Repo, Rooms}
  alias Juegamuchachon.Accounts.{User, UserToken}
  alias Juegamuchachon.Rooms.Settings
  @endpoint JuegamuchachonWeb.Endpoint
  @path "/admin/salas/configuracion"

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
  end

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    now = DateTime.utc_now(:second)

    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> now end, [name: TestClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, TestClock)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)

    {:ok, before} =
      Rooms.configure_fixture(%{
        "entry_minor" => 1000,
        "max_players" => 2,
        "fee_basis_points" => 1500
      })

    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    conn = JuegamuchachonWeb.ConnCase.log_in_user(build_conn(), user)
    session = Admin.session_id(get_session(conn, :user_token))
    {:ok, secret} = Admin.begin_enrollment(session)

    {:ok, codes} =
      Admin.confirm_enrollment(
        session,
        NimbleTOTP.verification_code(secret, time: Clock.utc_now())
      )

    on_exit(fn ->
      for key <- [:clock, :rooms_fixture_enabled, :rooms_runtime_enabled],
          do: Application.delete_env(:juegamuchachon, key)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.delete_all(from u in User, where: u.id == ^user.id)
        Repo.delete_all(Settings)
      end)
    end)

    %{
      conn: conn,
      user: user,
      session: session,
      codes: codes,
      before: before,
      before_game: Rooms.GameSettings.get("internal-integration")
    }
  end

  test "role revocation after the HTTP plugs but before the settings gate rejects the write",
       context do
    assert blocked_write(context, fn ->
             Repo.update_all(from(u in User, where: u.id == ^context.user.id),
               set: [role: :player]
             )
           end) == {403, []}
  end

  test "MFA expiration while a rendered form waits for the gate rejects its write", context do
    assert blocked_write(context, fn ->
             Agent.update(TestClock, &DateTime.add(&1, 14 * 86_400 + 1, :second))

             Repo.update_all(from(t in UserToken, where: t.id == ^context.session),
               set: [authenticated_at: Clock.utc_now(), inserted_at: Clock.utc_now()]
             )
           end) == {302, ["/admin/mfa/challenge"]}
  end

  test "actual MFA recovery can revoke a gated request without an auth/settings lock inversion",
       context do
    assert blocked_write(context, fn ->
             assert {:ok, _} = Admin.recover_session(context.session, hd(context.codes))
           end) == {302, ["/users/log-in"]}
  end

  test "mode writes recheck role after the HTTP plugs while waiting for the gate", context do
    assert blocked_write(
             context,
             fn ->
               Repo.update_all(from(u in User, where: u.id == ^context.user.id),
                 set: [role: :player]
               )
             end,
             "/admin/salas/disponibilidad"
           ) == {403, []}
  end

  test "mode writes recheck expired MFA after the HTTP plugs while waiting for the gate",
       context do
    assert blocked_write(
             context,
             fn ->
               Agent.update(TestClock, &DateTime.add(&1, 14 * 86_400 + 1, :second))

               Repo.update_all(from(t in UserToken, where: t.id == ^context.session),
                 set: [authenticated_at: Clock.utc_now(), inserted_at: Clock.utc_now()]
               )
             end,
             "/admin/salas/disponibilidad"
           ) == {302, ["/admin/mfa/challenge"]}
  end

  test "mode writes cannot outlive actual MFA recovery revoking their old session", context do
    assert blocked_write(
             context,
             fn ->
               assert {:ok, _} = Admin.recover_session(context.session, hd(context.codes))
             end,
             "/admin/salas/disponibilidad"
           ) == {302, ["/users/log-in"]}
  end

  test "master maintenance writes recheck ownership after the HTTP plug while waiting for the aggregate gate",
       context do
    assert blocked_write(
             context,
             fn ->
               Repo.update_all(from(u in User, where: u.id == ^context.user.id),
                 set: [role: :player]
               )
             end,
             "/admin/salas/mantenimiento"
           ) == {403, []}
  end

  defp blocked_write(context, change_auth, path \\ @path) do
    parent = self()

    held =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Repo.transact(fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            Repo.one!(from s in Settings, where: s.id == 1, lock: "FOR UPDATE")
            send(parent, {:gate_held, backend})

            receive do
              :release -> {:ok, :released}
            after
              15_000 -> raise "settings gate release timed out"
            end
          end)
        end)
      end)

    assert_receive {:gate_held, gate_pid}, 5000

    try do
      writing =
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            Repo.query!("SET statement_timeout = '12s'")
            send(parent, {:writing, backend})

            try do
              params =
                if path in ["/admin/salas/disponibilidad", "/admin/salas/mantenimiento"] do
                  field = if path == "/admin/salas/mantenimiento", do: "admission", else: "modes"
                  %{field => %{"competition_enabled" => "false", "practice_enabled" => "false"}}
                else
                  %{
                    "settings" => %{
                      "max_active_rooms" => "2",
                      "min_players" => "2",
                      "max_players" => "4",
                      "entry_amount" => "25",
                      "fee_percent" => "20,00",
                      "fee_version" => "fixture-fee-v1",
                      "rules_version" => "fixture-rules-short-v1"
                    }
                  }
                end

              response = post(context.conn, path, params)

              {response.status, get_resp_header(response, "location")}
            after
              Repo.query!("RESET statement_timeout")
            end
          end)
        end)

      assert_receive {:writing, writer_pid}, 5000
      assert gate_pid != writer_pid
      assert wait_for_block(writer_pid, gate_pid, System.monotonic_time(:millisecond) + 4000)
      # Completing this mutation while the gate is held proves the HTTP request
      # did not acquire User/Token locks before that domain gate.
      change_auth.()
      send(held.pid, :release)
      assert Task.await(held, 10_000) == {:ok, :released}
      response = Task.await(writing, 10_000)
      assert Repo.get!(Settings, 1) == context.before
      assert Rooms.GameSettings.get("internal-integration") == context.before_game
      response
    after
      send(held.pid, :release)
    end
  end

  defp wait_for_block(writer, gate, deadline) do
    [[blocked]] =
      Repo.query!("SELECT $2::int = ANY(pg_blocking_pids($1::int))", [writer, gate]).rows

    cond do
      blocked ->
        true

      System.monotonic_time(:millisecond) >= deadline ->
        false

      true ->
        Process.sleep(10)
        wait_for_block(writer, gate, deadline)
    end
  end
end
