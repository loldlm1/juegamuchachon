defmodule JuegamuchachonWeb.SnakeAvailabilityRenderingTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{GameFixtures, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Rooms.{GameSettings, Settings}

  setup %{conn: conn} do
    old = Application.fetch_env(:juegamuchachon, :snake_preview_enabled)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :snake_preview_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :snake_preview_enabled)
      end
    end)

    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        {:ok, GameSettings.ensure!("snake-primitive", gate)}
      end)

    {:ok, room} = Rooms.open_game_room("snake-primitive")
    %{conn: log_in_user(conn, user_fixture()), room: room}
  end

  test "selected and master gates both govern the effective rendered competition and practice status",
       %{conn: conn, room: room} do
    for {master, selected} <- [{false, true}, {true, false}, {true, true}] do
      Repo.get!(Settings, 1)
      |> Ecto.Changeset.change(competition_enabled: master, practice_enabled: master)
      |> Repo.update!()

      Repo.get!(GameSettings, "snake-primitive")
      |> Ecto.Changeset.change(competition_enabled: selected, practice_enabled: selected)
      |> Repo.update!()

      availability = Rooms.availability("snake-primitive")
      expected = master and selected
      assert availability.competition_enabled == expected
      assert availability.practice_enabled == expected

      {:ok, view, _} =
        live(Juegamuchachon.GameFixtures.connect_saved_snake(conn, room.id), "/salas/#{room.id}")

      assert has_element?(view, "#competition-status", "Competición no disponible")
      assert has_element?(view, "#practice-status", "Práctica no disponible")
      GenServer.stop(view.pid)
    end
  end

  test "retired presentation remains unavailable independently of the retained runtime", %{
    conn: conn,
    room: room
  } do
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)

    {:ok, view, _} =
      live(Juegamuchachon.GameFixtures.connect_saved_snake(conn, room.id), "/salas/#{room.id}")

    assert has_element?(view, "#competition-status", "no disponible")
    refute has_element?(view, "#competition-status", "habilitada")
    assert has_element?(view, "#practice-status", "Práctica no disponible")
    assert has_element?(view, "#room-join-form button[disabled]")
  end

  test "closing either effective competition gate shows ordinary draining for a running snake match",
       %{room: room} do
    [first, second] =
      for _ <- 1..2 do
        user = user_fixture()
        conn = log_in_user(build_conn(), user)

        {:ok, _} =
          Wallets.recharge(Scope.for_user(user), %{
            "amount" => "200",
            "operation_id" => Ecto.UUID.generate()
          })

        assert {:ok, _} =
                 GameFixtures.reserve_saved_snake(conn, room.id, %{
                   "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
                 })

        {:ok, view, _} =
          live(
            Juegamuchachon.GameFixtures.connect_saved_snake(conn, room.id),
            "/salas/#{room.id}"
          )

        %{conn: conn, view: view}
      end

    for player <- [first, second],
        do: assert({:ok, _} = GameFixtures.ready_saved_snake(player.conn, room.id))

    assert Repo.get!(Rooms.Room, room.id).status == "running"

    for {master, selected} <- [{false, true}, {true, false}] do
      Repo.get!(Settings, 1)
      |> Ecto.Changeset.change(competition_enabled: master)
      |> Repo.update!()

      Repo.get!(GameSettings, "snake-primitive")
      |> Ecto.Changeset.change(competition_enabled: selected)
      |> Repo.update!()

      availability = Rooms.availability("snake-primitive")
      assert availability.draining
      assert availability.running_count <= availability.max_active_rooms

      {:ok, view, _} =
        live(
          Juegamuchachon.GameFixtures.connect_saved_snake(first.conn, room.id),
          "/salas/#{room.id}"
        )

      assert has_element?(view, "#room-draining", "las partidas en curso continúan")
      assert has_element?(view, "#competition-status", "Competición no disponible")
      assert has_element?(view, "#match-started")
      GenServer.stop(view.pid)

      operations = Repo.aggregate(Wallets.Operation, :count)
      home = get(first.conn, "/") |> html_response(200) |> LazyHTML.from_document()

      assert home |> LazyHTML.query(~s(a[href="/salas/#{room.id}"])) |> LazyHTML.text() =~
               "Volver a mi sala"

      assert post(first.conn, "/juegos/serpientes-preview/competicion").status == 403
      assert Repo.aggregate(Wallets.Operation, :count) == operations
    end
  end
end
