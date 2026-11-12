defmodule Juegamuchachon.RebuluBrowserHarness do
  def seed do
    true =
      System.fetch_env!("PGDATABASE") in [
        "juegamuchachon_e2e_spec117_i123",
        "juegamuchachon_e2e_spec117_i123rev",
        "juegamuchachon_e2e_spec117_i124",
        "juegamuchachon_e2e_spec148_t06"
      ]

    true = System.get_env("E2E_REBULU") == "1"
    false = Juegamuchachon.Games.InternalFixture.enabled?()
    false = Juegamuchachon.Games.SnakePreview.enabled?()
    Logger.configure(level: :warning)
    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 8)

    count =
      if System.fetch_env!("PGDATABASE") in [
           "juegamuchachon_e2e_spec117_i124",
           "juegamuchachon_e2e_spec148_t06"
         ], do: 2, else: 6

    users =
      for side <- 1..count do
        user =
          Juegamuchachon.AccountsFixtures.user_fixture(%{
            email: "rebulu-native-#{side}-#{suffix}@example.test",
            username:
              if(side == 1, do: "PlayerName_#{suffix}1", else: "rebulu_#{side}_#{suffix}"),
            password: "synthetic player password 2026"
          })

        {:ok, _} =
          Juegamuchachon.Wallets.recharge(Juegamuchachon.Accounts.Scope.for_user(user), %{
            "amount" => "300",
            "operation_id" => Ecto.UUID.generate()
          })

        user.username
      end

    import Ecto.Query
    alias Juegamuchachon.{Repo, Rooms.Room, Rooms.Participation}

    room =
      Repo.one!(
        from r in Room,
          as: :room,
          where:
            r.game_key == "rebulu" and r.status == "waiting" and
              not exists(from p in Participation, where: p.room_id == parent_as(:room).id),
          limit: 1
      )

    IO.puts("REBULU_NATIVE:" <> Jason.encode!(%{room: room.id, users: users}))
  end

  def recovery_proof(match_id, username) do
    true = System.fetch_env!("PGDATABASE") == "juegamuchachon_e2e_spec117_i124"
    true = System.get_env("E2E_REBULU_DOMAIN_CLOCK") == "1"
    import Ecto.Query
    alias Juegamuchachon.{Accounts, Rankings, Repo, Rooms, Wallets}
    user = Repo.get_by!(Accounts.User, username: username)
    match = Repo.get!(Rooms.Match, match_id)

    rows =
      Repo.all(from p in Rooms.Participation, where: p.match_id == ^match.id, order_by: p.user_id)

    true = length(rows) == 2 and Enum.any?(rows, &(&1.user_id == user.id))
    true = match.contract["game_key"] == "rebulu"

    frozen =
      Enum.map(rows, &Map.take(&1, [:id, :sequence, :user_id, :match_id, :commit_operation_id]))

    proof = %{
      frozen_sha256:
        :crypto.hash(:sha256, :erlang.term_to_binary(frozen)) |> Base.encode16(case: :lower),
      entries:
        Repo.aggregate(
          from(o in Wallets.Operation,
            where: o.kind == "room_commit" and o.user_id in ^Enum.map(rows, & &1.user_id)
          ),
          :count
        ),
      available_minor: Repo.get!(Wallets.Wallet, user.id).available_minor,
      status: match.status
    }

    proof =
      if match.status == "settled" do
        {:ok, ranking} = Rankings.read(:historical, Accounts.Scope.for_user(user), nil, "rebulu")

        true =
          DateTime.add(match.runtime_started_at, match.contract["duration_ms"], :millisecond) ==
            match.finished_at

        true = DateTime.compare(match.finished_at, match.outcome_saved_at) != :gt
        true = DateTime.compare(match.outcome_saved_at, match.settled_at) != :gt
        true = DateTime.compare(match.settled_at, ranking.cutoff) != :gt
        true = DateTime.compare(ranking.cutoff, ranking.read_at) != :gt
        true = ranking.own.net_minor == 2000

        Map.merge(proof, %{
          runtime_started_at: match.runtime_started_at,
          duration_ms: match.contract["duration_ms"],
          finished_at: match.finished_at,
          outcome_saved_at: match.outcome_saved_at,
          settled_at: match.settled_at,
          cutoff: ranking.cutoff,
          database_read_at: ranking.read_at,
          net_minor: ranking.own.net_minor,
          eligible_count: ranking.eligible_count,
          settlement_operations:
            Repo.aggregate(
              from(o in Wallets.Operation,
                where: o.kind == "match_settlement" and o.user_id == ^user.id
              ),
              :count
            )
        })
      else
        proof
      end

    IO.puts("REBULU_RECOVERY:" <> Jason.encode!(proof))
  end
end
