# Owned local persisted reader fixture. Uses existing admission, save and settlement
# services; it is not a browser game-authority or score-simulation qualification.
defmodule Juegamuchachon.UtilitiesAdoptionBrowserFixture do
  alias Juegamuchachon.{Accounts, Games, Repo, Rooms, Settlements, Wallets}
  alias Juegamuchachon.Accounts.Scope

  defmodule Clock do
    def utc_now, do: Agent.get(__MODULE__, & &1)
    def monotonic_ms, do: 0
    def set(time), do: Agent.update(__MODULE__, fn _ -> time end)
  end

  def seed do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec148_t11"
    true = System.fetch_env!("PORT") == "4044"
    true = System.get_env("E2E_REBULU") == "1"
    true = System.get_env("E2E_RECOVERY") == "0"
    Logger.configure(level: :warning)
    now = DateTime.utc_now(:second)
    {:ok, _} = Agent.start_link(fn -> now end, name: Clock)
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :game_clock, Clock)
    Application.put_env(:juegamuchachon, :game_runtime_enabled, true)
    Application.put_env(:juegamuchachon, :game_runtime_auto_tick, false)

    :ok =
      Supervisor.terminate_child(Juegamuchachon.Supervisor, Juegamuchachon.GameRuntime.Supervisor)

    {:ok, _} =
      Supervisor.restart_child(Juegamuchachon.Supervisor, Juegamuchachon.GameRuntime.Supervisor)

    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 6)

    users =
      for index <- 0..3 do
        user =
          Juegamuchachon.AccountsFixtures.user_fixture(%{
            email: "utility-adoption-#{index}-#{suffix}@example.test",
            username: "CachapaQueso#{index}_#{suffix}",
            password: "synthetic player password 2026"
          })

        {:ok, _} =
          Wallets.recharge(Scope.for_user(user), %{
            "amount" => "1000",
            "operation_id" => Ecto.UUID.generate()
          })

        user
      end

    import Ecto.Query

    room =
      Repo.one!(
        from r in Rooms.Room,
          as: :room,
          where:
            r.game_key == "rebulu" and r.status == "waiting" and
              not exists(
                from p in Rooms.Participation,
                  where: p.room_id == parent_as(:room).id and p.status in ["waiting", "running"]
              ),
          order_by: r.id,
          limit: 1
      )

    connections =
      for user <- users do
        {:ok, _} =
          Rooms.join(Scope.for_user(user), room.id, %{
            "operation_id" => Ecto.UUID.generate(),
            "quote_id" => room.id
          })

        # Historical fixture credentials must precede the controlled start;
        # the existing token reader correctly rejects credentials from its future.
        Clock.set(DateTime.add(now, -181, :second))
        token = Accounts.generate_user_session_token(user)
        Clock.set(now)
        {:ok, %{connection: connection}} = Rooms.connect(token, room.id)
        {token, connection.id}
      end

    Clock.set(DateTime.add(now, -181, :second))
    for {token, id} <- connections, do: {:ok, _} = Rooms.ready(token, id, %{"ready" => "true"})
    match = Repo.get_by!(Rooms.Match, room_id: room.id)

    outcome = %{
      "version" => 1,
      "rules_version" => match.contract["rules_version"],
      "payout_version" => match.contract["payout_version"],
      "elapsed_ms" => 180_000,
      "players" => Games.RebuluProfile.ranked(Enum.zip_with(users, [2, 1, 1, 0], &{&1.id, &2}))
    }

    Clock.set(now)
    {:ok, _} = Games.save_outcome(match.id, match.runtime_instance_id, outcome)
    {:ok, _} = Settlements.settle(match.id)
    {:ok, _} = Settlements.settle(match.id)
    own = Enum.at(users, 1)

    for _ <- 1..28,
        do:
          Wallets.recharge(Scope.for_user(own), %{
            "amount" => "1",
            "operation_id" => Ecto.UUID.generate()
          })

    IO.puts(
      "UTILITY_ADOPTION:" <>
        Jason.encode!(%{match: match.id, own: own.username, winner: hd(users).username})
    )
  end

  def cleanup(match_id) do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec148_t11"
    true = System.fetch_env!("PORT") == "4044"
    import Ecto.Query
    match = Repo.get!(Rooms.Match, match_id)

    users =
      Repo.all(
        from p in Rooms.Participation,
          join: u in Accounts.User,
          on: u.id == p.user_id,
          where: p.match_id == ^match.id,
          select: u
      )

    true =
      length(users) == 4 and Enum.all?(users, &String.starts_with?(&1.email, "utility-adoption-"))

    ids = Enum.map(users, & &1.id)

    {:ok, :cleaned} =
      Repo.transact(fn ->
        Rooms.lock_gate!()
        Repo.delete_all(from r in Rooms.Room, where: r.id == ^match.room_id)
        Repo.delete_all(from o in Wallets.Operation, where: o.user_id in ^ids)
        Repo.delete_all(from w in Wallets.Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
        {:ok, :cleaned}
      end)
  end
end
