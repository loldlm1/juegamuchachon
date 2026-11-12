defmodule Juegamuchachon.BolasBrowserFixture do
  def seed do
    true =
      System.fetch_env!("PGDATABASE") in [
        "juegamuchachon_e2e_spec117_i127",
        "juegamuchachon_e2e_spec117_i128",
        "juegamuchachon_e2e_spec148_t08"
      ]

    true = System.get_env("E2E_BOLAS") == "1"
    false = Juegamuchachon.Games.InternalFixture.enabled?()

    true =
      Juegamuchachon.Games.Rebulu.enabled?() == (System.get_env("E2E_BOLAS_DOMAIN_CLOCK") == "1")

    false = Juegamuchachon.Games.SnakePreview.enabled?()
    Logger.configure(level: :warning)
    suffix = Ecto.UUID.generate() |> String.replace("-", "") |> binary_part(0, 8)

    users =
      for side <- 1..2 do
        user =
          Juegamuchachon.AccountsFixtures.user_fixture(%{
            email: "bolas-native-#{side}-#{suffix}@example.test",
            username: "bolas_#{side}_#{suffix}",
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
            r.game_key == "que-bolas" and r.status == "waiting" and
              not exists(from p in Participation, where: p.room_id == parent_as(:room).id),
          limit: 1
      )

    receipt = %{room: room.id, users: users}

    receipt =
      if System.fetch_env!("PGDATABASE") in [
           "juegamuchachon_e2e_spec117_i128",
           "juegamuchachon_e2e_spec148_t08"
         ] and
           System.get_env("E2E_BOLAS_DOMAIN_CLOCK") == "1" do
        Map.put(receipt, :financial_baseline, account_proof(hd(users)))
      else
        receipt
      end

    IO.puts("BOLAS_NATIVE:" <> Jason.encode!(receipt))
  end

  def account_proof(username) do
    owned!()
    alias Juegamuchachon.{Accounts, Repo, Wallets}
    user = Repo.get_by!(Accounts.User, username: username)
    wallet = Repo.get!(Wallets.Wallet, user.id)
    import Ecto.Query

    %{
      available_minor: wallet.available_minor,
      reserved_minor: wallet.reserved_minor,
      operations:
        Repo.aggregate(from(o in Wallets.Operation, where: o.user_id == ^user.id), :count)
    }
  end

  def recovery_proof(match_id, username) do
    owned!()
    import Ecto.Query
    alias Juegamuchachon.{Accounts, Rankings, Repo, Rooms, Wallets}
    user = Repo.get_by!(Accounts.User, username: username)
    match = Repo.get!(Rooms.Match, match_id)

    rows =
      Repo.all(from p in Rooms.Participation, where: p.match_id == ^match.id, order_by: p.user_id)

    true = length(rows) == 2 and Enum.any?(rows, &(&1.user_id == user.id))
    true = match.contract["game_key"] == "que-bolas"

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
      runtime_started_at: match.runtime_started_at,
      status: match.status
    }

    proof =
      if match.status == "settled" do
        {:ok, ranking} =
          Rankings.read(:historical, Accounts.Scope.for_user(user), nil, "que-bolas")

        true =
          DateTime.add(match.runtime_started_at, match.contract["duration_ms"], :millisecond) ==
            match.finished_at

        true = DateTime.compare(match.finished_at, match.outcome_saved_at) != :gt
        true = DateTime.compare(match.outcome_saved_at, match.settled_at) != :gt
        true = DateTime.compare(match.settled_at, ranking.cutoff) != :gt
        true = DateTime.compare(ranking.cutoff, ranking.read_at) != :gt
        own = Repo.get_by!(Rooms.Participation, match_id: match.id, user_id: user.id)

        Map.merge(proof, %{
          runtime_started_at: match.runtime_started_at,
          duration_ms: match.contract["duration_ms"],
          finished_at: match.finished_at,
          outcome_saved_at: match.outcome_saved_at,
          settled_at: match.settled_at,
          cutoff: ranking.cutoff,
          database_read_at: ranking.read_at,
          net_minor: ranking.own.net_minor,
          prize_minor: own.prize_minor,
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

    IO.puts("BOLAS_RECOVERY:" <> Jason.encode!(proof))
  end

  defp owned! do
    true =
      System.fetch_env!("PGDATABASE") in [
        "juegamuchachon_e2e_spec117_i128",
        "juegamuchachon_e2e_spec148_t08"
      ]

    true = System.get_env("E2E_BOLAS_DOMAIN_CLOCK") == "1"
  end
end
