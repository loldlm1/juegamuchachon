defmodule JuegamuchachonWeb.SnakePracticeJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Repo, Catalog, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Settings, GameSettings}

  setup do
    old = Application.fetch_env(:juegamuchachon, :snake_preview_enabled)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)

    on_exit(fn ->
      case old do
        {:ok, value} -> Application.put_env(:juegamuchachon, :snake_preview_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :snake_preview_enabled)
      end
    end)

    :ok
  end

  test "normal discovery launches finite local practice for an existing unverified player", %{
    conn: conn
  } do
    conn = log_in_user(conn, unconfirmed_user_fixture())
    assert get(conn, "/") |> html_response(200) =~ "/juegos/serpientes-preview/practica"

    assert post(conn, "/juegos/serpientes-preview/practica", %{}) |> redirected_to() ==
             "/practica/serpientes"

    page = get(conn, "/practica/serpientes") |> html_response(200)
    assert page =~ "snake-practice"
    assert page =~ "data-profile"
    assert page =~ "snake-control-settings"
    refute page =~ "data-phx-main"
    refute page =~ "data-match-id"
    assert Catalog.available?(Catalog.snake_preview(), :practice)
  end

  test "practice uses the selected profile and two-player local roster even when max is two", %{
    conn: conn
  } do
    {:ok, _} = configure(%{max_players: 2, duration_seconds: 30})
    conn = log_in_user(conn, user_fixture())
    page = get(conn, "/practica/serpientes") |> html_response(200)
    [_, encoded] = Regex.run(~r/data-profile="([^"]+)"/, page)

    profile =
      encoded |> String.replace("&quot;", "\"") |> String.replace("&amp;", "&") |> Jason.decode!()

    assert profile["max_players"] == 2
    assert profile["duration_ms"] == 30_000
    assert profile["game_release"] == "0.5.1"
    assert profile["rules_version"] == "snake-configured-feedback-rules-v1"
  end

  test "authentication, master and independent game practice gates guard new pages and worker downloads",
       %{conn: conn} do
    assert get(conn, "/practica/serpientes") |> redirected_to() == "/users/log-in"
    conn = log_in_user(conn, user_fixture())
    {:ok, _} = configure(%{})
    child = Repo.get!(GameSettings, "snake-primitive")
    Ecto.Changeset.change(child, competition_enabled: false) |> Repo.update!()
    assert get(conn, "/practica/serpientes").status == 200
    Ecto.Changeset.change(child, practice_enabled: false) |> Repo.update!()

    for path <- ["/practica/serpientes", "/practica/serpientes/worker.js"],
        do: assert(get(conn, path).status == 404)

    assert post(conn, "/juegos/serpientes-preview/practica", %{}).status == 403
    Ecto.Changeset.change(child, practice_enabled: true) |> Repo.update!()
    Repo.get!(Settings, 1) |> Ecto.Changeset.change(practice_enabled: false) |> Repo.update!()
    assert get(conn, "/practica/serpientes").status == 404
    assert get(conn, "/practica/serpientes/worker.js").status == 404
  end

  test "selected environment capability gates practice independently from competitive runtime", %{
    conn: conn
  } do
    keys = [:environment, :snake_staging_enabled, :game_runtime_enabled]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})

    on_exit(fn ->
      for {key, value} <- old do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    conn = log_in_user(conn, unconfirmed_user_fixture())
    Application.put_env(:juegamuchachon, :environment, :staging)
    Application.put_env(:juegamuchachon, :snake_staging_enabled, false)
    assert get(conn, "/practica/serpientes").status == 404
    Application.put_env(:juegamuchachon, :snake_staging_enabled, true)
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
    assert get(conn, "/practica/serpientes").status == 200
    assert get(conn, "/practica/serpientes/worker.js").status == 200
    assert Catalog.available?(Catalog.snake_preview(), :practice)
    refute Catalog.available?(Catalog.snake_preview(), :competition)
    Application.put_env(:juegamuchachon, :environment, :production)
    assert get(conn, "/practica/serpientes").status == 404
    assert get(conn, "/practica/serpientes/worker.js").status == 404
  end

  test "worker source preserves authenticated JavaScript GET protection", %{conn: conn} do
    user = user_fixture()
    conn = log_in_user(conn, user) |> put_private(:plug_skip_csrf_protection, false)
    assert_error_sent 403, fn -> get(conn, "/practica/serpientes/worker.js") end

    xhr =
      log_in_user(build_conn(), user)
      |> put_private(:plug_skip_csrf_protection, false)
      |> put_req_header("x-requested-with", "XMLHttpRequest")

    worker = get(xhr, "/practica/serpientes/worker.js")
    assert byte_size(response(worker, 200)) in 1..65_536
    assert get_resp_header(worker, "cache-control") == ["private, no-store"]
    assert get_resp_header(worker, "content-type") == ["text/javascript; charset=utf-8"]
  end

  test "practice, reset and forged or repeated completions have no durable financial or ranking effects",
       %{conn: conn} do
    Juegamuchachon.GameFixtures.runtime_setup()
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "200", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_game_room("snake-primitive")

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    conn = log_in_user(conn, user)
    before = durable(user.id)

    for _ <- 1..3 do
      assert get(conn, "/practica/serpientes").status == 200

      assert post(conn, "/practica/serpientes/completar", %{
               "winner" => user.id,
               "score" => 999_999,
               "prize" => "999999"
             }).status == 404

      assert post(conn, "/practica/serpientes/reset", %{}).status == 404
    end

    assert durable(user.id) == before
  end

  defp configure(attrs) do
    Repo.transact(fn ->
      gate = Rooms.lock_gate!()
      settings = GameSettings.ensure!("snake-primitive", gate)
      settings |> Ecto.Changeset.change(attrs) |> Repo.update()
    end)
  end

  defp durable(id) do
    %{
      wallet: Repo.get!(Wallets.Wallet, id),
      operations: Repo.all(from o in Wallets.Operation, where: o.user_id == ^id),
      entries: Repo.all(Wallets.Entry),
      participants: Repo.all(Rooms.Participation),
      matches: Repo.all(Rooms.Match),
      ranks:
        Juegamuchachon.Rankings.standings(
          :daily,
          Scope.for_user(Repo.get!(Juegamuchachon.Accounts.User, id))
        )
        # Freshness belongs to each read; compare the unchanged ranking facts.
        |> Map.drop([:cutoff, :read_at, :snapshot])
    }
  end
end
