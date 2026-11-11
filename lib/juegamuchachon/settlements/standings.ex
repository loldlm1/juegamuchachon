defmodule Juegamuchachon.Settlements.Standings do
  @moduledoc "Participant-only, bounded saved result projection. Reading has no financial authority."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Games, Repo, Rooms, Settlements}
  alias Juegamuchachon.Wallets.{Entry, Operation}

  @limit 12
  @states ~w(running interrupted pending_settlement settled refunded)

  def read(token, id) do
    with {:ok, id} <- Ecto.UUID.cast(id) do
      Repo.transact(fn ->
        # Follow the existing gate/account/session order. Settlement and refund
        # take the gate exclusively; save_outcome takes the match exclusively.
        # Shared locks keep authorization and all evidence coherent during this
        # read, without reconciliation, runtime commands or wallet reads.
        Repo.one(from(s in Rooms.Settings, where: s.id == 1, lock: "FOR SHARE"), opts())

        with {:ok, user, session} <- identity(token),
             %Accounts.User{} <-
               Repo.one(
                 from(u in Accounts.User, where: u.id == ^user.id, lock: "FOR SHARE"),
                 opts()
               ),
             %Accounts.UserToken{} <-
               Repo.one(
                 from(t in Accounts.UserToken, where: t.id == ^session.id, lock: "FOR SHARE"),
                 opts()
               ),
             {:ok, fresh, _} <- identity(token),
             %Rooms.Match{} = match <-
               Repo.one(from(m in Rooms.Match, where: m.id == ^id, lock: "FOR SHARE"), opts()),
             true <- match.status in @states,
             %Rooms.Room{} = room <- Repo.get(Rooms.Room, match.room_id, opts()),
             true <- readable_game?(match, room),
             true <- match.status == "refunded" or Games.Contracts.valid?(match.contract, room),
             rows <- participants(match),
             true <-
               length(rows) in 2..@limit and length(rows) <= room.max_players and
                 Enum.any?(rows, &(&1.participation.user_id == fresh.id)) and
                 Enum.all?(rows, &(&1.participation.room_id == room.id)) do
          {:ok, project(match, room, rows, fresh.id)}
        else
          {:error, :ineligible} = error -> error
          _ -> {:error, :not_found}
        end
      end)
    else
      _ -> {:error, :not_found}
    end
  rescue
    _ in [DBConnection.ConnectionError, Postgrex.Error] -> {:error, :unavailable}
  end

  # Disabling new play must not erase supported saved participant history.
  # Private fixtures retain their explicit execution gate; this never starts,
  # settles or refunds a match. Projection below still validates saved evidence.
  defp readable_game?(match, room) do
    cond do
      Games.Integration.enabled?(room) -> true
      room.game_key not in ["snake-primitive", "rebulu", "que-bolas"] -> false
      match.status == "interrupted" -> match?({:ok, _}, Settlements.entries(match))
      match.status == "refunded" -> true
      match.status in ["pending_settlement", "settled"] -> not is_nil(match.outcome_saved_at)
      true -> false
    end
  end

  defp identity(token) when is_binary(token) and byte_size(token) == 32 do
    with {%Accounts.User{} = user, _} <- Accounts.get_user_by_session_token(token),
         true <- Accounts.User.eligible?(user),
         %Accounts.UserToken{} = session <-
           Repo.get_by(Accounts.UserToken, [token: token, context: "session"], opts()) do
      {:ok, user, session}
    else
      _ -> {:error, :ineligible}
    end
  end

  defp identity(_), do: {:error, :ineligible}

  defp participants(match) do
    Repo.all(
      from(p in Rooms.Participation,
        join: u in Accounts.User,
        on: u.id == p.user_id,
        where: p.match_id == ^match.id,
        order_by: p.user_id,
        limit: @limit + 1,
        select: %{participation: p, username: u.username}
      ),
      opts()
    )
  end

  defp project(match, room, rows, owner) do
    ps = Enum.map(rows, & &1.participation)
    ids = Enum.map(ps, & &1.user_id)

    saved? =
      match.status not in ["running", "refunded"] and not is_nil(match.outcome_saved_at) and
        not is_nil(match.runtime_instance_id) and not is_nil(match.runtime_boot_id) and
        Games.Contracts.valid?(match.contract, room) and
        Games.Contracts.validate_outcome(match.outcome, match.contract, ids) == :ok

    settled? = saved? and match.status == "settled" and valid_settlement?(match, room, ps)
    refunded? = match.status == "refunded" and valid_refund?(match, room, ps)

    finality =
      cond do
        settled? -> :settled
        refunded? -> :refunded
        match.status == "running" -> :running
        match.settlement_error || match.recovery_error -> :review
        saved? and match.status == "pending_settlement" -> :pending
        true -> :review
      end

    players =
      if saved? do
        by_id = Map.new(rows, &{&1.participation.user_id, &1})

        Enum.map(match.outcome["players"], fn result ->
          %{participation: p, username: username} = by_id[result["user_id"]]

          %{
            username: username || "Jugador",
            score: result["score"],
            rank: result["rank"],
            prize_minor: if(settled?, do: p.prize_minor),
            net_minor: if(settled?, do: p.net_minor),
            own: p.user_id == owner
          }
        end)
      else
        []
      end

    %{
      owner_id: owner,
      game_key: room.game_key,
      match_id: match.id,
      status: match.status,
      finality: finality,
      points_state: if(saved?, do: :saved, else: :unavailable),
      players: players,
      entry_minor: room.entry_minor,
      gross_minor: if(settled? or refunded?, do: length(ps) * room.entry_minor),
      fee_minor:
        if(settled?, do: match.financial_receipt["fee_minor"], else: if(refunded?, do: 0)),
      fee_basis_points: if(refunded?, do: 0, else: room.fee_basis_points),
      payout_version: (match.contract || %{})["payout_version"],
      rules_version: (match.contract || %{})["rules_version"] || room.rules_version,
      fee_version: room.fee_version,
      own: Enum.find(players, & &1.own),
      refund_minor: if(refunded?, do: room.entry_minor),
      read_at: DateTime.utc_now()
    }
  end

  defp valid_settlement?(match, room, ps) do
    gross = length(ps) * room.entry_minor
    fee = div(gross * room.fee_basis_points, 10_000)
    pool = gross - fee

    {:ok, {awards, fees}} =
      Games.Contracts.distribution(match.contract, match.outcome, ps, pool, fee, room.entry_minor)

    expected = %{
      "version" => Games.Contracts.receipt_version(match.contract),
      "decision" => "settled",
      "entry_minor" => room.entry_minor,
      "capacity_minor" => match.capacity_minor,
      "gross_minor" => gross,
      "fee_minor" => fee,
      "pool_minor" => pool,
      "fee_basis_points" => room.fee_basis_points,
      "fee_version" => room.fee_version,
      "rules_version" => match.contract["rules_version"],
      "payout_version" => match.contract["payout_version"]
    }

    fee_key = if expected["version"] == 1, do: "fee_share_minor", else: "house_fee_minor"

    valid_receipt?(match, room, ps, expected) and not is_nil(match.settled_at) and
      valid_movements?(match, room, ps, "match_settlement", fn p ->
        {_, prize} =
          Enum.find(awards, fn {participant, _} -> participant.user_id == p.user_id end)

        share = fees[p.user_id]

        {%{
           "user_id" => p.user_id,
           "operation_id" => p.settlement_operation_id,
           "entry_minor" => room.entry_minor,
           "prize_minor" => prize,
           "net_minor" => prize - room.entry_minor,
           fee_key => share
         },
         [
           {"match:#{match.id}:pot", -(prize + share)},
           {"user:#{p.user_id}:available", prize},
           {"system:test_house_fee", share}
         ],
         p.status == "finished" and p.prize_minor == prize and
           p.net_minor == prize - room.entry_minor}
      end)
  end

  defp valid_refund?(match, room, ps) do
    gross = length(ps) * room.entry_minor

    expected = %{
      "version" => 1,
      "decision" => "refunded",
      "reason" => "platform_interruption",
      "entry_minor" => room.entry_minor,
      "capacity_minor" => match.capacity_minor,
      "gross_minor" => gross,
      "refund_minor" => gross,
      "fee_minor" => 0,
      "pool_minor" => 0,
      "fee_version" => room.fee_version,
      "fee_basis_points" => room.fee_basis_points,
      "rules_version" => room.rules_version,
      "payout_version" => nil
    }

    valid_receipt?(match, room, ps, expected) and not is_nil(match.refunded_at) and
      valid_movements?(match, room, ps, "match_refund", fn p ->
        {%{
           "user_id" => p.user_id,
           "operation_id" => p.settlement_operation_id,
           "entry_minor" => room.entry_minor,
           "refund_minor" => room.entry_minor,
           "prize_minor" => 0,
           "net_minor" => 0,
           "fee_share_minor" => 0
         },
         [
           {"match:#{match.id}:pot", -room.entry_minor},
           {"user:#{p.user_id}:available", room.entry_minor}
         ], p.status == "refunded" and p.prize_minor == 0 and p.net_minor == 0}
      end)
  end

  defp valid_receipt?(match, room, ps, expected) do
    expected =
      if room.game_key in ["snake-primitive", "rebulu", "que-bolas"],
        do:
          Map.merge(expected, %{"game_key" => room.game_key, "game_release" => room.game_release}),
        else: expected

    receipt = match.financial_receipt

    match.capacity_minor == room.entry_minor * room.max_players and is_map(receipt) and
      Map.take(receipt, Map.keys(expected)) == expected and is_list(receipt["players"]) and
      length(receipt["players"]) == length(ps) and Enum.all?(receipt["players"], &is_map/1)
  end

  defp valid_movements?(match, room, ps, kind, expected) do
    commits = Enum.map(ps, & &1.commit_operation_id)
    operation_ids = commits ++ Enum.map(ps, & &1.settlement_operation_id)

    operations =
      Repo.all(from(o in Operation, where: o.id in ^operation_ids, limit: 2 * @limit), opts())
      |> Map.new(&{&1.id, &1})

    legs =
      Repo.all(
        from(e in Entry, where: e.operation_id in ^operation_ids, limit: 5 * @limit + 1),
        opts()
      )
      |> Enum.group_by(& &1.operation_id, &{&1.account, &1.delta_minor})

    children =
      Repo.all(from(o in Operation, where: o.parent_id in ^commits, limit: @limit + 1), opts())

    pot =
      Repo.one(
        from(e in Entry,
          where: e.account == ^"match:#{match.id}:pot",
          select: fragment("COALESCE(SUM(?),0)::bigint", e.delta_minor)
        ),
        opts()
      )

    length(children) == length(ps) and map_size(operations) == 2 * length(ps) and pot == 0 and
      Enum.all?(ps, fn p ->
        {receipt, entries, valid?} = expected.(p)
        commit = operations[p.commit_operation_id]
        settlement = operations[p.settlement_operation_id]

        valid? and valid_operation?(commit, "room_commit", p.user_id, room.entry_minor) and
          valid_operation?(settlement, kind, p.user_id, room.entry_minor) and
          settlement.parent_id == commit.id and
          Enum.find(match.financial_receipt["players"], &(&1["user_id"] == p.user_id)) == receipt and
          Enum.sort(legs[commit.id] || []) ==
            Enum.sort([
              {"user:#{p.user_id}:reserved", -room.entry_minor},
              {"match:#{match.id}:pot", room.entry_minor}
            ]) and
          Enum.sort(legs[settlement.id] || []) ==
            Enum.sort(Enum.reject(entries, fn {_, delta} -> delta == 0 end))
      end)
  end

  defp valid_operation?(
         %Operation{
           kind: kind,
           status: "completed",
           currency: "VES_TEST",
           user_id: id,
           amount_minor: amount
         },
         kind,
         id,
         amount
       ),
       do: true

  defp valid_operation?(_, _, _, _), do: false
  defp opts, do: [mode: :savepoint]
end
