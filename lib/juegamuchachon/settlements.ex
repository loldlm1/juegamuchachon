defmodule Juegamuchachon.Settlements do
  @moduledoc "Once-only settlement of allowlisted saved game outcomes. Backend outcomes only; no award command."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Clock, Games, Money, Repo, Rooms}
  alias Juegamuchachon.Accounts.Scope
  alias Rooms.{Match, Participation, Room, Connection}
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  def enabled?, do: Games.Integration.enabled?()

  @doc "Settle only a saved valid result. The domain gate and Match row own the exclusive financial decision."
  def settle(id) do
    with true <- enabled?(), {:ok, id} <- Ecto.UUID.cast(id) do
      result =
        Repo.transact(fn ->
          Rooms.lock_gate!()

          case Repo.one(from m in Match, where: m.id == ^id, lock: "FOR UPDATE") do
            nil ->
              {:error, :not_found}

            %Match{status: "settled"} = match ->
              {:ok, {:done, match}}

            %Match{status: "pending_settlement"} = match ->
              match =
                Repo.update!(
                  Ecto.Changeset.change(match, settlement_last_attempt_at: DateTime.utc_now())
                )

              case plan(match) do
                {:ok, plan} ->
                  {:ok, {:done, apply_plan(match, plan)}}

                {:error, reason} ->
                  error = Atom.to_string(reason)
                  changed? = match.settlement_error != error

                  Repo.update!(Ecto.Changeset.change(match, settlement_error: error))

                  {:ok, {:rejected, reason, changed?}}
              end

            _ ->
              {:error, :not_settleable}
          end
        end)

      case result do
        {:ok, {:done, match}} ->
          notify(match)
          {:ok, match}

        {:ok, {:rejected, reason, changed?}} ->
          if changed?,
            do: Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "match:#{id}", :match_updated)

          {:error, reason}

        error ->
          error
      end
    else
      false -> {:error, :fixture_disabled}
      _ -> {:error, :not_found}
    end
  end

  defp plan(match) do
    with {:ok, %{room: room, participants: ps, ids: ids}} <- entries(match),
         true <- Games.Integration.enabled?(room),
         true <-
           not is_nil(match.runtime_instance_id) and not is_nil(match.runtime_boot_id) and
             not is_nil(match.outcome_saved_at),
         true <- Games.Contracts.valid?(match.contract, room),
         :ok <- Games.Contracts.validate_outcome(match.outcome, match.contract, ids) do
      # FK protection follows the established User-before-wallet lock order.
      Repo.all(
        from u in Accounts.User, where: u.id in ^ids, order_by: u.id, lock: "FOR KEY SHARE"
      )

      wallets =
        Repo.all(
          from w in Wallet, where: w.user_id in ^ids, order_by: w.user_id, lock: "FOR UPDATE"
        )
        |> Map.new(&{&1.user_id, &1})

      gross = length(ps) * room.entry_minor
      fee = div(gross * room.fee_basis_points, 10_000)
      pool = gross - fee

      {:ok, {awards, house_fees}} =
        Games.Contracts.distribution(
          match.contract,
          match.outcome,
          ps,
          pool,
          fee,
          room.entry_minor
        )

      if map_size(wallets) == length(ps) and
           Enum.all?(awards, fn {p, prize} ->
             w = wallets[p.user_id]

             w.incoming_capacity_minor >= match.capacity_minor and
               w.available_minor <= Money.max_minor() - prize
           end),
         do:
           {:ok,
            %{
              room: room,
              awards: awards,
              house_fees: house_fees,
              wallets: wallets,
              gross: gross,
              fee: fee,
              pool: pool
            }},
         else: {:error, :invalid_capacity}
    else
      _ -> {:error, :invalid_outcome}
    end
  end

  @doc false
  def entries(%Match{} = match) do
    room = Repo.get!(Room, match.room_id)
    ps = Repo.all(from p in Participation, where: p.match_id == ^match.id, order_by: p.user_id)
    ids = Enum.map(ps, & &1.user_id)

    if length(ps) in 2..room.max_players and length(Enum.uniq(ids)) == length(ids) and
         match.capacity_minor == room.entry_minor * room.max_players and
         Enum.all?(ps, &valid_commit?(&1, room, match)) and
         pot(match.id) == length(ps) * room.entry_minor,
       do: {:ok, %{room: room, participants: ps, ids: ids, gross: length(ps) * room.entry_minor}},
       else: {:error, :invalid_entries}
  end

  defp valid_commit?(p, room, match) do
    with true <-
           p.status == "running" and p.room_id == room.id and not is_nil(p.commit_operation_id),
         %Operation{
           user_id: owner,
           kind: "room_commit",
           status: "completed",
           amount_minor: amount
         } <- Repo.get(Operation, p.commit_operation_id),
         true <- owner == p.user_id and amount == room.entry_minor do
      legs =
        Repo.all(
          from e in Entry,
            where: e.operation_id == ^p.commit_operation_id,
            select: {e.account, e.delta_minor}
        )

      Enum.sort(legs) ==
        Enum.sort([{"user:#{owner}:reserved", -amount}, {"match:#{match.id}:pot", amount}]) and
        not Repo.exists?(from o in Operation, where: o.parent_id == ^p.commit_operation_id)
    else
      _ -> false
    end
  end

  defp pot(id),
    do:
      Repo.one(
        from e in Entry,
          where: e.account == ^"match:#{id}:pot",
          select: fragment("COALESCE(SUM(?),0)::bigint", e.delta_minor)
      )

  defp apply_plan(match, plan) do
    now = Clock.utc_now()

    players =
      Enum.map(plan.awards, fn {p, prize} ->
        id = Ecto.UUID.generate()
        fee_share = plan.house_fees[p.user_id]

        Repo.insert!(%Operation{
          id: id,
          user_id: p.user_id,
          parent_id: p.commit_operation_id,
          kind: "match_settlement",
          status: "completed",
          amount_minor: plan.room.entry_minor
        })

        legs = [
          {"match:#{match.id}:pot", -(prize + fee_share)},
          {"user:#{p.user_id}:available", prize},
          {"system:test_house_fee", fee_share}
        ]

        Repo.insert_all(
          Entry,
          for(
            {account, delta} <- legs,
            delta != 0,
            do: %{operation_id: id, account: account, delta_minor: delta, inserted_at: now}
          )
        )

        w = plan.wallets[p.user_id]

        Repo.update!(
          Ecto.Changeset.change(w,
            available_minor: w.available_minor + prize,
            incoming_capacity_minor: w.incoming_capacity_minor - match.capacity_minor
          )
        )

        Repo.update!(
          Ecto.Changeset.change(p,
            status: "finished",
            settlement_operation_id: id,
            prize_minor: prize,
            net_minor: prize - plan.room.entry_minor
          )
        )

        %{
          "user_id" => p.user_id,
          "operation_id" => id,
          "entry_minor" => plan.room.entry_minor,
          "prize_minor" => prize,
          "net_minor" => prize - plan.room.entry_minor
        }
        |> Map.put(if(legacy?(match), do: "fee_share_minor", else: "house_fee_minor"), fee_share)
      end)

    ids = Enum.map(plan.awards, fn {p, _} -> p.id end)
    Repo.delete_all(from c in Connection, where: c.participation_id in ^ids)
    Repo.update!(Ecto.Changeset.change(plan.room, status: "finished", countdown_deadline: nil))

    receipt = %{
      "version" => if(legacy?(match), do: 1, else: 2),
      "decision" => "settled",
      "payout_version" => match.contract["payout_version"],
      "rules_version" => match.contract["rules_version"],
      "fee_version" => plan.room.fee_version,
      "fee_basis_points" => plan.room.fee_basis_points,
      "entry_minor" => plan.room.entry_minor,
      "capacity_minor" => match.capacity_minor,
      "gross_minor" => plan.gross,
      "fee_minor" => plan.fee,
      "pool_minor" => plan.pool,
      "players" => players
    }

    receipt =
      if plan.room.game_key in ["snake-primitive", "rebulu", "que-bolas"],
        do:
          Map.merge(receipt, %{
            "game_key" => plan.room.game_key,
            "game_release" => plan.room.game_release
          }),
        else: receipt

    Repo.update!(
      Ecto.Changeset.change(match,
        status: "settled",
        financial_receipt: receipt,
        settled_at: now,
        settlement_error: nil
      )
    )
  end

  defp legacy?(match), do: Games.Contracts.receipt_version(match.contract) == 1

  @doc "Read-only owner result; reading cannot initiate settlement."
  def result(%Scope{user: %{id: user_id}}, id) do
    with true <- enabled?(),
         {:ok, id} <- Ecto.UUID.cast(id),
         %Accounts.User{} = user <- Repo.get(Accounts.User, user_id),
         true <- Accounts.User.email_verified?(user),
         %Match{} = match <- Repo.get(Match, id),
         %Participation{} = p <- Repo.get_by(Participation, match_id: id, user_id: user_id),
         room <- Repo.get!(Room, match.room_id),
         true <- Games.Integration.enabled?(room),
         true <- readable_result?(match, room) do
      {:ok, %{match: match, room: room, participation: p, receipt: owner_receipt(match, user_id)}}
    else
      _ -> {:error, :not_found}
    end
  end

  def result(_, _), do: {:error, :not_found}

  defp readable_result?(
         %Match{status: "refunded", financial_receipt: %{"decision" => "refunded"}},
         room
       ),
       do: Games.Integration.enabled?(room)

  defp readable_result?(match, room), do: Games.Contracts.valid?(match.contract, room)

  @doc false
  def owner_receipt(%Match{financial_receipt: receipt}, user_id) when is_map(receipt) do
    case Enum.find(receipt["players"] || [], &(&1["user_id"] == user_id)) do
      nil -> nil
      own -> Map.merge(Map.drop(receipt, ["players"]), own)
    end
  end

  def owner_receipt(_, _), do: nil

  @doc false
  def history(user_id, operation_ids) do
    Repo.all(
      from p in Participation,
        join: m in Match,
        on: m.id == p.match_id,
        where: p.user_id == ^user_id and p.settlement_operation_id in ^operation_ids,
        select: {p.settlement_operation_id, m}
    )
    |> Map.new(fn {op, match} ->
      {op, Map.put(owner_receipt(match, user_id), "match_id", match.id)}
    end)
  end

  def process_pending do
    if enabled?() do
      Repo.all(
        from m in Match,
          where: m.status == "pending_settlement",
          order_by: [asc_nulls_first: m.settlement_last_attempt_at, asc: m.started_at, asc: m.id],
          limit: 10,
          select: m.id
      )
      |> Enum.each(&settle/1)
    end

    :ok
  end

  defp notify(match) do
    Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "match:#{match.id}", :match_updated)
    Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "rooms:integration", :rooms_updated)

    Enum.each(
      Games.roster(match.id),
      &Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "wallet:#{&1}", :wallet_updated)
    )
  end
end
