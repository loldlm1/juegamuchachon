defmodule JuegamuchachonWeb.AdminRoomSettingsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Ecto.Query
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Admin, Catalog, Clock, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.{Scope, UserToken}
  alias Juegamuchachon.Admin.Credential
  alias Juegamuchachon.Rooms.Room
  alias Juegamuchachon.Wallets.Wallet

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def advance(seconds), do: Agent.update(__MODULE__, &DateTime.add(&1, seconds, :second))
  end

  @path "/admin/salas/configuracion"
  setup %{conn: conn} do
    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> DateTime.utc_now(:second) end, [name: TestClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, TestClock)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)

    on_exit(fn ->
      for key <- [:clock, :rooms_fixture_enabled, :rooms_runtime_enabled, :rooms_capacity_limit],
          do: Application.delete_env(:juegamuchachon, key)

      Application.put_env(:juegamuchachon, :environment, :test)
    end)

    {:ok, _} =
      Rooms.configure_fixture(%{
        "max_players" => 2,
        "entry_minor" => 1000,
        "fee_basis_points" => 1500,
        "fee_version" => "fixture-fee-v1",
        "rules_version" => "fixture-rules-v1"
      })

    unique = System.unique_integer([:positive])
    {:ok, conn: %{conn | remote_ip: {198, 18, rem(div(unique, 250), 250), rem(unique, 250)}}}
  end

  test "Juegos navigation groups exact future-offer controls and understandable supported rules",
       %{
         conn: conn
       } do
    {owner, _user, _codes} = owner(conn)
    response = get(owner, @path)
    body = html_response(response, 200)
    document = LazyHTML.from_document(body)
    assert document |> LazyHTML.query("h1") |> LazyHTML.text() == "Juegos"

    assert document
           |> LazyHTML.query("nav[aria-label='Administración'] a[aria-current='page']")
           |> LazyHTML.text() == "Juegos"

    assert document
           |> LazyHTML.query("#capacity-settings #room-count")
           |> LazyHTML.attribute("max") == ["4"]

    assert document
           |> LazyHTML.query("#amount-settings #future-entry")
           |> LazyHTML.attribute("value") == ["10,00"]

    assert document |> LazyHTML.query("#rules-settings #future-rules option") |> LazyHTML.text() =~
             "Partida breve · 10 segundos"

    assert body =~ "Comisión provisional de prueba"
    assert body =~ "Guardar para nuevas ofertas"
    assert body =~ "fixture-rules-v1"
    assert body =~ "Entrada fija en chapitas de prueba"
    assert body =~ ~s(value="10,00")
    assert get_resp_header(response, "cache-control") == ["private, no-store"]
    assert get(owner, "/admin") |> html_response(200) =~ @path
  end

  test "Juegos reports actual catalog availability independently of enabled admission switches",
       %{conn: conn} do
    {owner, _user, _codes} = owner(conn)
    Catalog.seed_defaults!()
    previous = Application.get_env(:juegamuchachon, :game_runtime_enabled, false)
    on_exit(fn -> Application.put_env(:juegamuchachon, :game_runtime_enabled, previous) end)
    Application.put_env(:juegamuchachon, :game_runtime_enabled, true)

    document = get(owner, @path) |> html_response(200) |> LazyHTML.from_document()
    example = document |> LazyHTML.query("#admin-game-ejemplo-staging") |> LazyHTML.text()
    assert example =~ "Ejemplo de staging"
    assert example =~ "Competición disponible"
    assert example =~ "Práctica disponible"

    assert document |> LazyHTML.query("#admin-game-personalizado") |> LazyHTML.text() =~
             "No disponible"

    Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
    document = get(owner, @path) |> html_response(200) |> LazyHTML.from_document()
    example = document |> LazyHTML.query("#admin-game-ejemplo-staging") |> LazyHTML.text()
    assert example =~ "Competición no disponible"
    assert example =~ "Práctica disponible"

    assert document |> LazyHTML.query("#competition-enabled") |> LazyHTML.attribute("checked") ==
             [""]

    assert post(owner, "/admin/salas/disponibilidad", %{
             "modes" => %{"competition_enabled" => "true", "practice_enabled" => "false"}
           })
           |> redirected_to() == @path

    document = get(owner, @path) |> html_response(200) |> LazyHTML.from_document()

    assert document |> LazyHTML.query("#admin-game-ejemplo-staging") |> LazyHTML.text() =~
             "Práctica no disponible"

    assert document |> LazyHTML.query("#admin-game-personalizado") |> LazyHTML.text() =~
             "No disponible"
  end

  test "anonymous ordinary and not-yet-MFA logins cannot read or write", %{conn: conn} do
    before = settings()
    assert get(conn, @path) |> redirected_to() == "/users/log-in"
    assert save(conn, valid()) |> redirected_to() == "/users/log-in"
    player = log_in_user(conn, user_fixture())
    assert get(player, @path).status == 403
    assert save(player, valid()).status == 403
    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    unverified = log_in_user(conn, user)
    assert get(unverified, @path) |> redirected_to() == "/admin/mfa/enroll"
    assert save(unverified, valid()) |> redirected_to() == "/admin/mfa/enroll"
    assert settings() == before
  end

  test "entry fee and supported rules change only the next offer and preserve accepted waiting terms",
       %{conn: conn} do
    {owner, _user, _codes} = owner(conn)
    {player, scope} = funded_player(conn)
    {:ok, _} = Rooms.configure_fixture(%{"entry_minor" => 1034})
    {:ok, first} = Rooms.open_fixture_room()

    assert post(player, "/salas/#{first.id}/entrar", %{
             "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => first.id}
           })
           |> redirected_to() == "/salas/#{first.id}"

    wallet = Repo.get!(Wallet, scope.user.id)
    assert save(owner, valid()) |> redirected_to() == @path

    assert %{
             entry_minor: 2500,
             fee_basis_points: 2000,
             max_players: 4,
             rules_version: "fixture-rules-short-v1"
           } = settings()

    assert Repo.get!(Room, first.id) == first
    assert Repo.get!(Wallet, scope.user.id) == wallet
    old = get(player, "/salas/#{first.id}") |> html_response(200)
    assert old =~ "10,34 chapitas"
    assert old =~ "15,00%"
    assert old =~ "Duración: 90 segundos"
    assert old =~ "mayor puntuación"
    {:ok, second} = Rooms.open_fixture_room()

    assert {second.entry_minor, second.fee_basis_points, second.max_players, second.rules_version} ==
             {2500, 2000, 4, "fixture-rules-short-v1"}

    new = get(player, "/salas/#{second.id}") |> html_response(200)
    assert new =~ "25 chapitas"
    assert new =~ "20,00%"
    assert new =~ "Duración: 10 segundos"
    assert new =~ "mayor puntuación"
  end

  test "a started match survives lower capacity while the excess waiting offer is cancelled", %{
    conn: conn
  } do
    {owner, _user, _codes} = owner(conn)
    {first_player, first_scope} = funded_player(conn)
    {second_player, second_scope} = funded_player(conn)
    {:ok, started} = Rooms.open_fixture_room()

    for {player, _scope} <- [{first_player, first_scope}, {second_player, second_scope}] do
      assert post(player, "/salas/#{started.id}/entrar", %{
               "join" => %{"operation_id" => Ecto.UUID.generate(), "quote_id" => started.id}
             })
             |> redirected_to() == "/salas/#{started.id}"
    end

    assert {:ok, _, _} = live(first_player, "/salas/#{started.id}")
    assert {:ok, _, _} = live(second_player, "/salas/#{started.id}")
    started = Repo.get!(Room, started.id)
    assert started.status == "running"
    {:ok, waiting} = Rooms.open_fixture_room()

    before_wallets =
      for scope <- [first_scope, second_scope], do: Repo.get!(Wallet, scope.user.id)

    assert save(owner, %{valid() | "max_active_rooms" => "1"}) |> redirected_to() == @path
    assert settings().max_active_rooms == 1
    assert Repo.get!(Room, started.id) == started
    assert Repo.get!(Room, waiting.id).status == "cancelled"
    assert Repo.get!(Room, waiting.id).entry_minor == waiting.entry_minor

    assert for(scope <- [first_scope, second_scope], do: Repo.get!(Wallet, scope.user.id)) ==
             before_wallets

    assert {:error, :room_capacity} = Rooms.open_fixture_room()
  end

  test "invalid overload exact amounts rule versions and forged economic controls never change settings",
       %{conn: conn} do
    {owner, _user, _codes} = owner(conn)
    before = settings()

    edits = [
      {"max_active_rooms", "5"},
      {"max_active_rooms", "0"},
      {"min_players", "3"},
      {"max_players", "1"},
      {"max_players", "13"},
      {"entry_amount", "0"},
      {"entry_amount", "25,50"},
      {"entry_amount", "0.01"},
      {"entry_amount", "1,001"},
      {"entry_amount", "1e2"},
      {"entry_amount", "90000000000,00"},
      {"entry_amount", ["1,00"]},
      {"fee_percent", "-1"},
      {"fee_percent", "100,01"},
      {"fee_percent", "15,001"},
      {"rules_version", "unimplemented-v1"},
      {"fee_version", "unimplemented-v1"},
      {"payout_version", "winner-takes-all"},
      {"winner", "self"},
      {"publish", "true"},
      {"game_key", "personalizado"},
      {"practice_enabled", "false"}
    ]

    for {key, value} <- edits do
      response = save(owner, Map.put(valid(), key, value))
      assert response.status == 422
      assert settings() == before
    end

    for params <- [
          %{"settings" => []},
          %{"settings" => "bad"},
          %{},
          %{"settings" => valid(), "user_id" => "1"}
        ] do
      assert post(owner, @path, params).status == 422
      assert settings() == before
    end

    assert post(owner, "/admin/juegos/personalizado/publicar", %{"publish" => "true"}).status ==
             404
  end

  test "the exact technical fee endpoints and fixed two-player minimum are accepted", %{
    conn: conn
  } do
    {owner, _user, _codes} = owner(conn)

    for {value, expected} <- [{"0,00", 0}, {"100,00", 10_000}, {"15,25", 1525}] do
      assert save(owner, %{valid() | "fee_percent" => value, "max_players" => "2"})
             |> redirected_to() == @path

      assert settings().fee_basis_points == expected
      assert settings().min_players == 2
    end
  end

  test "a separately authorized operator budget permits future offers above the initial two", %{
    conn: conn
  } do
    {owner, _user, _codes} = owner(conn)
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 3)
    {:ok, _} = Rooms.configure_fixture(%{"max_active_rooms" => 3})
    assert save(owner, %{valid() | "max_active_rooms" => "3"}) |> redirected_to() == @path
    assert get(owner, @path) |> html_response(200) =~ "autorizado: 3 salas"

    for _ <- 1..3 do
      assert {:ok, %{entry_minor: 2500, fee_basis_points: 2000}} = Rooms.open_fixture_room()
    end

    assert {:error, :room_capacity} = Rooms.open_fixture_room()
    assert save(owner, %{valid() | "max_active_rooms" => "4"}).status == 422
    assert settings().max_active_rooms == 3
  end

  test "oversized writes are bounded and owner attempt limits survive a client IP change", %{
    conn: conn
  } do
    {owner, _user, _codes} = owner(conn)
    before = settings()
    oversized = save(owner, Map.put(valid(), "entry_amount", String.duplicate("1", 3000)))
    assert html_response(oversized, 422) == "Solicitud inválida."
    assert get_resp_header(oversized, "cache-control") == ["private, no-store"]
    assert settings() == before

    for _ <- 1..29, do: assert(save(owner, valid()) |> redirected_to() == @path)
    before = settings()
    limited = save(%{owner | remote_ip: {198, 19, 1, 1}}, valid())
    assert html_response(limited, 429) == "Demasiados intentos. Intenta más tarde."
    assert get_resp_header(limited, "retry-after") == ["60"]
    assert settings() == before
  end

  test "revoked role stale proof and expired MFA block an old rendered form", %{conn: conn} do
    {owner, user, _codes} = owner(conn)
    assert get(owner, @path).status == 200
    before = settings()
    Repo.update_all(from(u in Accounts.User, where: u.id == ^user.id), set: [role: :player])
    assert save(owner, valid()).status == 403
    Repo.update_all(from(u in Accounts.User, where: u.id == ^user.id), set: [role: :admin])
    Repo.update_all(from(c in Credential, where: c.user_id == ^user.id), inc: [version: 1])
    assert save(owner, valid()) |> redirected_to() == "/admin/mfa/challenge"
    credential = Repo.get_by!(Credential, user_id: user.id)

    Repo.update_all(from(t in UserToken, where: t.id == ^id(owner)),
      set: [mfa_version: credential.version]
    )

    TestClock.advance(14 * 86_400 + 1)

    Repo.update_all(from(t in UserToken, where: t.id == ^id(owner)),
      set: [authenticated_at: Clock.utc_now(), inserted_at: Clock.utc_now()]
    )

    assert save(owner, valid()) |> redirected_to() == "/admin/mfa/challenge"
    assert settings() == before
  end

  test "revoked expired and recovery-required sessions cannot write future offers", %{conn: conn} do
    {owner, user, codes} = owner(conn)
    before = settings()
    recovered = post(owner, "/admin/mfa/recovery", %{"recovery" => %{"code" => hd(codes)}})
    assert redirected_to(recovered) == "/admin/mfa/enroll"
    assert save(recycle(recovered), valid()) |> redirected_to() == "/admin/mfa/enroll"
    assert save(owner, valid()) |> redirected_to() == "/users/log-in"
    fresh = log_in_user(conn, user)
    assert save(fresh, valid()) |> redirected_to() == "/admin/mfa/recovery"
    Accounts.delete_user_session_token(get_session(fresh, :user_token))
    assert save(fresh, valid()) |> redirected_to() == "/users/log-in"
    expired = log_in_user(conn, user)
    token = get_session(expired, :user_token)

    Repo.update_all(from(t in UserToken, where: t.token == ^token),
      set: [inserted_at: DateTime.add(Clock.utc_now(), -15 * 86_400, :second)]
    )

    assert save(expired, valid()) |> redirected_to() == "/users/log-in"
    assert settings() == before
  end

  test "generic owner settings do not publish the missing game or expose fixtures in production",
       %{conn: conn} do
    {owner, user, _codes} = owner(conn)
    # Persisted SMTP provenance is simulated only in this production-mode test.
    Repo.update!(Ecto.Changeset.change(user, email_verification_source: "smtp"))
    Application.put_env(:juegamuchachon, :environment, :production)
    assert save(owner, valid()) |> redirected_to() == @path
    document = get(owner, @path) |> html_response(200) |> LazyHTML.from_document()
    assert document |> LazyHTML.query("#admin-game-ejemplo-staging") |> Enum.count() == 0
    assert {:error, :fixture_disabled} = Rooms.open_fixture_room()
    assert {:error, :fixture_disabled} = Rooms.configure_fixture(%{"max_players" => 2})

    for game <- Catalog.list_public_games() do
      refute Catalog.available?(game, :competition)

      if Catalog.rebulu?(game) or Catalog.que_bolas?(game),
        do: assert(Catalog.available?(game, :practice)),
        else: refute(Catalog.available?(game, :practice))
    end
  end

  defp valid,
    do: %{
      "max_active_rooms" => "2",
      "min_players" => "2",
      "max_players" => "4",
      "entry_amount" => "25",
      "fee_percent" => "20,00",
      "fee_version" => "fixture-fee-v1",
      "rules_version" => "fixture-rules-short-v1"
    }

  defp settings, do: Juegamuchachon.Rooms.GameSettings.get("internal-integration")
  defp save(conn, values), do: post(conn, @path, %{"settings" => values})
  defp id(conn), do: Admin.session_id(get_session(conn, :user_token))

  defp owner(conn) do
    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    conn = log_in_user(conn, user)
    prepared = post(conn, "/admin/mfa/start") |> private_html()
    matches = Regex.run(~r/id="mfa-setup-key"[^>]*>([^<]+)</, prepared)
    assert match?([_, _], matches)
    [_, encoded] = matches
    secret = Base.decode32!(String.trim(encoded), padding: false)

    response =
      post(conn, "/admin/mfa/enroll", %{
        "mfa" => %{"code" => NimbleTOTP.verification_code(secret, time: Clock.utc_now())}
      })

    codes =
      Regex.scan(~r/<li>([A-Z2-7]{26})<\/li>/, private_html(response), capture: :all_but_first)
      |> List.flatten()

    {init_test_session(recycle(response), get_session(response)), user, codes}
  end

  defp private_html(conn) do
    assert conn.status == 200
    assert get_resp_header(conn, "content-type") == ["text/html; charset=utf-8"]
    conn.resp_body
  end

  defp funded_player(conn) do
    user = user_fixture()

    {:ok, _} =
      Wallets.recharge(Scope.for_user(user), %{
        "amount" => "100,00",
        "operation_id" => Ecto.UUID.generate()
      })

    {log_in_user(conn, user), Scope.for_user(user)}
  end
end
