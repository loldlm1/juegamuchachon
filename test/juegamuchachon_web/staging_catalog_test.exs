defmodule JuegamuchachonWeb.StagingCatalogTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Catalog, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Rooms.{Room, Settings}
  alias Juegamuchachon.Wallets.{Wallet, Operation}

  setup do
    keys = [rooms_fixture_enabled: true, game_runtime_enabled: true, environment: :test]

    previous =
      Map.new(keys, fn {key, _} -> {key, Application.fetch_env(:juegamuchachon, key)} end)

    Enum.each(keys, fn {key, value} -> Application.put_env(:juegamuchachon, key, value) end)

    on_exit(fn ->
      for {key, value} <- previous do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    :ok
  end

  test "normal catalog discovers a temporary example without publishing the custom game or creating financial state",
       %{conn: conn} do
    user = unconfirmed_user_fixture()
    before = counts()

    for request <- [conn, log_in_user(build_conn(), user)] do
      body = get(request, "/") |> html_response(200)
      assert body =~ "Ejemplo de staging"
      assert body =~ "temporal"
      assert body =~ ~s(action="/juegos/ejemplo-staging/competicion")
      assert body =~ ~s(action="/juegos/ejemplo-staging/practica")
      assert body =~ "Juego personalizado"
      assert body =~ "sin valor monetario"
    end

    assert counts() == before
    assert Repo.aggregate(Catalog.Game, :count) == 1
  end

  test "unverified accounts launch practice but competitive admission needs real proof and username",
       %{conn: conn} do
    pending = legacy_user_fixture()
    pending_conn = log_in_user(conn, pending)

    assert post(pending_conn, "/juegos/ejemplo-staging/practica") |> redirected_to() ==
             "/practica/integracion"

    assert get(pending_conn, "/practica/integracion").status == 200

    assert post(pending_conn, "/juegos/ejemplo-staging/competicion") |> html_response(403) =~
             "Verifica tu correo"

    verified = user_fixture()
    authed = log_in_user(build_conn(), verified)
    before = counts()
    assert post(authed, "/juegos/ejemplo-staging/competicion") |> redirected_to() == "/salas"
    assert counts() == before

    verified |> Ecto.Changeset.change(username: nil) |> Repo.update!()

    assert post(authed, "/juegos/ejemplo-staging/competicion") |> redirected_to() ==
             "/users/username"

    assert post(authed, "/juegos/ejemplo-staging/practica") |> redirected_to() ==
             "/practica/integracion"
  end

  test "anonymous launch requests lead to login and arbitrary game or mode requests remain unavailable",
       %{conn: conn} do
    for mode <- ~w(competicion practica) do
      assert post(conn, "/juegos/ejemplo-staging/#{mode}") |> redirected_to() == "/users/log-in"
    end

    authed = log_in_user(build_conn(), user_fixture())

    for path <- [
          "/juegos/personalizado/competicion",
          "/juegos/ejemplo-staging/winner",
          "/juegos/desconocido/practica"
        ] do
      assert post(authed, path).status == 403
    end
  end

  test "competition needs the executable runtime flag while practice stays independent", %{
    conn: conn
  } do
    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
    conn = log_in_user(conn, user_fixture())
    assert post(conn, "/juegos/ejemplo-staging/competicion").status == 403

    assert post(conn, "/juegos/ejemplo-staging/practica") |> redirected_to() ==
             "/practica/integracion"
  end

  test "production and disabled fixture cannot be enabled by catalog rows or flags", %{conn: conn} do
    user = user_fixture()
    conn = log_in_user(conn, user)

    Repo.insert!(%Catalog.Game{
      slug: "ejemplo-staging",
      title: "Forged fixture",
      category: "Pruebas",
      integration: "finite-fixture-v1",
      competition_enabled: true,
      practice_enabled: true
    })

    for environment <- [:production, :dev] do
      Application.put_env(:juegamuchachon, :environment, environment)
      body = get(conn, "/") |> html_response(200)
      refute body =~ ~s(action="/juegos/ejemplo-staging/)

      for mode <- ~w(competicion practica),
          do: assert(post(conn, "/juegos/ejemplo-staging/#{mode}").status == 403)

      for path <- ["/salas", "/practica/integracion", "/practica/integracion/worker.js"],
          do: assert(get(conn, path).status == 404)
    end

    Application.put_env(:juegamuchachon, :environment, :test)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, false)
    refute get(conn, "/") |> html_response(200) =~ "Ejemplo de staging"
    assert post(conn, "/juegos/ejemplo-staging/practica").status == 403
  end

  test "mode changes close new launches while an existing participant can still find their room",
       %{conn: conn} do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(scope, room.id, %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id})

    settings = Repo.get!(Settings, 1)

    settings
    |> Ecto.Changeset.change(competition_enabled: false, practice_enabled: false)
    |> Repo.update!()

    conn = log_in_user(conn, user)
    before = counts()
    body = get(conn, "/") |> html_response(200)
    assert body =~ ~s(href="/salas/#{room.id}")
    assert body =~ "Volver a mi sala"

    for mode <- ~w(competicion practica),
        do: assert(post(conn, "/juegos/ejemplo-staging/#{mode}").status == 403)

    assert counts() == before
    assert get(conn, "/salas/#{room.id}").status == 200
    assert get(conn, "/practica/integracion").status == 404
  end

  test "room conditions explain the supported frozen quote before reserve despite later settings changes",
       %{conn: conn} do
    {:ok, _} =
      Rooms.configure_fixture(%{
        "entry_minor" => 1234,
        "fee_basis_points" => 725,
        "max_players" => 3,
        "rules_version" => "fixture-rules-short-v1"
      })

    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.configure_fixture(%{
        "entry_minor" => 5000,
        "fee_basis_points" => 0,
        "rules_version" => "fixture-rules-v1"
      })

    {:ok, view, _} = live(log_in_user(conn, user_fixture()), "/salas/#{room.id}")
    assert has_element?(view, "#room-conditions", "12,34 chapitas")
    assert has_element?(view, "#room-conditions", "7,25%")
    assert has_element?(view, "#room-conditions", "mayor puntuación")
    assert has_element?(view, "#room-conditions", "empate")
    assert has_element?(view, "#room-conditions", "10 segundos")
    assert has_element?(view, "#room-conditions", "180 segundos")
    assert has_element?(view, "#room-conditions", "todos están listos")
    refute has_element?(view, "#room-conditions", "50 chapitas")
    assert has_element?(view, "#room-join-form button:not([disabled])")
  end

  test "unsupported operator metadata cannot accept a new paid reservation", %{conn: conn} do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100", "operation_id" => Ecto.UUID.generate()})

    {:ok, _} = Rooms.configure_fixture(%{"rules_version" => "metadata-only-v1"})
    {:ok, room} = Rooms.open_fixture_room()
    conn = log_in_user(conn, user)
    before = Repo.get!(Wallet, user.id)

    post(conn, "/salas/#{room.id}/entrar", %{
      "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}
    })

    assert Repo.get!(Wallet, user.id) == before
    assert Repo.aggregate(Rooms.Participation, :count) == 0
    {:ok, view, _} = live(conn, "/salas/#{room.id}")
    assert has_element?(view, "#room-join-form button[disabled]")
    assert has_element?(view, "#room-conditions", "No se admiten nuevas entradas")
  end

  test "a previously held unsupported offer still permits replay and complete reservation release",
       %{conn: conn} do
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_fixture_room()
    conn = log_in_user(conn, user)
    attrs = %{"operation_id" => Ecto.UUID.generate(), "quote_id" => room.id}

    assert post(conn, "/salas/#{room.id}/entrar", %{"join" => attrs}) |> redirected_to() ==
             "/salas/#{room.id}"

    # Preserve a pre-upgrade metadata-only reservation without admitting a new one.
    room |> Ecto.Changeset.change(rules_version: "metadata-only-v1") |> Repo.update!()
    before = Repo.get!(Wallet, user.id)

    assert post(conn, "/salas/#{room.id}/entrar", %{"join" => attrs}) |> redirected_to() ==
             "/salas/#{room.id}"

    assert Repo.get!(Wallet, user.id) == before

    assert post(conn, "/salas/#{room.id}/salir", %{
             "leave" => %{"operation_id" => Ecto.UUID.generate()}
           })
           |> redirected_to() == "/salas"

    assert %{available_minor: 10000, reserved_minor: 0} = Repo.get!(Wallet, user.id)
  end

  defp counts do
    for schema <- [Wallet, Operation, Room, Settings], do: Repo.aggregate(schema, :count)
  end
end
