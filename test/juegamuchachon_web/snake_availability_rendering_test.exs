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
      {:ok, view, _} = live(conn, "/salas/#{room.id}")
      status = if expected, do: "habilitada", else: "deshabilitada"
      assert has_element?(view, "#competition-status", "Competición #{status}")
      assert has_element?(view, "#practice-status", "Práctica #{status}")
      GenServer.stop(view.pid)
    end
  end

  test "an unavailable competitive runtime leaves browser-local practice available", %{
    conn: conn,
    room: room
  } do
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)

    {:ok, view, _} = live(conn, "/salas/#{room.id}")

    assert has_element?(view, "#competition-status", "no disponible")
    refute has_element?(view, "#competition-status", "habilitada")
    assert has_element?(view, "#practice-status", "Práctica habilitada")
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

        assert post(conn, "/salas/#{room.id}/entrar", %{
                 "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
               }).status == 302

        {:ok, view, _} = live(conn, "/salas/#{room.id}")
        %{conn: conn, view: view}
      end

    for player <- [first, second],
        do: render_click(element(player.view, "#room-ready"))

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

      {:ok, view, _} = live(first.conn, "/salas/#{room.id}")
      assert has_element?(view, "#room-draining", "las partidas en curso continúan")
      assert has_element?(view, "#competition-status", "Competición deshabilitada")
      assert has_element?(view, "#match-started")
      GenServer.stop(view.pid)
    end
  end
end
