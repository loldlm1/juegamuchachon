defmodule JuegamuchachonWeb.PerGameSettingsConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Phoenix.ConnTest
  import Plug.Conn
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Admin, Clock, Repo, Rooms}
  alias Juegamuchachon.Rooms.{GameSettings, Settings, Room}
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    {:ok, _} = Rooms.configure_fixture(%{"max_active_rooms" => 2})
    Repo.delete_all(from s in GameSettings, where: s.game_key == "snake-primitive")
    Repo.update_all(Settings, set: [competition_enabled: true, practice_enabled: true])

    Repo.update_all(from(s in GameSettings, where: s.game_key == "internal-integration"),
      set: [competition_enabled: true, practice_enabled: true]
    )

    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    conn = JuegamuchachonWeb.ConnCase.log_in_user(build_conn(), user)
    session = Admin.session_id(get_session(conn, :user_token))
    {:ok, secret} = Admin.begin_enrollment(session)

    {:ok, _} =
      Admin.confirm_enrollment(
        session,
        NimbleTOTP.verification_code(secret, time: Clock.utc_now())
      )

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :rooms_fixture_enabled)
      Application.delete_env(:juegamuchachon, :snake_preview_enabled)

      Sandbox.unboxed_run(Repo, fn ->
        Repo.delete_all(from r in Room, where: r.status in ["waiting", "cancelled"])
        Repo.delete_all(Settings)
        Repo.delete_all(from u in Juegamuchachon.Accounts.User, where: u.id == ^user.id)
      end)
    end)

    %{conn: conn}
  end

  test "separate transactions competing across games cannot exceed the aggregate cap" do
    result =
      race([
        fn -> Rooms.open_game_room("snake-primitive") end,
        fn -> Rooms.open_fixture_room() end,
        fn -> Rooms.open_game_room("snake-primitive") end
      ])

    assert Enum.count(result, &match?({:ok, %Room{}}, &1)) == 2
    assert Enum.count(result, &(&1 == {:error, :room_capacity})) == 1
    assert Repo.aggregate(from(r in Room, where: r.status == "waiting"), :count) == 2
  end

  test "a selected owner allocation edit racing a future offer preserves both caps and saved conditions",
       %{conn: conn} do
    {:ok, old} = Rooms.open_game_room("snake-primitive")
    {:ok, fixture} = Rooms.open_fixture_room()
    {:ok, _} = Rooms.cancel_fixture_room(fixture.id)

    result =
      race([
        fn ->
          response =
            post(conn, "/admin/salas/configuracion", %{
              "game" => "snake-primitive",
              "settings" => %{
                "max_active_rooms" => "1",
                "min_players" => "2",
                "max_players" => "2",
                "entry_amount" => "200",
                "fee_percent" => "20",
                "duration_seconds" => "60",
                "fee_version" => "snake-adaptive-fee-v1",
                "rules_version" => "snake-configured-comeback-rules-v1"
              }
            })

          response.status
        end,
        fn -> Rooms.open_game_room("snake-primitive") end
      ])

    assert 302 in result
    assert GameSettings.get("snake-primitive").max_active_rooms == 1

    assert Repo.aggregate(
             from(r in Room, where: r.status == "waiting" and r.game_key == "snake-primitive"),
             :count
           ) == 1

    assert Map.drop(Repo.get!(Room, old.id), [:status, :updated_at]) ==
             Map.drop(old, [:status, :updated_at])

    assert GameSettings.get("internal-integration").entry_minor == 1000
    assert {:error, :room_capacity} = Rooms.open_game_room("snake-primitive")
    assert {:ok, _} = Rooms.open_fixture_room()
    assert Repo.aggregate(from(r in Room, where: r.status == "waiting"), :count) == 2
  end

  defp race(functions) do
    parent = self()

    tasks =
      Enum.map(functions, fn fun ->
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go -> fun.()
            after
              5000 -> raise "race barrier timed out"
            end
          end)
        end)
      end)

    pids =
      for _ <- functions do
        assert_receive {:ready, pid, backend}, 5000
        {pid, backend}
      end

    assert length(Enum.uniq_by(pids, &elem(&1, 1))) == length(functions)
    Enum.each(pids, fn {pid, _} -> send(pid, :go) end)
    Enum.map(tasks, &Task.await(&1, 15000))
  end
end
