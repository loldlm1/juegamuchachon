defmodule Juegamuchachon.Benchmarks.SnakeCohort do
  @moduledoc "Private fixed twelve-player real Snake readback; no runtime, winner, clock or owner controls."
  import Ecto.Query

  alias Juegamuchachon.{
    Accounts,
    Benchmarks,
    Games.Contracts,
    Payments,
    Repo,
    Rooms,
    Settlements,
    Wallets
  }

  alias Rooms.{Match, Participation, Room}
  @schedule [13000, 12400, 11900, 11100, 10300, 9500, 8800, 7500, 6300, 5000, 3700, 2500]

  # Deliberately fixed independently audited default-N12 schedule. This reader
  # cannot silently qualify another price, rule, duration or participant count.
  def prizes(scores) do
    true = length(scores) == 12 and length(Enum.uniq_by(scores, & &1["user_id"])) == 12
    true = Enum.all?(scores, &(is_integer(&1["score"]) and &1["score"] >= 0))

    scores
    |> Enum.sort_by(&{-&1["score"], &1["user_id"]})
    |> Enum.chunk_by(& &1["score"])
    |> Enum.map_reduce(0, fn group, offset ->
      total = Enum.sum(Enum.slice(@schedule, offset, length(group)))

      awards =
        group
        |> Enum.sort_by(& &1["user_id"])
        |> Enum.with_index(fn row, i ->
          {row["user_id"],
           div(total, length(group)) + if(i < rem(total, length(group)), do: 1, else: 0)}
        end)

      {awards, offset + length(group)}
    end)
    |> elem(0)
    |> List.flatten()
    |> Map.new()
  end

  def verify(m), do: verify(m, :original)
  def verify_candidate(m), do: verify(m, :feedback)
  def verify_camera(m), do: verify(m, :camera)
  def verify_display(m), do: verify(m, :display)

  def verify_growth_candidate(m), do: verify_growth(m, :feedback)
  def verify_growth_camera(m), do: verify_growth(m, :camera)
  def verify_growth_display(m), do: verify_growth(m, :display)

  defp verify_growth(m, selection) do
    :ok = guard()

    true =
      m["profile"]["name"] ==
        Map.fetch!(
          %{feedback: "snake12-feedback", camera: "snake12-camera", display: "snake12-display"},
          selection
        )

    ids = owned_ids!(m)
    active = Enum.take(ids, 2)
    [room_id] = m["rooms"]
    [match] = Repo.all(from row in Match, where: row.room_id == ^room_id)
    true = match.status == "settled"
    room = Repo.get!(Room, room_id)
    c = match.contract
    true = Contracts.valid?(c, room)

    true =
      {c["game_release"], c["rules_version"], c["adapter"], c["duration_ms"], c["entry_minor"],
       c["fee_basis_points"], c["boost_quantum_ms"], c["movement_version"]} ==
        {Map.fetch!(%{feedback: "0.5.0", camera: "0.5.1", display: "0.5.2"}, selection),
         "snake-configured-feedback-rules-v1", "snake-configured-feedback-v1", 300_000, 10_000,
         1500, 500, "coil-radius-v1"}

    :ok = Contracts.validate_outcome(match.outcome, c, active)
    scores = Enum.sort_by(match.outcome["players"], &{-&1["score"], &1["user_id"]})
    [first, second] = scores
    amounts = if first["score"] == second["score"], do: [8500, 8500], else: [12_000, 5000]
    awards = Map.new(Enum.zip(scores, amounts), fn {row, amount} -> {row["user_id"], amount} end)
    ps = Repo.all(from row in Participation, where: row.user_id in ^ids, order_by: row.user_id)
    true = Enum.map(ps, & &1.user_id) == Enum.sort(active)
    true = Enum.all?(ps, &(&1.match_id == match.id and &1.room_id == room_id))
    operations = Repo.all(from row in Wallets.Operation, where: row.user_id in ^ids)
    true = length(operations) == 18
    op_ids = Enum.map(operations, & &1.id)
    entries = Repo.all(from row in Wallets.Entry, where: row.operation_id in ^op_ids)
    true = MapSet.new(Enum.map(entries, & &1.operation_id)) == MapSet.new(op_ids)

    true =
      Enum.all?(
        operations,
        &(&1.status == "completed" and &1.currency == "VES_TEST" and &1.amount_minor == 10_000)
      )

    for id <- ids do
      actor = Enum.find(m["actors"], &(&1["id"] == id))
      owned = Enum.filter(operations, &(&1.user_id == id))
      funding = {actor["funding_operation_id"], "recharge", nil}

      funding_legs =
        {actor["funding_operation_id"],
         [{"user:#{id}:available", 10_000}, {"system:test_issuance", -10_000}]}

      p = Enum.find(ps, &(&1.user_id == id))

      {expected_ops, expected_legs, available} =
        if p do
          prize = Map.fetch!(awards, id)
          true = {p.status, p.prize_minor, p.net_minor} == {"finished", prize, prize - 10_000}
          receipt = Settlements.owner_receipt(match, id)

          true =
            {receipt["entry_minor"], receipt["prize_minor"], receipt["net_minor"]} ==
              {10_000, prize, prize - 10_000}

          {[
             funding,
             {p.join_operation_id, "room_reservation", nil},
             {p.commit_operation_id, "room_commit", nil},
             {p.settlement_operation_id, "match_settlement", p.commit_operation_id}
           ],
           [
             funding_legs,
             {p.join_operation_id,
              [{"user:#{id}:available", -10_000}, {"user:#{id}:reserved", 10_000}]},
             {p.commit_operation_id,
              [{"user:#{id}:reserved", -10_000}, {"match:#{match.id}:pot", 10_000}]},
             {p.settlement_operation_id,
              [
                {"match:#{match.id}:pot", -(prize + 1500)},
                {"user:#{id}:available", prize},
                {"system:test_house_fee", 1500}
              ]}
           ], prize}
        else
          {[funding], [funding_legs], 10_000}
        end

      true =
        Enum.sort(Enum.map(owned, &{&1.id, &1.kind, &1.parent_id})) == Enum.sort(expected_ops)

      for {operation, expected} <- expected_legs do
        legs =
          for row <- entries, row.operation_id == operation, do: {row.account, row.delta_minor}

        true = Enum.sort(legs) == Enum.sort(expected)
        true = Enum.sum(Enum.map(legs, &elem(&1, 1))) == 0
      end

      wallet = Repo.get!(Wallets.Wallet, id)

      true =
        {wallet.available_minor, wallet.reserved_minor, wallet.incoming_capacity_minor} ==
          {available, 0, 0}
    end

    true =
      {match.financial_receipt["gross_minor"], match.financial_receipt["fee_minor"],
       match.financial_receipt["pool_minor"]} == {20_000, 3000, 17_000}

    true =
      Enum.sum(for row <- entries, row.account == "match:#{match.id}:pot", do: row.delta_minor) ==
        0

    true =
      Enum.sum(for row <- entries, row.account == "system:test_house_fee", do: row.delta_minor) ==
        3000

    true = Enum.sum(Map.values(awards)) + 3000 == 20_000

    players =
      for p <- ps do
        %{
          user_id: p.user_id,
          prize_minor: p.prize_minor,
          net_minor: p.net_minor,
          available_minor: p.prize_minor,
          join_operation_id: p.join_operation_id,
          commit_operation_id: p.commit_operation_id,
          settlement_operation_id: p.settlement_operation_id
        }
      end

    %{
      ok: true,
      match_id: match.id,
      contract: c,
      outcome: match.outcome,
      players: players,
      gross_minor: 20_000,
      house_minor: 3000,
      pool_minor: 17_000,
      commits: 2,
      settlements: 2,
      unused_owned_accounts: 10,
      operation_ids: Enum.sort(op_ids),
      pot_minor: 0,
      reserved_minor: 0,
      incoming_minor: 0
    }
  end

  defp verify(m, selection) do
    :ok = guard()

    true =
      m["profile"]["name"] ==
        Map.fetch!(
          %{
            feedback: "snake12-feedback",
            camera: "snake12-camera",
            display: "snake12-display",
            original: "snake12"
          },
          selection
        )

    ids = owned_ids!(m)
    [room_id] = m["rooms"]
    [match] = Repo.all(from r in Match, where: r.room_id == ^room_id)
    true = match.status == "settled"
    room = Repo.get!(Room, room_id)
    true = Contracts.valid?(match.contract, room)
    c = match.contract

    profile = {m["profile"]["rules"], c["rules_version"], c["adapter"], c["game_release"]}

    accepted =
      if selection in [:feedback, :camera, :display] do
        [
          {"snake-configured-feedback-rules-v1", "snake-configured-feedback-rules-v1",
           "snake-configured-feedback-v1",
           Map.fetch!(%{feedback: "0.5.0", camera: "0.5.1", display: "0.5.2"}, selection)}
        ]
      else
        [
          {"snake-configured-contact-rules-v1", "snake-configured-contact-rules-v1",
           "snake-configured-contact-v1", "0.1.0"},
          {"snake-configured-steering-rules-v1", "snake-configured-steering-rules-v1",
           "snake-configured-steering-v1", "0.2.0"}
        ]
      end

    true = profile in accepted

    true =
      {c["duration_ms"], c["entry_minor"], c["fee_basis_points"], c["tie_order"]} ==
        {300_000, 10_000, 1500, "saved-user-id-ascending-v1"}

    if c["game_release"] == "0.2.0",
      do:
        true =
          {c["movement_version"], c["camera"]} == {"size-aware-radius-v1", "own-follow-520"}

    if selection in [:feedback, :camera, :display],
      do:
        true =
          {c["boost_quantum_ms"], c["speed_per_second"], c["boost_speed_per_second"],
           c["movement_version"], c["camera"], c["feedback_version"]} ==
            {500, 90, 150, "coil-radius-v1", "own-follow-520", "encounter-v1"}

    :ok = Contracts.validate_outcome(match.outcome, c, ids)
    expected = prizes(match.outcome["players"])
    ps = Repo.all(from p in Participation, where: p.match_id == ^match.id, order_by: p.user_id)
    true = Enum.map(ps, & &1.user_id) == Enum.sort(ids)
    operations = Repo.all(from o in Wallets.Operation, where: o.user_id in ^ids)
    op_ids = Enum.map(operations, & &1.id)
    entries = Repo.all(from e in Wallets.Entry, where: e.operation_id in ^op_ids)
    true = length(operations) == 48

    true =
      Enum.all?(
        operations,
        &(&1.status == "completed" and &1.currency == "VES_TEST" and &1.amount_minor == 10_000)
      )

    true = MapSet.new(Enum.map(entries, & &1.operation_id)) == MapSet.new(op_ids)

    for {_, legs} <- Enum.group_by(entries, & &1.operation_id),
        do: true = Enum.sum(Enum.map(legs, & &1.delta_minor)) == 0

    players =
      for p <- ps do
        prize = Map.fetch!(expected, p.user_id)
        actor = Enum.find(m["actors"], &(&1["id"] == p.user_id))
        owned = Enum.filter(operations, &(&1.user_id == p.user_id))

        expected_ops = [
          {actor["funding_operation_id"], "recharge", nil},
          {p.join_operation_id, "room_reservation", nil},
          {p.commit_operation_id, "room_commit", nil},
          {p.settlement_operation_id, "match_settlement", p.commit_operation_id}
        ]

        true =
          Enum.sort(Enum.map(owned, &{&1.id, &1.kind, &1.parent_id})) == Enum.sort(expected_ops)

        legs = [
          {actor["funding_operation_id"],
           [{"user:#{p.user_id}:available", 10_000}, {"system:test_issuance", -10_000}]},
          {p.join_operation_id,
           [{"user:#{p.user_id}:available", -10_000}, {"user:#{p.user_id}:reserved", 10_000}]},
          {p.commit_operation_id,
           [{"user:#{p.user_id}:reserved", -10_000}, {"match:#{match.id}:pot", 10_000}]},
          {p.settlement_operation_id,
           [
             {"match:#{match.id}:pot", -(prize + 1500)},
             {"user:#{p.user_id}:available", prize},
             {"system:test_house_fee", 1500}
           ]}
        ]

        for {operation_id, expected_legs} <- legs do
          actual =
            entries
            |> Enum.filter(&(&1.operation_id == operation_id))
            |> Enum.map(&{&1.account, &1.delta_minor})

          true = Enum.sort(actual) == Enum.sort(expected_legs)
        end

        true =
          Enum.sum(
            for e <- entries, e.account == "user:#{p.user_id}:available", do: e.delta_minor
          ) == prize

        true =
          Enum.sum(for e <- entries, e.account == "user:#{p.user_id}:reserved", do: e.delta_minor) ==
            0

        ranking =
          Juegamuchachon.Rankings.standings(
            :weekly,
            Accounts.Scope.for_user(Accounts.get_user!(p.user_id))
          )

        true = ranking.own.net_minor == prize - 10_000
        true = {p.status, p.prize_minor, p.net_minor} == {"finished", prize, prize - 10_000}

        true =
          Enum.count(operations, &(&1.user_id == p.user_id and &1.kind == "room_commit")) == 1

        true =
          Enum.count(operations, &(&1.user_id == p.user_id and &1.kind == "match_settlement")) ==
            1

        receipt = Settlements.owner_receipt(match, p.user_id)

        true =
          {receipt["entry_minor"], receipt["prize_minor"], receipt["net_minor"]} ==
            {10_000, prize, prize - 10_000}

        w = Repo.get!(Wallets.Wallet, p.user_id)
        true = {w.available_minor, w.reserved_minor, w.incoming_capacity_minor} == {prize, 0, 0}

        %{
          user_id: p.user_id,
          prize_minor: prize,
          net_minor: prize - 10_000,
          available_minor: prize,
          join_operation_id: p.join_operation_id,
          commit_operation_id: p.commit_operation_id,
          settlement_operation_id: p.settlement_operation_id
        }
      end

    receipt = match.financial_receipt

    true =
      {receipt["gross_minor"], receipt["fee_minor"], receipt["pool_minor"]} ==
        {120_000, 18_000, 102_000}

    true =
      Enum.sum(for e <- entries, e.account == "match:#{match.id}:pot", do: e.delta_minor) == 0

    true =
      Enum.sum(for e <- entries, e.account == "system:test_house_fee", do: e.delta_minor) ==
        18_000

    true = Enum.sum(Map.values(expected)) + 18_000 == 120_000

    %{
      ok: true,
      match_id: match.id,
      contract: c,
      outcome: match.outcome,
      players: players,
      gross_minor: 120_000,
      house_minor: 18_000,
      pool_minor: 102_000,
      commits: 12,
      settlements: 12,
      operation_ids: Enum.sort(op_ids),
      pot_minor: 0,
      reserved_minor: 0,
      incoming_minor: 0
    }
  end

  def cleanup(m) do
    :ok = guard()
    ids = owned_ids!(m)

    {:ok, result} =
      Repo.transact(fn ->
        Rooms.lock_gate!()
        Repo.all(from u in Accounts.User, where: u.id in ^ids, order_by: u.id, lock: "FOR UPDATE")

        rooms =
          Enum.uniq(
            m["rooms"] ++
              Repo.all(from p in Participation, where: p.user_id in ^ids, select: p.room_id)
          )

        result =
          cond do
            Repo.exists?(
              from p in Participation, where: p.room_id in ^rooms and p.user_id not in ^ids
            ) ->
              %{ok: false, error: "foreign_participation"}

            Repo.exists?(
              from p in Participation, where: p.user_id in ^ids and p.status == "waiting"
            ) ->
              %{ok: false, error: "waiting_participation"}

            Repo.exists?(
              from r in Match,
                where:
                  r.room_id in ^rooms and
                      (r.status not in ["settled", "refunded"] or is_nil(r.financial_receipt))
            ) ->
              %{ok: false, error: "not_terminal"}

            Repo.exists?(
              from o in Wallets.Operation, where: o.user_id in ^ids and o.status == "pending"
            ) ->
              %{ok: false, error: "pending_payment"}

            Repo.exists?(
              from w in Wallets.Wallet,
                where:
                  w.user_id in ^ids and (w.reserved_minor != 0 or w.incoming_capacity_minor != 0)
            ) ->
              %{ok: false, error: "held_balance"}

            true ->
              Repo.delete_all(from r in Room, where: r.id in ^rooms)
              Repo.delete_all(from r in Payments.MockTransfer, where: r.user_id in ^ids)
              Repo.delete_all(from o in Wallets.Operation, where: o.user_id in ^ids)
              Repo.delete_all(from w in Wallets.Wallet, where: w.user_id in ^ids)
              Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
              %{ok: true, removed_accounts: 12}
          end

        {:ok, result}
      end)

    result
  end

  defp owned_ids!(m) do
    {:ok, id} = Ecto.UUID.cast(m["run_id"])

    true =
      m["schema"] == "jm-benchmark-actors-v1" and
        m["profile"]["name"] in [
          "snake12",
          "snake12-feedback",
          "snake12-camera",
          "snake12-display"
        ] and
        Juegamuchachon.Benchmarks.Operator.valid_saved_profile?(m["profile"]) and
        length(m["actors"]) == 12 and length(Enum.uniq_by(m["actors"], & &1["id"])) == 12 and
        length(m["rooms"]) <= 1

    Enum.with_index(m["actors"], fn a, i ->
      user = Repo.get!(Accounts.User, a["id"])

      true =
        user.role == :player and user.email == a["email"] and
          user.email == "bench-#{id}-#{i}@example.test"

      user.id
    end)
  end

  defp guard do
    if Benchmarks.fixtures_enabled?() and
         Application.get_env(:juegamuchachon, Juegamuchachon.Mailer)[:adapter] in [
           Swoosh.Adapters.Local,
           Swoosh.Adapters.Test
         ] and
         Application.get_env(:juegamuchachon, :payment_adapter, Payments.Mock) == Payments.Mock,
       do: :ok,
       else: {:error, :fixture_disabled}
  end
end
