defmodule Juegamuchachon.Rooms do
  @moduledoc "Durable manual admission and pre-start release for the private integration contract."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Wallets, Money, Accounts, Clock, RateLimit}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Games.{Integration, InternalFixture, SnakePreview}
  alias Juegamuchachon.Rooms.{Settings, GameSettings, Room, Participation, Connection, Match}
  alias Juegamuchachon.Wallets.{Wallet, Operation, Entry}

  def enabled?, do: Integration.enabled?()

  @doc "Read the signed-in player's active participation without opening a wallet or room."
  def current_participation(%Scope{user: %{id: id}}), do: if(enabled?(), do: active(id))
  def current_participation(_), do: nil

  def availability(game_key \\ nil) do
    gate = Repo.get(Settings, 1) || %Settings{id: 1}
    settings = if game_key, do: GameSettings.get(game_key, gate), else: gate
    limit = min(settings.max_active_rooms, aggregate_limit(gate))

    counts =
      Repo.all(
        from r in Room,
          where:
            r.status in ["waiting", "running"] and
              (^is_nil(game_key) or r.game_key == ^(game_key || "")),
          group_by: r.status,
          select: {r.status, count(r.id)}
      )
      |> Map.new()

    running = Map.get(counts, "running", 0)

    modes =
      if game_key,
        do: [settings],
        else:
          GameSettings.keys()
          |> Enum.filter(&Integration.enabled?/1)
          |> Enum.map(&GameSettings.get(&1, gate))

    competition = gate.competition_enabled and Enum.any?(modes, & &1.competition_enabled)
    practice = gate.practice_enabled and Enum.any?(modes, & &1.practice_enabled)

    %{
      competition_enabled: competition,
      practice_enabled: practice,
      max_active_rooms: limit,
      running_count: running,
      waiting_count: Map.get(counts, "waiting", 0),
      draining:
        running > limit or
          ((not gate.competition_enabled or not settings.competition_enabled) and running > 0) or
          (is_nil(game_key) and
             Enum.any?(
               Repo.all(
                 from r in Room,
                   where: r.status == "running",
                   group_by: r.game_key,
                   select: {r.game_key, count(r.id)}
               ),
               fn {key, count} ->
                 policy = GameSettings.get(key, gate)

                 count > min(policy.max_active_rooms, aggregate_limit(gate)) or
                   (not policy.competition_enabled and count > 0)
               end
             ))
    }
  end

  @doc false
  def enforce_policy!(gate, game_settings \\ nil) do
    {users, _changed?} = enforce_policy_report!(gate, game_settings)
    users
  end

  defp enforce_policy_report!(gate, game_settings) do
    unless Repo.in_transaction?(), do: raise("Room policy requires the settings transaction")

    if enabled?() do
      running = Repo.aggregate(from(r in Room, where: r.status == "running"), :count)

      waiting =
        Repo.all(
          from r in Room, where: r.status == "waiting", order_by: [asc: r.inserted_at, asc: r.id]
        )

      # All game policy edits and starts serialize through row 1, then users in
      # ascending order, wallets and rooms. Never take a per-game correctness lock.
      {kept, cancelled, _counts} =
        Enum.reduce(waiting, {[], [], %{}}, fn room, {kept, cancelled, counts} ->
          policy =
            if game_settings && game_settings.game_key == room.game_key,
              do: game_settings,
              else: GameSettings.get(room.game_key, gate)

          active_for_game =
            Map.get_lazy(counts, room.game_key, fn ->
              Repo.aggregate(
                from(r in Room, where: r.status == "running" and r.game_key == ^room.game_key),
                :count
              )
            end)

          allowed =
            gate.competition_enabled and policy.competition_enabled and
              compatible_waiting_offer?(room) and active_for_game < policy.max_active_rooms and
              length(kept) + running < aggregate_limit(gate)

          if allowed,
            do: {[room | kept], cancelled, Map.put(counts, room.game_key, active_for_game + 1)},
            else: {kept, [room | cancelled], counts}
        end)

      _ = kept
      ids = Enum.map(cancelled, & &1.id)

      users =
        Repo.all(
          from p in Participation,
            where: p.room_id in ^ids and p.status == "waiting",
            select: p.user_id,
            distinct: true,
            order_by: p.user_id
        )

      Repo.all(
        from u in Accounts.User, where: u.id in ^users, order_by: u.id, lock: "FOR KEY SHARE"
      )

      Enum.each(users, &lock_wallet!/1)
      Enum.each(cancelled, fn room -> {:ok, _} = cancel_waiting_locked(room) end)
      {users, cancelled != []}
    else
      {[], false}
    end
  end

  @doc false
  def notify_policy(users) do
    Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "rooms:integration", :rooms_updated)

    Enum.each(
      users,
      &Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "wallet:#{&1}", :wallet_updated)
    )
  end

  # Operator/test integration boundary, deliberately absent from public/admin HTTP.
  def configure_fixture(attrs) when is_map(attrs),
    do: configure_fixture_with(attrs, &Settings.future_changeset/2)

  @doc false
  def configure_legacy_fixture(attrs) when is_map(attrs),
    do: configure_fixture_with(attrs, &Settings.changeset/2)

  defp configure_fixture_with(attrs, changeset_fun) do
    gated_fixture(fn ->
      Repo.transact(fn ->
        gate = lock_settings!()

        with {:ok, gate} <- gate |> changeset_fun.(attrs) |> Repo.update() do
          settings = GameSettings.ensure!("internal-integration", gate)
          # Compatibility operator seam, not a second effective fixture store.
          changeset = changeset_fun.(settings, attrs)

          changeset =
            Ecto.Changeset.put_change(
              changeset,
              :duration_seconds,
              GameSettings.fixture_duration(Ecto.Changeset.get_field(changeset, :rules_version))
            )

          with {:ok, _} <- Repo.update(changeset), do: {:ok, gate}
        end
      end)
    end)
  end

  def open_fixture_room, do: open_game_room("internal-integration")

  @doc false
  def open_legacy_fixture_room do
    gated_fixture(fn ->
      Repo.transact(fn ->
        gate = lock_settings!()
        settings = GameSettings.get("internal-integration", gate)

        with :ok <- admission_capacity(gate, settings),
             do: Repo.insert(struct(Room, InternalFixture.quote(settings)))
      end)
    end)
  end

  @doc "Open one future offer using this game's current validated conditions."
  def open_game_room(key)
      when key in ["internal-integration", "snake-primitive", "rebulu", "que-bolas"] do
    if Integration.enabled?(key) do
      Repo.transact(fn ->
        gate = lock_settings!()
        settings = GameSettings.get(key, gate)

        with :ok <- admission_capacity(gate, settings),
             {:ok, quote} <- future_quote(settings) do
          Repo.insert(struct(Room, quote))
        end
      end)
    else
      if key == "internal-integration",
        do: {:error, :fixture_disabled},
        else: {:error, :preview_disabled}
    end
  end

  def open_game_room(_), do: {:error, :unsupported_game}

  # Backward-compatible private operator protocol. The unchanged operator uses
  # this call for retained twelve-seat policies; ordinary/public future offers
  # never inherit that exception. Match exactly its existing safety guards.
  defp future_quote(%{game_key: "snake-primitive"} = settings) do
    adapter = Application.get_env(:juegamuchachon, Juegamuchachon.Mailer)[:adapter]

    legacy? =
      Juegamuchachon.Benchmarks.fixtures_enabled?() and
        adapter in [Swoosh.Adapters.Local, Swoosh.Adapters.Test] and
        Application.get_env(:juegamuchachon, :payment_adapter, Juegamuchachon.Payments.Mock) ==
          Juegamuchachon.Payments.Mock

    if legacy?, do: current_quote(settings), else: six_seat_quote(settings)
  end

  defp future_quote(settings), do: six_seat_quote(settings)

  defp six_seat_quote(settings) do
    with true <- settings.min_players == 2 and settings.max_players in 2..6,
         {:ok, quote} <- current_quote(settings) do
      {:ok, quote}
    else
      false -> {:error, :incompatible_offer}
      error -> error
    end
  end

  defp compatible_waiting_offer?(room),
    do:
      room.min_players == 2 and room.max_players in 2..6 and
        match?({:ok, _}, Juegamuchachon.Games.Contracts.freeze(room))

  @doc "Bounded current public-game offers, serialized with starts, policy and financial finality."
  def replenish_offers do
    # Only actually registered public games may replenish, never private fixtures
    # or retired games. Each insertion rechecks all-game occupancy under row 1.
    keys = Enum.filter(GameSettings.public_keys(), &Integration.enabled?/1)

    if keys != [] and not is_nil(Juegamuchachon.GameRuntime.boot_id()) do
      result =
        Repo.transact(fn ->
          gate = lock_settings!()
          {users, policy_changed?} = enforce_policy_report!(gate, nil)
          settings = Enum.map(keys, &GameSettings.get(&1, gate))

          offers =
            if not availability().draining do
              Enum.reduce_while(1..min(aggregate_limit(gate), 10), [], fn _, offers ->
                candidate =
                  Enum.find_value(settings, fn game ->
                    with :ok <- admission_capacity(gate, game),
                         {:ok, quote} <- future_quote(game) do
                      {:quote, quote}
                    else
                      _ -> nil
                    end
                  end)

                case candidate do
                  {:quote, quote} ->
                    case Repo.insert(struct(Room, quote)) do
                      {:ok, room} -> {:cont, [room | offers]}
                      _ -> {:halt, offers}
                    end

                  _ ->
                    {:halt, offers}
                end
              end)
            else
              []
            end

          {:ok, {Enum.reverse(offers), users, policy_changed?}}
        end)

      case result do
        {:ok, {offers, users, policy_changed?}} ->
          if offers != [] or policy_changed?, do: notify_policy(users)
          {:ok, offers}

        error ->
          error
      end
    else
      {:ok, []}
    end
  end

  defp current_quote(%{game_key: "internal-integration"} = settings),
    do: {:ok, InternalFixture.quote(settings)}

  defp current_quote(%{game_key: "snake-primitive"} = settings),
    do:
      Juegamuchachon.Games.SnakeDisplayProfile.quote(
        Map.take(settings, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
      )

  defp current_quote(%{game_key: "rebulu"} = settings),
    do:
      Juegamuchachon.Games.RebuluProfile.quote(
        Map.take(settings, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
      )

  defp current_quote(%{game_key: "que-bolas"} = settings),
    do:
      Juegamuchachon.Games.BolasProfile.quote(
        Map.take(settings, [:entry_minor, :fee_basis_points, :max_players, :duration_seconds])
      )

  # Existing operator seams retain their immutable saved variants. All still
  # obey the same aggregate and per-game mode/allocation admission limits.
  @doc false
  def open_snake_preview_room, do: open_snake_quote(fn -> {:ok, SnakePreview.quote()} end)
  @doc false
  def open_snake_adaptive_room(attrs \\ %{}),
    do: open_snake_quote(fn -> Juegamuchachon.Games.SnakeAdaptiveProfile.quote(attrs) end)

  @doc false
  def open_snake_comeback_room(attrs \\ %{}),
    do: open_snake_quote(fn -> Juegamuchachon.Games.SnakeComebackProfile.quote(attrs) end)

  defp open_snake_quote(quote_fun) do
    if SnakePreview.enabled?() do
      Repo.transact(fn ->
        gate = lock_settings!()

        with :ok <- admission_capacity(gate, GameSettings.get("snake-primitive", gate)),
             {:ok, quote} <- quote_fun.(),
             do: Repo.insert(struct(Room, quote))
      end)
    else
      {:error, :preview_disabled}
    end
  end

  defp admission_capacity(gate, settings) do
    total = Repo.aggregate(from(r in Room, where: r.status in ["waiting", "running"]), :count)

    own =
      Repo.aggregate(
        from(r in Room,
          where: r.game_key == ^settings.game_key and r.status in ["waiting", "running"]
        ),
        :count
      )

    cond do
      not gate.competition_enabled or not settings.competition_enabled ->
        {:error, :competition_disabled}

      total >= aggregate_limit(gate) or
          own >= settings.max_active_rooms ->
        {:error, :room_capacity}

      true ->
        :ok
    end
  end

  defp aggregate_limit(gate),
    do: min(gate.max_active_rooms, Juegamuchachon.Admin.RoomSettings.capacity_limit())

  def admission_enabled?(key) do
    gate = Repo.get(Settings, 1) || %Settings{id: 1}
    gate.competition_enabled and GameSettings.get(key, gate).competition_enabled
  end

  @doc false
  def open_snake_contact_room(attrs \\ %{}),
    do: open_snake_quote(fn -> Juegamuchachon.Games.SnakeContactProfile.quote(attrs) end)

  def lobby(scope) do
    with :ok <- enabled(), {:ok, overview} <- eligible(scope) do
      rows =
        Repo.all(
          from r in Room,
            where: r.status in ["waiting", "running"],
            order_by: [asc: r.inserted_at, asc: r.id]
        )

      {:ok,
       %{
         rooms:
           rows
           |> Enum.filter(&Integration.enabled?/1)
           |> Enum.map(&%{room: &1, occupancy: occupancy(&1.id)}),
         wallet: overview.wallet,
         participation: active(scope.user.id),
         current_participation: active(scope.user.id),
         availability: availability()
       }}
    end
  end

  def quote(scope, room_id) do
    with :ok <- enabled(),
         {:ok, _} <- uuid(room_id),
         {:ok, overview} <- eligible(scope),
         %Room{} = room <- enabled_room(room_id) do
      own =
        Repo.one(
          from p in Participation,
            where:
              p.room_id == ^room_id and p.user_id == ^scope.user.id and
                p.status in ["waiting", "running", "finished", "refunded"]
        )

      {:ok,
       %{
         room: room,
         quote_id: room.id,
         occupancy: occupancy(room.id),
         wallet: overview.wallet,
         participation: own,
         current_participation: active(scope.user.id),
         connected_count: connected_count(room.id),
         ready_count:
           Repo.aggregate(
             from(p in Participation,
               where: p.room_id == ^room.id and p.status in ["waiting", "running"] and p.ready
             ),
             :count
           ),
         match: Repo.get_by(Match, room_id: room.id),
         roster_size:
           Repo.aggregate(
             from(p in Participation, where: p.room_id == ^room.id and p.status == "running"),
             :count
           ),
         availability: availability(room.game_key)
       }}
    else
      nil -> {:error, :not_found}
      error -> error
    end
  end

  @doc "Coherent, read-only room view authorized by a current session and pinned admission."
  def snapshot(token, room_id, participation_id \\ :any),
    do: Juegamuchachon.Rooms.Snapshot.read(token, room_id, participation_id)

  def join(scope, room_id, attrs) do
    command(scope, room_id, attrs, ~w(operation_id quote_id), fn wallet, room, operation_id ->
      cond do
        not Accounts.User.username_complete?(Repo.get!(Accounts.User, wallet.user_id)) ->
          {:error, :username_required}

        attrs["quote_id"] != room.id ->
          {:error, :quote_mismatch}

        op = Repo.get(Operation, operation_id) ->
          replay(op, wallet, room, "room_reservation", :join_operation_id)

        not match?({:ok, _}, Juegamuchachon.Games.Contracts.freeze(room)) ->
          {:error, :unsupported_contract}

        room.game_key in ["snake-primitive", "rebulu", "que-bolas"] and
            is_nil(Juegamuchachon.GameRuntime.boot_id()) ->
          {:error, :competition_disabled}

        not admission_enabled?(room.game_key) ->
          {:error, :competition_disabled}

        room.status != "waiting" ->
          {:error, :room_unavailable}

        active(wallet.user_id) ->
          {:error, :already_participating}

        occupancy(room.id) >= room.max_players ->
          {:error, :room_full}

        wallet.available_minor < room.entry_minor ->
          {:error, :insufficient_funds}

        total(wallet) + room.entry_minor * (room.max_players - 1) > Money.max_minor() ->
          {:error, :insufficient_capacity}

        true ->
          reserve(wallet, room, operation_id)
      end
    end)
  end

  def leave(scope, room_id, attrs) do
    command(scope, room_id, attrs, ~w(operation_id), fn wallet, room, operation_id ->
      case Repo.get(Operation, operation_id) do
        nil when room.status == "running" ->
          {:error, :already_started}

        nil ->
          case Repo.one(
                 from p in Participation,
                   where: p.room_id == ^room.id and p.user_id == ^wallet.user_id,
                   order_by: [desc: p.sequence],
                   limit: 1
               ) do
            nil ->
              {:error, :not_participant}

            %Participation{status: status} when status in ["running", "finished", "refunded"] ->
              {:error, :already_started}

            %Participation{status: status} when status in ["left", "cancelled"] ->
              {:error, :already_left}

            participation ->
              release(wallet, room, participation, operation_id, "left", "room_release")
          end

        op ->
          replay(op, wallet, room, "room_release", :leave_operation_id)
      end
    end)
  end

  def cancel_fixture_room(room_id) do
    with_room(room_id, [], &cancel_waiting_locked/1, false)
  end

  defp cancel_waiting_locked(room) do
    case room.status do
      "cancelled" ->
        {:ok, room}

      "waiting" ->
        Repo.all(
          from(p in Participation,
            where: p.room_id == ^room.id and p.status == "waiting",
            order_by: p.user_id
          )
        )
        |> Enum.each(fn p ->
          {:ok, _} =
            release(
              lock_wallet!(p.user_id),
              room,
              p,
              Ecto.UUID.generate(),
              "cancelled",
              "room_cancellation"
            )
        end)

        ids = Repo.all(from p in Participation, where: p.room_id == ^room.id, select: p.id)
        Repo.delete_all(from c in Connection, where: c.participation_id in ^ids)
        Repo.update(Ecto.Changeset.change(room, status: "cancelled", countdown_deadline: nil))

      _ ->
        {:error, :already_started}
    end
  end

  @doc "Register one real owned connection, never a spectator or client-selected account."
  def connect(token, room_id) do
    with :ok <- enabled(), {:ok, session} <- session(token) do
      result =
        with_room(
          room_id,
          [session.user.id],
          fn room ->
            with {:ok, fresh} <- session(token),
                 %Participation{} = p <- active_in_room(fresh.user.id, room.id) do
              if Repo.aggregate(from(c in Connection, where: c.participation_id == ^p.id), :count) <
                   8 do
                conn =
                  Repo.insert!(%Connection{
                    participation_id: p.id,
                    session_token_id: fresh.id,
                    expires_at: DateTime.add(Clock.utc_now(), 30, :second)
                  })

                p = Repo.update!(Ecto.Changeset.change(p, connected_once: true))
                {:ok, %{connection: conn, participation: p}}
              else
                {:error, :connection_limit}
              end
            else
              nil -> {:error, :not_participant}
              error -> error
            end
          end,
          true,
          session.id
        )

      case result do
        {:ok, %{connection: conn}} ->
          case Juegamuchachon.Rooms.Runtime.track(conn.id, self()) do
            :ok ->
              result

            _ ->
              disconnect(conn.id)
              {:error, :temporarily_unavailable}
          end

        _ ->
          result
      end
    end
  end

  def ready(token, connection_id, attrs) do
    with :ok <- enabled(),
         :ok <- shape(attrs, ~w(ready)),
         true <- attrs["ready"] in ["true", "false"],
         {:ok, session} <- session(token),
         {:ok, _} <- uuid(connection_id),
         %Connection{} = conn <- Repo.get(Connection, connection_id),
         %Participation{user_id: owner} = p <- Repo.get(Participation, conn.participation_id),
         :ok <- owns_connection(owner, session.user.id),
         :ok <- ready_limit(owner) do
      with_room(
        p.room_id,
        [owner],
        fn room ->
          with {:ok, fresh} <- session(token),
               %Connection{session_token_id: id} <- Repo.get(Connection, connection_id),
               true <- id == fresh.id do
            if room.status == "waiting" do
              p = Repo.get!(Participation, p.id)

              {:ok,
               %{
                 participation:
                   Repo.update!(Ecto.Changeset.change(p, ready: attrs["ready"] == "true"))
               }}
            else
              {:error, :already_started}
            end
          else
            false -> {:error, :not_connected}
            nil -> {:error, :not_connected}
            error -> error
          end
        end,
        true,
        session.id
      )
    else
      false -> {:error, :invalid_request}
      nil -> {:error, :not_connected}
      error -> error
    end
  end

  def heartbeat(token, connection_id) do
    with :ok <- enabled(),
         {:ok, session} <- session(token),
         {:ok, _} <- uuid(connection_id),
         %Connection{} = conn <- Repo.get(Connection, connection_id),
         %Participation{user_id: owner} = p <- Repo.get(Participation, conn.participation_id),
         true <- owner == session.user.id do
      with_room(
        p.room_id,
        [owner],
        fn _room ->
          with {:ok, fresh} <- session(token),
               %Connection{session_token_id: id} = current <- Repo.get(Connection, connection_id),
               true <- id == fresh.id do
            {:ok,
             Repo.update!(
               Ecto.Changeset.change(current,
                 expires_at: DateTime.add(Clock.utc_now(), 30, :second)
               )
             )}
          else
            nil -> {:error, :not_connected}
            false -> {:error, :not_connected}
            error -> error
          end
        end,
        true,
        session.id
      )
    else
      nil -> {:error, :not_connected}
      false -> {:error, :not_connected}
      error -> error
    end
  end

  @doc "Backend transport callback; no browser endpoint accepts a connection identity."
  def disconnect(connection_id) do
    with :ok <- enabled(), {:ok, _} <- uuid(connection_id) do
      case Repo.get(Connection, connection_id) do
        nil ->
          {:ok, :gone}

        conn ->
          p = Repo.get!(Participation, conn.participation_id)

          with_room(
            p.room_id,
            [],
            fn room ->
              Repo.delete_all(from c in Connection, where: c.id == ^connection_id)
              {:ok, room}
            end,
            false
          )
      end
    end
  end

  @doc "Server clock boundary; accepts no client deadline or outcome."
  def tick(room_id), do: with_room(room_id, [], &{:ok, &1})

  def tick_all do
    with :ok <- enabled() do
      Repo.all(
        from r in Room, where: r.status in ["waiting", "running"], limit: 100, select: r.id
      )
      |> Enum.each(&tick/1)

      :ok
    end
  end

  @doc false
  def reset_connections do
    with :ok <- enabled() do
      Repo.transact(fn ->
        lock_settings!()
        Repo.delete_all(Connection)
        {:ok, :cleared}
      end)

      tick_all()
    end
  end

  defp command(scope, room_id, attrs, keys, action) do
    with :ok <- enabled(),
         :ok <- shape(attrs, keys),
         {:ok, _} <- uuid(room_id),
         {:ok, id} <- uuid(attrs["operation_id"]),
         {:ok, _} <- eligible(scope) do
      with_room(room_id, [scope.user.id], fn room ->
        with {:ok, _} <- eligible(scope), do: action.(lock_wallet!(scope.user.id), room, id)
      end)
    end
  end

  defp with_room(room_id, extra_users, fun, before_action \\ true, session_id \\ nil) do
    with :ok <- enabled(), {:ok, _} <- uuid(room_id) do
      result =
        Repo.transact(fn ->
          lock_settings!()

          case enabled_room(room_id) do
            nil ->
              {:error, :not_found}

            room ->
              # Match account recovery's User-before-Token order. No lease is
              # touched until all affected users and wallets are locked in order.
              users =
                Repo.all(
                  from p in Participation,
                    where: p.room_id == ^room.id and p.status in ["waiting", "running"],
                    select: p.user_id
                )

              users = Enum.sort(Enum.uniq(users ++ extra_users))

              Repo.all(
                from u in Accounts.User,
                  where: u.id in ^users,
                  order_by: u.id,
                  lock: "FOR KEY SHARE"
              )

              Enum.each(users, &lock_wallet!/1)

              if session_id,
                do:
                  Repo.one(
                    from t in Accounts.UserToken,
                      where: t.id == ^session_id,
                      lock: "FOR KEY SHARE"
                  )

              original_status = room.status
              before = signature(room)
              room = if before_action, do: reconcile_locked(room, extra_users), else: room
              reply = fun.(room)
              room = reconcile_locked(Repo.get!(Room, room.id), extra_users)
              after_state = signature(room)
              users = Enum.uniq(before.users ++ after_state.users ++ extra_users)

              {:ok,
               %{
                 reply: refresh_reply(reply, room),
                 changed: before != after_state,
                 users: users,
                 launch:
                   if(original_status == "waiting" and room.status == "running",
                     do: Repo.get_by!(Match, room_id: room.id).id
                   )
               }}
          end
        end)

      case result do
        {:ok, %{reply: reply, changed: changed, users: users, launch: launch}} ->
          if launch, do: Juegamuchachon.GameRuntime.launch(launch)

          if changed do
            Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "rooms:integration", :rooms_updated)

            Enum.each(
              users,
              &Phoenix.PubSub.broadcast(Juegamuchachon.PubSub, "wallet:#{&1}", :wallet_updated)
            )
          end

          reply

        error ->
          error
      end
    end
  end

  defp refresh_reply({:ok, %{participation: %Participation{} = p} = outcome}, room) do
    {:ok,
     Map.merge(outcome, %{
       participation: Repo.get!(Participation, p.id),
       wallet: Repo.get!(Wallet, p.user_id),
       room: room
     })}
  end

  defp refresh_reply({:ok, %Room{}}, room), do: {:ok, room}
  defp refresh_reply(reply, _room), do: reply

  defp signature(room) do
    ps =
      Repo.all(
        from p in Participation,
          where: p.room_id == ^room.id and p.status in ["waiting", "running"],
          order_by: p.user_id,
          select: {p.id, p.user_id, p.status, p.ready}
      )

    ids =
      Repo.all(
        from c in Connection,
          join: p in Participation,
          on: p.id == c.participation_id,
          where: p.room_id == ^room.id,
          order_by: c.id,
          select: c.id
      )

    %{
      status: room.status,
      deadline: room.countdown_deadline,
      participants: ps,
      connections: ids,
      users: Enum.map(ps, &elem(&1, 1))
    }
  end

  defp reconcile_locked(%{status: "waiting"} = room, extra_users) do
    if admission_enabled?(room.game_key) do
      reconcile_active_locked(room, extra_users)
    else
      {:ok, cancelled} = cancel_waiting_locked(room)
      cancelled
    end
  end

  defp reconcile_locked(room, extra_users), do: reconcile_active_locked(room, extra_users)

  defp reconcile_active_locked(room, extra_users) do
    now = Clock.utc_now()

    stale =
      from c in Connection,
        join: p in Participation,
        on: p.id == c.participation_id,
        left_join: t in Accounts.UserToken,
        on: t.id == c.session_token_id,
        left_join: u in subquery(Accounts.User.verified_users_query()),
        on: u.id == t.user_id,
        where:
          p.room_id == ^room.id and
            (c.expires_at <= ^now or is_nil(t.id) or t.context != "session" or
               t.inserted_at <= ^DateTime.add(now, -14 * 86400, :second) or is_nil(u.id) or
               is_nil(u.terms_accepted_at) or is_nil(u.username) or
               is_nil(u.terms_version) or u.terms_version == "" or u.id != p.user_id),
        select: c.id

    Repo.delete_all(from c in Connection, where: c.id in subquery(stale))

    participants =
      Repo.all(
        from p in Participation,
          where: p.room_id == ^room.id and p.status in ["waiting", "running"],
          order_by: p.user_id
      )

    (Enum.map(participants, & &1.user_id) ++ extra_users)
    |> Enum.uniq()
    |> Enum.sort()
    |> Enum.each(&lock_wallet!/1)

    if room.status == "waiting" do
      Enum.each(participants, fn p ->
        has_connection = Repo.exists?(from c in Connection, where: c.participation_id == ^p.id)

        if (p.connected_once and not has_connection) or
             (not p.connected_once and DateTime.compare(p.connect_by, now) != :gt) do
          {:ok, _} =
            release(
              lock_wallet!(p.user_id),
              room,
              p,
              Ecto.UUID.generate(),
              "left",
              "room_release"
            )
        end
      end)

      remaining =
        Repo.all(
          from p in Participation,
            where: p.room_id == ^room.id and p.status == "waiting",
            order_by: p.user_id
        )

      count = connected_count(room.id)

      connected =
        if room.game_key in ["rebulu", "que-bolas"],
          do:
            Enum.filter(remaining, fn p ->
              Repo.exists?(from c in Connection, where: c.participation_id == ^p.id)
            end),
          else: remaining

      cond do
        count < 2 ->
          if room.countdown_deadline,
            do: Repo.update!(Ecto.Changeset.change(room, countdown_deadline: nil)),
            else: room

        true ->
          room =
            if room.countdown_deadline,
              do: room,
              else:
                Repo.update!(
                  Ecto.Changeset.change(room,
                    countdown_deadline: DateTime.add(now, room.start_after_seconds, :second)
                  )
                )

          if if(room.game_key in ["rebulu", "que-bolas"],
               do: count == room.max_players,
               else: length(remaining) == room.max_players
             ) or
               (length(connected) == length(remaining) and Enum.all?(connected, & &1.ready)) or
               DateTime.compare(room.countdown_deadline, now) != :gt,
             do: start_connected_locked(room, remaining, connected, now),
             else: room
      end
    else
      room
    end
  end

  defp start_connected_locked(%{game_key: key} = room, remaining, connected, now)
       when key in ["rebulu", "que-bolas"] do
    # Capture once under the admission gate. A later process loss is recoverable;
    # a missing birth here must never commit an unusable match or its entries.
    with %{runtime_boot_id: boot, contract: contract} = birth when not is_nil(boot) <-
           Juegamuchachon.GameRuntime.birth(room),
         true <- Juegamuchachon.Games.Contracts.valid?(contract, room) do
      Enum.each(remaining -- connected, fn p ->
        {:ok, _} =
          release(lock_wallet!(p.user_id), room, p, Ecto.UUID.generate(), "left", "room_release")
      end)

      start_locked(room, connected, now, birth)
    else
      _ -> room
    end
  end

  defp start_connected_locked(room, remaining, _connected, now),
    do: start_locked(room, remaining, now)

  defp start_locked(room, participants, now),
    do: start_locked(room, participants, now, Juegamuchachon.GameRuntime.birth(room))

  defp start_locked(room, participants, now, birth) do
    match =
      Repo.insert!(
        struct(
          Match,
          Map.merge(
            %{
              room_id: room.id,
              started_at: now,
              capacity_minor: room.entry_minor * room.max_players
            },
            birth
          )
        )
      )

    Enum.each(participants, fn p ->
      wallet = lock_wallet!(p.user_id)
      id = Ecto.UUID.generate()
      {:ok, _} = operation(p.user_id, id, "room_commit", room.entry_minor)

      Repo.update!(
        Ecto.Changeset.change(wallet,
          reserved_minor: wallet.reserved_minor - room.entry_minor,
          incoming_capacity_minor: wallet.incoming_capacity_minor + room.entry_minor
        )
      )

      Repo.update!(
        Ecto.Changeset.change(p, status: "running", match_id: match.id, commit_operation_id: id)
      )

      Repo.insert_all(Entry, [
        %{
          operation_id: id,
          account: "user:#{p.user_id}:reserved",
          delta_minor: -room.entry_minor,
          inserted_at: now
        },
        %{
          operation_id: id,
          account: "match:#{match.id}:pot",
          delta_minor: room.entry_minor,
          inserted_at: now
        }
      ])
    end)

    Repo.update!(
      Ecto.Changeset.change(room, status: "running", started_at: now, countdown_deadline: nil)
    )
  end

  defp connected_count(room_id) do
    Repo.one(
      from p in Participation,
        join: c in Connection,
        on: c.participation_id == p.id,
        where: p.room_id == ^room_id and p.status in ["waiting", "running"],
        select: count(p.id, :distinct)
    )
  end

  defp active_in_room(user, room),
    do:
      Repo.one(
        from p in Participation,
          where: p.user_id == ^user and p.room_id == ^room and p.status in ["waiting", "running"]
      )

  defp owns_connection(owner, owner), do: :ok
  defp owns_connection(_, _), do: {:error, :not_connected}

  defp ready_limit(owner),
    do: if(RateLimit.allow?({:room_ready, owner}, 60), do: :ok, else: {:error, :rate_limited})

  @doc false
  def connection_ids do
    with :ok <- enabled(), do: {:ok, Repo.all(from c in Connection, limit: 9600, select: c.id)}
  end

  defp session(token) when is_binary(token) and byte_size(token) == 32 do
    with {user, _} <- Accounts.get_user_by_session_token(token),
         true <- Accounts.User.eligible?(user),
         true <- Accounts.User.username_complete?(user),
         %Accounts.UserToken{} = row <-
           Repo.get_by(Accounts.UserToken, token: token, context: "session") do
      {:ok, %{id: row.id, user: user}}
    else
      _ -> {:error, :ineligible}
    end
  end

  defp session(_), do: {:error, :ineligible}

  defp reserve(wallet, room, id) do
    with {:ok, _} <- operation(wallet.user_id, id, "room_reservation", room.entry_minor) do
      wallet =
        Repo.update!(
          Ecto.Changeset.change(wallet,
            available_minor: wallet.available_minor - room.entry_minor,
            reserved_minor: wallet.reserved_minor + room.entry_minor,
            incoming_capacity_minor:
              wallet.incoming_capacity_minor + room.entry_minor * (room.max_players - 1)
          )
        )

      participation =
        Repo.insert!(%Participation{
          room_id: room.id,
          user_id: wallet.user_id,
          join_operation_id: id,
          connect_by: DateTime.add(Clock.utc_now(), 30, :second)
        })

      ledger(id, wallet.user_id, -room.entry_minor)
      {:ok, %{participation: participation, wallet: wallet}}
    end
  end

  defp release(wallet, room, participation, id, status, kind) do
    with {:ok, _} <- operation(wallet.user_id, id, kind, room.entry_minor) do
      wallet =
        Repo.update!(
          Ecto.Changeset.change(wallet,
            available_minor: wallet.available_minor + room.entry_minor,
            reserved_minor: wallet.reserved_minor - room.entry_minor,
            incoming_capacity_minor:
              wallet.incoming_capacity_minor - room.entry_minor * (room.max_players - 1)
          )
        )

      Repo.delete_all(from c in Connection, where: c.participation_id == ^participation.id)

      participation =
        Repo.update!(Ecto.Changeset.change(participation, status: status, leave_operation_id: id))

      ledger(id, wallet.user_id, room.entry_minor)
      {:ok, %{participation: participation, wallet: wallet}}
    end
  end

  defp operation(user_id, id, kind, amount) do
    now = DateTime.utc_now(:second)

    case Repo.insert_all(
           Operation,
           [
             %{
               id: id,
               user_id: user_id,
               kind: kind,
               status: "completed",
               amount_minor: amount,
               currency: "VES_TEST",
               inserted_at: now,
               updated_at: now
             }
           ],
           on_conflict: :nothing,
           conflict_target: :id
         ) do
      {1, _} -> {:ok, id}
      {0, _} -> {:error, :operation_conflict}
    end
  end

  defp replay(
         %Operation{user_id: owner, kind: kind, id: id},
         %{user_id: owner} = wallet,
         room,
         kind,
         field
       ) do
    case Repo.one(
           from p in Participation,
             where: field(p, ^field) == ^id and p.room_id == ^room.id and p.user_id == ^owner
         ) do
      nil -> {:error, :operation_conflict}
      participation -> {:ok, %{participation: participation, wallet: wallet}}
    end
  end

  defp replay(_, _, _, _, _), do: {:error, :operation_conflict}

  defp ledger(id, user_id, available_delta) do
    now = DateTime.utc_now(:second)

    Repo.insert_all(Entry, [
      %{
        operation_id: id,
        account: "user:#{user_id}:available",
        delta_minor: available_delta,
        inserted_at: now
      },
      %{
        operation_id: id,
        account: "user:#{user_id}:reserved",
        delta_minor: -available_delta,
        inserted_at: now
      }
    ])
  end

  defp active(id),
    do:
      Repo.one(
        from p in Participation, where: p.user_id == ^id and p.status in ["waiting", "running"]
      )

  defp occupancy(id),
    do:
      Repo.aggregate(
        from(p in Participation, where: p.room_id == ^id and p.status in ["waiting", "running"]),
        :count
      )

  defp total(w), do: w.available_minor + w.reserved_minor + w.incoming_capacity_minor

  defp lock_wallet!(id),
    do: Repo.one!(from w in Wallet, where: w.user_id == ^id, lock: "FOR UPDATE")

  @doc false
  def lock_gate! do
    unless Repo.in_transaction?(), do: raise("Room gate requires a transaction")
    lock_settings!()
  end

  defp lock_settings! do
    Repo.insert!(%Settings{id: 1}, on_conflict: :nothing, conflict_target: :id)
    Repo.one!(from s in Settings, where: s.id == 1, lock: "FOR UPDATE")
  end

  defp eligible(%Scope{user: %{id: id}} = scope) when is_integer(id), do: Wallets.overview(scope)
  defp eligible(_), do: {:error, :ineligible}
  defp enabled, do: if(enabled?(), do: :ok, else: {:error, :fixture_disabled})

  defp gated_fixture(fun) do
    if Integration.enabled?("internal-integration"), do: fun.(), else: {:error, :fixture_disabled}
  end

  # Resolve the room identity separately from supported executable rules. Old
  # metadata-only offers still allow owned replays and release of reservations.
  defp enabled_room(id) do
    case Repo.get(Room, id) do
      %Room{} = room -> if Integration.enabled?(room), do: room
      _ -> nil
    end
  end

  defp uuid(value) do
    case Ecto.UUID.cast(value) do
      {:ok, value} -> {:ok, value}
      _ -> {:error, :invalid_request}
    end
  end

  defp shape(attrs, keys) when is_map(attrs) do
    if Map.keys(attrs) |> Enum.sort() == Enum.sort(keys) and
         Enum.all?(Map.values(attrs), &(is_binary(&1) and byte_size(&1) <= 64)),
       do: :ok,
       else: {:error, :invalid_request}
  end

  defp shape(_, _), do: {:error, :invalid_request}
end
