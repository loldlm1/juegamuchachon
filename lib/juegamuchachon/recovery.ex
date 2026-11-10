defmodule Juegamuchachon.Recovery do
  @moduledoc "Private finite-match recovery: preserve valid saved results; refund interrupted entries once."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Clock, GameRuntime, Games, Money, Repo, Rooms, Settlements}
  alias Rooms.{Match, Connection}
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  def enabled? do
    GameRuntime.enabled?() and not is_nil(GameRuntime.boot_id()) and
      Application.get_env(
        :juegamuchachon,
        :game_recovery_enabled,
        Application.get_env(:juegamuchachon, :environment) != :test
      )
  end

  @doc "Backend-only recovery. Current-boot running sessions never become a refund command."
  def recover(id) do
    with true <- enabled?(), {:ok, id} <- Ecto.UUID.cast(id) do
      boot = GameRuntime.boot_id()

      result =
        Repo.transact(fn ->
          Rooms.lock_gate!()

          case Repo.one(from m in Match, where: m.id == ^id, lock: "FOR UPDATE") do
            nil ->
              {:error, :not_found}

            %Match{status: status} = match when status in ["settled", "refunded"] ->
              {:ok, {:unchanged, match}}

            %Match{status: "running", runtime_boot_id: ^boot} = match when not is_nil(boot) ->
              {:ok, {:unchanged, match}}

            match ->
              match =
                Repo.update!(
                  Ecto.Changeset.change(match, recovery_last_attempt_at: DateTime.utc_now())
                )

              if saved_result?(match) do
                # Settle outside this transaction, so notifications follow the final commit.
                {:ok, {:settle, match.id}}
              else
                case refund(match) do
                  {:ok, refunded} ->
                    {:ok, {:refunded, refunded}}

                  {:error, reason} ->
                    Repo.update!(
                      Ecto.Changeset.change(match, recovery_error: Atom.to_string(reason))
                    )

                    {:ok, {:rejected, reason}}
                end
              end
          end
        end)

      case result do
        {:ok, {:settle, id}} ->
          Settlements.settle(id)

        {:ok, {:refunded, match}} ->
          notify(match)
          {:ok, match}

        {:ok, {:unchanged, match}} ->
          {:ok, match}

        {:ok, {:rejected, reason}} ->
          {:error, reason}

        error ->
          error
      end
    else
      false -> {:error, :fixture_disabled}
      _ -> {:error, :not_found}
    end
  end

  defp saved_result?(match) do
    room = Repo.get!(Rooms.Room, match.room_id)

    not is_nil(match.runtime_boot_id) and not is_nil(match.runtime_instance_id) and
      not is_nil(match.outcome_saved_at) and Games.Contracts.valid?(match.contract, room) and
      Games.Contracts.validate_outcome(match.outcome, match.contract, Games.roster(match.id)) ==
        :ok
  end

  defp refund(match) do
    with {:ok, %{room: room, participants: ps, ids: ids, gross: gross}} <-
           Settlements.entries(match) do
      Repo.all(
        from u in Accounts.User, where: u.id in ^ids, order_by: u.id, lock: "FOR KEY SHARE"
      )

      wallets =
        Repo.all(
          from w in Wallet, where: w.user_id in ^ids, order_by: w.user_id, lock: "FOR UPDATE"
        )
        |> Map.new(&{&1.user_id, &1})

      if map_size(wallets) == length(ps) and
           Enum.all?(ps, fn p ->
             w = wallets[p.user_id]

             w.incoming_capacity_minor >= match.capacity_minor and
               w.available_minor <= Money.max_minor() - room.entry_minor
           end) do
        now = Clock.utc_now()

        players =
          Enum.map(ps, fn p ->
            id = Ecto.UUID.generate()

            Repo.insert!(%Operation{
              id: id,
              user_id: p.user_id,
              parent_id: p.commit_operation_id,
              kind: "match_refund",
              status: "completed",
              amount_minor: room.entry_minor
            })

            Repo.insert_all(Entry, [
              %{
                operation_id: id,
                account: "match:#{match.id}:pot",
                delta_minor: -room.entry_minor,
                inserted_at: now
              },
              %{
                operation_id: id,
                account: "user:#{p.user_id}:available",
                delta_minor: room.entry_minor,
                inserted_at: now
              }
            ])

            w = wallets[p.user_id]

            Repo.update!(
              Ecto.Changeset.change(w,
                available_minor: w.available_minor + room.entry_minor,
                incoming_capacity_minor: w.incoming_capacity_minor - match.capacity_minor
              )
            )

            Repo.update!(
              Ecto.Changeset.change(p,
                status: "refunded",
                settlement_operation_id: id,
                prize_minor: 0,
                net_minor: 0
              )
            )

            %{
              "user_id" => p.user_id,
              "operation_id" => id,
              "entry_minor" => room.entry_minor,
              "refund_minor" => room.entry_minor,
              "prize_minor" => 0,
              "net_minor" => 0,
              "fee_share_minor" => 0
            }
          end)

        pids = Enum.map(ps, & &1.id)
        Repo.delete_all(from c in Connection, where: c.participation_id in ^pids)
        Repo.update!(Ecto.Changeset.change(room, status: "finished", countdown_deadline: nil))

        receipt = %{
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
          "payout_version" => nil,
          "players" => players
        }

        receipt =
          if room.game_key in ["snake-primitive", "rebulu", "que-bolas"],
            do:
              Map.merge(receipt, %{
                "game_key" => room.game_key,
                "game_release" => room.game_release
              }),
            else: receipt

        {:ok,
         Repo.update!(
           Ecto.Changeset.change(match,
             status: "refunded",
             financial_receipt: receipt,
             refunded_at: now,
             recovery_error: nil,
             settlement_error: nil
           )
         )}
      else
        {:error, :invalid_capacity}
      end
    end
  end

  def process_pending do
    if enabled?() do
      boot = GameRuntime.boot_id()

      Repo.all(
        from m in Match,
          where:
            m.status in ["interrupted", "pending_settlement"] or
              (m.status == "running" and (is_nil(m.runtime_boot_id) or m.runtime_boot_id != ^boot)),
          order_by: [asc_nulls_first: m.recovery_last_attempt_at, asc: m.started_at, asc: m.id],
          limit: 10,
          select: m.id
      )
      |> Enum.each(&recover/1)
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
