# Read-only, exact two-participant continuation. No application/runtime start.
import Ecto.Query
alias Juegamuchachon.{Repo, Rooms, Games, Wallets, Accounts, Settlements}
database = System.fetch_env!("PGDATABASE")
true = String.match?(database, ~r/^juegamuchachon_e2e_spec97_i98(_[a-z0-9]+)?$/)
{:ok, run} = Ecto.UUID.cast(System.fetch_env!("BENCHMARK_RUN_ID"))
path = "/tmp/jm-benchmark-#{run}.json"
%{type: :regular, mode: mode, size: size} = File.lstat!(path)
true = Bitwise.band(mode, 0o077) == 0 and size <= 65_536
m = path |> File.read!() |> Jason.decode!()
true = m["run_id"] == run and m["schema"] == "jm-benchmark-actors-v1"
true = Juegamuchachon.Benchmarks.Operator.valid_saved_profile?(m["profile"])
true = length(m["actors"]) == 12
[room_id] = m["rooms"]
for app <- [:ecto_sql, :postgrex], do: {:ok, _} = Application.ensure_all_started(app)
config = Application.fetch_env!(:juegamuchachon, Repo) |> Keyword.put(:log, false)
Application.put_env(:juegamuchachon, Repo, config)

{:ok, result, _} =
  Ecto.Migrator.with_repo(Repo, fn _ ->
    ids =
      for {a, i} <- Enum.with_index(m["actors"]) do
        user = Repo.get!(Accounts.User, a["id"])
        true = user.role == :player and user.email == "bench-#{run}-#{i}@example.test"
        user.id
      end

    [match] = Repo.all(from x in Rooms.Match, where: x.room_id == ^room_id)
    true = match.status == "settled"
    room = Repo.get!(Rooms.Room, room_id)
    true = Games.Contracts.valid?(match.contract, room)

    ps =
      Repo.all(from p in Rooms.Participation, where: p.match_id == ^match.id, order_by: p.user_id)

    true = Enum.map(ps, & &1.user_id) == Enum.take(ids, 2)
    :ok = Games.Contracts.validate_outcome(match.outcome, match.contract, Enum.take(ids, 2))
    receipt = match.financial_receipt

    true =
      {receipt["gross_minor"], receipt["fee_minor"], receipt["pool_minor"]} ==
        {20_000, 3000, 17_000}

    {:ok, {awards, _}} =
      Games.Contracts.distribution(match.contract, match.outcome, ps, 17_000, 3000, 10_000)

    rows =
      for {p, prize} <- awards do
        true = {p.status, p.prize_minor, p.net_minor} == {"finished", prize, prize - 10_000}
        ops = Repo.all(from o in Wallets.Operation, where: o.user_id == ^p.user_id)
        true = length(ops) == 4

        true =
          Enum.sort(Enum.map(ops, & &1.kind)) == [
            "match_settlement",
            "recharge",
            "room_commit",
            "room_reservation"
          ]

        true =
          Enum.all?(
            ops,
            &(&1.status == "completed" and &1.currency == "VES_TEST" and &1.amount_minor == 10_000)
          )

        op_ids = Enum.map(ops, & &1.id)
        entries = Repo.all(from e in Wallets.Entry, where: e.operation_id in ^op_ids)
        true = MapSet.new(Enum.map(entries, & &1.operation_id)) == MapSet.new(op_ids)

        for {_, legs} <- Enum.group_by(entries, & &1.operation_id),
            do: true = Enum.sum(Enum.map(legs, & &1.delta_minor)) == 0

        wallet = Repo.get!(Wallets.Wallet, p.user_id)

        true =
          {wallet.available_minor, wallet.reserved_minor, wallet.incoming_capacity_minor} ==
            {prize, 0, 0}

        own = Settlements.owner_receipt(match, p.user_id)

        true =
          {own["entry_minor"], own["prize_minor"], own["net_minor"]} ==
            {10_000, prize, prize - 10_000}

        %{
          user_id: p.user_id,
          prize_minor: prize,
          net_minor: prize - 10_000,
          available_minor: prize
        }
      end

    pot = "match:#{match.id}:pot"

    true =
      Repo.all(from e in Wallets.Entry, where: e.account == ^pot, select: e.delta_minor)
      |> Enum.sum()
      |> Kernel.==(0)

    %{
      ok: true,
      contract: match.contract,
      outcome: match.outcome,
      players: rows,
      gross_minor: 20_000,
      house_minor: 3000,
      pool_minor: 17_000,
      commits: 2,
      settlements: 2,
      pot_minor: 0,
      reserved_minor: 0,
      incoming_minor: 0
    }
  end)

IO.puts("BENCHMARK_JSON:" <> Jason.encode!(result))
