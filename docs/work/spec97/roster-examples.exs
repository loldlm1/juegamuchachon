alias Ecto.Adapters.SQL.Sandbox
alias Juegamuchachon.{Accounts, Repo, Rooms, Wallets}
alias Juegamuchachon.Accounts.Scope

true = Application.get_env(:juegamuchachon, :environment) == :test
true = Repo.config()[:database] == "juegamuchachon_testspec97_i99"
Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
Application.put_env(:juegamuchachon, :rooms_runtime_enabled, false)
Application.put_env(:juegamuchachon, :game_runtime_enabled, false)
:ok = Sandbox.checkout(Repo)

try do
  actors =
    for name <- ["Arepita", "Guayoyo"] do
      user = Juegamuchachon.AccountsFixtures.user_fixture(%{username: name})
      scope = Scope.for_user(user)

      {:ok, _} =
        Wallets.recharge(scope, %{"amount" => "100", "operation_id" => Ecto.UUID.generate()})

      %{user: user, scope: scope, token: Accounts.generate_user_session_token(user)}
    end

  [a, b] = actors
  {:ok, _} = Rooms.configure_fixture(%{"max_players" => 4, "entry_minor" => 1000})
  {:ok, room} = Rooms.open_fixture_room()

  for actor <- actors do
    {:ok, _} =
      Rooms.join(actor.scope, room.id, %{
        "operation_id" => Ecto.UUID.generate(),
        "quote_id" => room.id
      })
  end

  {:ok, %{roster: pending}} = Rooms.snapshot(a.token, room.id)
  {:ok, %{connection: ca}} = Rooms.connect(a.token, room.id)
  {:ok, _} = Rooms.ready(a.token, ca.id, %{"ready" => "true"})
  {:ok, %{roster: waiting}} = Rooms.snapshot(a.token, room.id)
  {:ok, %{connection: cb}} = Rooms.connect(b.token, room.id)
  {:ok, _} = Rooms.ready(b.token, cb.id, %{"ready" => "true"})
  {:ok, %{roster: started}} = Rooms.snapshot(a.token, room.id)

  output = %{
    provenance:
      "Actual isolated PostgreSQL sandbox; synthetic verified accounts; saved internal-integration conditions, not a ranking/game-performance fixture.",
    pending_first_connection: pending,
    waiting_own_ready: waiting,
    frozen_started: started
  }

  destination = "docs/work/spec97/evidence/99/roster-examples.json"
  File.mkdir_p!(Path.dirname(destination))
  File.write!(destination, Jason.encode!(output, pretty: true) <> "\n")

  IO.puts(
    "Exported three allowlisted persisted roster examples; sandbox rolls back all fixtures."
  )
after
  Sandbox.checkin(Repo)
end
