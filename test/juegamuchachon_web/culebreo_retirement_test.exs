defmodule JuegamuchachonWeb.CulebreoRetirementTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Catalog, GameFixtures, Practice}
  alias Juegamuchachon.Games.SnakeConfiguredProfile
  alias JuegamuchachonWeb.GameHTML

  setup do
    keys = [:snake_preview_enabled, :snake_staging_enabled, :environment]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)
    GameFixtures.runtime_setup()

    on_exit(fn ->
      for {key, value} <- old do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    :ok
  end

  test "Culebreo stays future and unavailable across capability flags and account states", %{
    conn: conn
  } do
    pending = unconfirmed_user_fixture()
    player = user_fixture()

    for enabled <- [false, true] do
      Application.put_env(:juegamuchachon, :snake_preview_enabled, enabled)
      assert Enum.any?(Catalog.list_public_games(), &Catalog.snake_preview?/1)
      refute Catalog.available?(Catalog.snake_preview(), :practice)
      refute Catalog.available?(Catalog.snake_preview(), :competition)

      refute Practice.available?(
               Juegamuchachon.Accounts.Scope.for_user(player),
               "snake-primitive"
             )

      for request <- [conn, log_in_user(build_conn(), pending), log_in_user(build_conn(), player)] do
        card =
          get(request, "/")
          |> html_response(200)
          |> LazyHTML.from_document()
          |> LazyHTML.query("#game-serpientes-preview")

        assert LazyHTML.text(card) =~ "Culebreo"
        assert LazyHTML.text(card) =~ "En proyecto"
        assert LazyHTML.text(card) =~ "Aún no está disponible"
        assert Enum.count(LazyHTML.query(card, "button[disabled]")) == 2
        assert Enum.empty?(LazyHTML.query(card, "form"))

        for mode <- ~w(practica competicion) do
          assert post(request, "/juegos/serpientes-preview/#{mode}") |> html_response(403) =~
                   "no disponible"
        end
      end
    end
  end

  test "retired practice page and worker cannot be served to remembered signed-in clients", %{
    conn: conn
  } do
    conn = log_in_user(conn, user_fixture())

    for path <- ["/practica/serpientes", "/practica/serpientes/worker.js"] do
      assert get(conn, path).status == 404
    end

    assert File.regular?(Path.join(:code.priv_dir(:juegamuchachon), "practice/snake-worker.js"))
    assert {:ok, profile} = Practice.snake_profile()
    assert profile["game_release"] == "0.5.2"
  end

  test "remembered room navigation offers history without retired controls or playable actions",
       %{conn: conn} do
    {:ok, room} = Juegamuchachon.Rooms.open_game_room("snake-primitive")
    {:ok, view, html} = live(log_in_user(conn, user_fixture()), "/salas/#{room.id}")
    assert has_element?(view, "h1", "Culebreo · En proyecto")
    assert has_element?(view, "#competition-status", "no disponible")
    assert has_element?(view, "#practice-status", "no disponible")
    assert has_element?(view, "#room-join-form button[disabled]")
    refute html =~ "snake-control-settings"
  end

  test "old public room commands and remembered mounts cannot reserve or start retired Culebreo",
       %{conn: conn} do
    alias Juegamuchachon.{Repo, Rooms, Wallets}
    alias Juegamuchachon.Accounts.Scope
    {:ok, room} = Rooms.open_game_room("snake-primitive")
    users = for _ <- 1..2, do: user_fixture()

    for user <- users do
      {:ok, _} =
        Wallets.recharge(Scope.for_user(user), %{
          "amount" => "200",
          "operation_id" => Ecto.UUID.generate()
        })

      before = Repo.get!(Wallets.Wallet, user.id)
      request = log_in_user(build_conn(), user)

      assert post(request, "/salas/#{room.id}/entrar", %{
               "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
             }).status == 403

      assert Repo.get!(Wallets.Wallet, user.id) == before
      assert Repo.aggregate(Rooms.Participation, :count) == 0
    end

    # Real retained backend admissions model pre-retirement reservations.
    for user <- users do
      {:ok, _} =
        Rooms.join(Scope.for_user(user), room.id, %{
          "operation_id" => Ecto.UUID.generate(),
          "quote_id" => room.id
        })
    end

    before = Enum.map(users, &Repo.get!(Wallets.Wallet, &1.id))

    views =
      for user <- users do
        {:ok, view, _} = live(log_in_user(build_conn(), user), "/salas/#{room.id}")
        render_click(view, "ready", %{"ready" => "true"})
        view
      end

    assert Repo.aggregate(Rooms.Connection, :count) == 0
    assert Repo.aggregate(Rooms.Match, :count) == 0
    assert is_nil(Repo.get!(Rooms.Room, room.id).countdown_deadline)
    assert Repo.get!(Rooms.Room, room.id).status == "waiting"
    assert Enum.all?(Repo.all(Rooms.Participation), &(not &1.ready))
    assert Enum.map(users, &Repo.get!(Wallets.Wallet, &1.id)) == before
    for view <- views, do: GenServer.stop(view.pid)
    first = hd(users)

    response =
      conn
      |> log_in_user(first)
      |> post("/salas/#{room.id}/salir", %{"leave" => %{"operation_id" => Ecto.UUID.generate()}})

    assert redirected_to(response) == "/salas"
    assert Repo.get!(Wallets.Wallet, first.id).reserved_minor == 0
    assert Repo.get!(Wallets.Wallet, first.id).available_minor == 20_000
  end

  test "denied Culebreo entries still consume the existing public command budget", %{conn: conn} do
    user = user_fixture()
    conn = log_in_user(conn, user)
    {:ok, room} = Juegamuchachon.Rooms.open_game_room("snake-primitive")
    for _ <- 1..59, do: assert(Juegamuchachon.RateLimit.allow?({:room_command, user.id}, 60))
    params = %{"join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}}
    assert post(conn, "/salas/#{room.id}/entrar", params).status == 403
    assert post(conn, "/salas/#{room.id}/entrar", params).status == 429
    assert Juegamuchachon.Repo.aggregate(Juegamuchachon.Rooms.Participation, :count) == 0
  end

  test "a session revoked after request authentication cannot bypass a failed retirement read", %{
    conn: conn
  } do
    alias Juegamuchachon.{Accounts, Repo, Rooms, Wallets}
    alias Juegamuchachon.Accounts.Scope
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "200", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_game_room("snake-primitive")
    # Model the narrow window after the ordinary request pipeline authenticated
    # this scope and before its bounded room read rechecks the same session.
    request =
      conn
      |> log_in_user(user)
      |> Phoenix.Controller.fetch_flash([])
      |> assign(:current_scope, scope)

    Accounts.delete_user_session_token(get_session(request, :user_token))
    before = Repo.get!(Wallets.Wallet, user.id)

    JuegamuchachonWeb.RoomController.join(request, %{
      "id" => room.id,
      "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
    })

    assert Repo.get!(Wallets.Wallet, user.id) == before
    assert Repo.aggregate(Rooms.Participation, :count) == 0
  end

  test "saved Snake and unsupported adapter presentation never falls through to the private fixture" do
    {:ok, quote} = SnakeConfiguredProfile.quote(%{max_players: 12})
    {:ok, contract} = SnakeConfiguredProfile.freeze(quote)

    for contract <- [contract, Map.put(contract, "adapter", "unknown"), %{"adapter" => "unknown"}] do
      id = Ecto.UUID.generate()

      html =
        render_component(&GameHTML.show/1,
          contract: contract,
          match_id: id,
          user_id: 1,
          player_names: %{1 => "Uno", 2 => "Dos"},
          current_scope: nil,
          flash: %{}
        )

      assert html =~ "no disponible"
      assert html =~ "/partidas/#{id}/resultado"
      refute html =~ "authoritative-game"
      refute html =~ "game-canvas"
      refute html =~ "Partida de ejemplo"
      refute html =~ "snake-control"
    end

    assert contract["max_players"] == 12
    assert Juegamuchachon.Games.SnakeConfiguredProfile.valid_contract?(contract)
  end
end
