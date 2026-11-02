defmodule Juegamuchachon.Benchmarks.Verification do
  @moduledoc "Scoped assembled staging verification; ordinary registration, confirmation and MFA remain browser actions."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Admin, Benchmarks, Payments, Repo, Rooms, Wallets}
  alias Rooms.{Match, Participation, Room, Settings}

  @commands [
    :verify_links,
    :verify_owner,
    :verify_open,
    :verify_receipts,
    :verify_complete,
    :verify_snapshot,
    :verify_cleanup
  ]
  def commands, do: @commands

  def run(command, run_id) when command in @commands do
    # This direct context boundary also denies before any Repo access.
    with true <- enabled?(), {:ok, id} <- Ecto.UUID.cast(run_id) do
      result =
        Repo.transact(fn ->
          if command == :verify_snapshot,
            do: Repo.query!("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")

          with {:ok, users} <- scoped_users(id), do: perform(command, id, users)
        end)

      if command == :verify_cleanup and match?({:ok, _}, result) do
        case File.rm(path(id)) do
          :ok -> result
          {:error, :enoent} -> result
          _ -> {:error, :ownership_cleanup_failed}
        end
      else
        result
      end
    else
      false -> {:error, :fixture_disabled}
      _ -> {:error, :invalid_run}
    end
  end

  defp enabled? do
    Benchmarks.fixtures_enabled?() and
      Application.get_env(:juegamuchachon, Juegamuchachon.Mailer)[:adapter] in [
        Swoosh.Adapters.Local,
        Swoosh.Adapters.Test
      ] and
      Application.get_env(:juegamuchachon, :payment_adapter, Payments.Mock) == Payments.Mock
  end

  defp scoped_users(id) do
    users =
      for name <- ~w(owner one two),
          do: Accounts.get_user_by_email("acceptance-#{name}-#{id}@example.test")

    if Enum.all?(users, fn
         %Accounts.User{
           terms_version: version,
           terms_accepted_at: accepted,
           adult_declared_at: adult
         } ->
           version == Accounts.User.terms_version() and not is_nil(accepted) and not is_nil(adult)

         _ ->
           false
       end), do: {:ok, users}, else: {:error, :missing_scoped_accounts}
  end

  defp perform(:verify_links, id, users) do
    actors =
      for user <- users do
        ref = make_ref()

        verification_ref = make_ref()

        {:ok, _} =
          Accounts.deliver_registration_instructions(
            user,
            fn token ->
              Process.put(ref, token)
              "https://example.test/users/log-in/" <> token
            end,
            fn token ->
              Process.put(verification_ref, token)
              "https://example.test/users/verify-email/" <> token
            end
          )

        %{
          id: user.id,
          email: user.email,
          token: Process.delete(ref),
          verification_token: Process.delete(verification_ref)
        }
      end

    m =
      read(id)
      |> Map.merge(%{"schema" => "jm-verification-v1", "run_id" => id, "actors" => actors})

    :ok = write(id, m)
    {:ok, %{path: path(id)}}
  end

  defp perform(:verify_owner, _id, [owner | _]) do
    with {:ok, owner} <- Admin.promote_owner(owner.email), do: {:ok, %{owner_id: owner.id}}
  end

  defp perform(:verify_open, id, _users) do
    Rooms.lock_gate!()
    settings = Repo.get!(Settings, 1)

    if {settings.max_active_rooms, settings.max_players, settings.min_players,
        settings.entry_minor, settings.fee_basis_points, settings.fee_version,
        settings.rules_version, settings.competition_enabled} in [
         {2, 2, 2, 1000, 1500, "fixture-fee-v1", "fixture-rules-short-v1", true},
         {2, 2, 2, 1000, 1500, "fixture-fee-v1", "fixture-rules-v1", true}
       ] do
      m = read(id)
      owned = m["rooms"] || []

      # Bounded total across compatibility and final journeys, while normal
      # policy continues to permit only two concurrently active rooms.
      if length(owned) < 8 do
        with {:ok, room} <- Rooms.open_fixture_room() do
          :ok = write(id, Map.put(m, "rooms", owned ++ [room.id]))
          {:ok, %{room_id: room.id}}
        end
      else
        {:error, :fixture_limit}
      end
    else
      {:error, :policy_mismatch}
    end
  end

  defp perform(:verify_receipts, id, [_, player | _]) do
    m = read(id)
    pairs = m["payments"] || []

    if Repo.aggregate(from(r in Payments.MockTransfer, where: r.user_id == ^player.id), :count) <
         8 do
      pair = %{"credit" => Ecto.UUID.generate(), "debit" => Ecto.UUID.generate()}

      for {key, kind, amount} <- [{"credit", "recharge", 1234}, {"debit", "withdrawal", 234}] do
        {:ok, _} =
          Payments.MockControl.configure(pair[key], %{
            user_id: player.id,
            kind: kind,
            amount_minor: amount,
            outcome: "pending"
          })
      end

      :ok = write(id, Map.put(m, "payments", pairs ++ [pair]))
      {:ok, pair}
    else
      {:error, :fixture_limit}
    end
  end

  defp perform(:verify_complete, _id, [_, player | _]) do
    # DB scope survives an owned app tmpfs restart and an isolated full restore.
    for receipt <- Repo.all(from r in Payments.MockTransfer, where: r.user_id == ^player.id) do
      outcome = if receipt.kind == "recharge", do: "completed", else: "failed"
      {:ok, _} = Payments.MockControl.set_outcome(receipt.id, outcome)
    end

    {:ok, %{receipts_completed: true}}
  end

  defp perform(:verify_snapshot, _id, users) do
    ids = Enum.map(users, & &1.id)
    ps = Repo.all(from p in Participation, where: p.user_id in ^ids, order_by: p.sequence)
    rooms = Enum.uniq(Enum.map(ps, & &1.room_id))

    false =
      Repo.exists?(from p in Participation, where: p.room_id in ^rooms and p.user_id not in ^ids)

    operations = Repo.all(from o in Wallets.Operation, where: o.user_id in ^ids, order_by: o.id)
    op_ids = Enum.map(operations, & &1.id)
    tokens = Repo.all(from t in Accounts.UserToken, where: t.user_id in ^ids, order_by: t.id)

    snapshot = %{
      schema: "jm-verification-snapshot-v1",
      users:
        Enum.map(users, fn user ->
          %{
            id: user.id,
            role: user.role,
            confirmed_at: user.confirmed_at,
            email_verified_at: user.email_verified_at,
            email_verification_source: user.email_verification_source,
            terms_version: user.terms_version,
            terms_accepted_at: user.terms_accepted_at,
            adult_declared_at: user.adult_declared_at,
            password_digest: digest(user.hashed_password)
          }
        end),
      owner_mfa: mfa(hd(users).id),
      sessions:
        Enum.map(
          tokens,
          &Map.take(Map.from_struct(&1), [
            :id,
            :user_id,
            :context,
            :authenticated_at,
            :mfa_verified_at,
            :mfa_version,
            :mfa_recovery_version,
            :mfa_recovery_expires_at
          ])
        ),
      wallets:
        for(
          w <- Repo.all(from w in Wallets.Wallet, where: w.user_id in ^ids, order_by: w.user_id),
          do:
            Map.take(Map.from_struct(w), [
              :user_id,
              :available_minor,
              :reserved_minor,
              :incoming_capacity_minor
            ])
        ),
      operations:
        Enum.map(
          operations,
          &Map.take(Map.from_struct(&1), [
            :id,
            :user_id,
            :kind,
            :status,
            :amount_minor,
            :parent_id
          ])
        ),
      ledger:
        for(
          e <- Repo.all(from e in Wallets.Entry, where: e.operation_id in ^op_ids, order_by: e.id),
          do: Map.take(Map.from_struct(e), [:id, :operation_id, :account, :delta_minor])
        ),
      matches:
        for(
          m <- Repo.all(from m in Match, where: m.room_id in ^rooms, order_by: m.id),
          do:
            Map.take(Map.from_struct(m), [
              :id,
              :room_id,
              :status,
              :capacity_minor,
              :contract,
              :outcome,
              :financial_receipt,
              :settled_at,
              :refunded_at
            ])
        ),
      policy:
        case Repo.get(Settings, 1) do
          nil -> nil
          row -> row |> Map.from_struct() |> Map.drop([:__meta__, :inserted_at, :updated_at])
        end
    }

    true = byte_size(Jason.encode!(snapshot)) <= 65_536
    {:ok, %{snapshot: snapshot}}
  end

  defp perform(:verify_cleanup, id, users) do
    ids = Enum.map(users, & &1.id)
    Rooms.lock_gate!()
    Repo.all(from u in Accounts.User, where: u.id in ^ids, order_by: u.id, lock: "FOR UPDATE")

    rooms =
      Enum.uniq(
        (read(id)["rooms"] || []) ++
          Repo.all(from p in Participation, where: p.user_id in ^ids, select: p.room_id)
      )

    cond do
      Repo.exists?(from p in Participation, where: p.room_id in ^rooms and p.user_id not in ^ids) ->
        {:error, :foreign_participation}

      Repo.exists?(
        from m in Match,
          where:
            m.room_id in ^rooms and
                (m.status not in ["settled", "refunded"] or is_nil(m.financial_receipt))
      ) ->
        {:error, :not_terminal}

      Repo.exists?(
        from o in Wallets.Operation, where: o.user_id in ^ids and o.status == "pending"
      ) ->
        {:error, :pending_payment}

      Repo.exists?(
        from w in Wallets.Wallet,
          where: w.user_id in ^ids and (w.reserved_minor != 0 or w.incoming_capacity_minor != 0)
      ) ->
        {:error, :held_balance}

      true ->
        Repo.delete_all(from r in Room, where: r.id in ^rooms)
        Repo.delete_all(from r in Payments.MockTransfer, where: r.user_id in ^ids)
        Repo.delete_all(from o in Wallets.Operation, where: o.user_id in ^ids)
        Repo.delete_all(from w in Wallets.Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
        {:ok, %{removed_accounts: 3}}
    end
  end

  defp mfa(id) do
    case Repo.get_by(Admin.Credential, user_id: id) do
      nil ->
        nil

      c ->
        {valid, hash} =
          case Admin.Secret.decrypt(id, c.secret_ciphertext) do
            {:ok, secret} -> {true, digest(secret)}
            _ -> {false, nil}
          end

        %{
          version: c.version,
          activated_at: c.activated_at,
          recovery_required: c.recovery_required,
          last_totp_step: c.last_totp_step,
          recovery_codes_count: length(c.recovery_code_hashes),
          recovery_codes_digest: digest(:erlang.term_to_binary(c.recovery_code_hashes)),
          ciphertext_digest: digest(c.secret_ciphertext),
          secret_roundtrip: valid,
          secret_digest: hash
        }
    end
  end

  defp digest(nil), do: nil
  defp digest(bytes), do: :crypto.hash(:sha256, bytes) |> Base.encode16(case: :lower)
  defp path(id), do: "/tmp/jm-verification-#{id}.json"

  defp read(id) do
    case File.stat(path(id)) do
      {:error, :enoent} ->
        %{"schema" => "jm-verification-v1", "run_id" => id}

      {:ok, %{type: :regular, size: size, mode: mode}} when size <= 65_536 ->
        true = Bitwise.band(mode, 0o077) == 0
        m = File.read!(path(id)) |> Jason.decode!()
        true = m["schema"] == "jm-verification-v1" and m["run_id"] == id
        m
    end
  end

  defp write(id, data) do
    p = path(id)
    {:ok, file} = File.open(p <> ".next", [:write, :binary, :exclusive])
    :ok = File.chmod(p <> ".next", 0o600)

    try do
      :ok = IO.binwrite(file, Jason.encode!(data))
    after
      File.close(file)
    end

    File.rename(p <> ".next", p)
  end
end
