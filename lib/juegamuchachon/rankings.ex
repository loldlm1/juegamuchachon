defmodule Juegamuchachon.Rankings do
  @moduledoc "Read-only, environment-local settled net gains with public usernames."
  alias Juegamuchachon.{Clock, Repo}
  alias Juegamuchachon.Accounts.Scope

  def period("weekly"), do: :weekly
  def period(_), do: :daily

  def standings(period, scope) when period in [:daily, :weekly] do
    unit = if period == :weekly, do: "week", else: "day"

    own_id =
      case scope do
        %Scope{user: %{id: id}} -> id
        _ -> nil
      end

    # Ecto utc_datetime columns hold UTC in timestamp-without-time-zone fields.
    # Convert explicitly in both directions; never depend on the DB session zone
    # or a fixed Caracas offset. PostgreSQL's IANA weeks start on Monday.
    %{rows: rows} =
      Repo.query!(
        """
        WITH local_period AS (
          SELECT date_trunc($1, $2::timestamp AT TIME ZONE 'UTC' AT TIME ZONE 'America/Caracas') AS starts,
                 CASE WHEN $1 = 'week' THEN interval '1 week' ELSE interval '1 day' END AS span
        ), bounds AS (
          SELECT starts::date AS first_day, (starts + span - interval '1 day')::date AS last_day,
                 starts AT TIME ZONE 'America/Caracas' AT TIME ZONE 'UTC' AS starts,
                 (starts + span) AT TIME ZONE 'America/Caracas' AT TIME ZONE 'UTC' AS ends
          FROM local_period
        ), totals AS (
          SELECT u.id AS user_id, u.username, SUM(p.net_minor) AS net_minor
          FROM matches m
          JOIN room_participations p ON p.match_id = m.id
          JOIN users u ON u.id = p.user_id
          CROSS JOIN bounds b
          WHERE m.status = 'settled' AND m.finished_at >= b.starts AND m.finished_at < b.ends
            AND p.status = 'finished' AND p.settlement_operation_id IS NOT NULL
            AND p.net_minor IS NOT NULL AND u.username IS NOT NULL
          GROUP BY u.id, u.username
        ), ranked AS (
          SELECT *, rank() OVER (ORDER BY net_minor DESC) AS position,
                 row_number() OVER (ORDER BY net_minor DESC, lower(username) COLLATE "C", username COLLATE "C") AS display_order
          FROM totals
        )
        SELECT b.first_day, b.last_day, r.user_id, r.username, r.net_minor, r.position, r.display_order
        FROM bounds b
        LEFT JOIN ranked r ON r.display_order <= 10 OR r.user_id = $3::bigint
        ORDER BY r.display_order
        """,
        [unit, DateTime.to_naive(Clock.utc_now()), own_id]
      )

    [[first_day, last_day | _] | _] = rows

    entries =
      for [_, _, id, username, net, position, order] <- rows, not is_nil(id) do
        # SUM(bigint) returns PostgreSQL numeric. Keep arbitrary-size integers;
        # floats and a bigint cast would lose precision or overflow accumulated net.
        %{
          user_id: id,
          username: username,
          net_minor: Decimal.to_integer(net),
          position: position,
          order: order
        }
      end

    %{
      first_day: first_day,
      last_day: last_day,
      top: Enum.filter(entries, &(&1.order <= 10)),
      own: Enum.find(entries, &(&1.user_id == own_id))
    }
  end
end
