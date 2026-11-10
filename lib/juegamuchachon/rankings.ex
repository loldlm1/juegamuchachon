defmodule Juegamuchachon.Rankings do
  @moduledoc "Read-only game-scoped signed settled gains from one environment-local snapshot."
  import Ecto.Query
  alias Juegamuchachon.{Clock, Games, Repo, Rooms}
  alias Juegamuchachon.Accounts.{Scope, User}
  alias Juegamuchachon.Wallets.Operation

  @default_game "snake-primitive"
  @games ["snake-primitive", "rebulu", "que-bolas"]
  @cohort "simulated-chapitas-v1"
  @eligibility %{
    "snake-primitive" => "saved-culebreo-settlement-v1",
    "rebulu" => "saved-rebulu-settlement-v1",
    "que-bolas" => "saved-bolas-settlement-v1"
  }

  def game(nil), do: @default_game
  def game(key) when key in @games, do: key
  def game(_), do: nil

  def period("daily"), do: :daily
  def period("historical"), do: :historical
  def period(_), do: :weekly

  def anchor(value) when is_binary(value) and byte_size(value) == 10 do
    case Date.from_iso8601(value) do
      {:ok, %Date{year: year} = day} when year in 1..9999 -> day
      _ -> nil
    end
  end

  def anchor(_), do: nil

  def read(period, scope, day \\ nil, game_key \\ @default_game)

  def read(period, scope, day, game_key) when game_key in @games do
    Repo.transact(fn -> {:ok, standings(period, scope, day, game_key)} end)
  rescue
    _ in [DBConnection.ConnectionError, Postgrex.Error] -> {:error, :unavailable}
  end

  def read(_, _, _, _), do: {:error, :unsupported_game}

  def standings(period, scope, day \\ nil, game_key \\ @default_game)

  def standings(period, scope, day, game_key)
      when period in [:daily, :weekly, :historical] and game_key in @games do
    cutoff = Clock.utc_now()
    unit = if period == :weekly, do: "week", else: "day"

    # One PostgreSQL statement supplies bounds, snapshot metadata and all saved
    # evidence. Profile/outcome/receipt validation below is pure: there are no
    # further reads that could observe a different settlement snapshot.
    rows =
      Repo.all(
        from(
          b in fragment(
            "(SELECT date_trunc(?::text, LEAST(COALESCE(?::date, today), today)::timestamp) AS local_start, date_trunc(?::text, today::timestamp) AS current_start, statement_timestamp() AT TIME ZONE 'UTC' AS read_at, pg_current_snapshot()::text AS snapshot FROM (SELECT (?::timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'America/Caracas')::date AS today) d)",
            ^unit,
            ^day,
            ^unit,
            ^DateTime.to_naive(cutoff)
          ),
          left_join: m in Rooms.Match,
          on:
            m.status == "settled" and m.finished_at <= ^cutoff and m.settled_at <= ^cutoff and
              fragment("?->>'game_key' = ?", m.contract, ^game_key),
          left_lateral_join:
            f in fragment(
              "(SELECT date_trunc(?::text, ? AT TIME ZONE 'UTC' AT TIME ZONE 'America/Caracas') AS local_start, (? AT TIME ZONE 'UTC' AT TIME ZONE 'America/Caracas')::date AS local_day)",
              ^unit,
              m.finished_at,
              m.finished_at
            ),
          on: true,
          left_join: r in Rooms.Room,
          on: r.id == m.room_id,
          left_join: p in Rooms.Participation,
          on: p.match_id == m.id,
          left_join: u in User,
          on: u.id == p.user_id,
          left_join: c in Operation,
          on: c.id == p.commit_operation_id,
          left_join: s in Operation,
          on: s.id == p.settlement_operation_id,
          select: %{
            first_day: type(fragment("?::date", b.local_start), :date),
            last_day:
              type(
                fragment(
                  "(? + CASE WHEN ? = 'week' THEN interval '1 week' ELSE interval '1 day' END - interval '1 day')::date",
                  b.local_start,
                  ^unit
                ),
                :date
              ),
            starts_at:
              type(
                fragment("(? AT TIME ZONE 'America/Caracas' AT TIME ZONE 'UTC')", b.local_start),
                :utc_datetime_usec
              ),
            ends_at:
              type(
                fragment(
                  "((? + CASE WHEN ? = 'week' THEN interval '1 week' ELSE interval '1 day' END) AT TIME ZONE 'America/Caracas' AT TIME ZONE 'UTC')",
                  b.local_start,
                  ^unit
                ),
                :utc_datetime_usec
              ),
            finished_day: type(f.local_day, :date),
            available_bounds: %{
              first_day: type(fragment("?::date", f.local_start), :date),
              last_day:
                type(
                  fragment(
                    "(? + CASE WHEN ? = 'week' THEN interval '1 week' ELSE interval '1 day' END - interval '1 day')::date",
                    f.local_start,
                    ^unit
                  ),
                  :date
                ),
              starts_at:
                type(
                  fragment(
                    "(? AT TIME ZONE 'America/Caracas' AT TIME ZONE 'UTC')",
                    f.local_start
                  ),
                  :utc_datetime_usec
                ),
              ends_at:
                type(
                  fragment(
                    "((? + CASE WHEN ? = 'week' THEN interval '1 week' ELSE interval '1 day' END) AT TIME ZONE 'America/Caracas' AT TIME ZONE 'UTC')",
                    f.local_start,
                    ^unit
                  ),
                  :utc_datetime_usec
                )
            },
            current_bounds: %{
              first_day: type(fragment("?::date", b.current_start), :date),
              last_day:
                type(
                  fragment(
                    "(? + CASE WHEN ? = 'week' THEN interval '1 week' ELSE interval '1 day' END - interval '1 day')::date",
                    b.current_start,
                    ^unit
                  ),
                  :date
                ),
              starts_at:
                type(
                  fragment(
                    "(? AT TIME ZONE 'America/Caracas' AT TIME ZONE 'UTC')",
                    b.current_start
                  ),
                  :utc_datetime_usec
                ),
              ends_at:
                type(
                  fragment(
                    "((? + CASE WHEN ? = 'week' THEN interval '1 week' ELSE interval '1 day' END) AT TIME ZONE 'America/Caracas' AT TIME ZONE 'UTC')",
                    b.current_start,
                    ^unit
                  ),
                  :utc_datetime_usec
                )
            },
            read_at: type(b.read_at, :utc_datetime_usec),
            snapshot: b.snapshot,
            match: m,
            room: r,
            participation: p,
            username: u.username,
            commit: c,
            settlement: s
          }
        ),
        if(Repo.in_transaction?(), do: [mode: :savepoint], else: [])
      )

    [metadata | _] = rows

    eligible =
      rows
      |> Enum.reject(&is_nil(&1.match))
      |> Enum.group_by(& &1.match.id)
      |> Enum.flat_map(fn {_id, group} -> eligible_match(group, game_key) end)

    history_start = eligible |> Enum.map(&elem(&1, 0)) |> Enum.min(DateTime, fn -> nil end)
    history_end = eligible |> Enum.map(&elem(&1, 0)) |> Enum.max(DateTime, fn -> nil end)
    oldest = Enum.find(rows, &(&1.match && &1.match.finished_at == history_start))
    newest = Enum.find(rows, &(&1.match && &1.match.finished_at == history_end))

    # Anchors select a day/week, never an accounting cutoff. Clamp to the actual
    # validated history and current Caracas period from this same statement.
    bounds =
      cond do
        period == :historical ->
          %{
            first_day: oldest && oldest.finished_day,
            last_day: newest && newest.finished_day,
            starts_at: history_start,
            ends_at: cutoff
          }

        is_nil(oldest) ->
          metadata.current_bounds

        Date.compare(metadata.first_day, oldest.available_bounds.first_day) == :lt ->
          oldest.available_bounds

        true ->
          Map.take(metadata, [:first_day, :last_day, :starts_at, :ends_at])
      end

    step = if period == :weekly, do: 7, else: 1

    previous_day =
      if period != :historical and not is_nil(oldest) and
           Date.compare(bounds.first_day, oldest.available_bounds.first_day) == :gt,
         do: Date.add(bounds.first_day, -step)

    next_day =
      if period != :historical and
           Date.compare(bounds.first_day, metadata.current_bounds.first_day) == :lt,
         do: Date.add(bounds.first_day, step)

    totals =
      eligible
      |> Enum.filter(fn {finish, _, _, _} ->
        period == :historical or
          (DateTime.compare(finish, bounds.starts_at) != :lt and
             DateTime.compare(finish, bounds.ends_at) == :lt)
      end)
      |> Enum.group_by(fn {_, id, _, _} -> id end)
      |> Enum.map(fn {id, entries} ->
        {_, _, username, _} = hd(entries)
        %{user_id: id, username: username, net_minor: Enum.sum(Enum.map(entries, &elem(&1, 3)))}
      end)

    positives =
      totals
      |> Enum.filter(&(&1.net_minor > 0))
      |> Enum.sort_by(
        &{-&1.net_minor, String.downcase(&1.username || ""), &1.username, &1.user_id}
      )
      |> rank()

    own_id =
      case scope do
        %Scope{user: %{id: id}} -> id
        _ -> nil
      end

    own =
      case Enum.find(totals, &(&1.user_id == own_id)) do
        nil ->
          nil

        %{net_minor: net} = entry when net > 0 ->
          ranked_entry = Enum.find(positives, &(&1.user_id == entry.user_id))
          Map.merge(ranked_entry, %{state: :positive, outside_leaders: ranked_entry.order > 10})

        entry ->
          Map.merge(entry, %{
            position: nil,
            order: nil,
            state: if(entry.net_minor == 0, do: :zero, else: :loss),
            outside_leaders: false
          })
      end

    %{
      game_key: game_key,
      cohort: @cohort,
      eligibility: @eligibility[game_key],
      period: period,
      first_day: bounds.first_day,
      last_day: bounds.last_day,
      starts_at: bounds.starts_at,
      ends_at: bounds.ends_at,
      previous_day: previous_day,
      next_day: next_day,
      cutoff: cutoff,
      read_at: metadata.read_at,
      snapshot: metadata.snapshot,
      complete: true,
      history_starts_at: history_start,
      history_ends_at: history_end,
      history_first_day: oldest && oldest.finished_day,
      history_last_day: newest && newest.finished_day,
      positive_count: length(positives),
      eligible_count: length(totals),
      top: Enum.take(positives, 10),
      own: own
    }
  end

  defp rank(entries) do
    {ranked, _, _} =
      entries
      |> Enum.with_index(1)
      |> Enum.reduce({[], nil, nil}, fn {entry, order}, {rows, last, position} ->
        position = if entry.net_minor == last, do: position, else: order

        {[Map.merge(entry, %{position: position, order: order}) | rows], entry.net_minor,
         position}
      end)

    Enum.reverse(ranked)
  end

  defp eligible_match([%{match: match, room: room} | _] = rows, game_key) do
    participants = rows |> Enum.map(& &1.participation) |> Enum.reject(&is_nil/1)
    ids = Enum.map(participants, & &1.user_id)

    with true <- not is_nil(room) and room.game_key == game_key,
         true <-
           not is_nil(match.runtime_started_at) and not is_nil(match.finished_at) and
             not is_nil(match.runtime_instance_id) and not is_nil(match.runtime_boot_id) and
             not is_nil(match.outcome_saved_at) and not is_nil(match.settled_at),
         true <- Games.Contracts.valid?(match.contract, room),
         true <-
           length(ids) in room.min_players..room.max_players and
             length(Enum.uniq(ids)) == length(ids),
         :ok <- Games.Contracts.validate_outcome(match.outcome, match.contract, ids),
         true <-
           DateTime.compare(
             match.finished_at,
             DateTime.add(match.runtime_started_at, match.contract["duration_ms"], :millisecond)
           ) == :eq,
         true <-
           DateTime.compare(match.outcome_saved_at, match.finished_at) != :lt and
             DateTime.compare(match.settled_at, match.outcome_saved_at) != :lt,
         true <- valid_finances?(match, room, participants, rows, game_key) do
      Enum.map(rows, fn %{participation: p, username: username} ->
        {match.finished_at, p.user_id, username, p.prize_minor - room.entry_minor}
      end)
    else
      _ -> []
    end
  end

  defp valid_finances?(match, room, ps, rows, game_key) do
    gross = length(ps) * room.entry_minor
    fee = div(gross * room.fee_basis_points, 10_000)
    pool = gross - fee

    {:ok, {awards, fees}} =
      Games.Contracts.distribution(match.contract, match.outcome, ps, pool, fee, room.entry_minor)

    prizes = Map.new(awards, fn {p, prize} -> {p.user_id, prize} end)
    receipt = match.financial_receipt

    is_map(receipt) and receipt["version"] == 2 and receipt["decision"] == "settled" and
      receipt["game_key"] == game_key and receipt["game_release"] == room.game_release and
      receipt["rules_version"] == match.contract["rules_version"] and
      receipt["payout_version"] == match.contract["payout_version"] and
      receipt["fee_version"] == room.fee_version and
      receipt["fee_basis_points"] == room.fee_basis_points and
      receipt["entry_minor"] == room.entry_minor and receipt["gross_minor"] == gross and
      receipt["fee_minor"] == fee and receipt["pool_minor"] == pool and
      match.capacity_minor == room.entry_minor * room.max_players and
      receipt["capacity_minor"] == match.capacity_minor and
      is_list(receipt["players"]) and length(receipt["players"]) == length(ps) and
      Enum.all?(receipt["players"], &is_map/1) and
      Enum.all?(rows, fn %{participation: p, commit: commit, settlement: settlement} ->
        prize = prizes[p.user_id]

        p.room_id == room.id and p.status == "finished" and p.prize_minor == prize and
          p.net_minor == prize - room.entry_minor and
          valid_operation?(commit, "room_commit", p.user_id, room.entry_minor) and
          valid_operation?(settlement, "match_settlement", p.user_id, room.entry_minor) and
          settlement.parent_id == commit.id and
          Enum.find(receipt["players"], &(&1["user_id"] == p.user_id)) == %{
            "user_id" => p.user_id,
            "operation_id" => settlement.id,
            "entry_minor" => room.entry_minor,
            "prize_minor" => prize,
            "net_minor" => prize - room.entry_minor,
            "house_fee_minor" => fees[p.user_id]
          }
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
end
