defmodule Juegamuchachon.Benchmarks.Operator do
  @moduledoc "Private scoped fixture preparation/read-back. Never starts the application or a runtime manager."
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Benchmarks, Payments, Repo, Rooms, Wallets}
  alias Accounts.{Scope, User}
  alias Rooms.{Match, Participation, Room}
  alias Wallets.{Entry, Operation, Wallet}
  @mixed_credit_minor 200

  @commands [
    :snake_prepare,
    :snake_candidate_prepare,
    :snake_camera_prepare,
    :snake_display_prepare,
    :snake_open,
    :snake_candidate_open,
    :snake_camera_open,
    :snake_display_open,
    :snake_invariants,
    :snake_candidate_invariants,
    :snake_camera_invariants,
    :snake_display_invariants,
    :snake_cleanup,
    :prepare,
    :open,
    :complete_mixed,
    :invariants,
    :cleanup,
    :metrics,
    :verify_links,
    :verify_owner,
    :verify_open,
    :verify_receipts,
    :verify_complete,
    :verify_snapshot,
    :verify_cleanup
  ]

  def prepare(run_id, profile_name) do
    with :ok <- guard(),
         {:ok, run_id} <- uuid(run_id),
         {:ok, profile} <- profile(profile_name),
         :ok <- policy(profile),
         false <-
           Repo.exists?(from u in User, where: like(u.email, ^"bench-#{run_id}-%@example.test")) do
      Repo.transact(fn ->
        actors =
          for index <- 0..(profile.competitors + profile.lobbies - 1) do
            password = :crypto.strong_rand_bytes(24) |> Base.url_encode64(padding: false)

            {:ok, user} =
              Accounts.register_user(%{
                email: "bench-#{run_id}-#{index}@example.test",
                username:
                  "bench_" <>
                    binary_part(
                      Base.encode16(:crypto.hash(:sha256, "#{run_id}:#{index}"), case: :lower),
                      0,
                      14
                    ),
                password: password,
                accept_terms: true,
                terms_version: User.terms_version()
              })

            # Issue and consume the dedicated isolated verification protocol. No direct
            # confirmed_at/password SQL, session fabrication or owner promotion.
            ref = make_ref()

            {:ok, _} =
              Accounts.deliver_verification_instructions(user, fn token ->
                Process.put(ref, token)
                "https://example.test/users/verify-email/" <> token
              end)

            token = Process.delete(ref)
            authenticated = Accounts.get_user_by_identifier_and_password(user.email, password)
            session = Accounts.generate_user_session_token(authenticated)
            {:ok, user} = Accounts.verify_user_email(token, session)
            Accounts.delete_user_session_token(session)

            funding_id = Ecto.UUID.generate()

            {:ok, %{operation: %{status: "completed"}}} =
              Wallets.recharge(Scope.for_user(user), %{
                "amount" => "100,00",
                "operation_id" => funding_id
              })

            %{
              id: user.id,
              email: user.email,
              password: password,
              index: index,
              funding_operation_id: funding_id
            }
          end

        mixed = List.last(actors)
        credit = Ecto.UUID.generate()
        debit = Ecto.UUID.generate()

        for {id, kind, amount} <-
              if(profile.lobbies == 0,
                do: [],
                else: [
                  {credit, "recharge", @mixed_credit_minor},
                  {debit, "withdrawal", 100}
                ]
              ) do
          {:ok, _} =
            Payments.MockControl.configure(id, %{
              user_id: mixed.id,
              kind: kind,
              amount_minor: amount,
              outcome: "pending"
            })
        end

        {:ok,
         %{
           schema: "jm-benchmark-actors-v1",
           run_id: run_id,
           profile: Map.put(profile, :name, profile_name),
           actors: actors,
           rooms: [],
           mixed:
             if(profile.lobbies == 0,
               do: nil,
               else: %{credit: credit, debit: debit, actor: mixed.index}
             )
         }}
      end)
    else
      true -> {:error, :run_exists}
      error -> error
    end
  end

  # Called only by a private release eval / mix --no-start operator process.
  # All live policy changes must use the existing owner+MFA HTTP path beforehand.
  def run(command, run_id)
      when command in @commands do
    {:ok, result} = execute(command, run_id)
    IO.puts("BENCHMARK_JSON:" <> Jason.encode!(result))
  rescue
    _ ->
      # No raw changeset, token, credentials, SQL params or exception inspection.
      IO.puts("BENCHMARK_JSON:" <> Jason.encode!(%{ok: false, error: "operator_failed"}))
      System.halt(1)
  end

  def execute(command, run_id)
      when command in @commands do
    # Deny production/disabled use BEFORE starting dependencies or any Repo.
    with :ok <- guard(), {:ok, run_id} <- uuid(run_id) do
      {:ok, with_services(fn -> command(command, run_id) end)}
    end
  end

  defp command(action, id)
       when action in [
              :verify_links,
              :verify_owner,
              :verify_open,
              :verify_receipts,
              :verify_complete,
              :verify_snapshot,
              :verify_cleanup
            ] do
    {:ok, result} = Juegamuchachon.Benchmarks.Verification.run(action, id)
    Map.put(result, :ok, true)
  end

  defp command(:snake_prepare, run_id), do: prepare_snake(run_id, "snake12")
  defp command(:snake_candidate_prepare, run_id), do: prepare_snake(run_id, "snake12-feedback")
  defp command(:snake_camera_prepare, run_id), do: prepare_snake(run_id, "snake12-camera")
  defp command(:snake_display_prepare, run_id), do: prepare_snake(run_id, "snake12-display")

  defp command(:snake_open, run_id),
    do: open_snake(run_id, "snake12", "snake-configured-steering-rules-v1")

  defp command(:snake_candidate_open, run_id),
    do: open_snake(run_id, "snake12-feedback", "snake-configured-feedback-rules-v1")

  defp command(:snake_camera_open, run_id),
    do: open_snake(run_id, "snake12-camera", "snake-configured-feedback-rules-v1")

  defp command(:snake_display_open, run_id),
    do: open_snake(run_id, "snake12-display", "snake-configured-feedback-rules-v1")

  defp command(:snake_display_invariants, id),
    do: Juegamuchachon.Benchmarks.SnakeCohort.verify_display(read_manifest(id))

  defp command(:snake_camera_invariants, id),
    do: Juegamuchachon.Benchmarks.SnakeCohort.verify_camera(read_manifest(id))

  defp command(:snake_invariants, id),
    do: Juegamuchachon.Benchmarks.SnakeCohort.verify(read_manifest(id))

  defp command(:snake_candidate_invariants, id),
    do: Juegamuchachon.Benchmarks.SnakeCohort.verify_candidate(read_manifest(id))

  defp command(:snake_cleanup, id) do
    result = Juegamuchachon.Benchmarks.SnakeCohort.cleanup(read_manifest(id))
    if result.ok, do: File.rm!(path(id))
    result
  end

  defp command(:prepare, run_id) do
    # Persist the private ownership record before committing its DB effects.
    # A killed setup cannot commit an unrecorded batch of accounts/rooms.
    {:ok, manifest} =
      Repo.transact(fn ->
        {:ok, manifest} = prepare(run_id, System.get_env("BENCHMARK_PROFILE", "staging50"))
        :ok = write_manifest(run_id, manifest)
        {:ok, manifest}
      end)

    %{ok: true, actors: length(manifest.actors), manifest_path: path(run_id)}
  end

  defp command(:open, run_id) do
    m = read_manifest(run_id)
    {:ok, p} = profile(m["profile"]["name"])
    :ok = policy(p)

    rooms =
      if m["rooms"] == [] do
        {:ok, rooms} =
          Repo.transact(fn ->
            Rooms.lock_gate!()

            if Repo.exists?(from r in Room, where: r.status in ["waiting", "running"]),
              do: Repo.rollback(:window_busy)

            rooms =
              for _ <- 1..2 do
                {:ok, room} = Rooms.open_fixture_room()
                room.id
              end

            :ok = write_manifest(run_id, Map.put(m, "rooms", rooms))

            {:ok, rooms}
          end)

        rooms
      else
        m["rooms"]
      end

    %{ok: true, rooms: rooms}
  end

  defp command(:complete_mixed, run_id) do
    m = read_manifest(run_id)
    {:ok, _} = Payments.MockControl.set_outcome(m["mixed"]["credit"], "completed")
    {:ok, _} = Payments.MockControl.set_outcome(m["mixed"]["debit"], "failed")
    %{ok: true}
  end

  defp command(:invariants, run_id), do: verify(read_manifest(run_id))

  defp command(:metrics, run_id) do
    %{size: size, mode: mode, type: :regular} = File.stat!("/tmp/jm-benchmark-metrics.json")
    true = size <= 65_536 and Bitwise.band(mode, 0o077) == 0
    metrics = File.read!("/tmp/jm-benchmark-metrics.json") |> Jason.decode!()

    true =
      metrics["run_id"] == run_id and metrics["schema"] == "jm-benchmark-metrics-v1" and
        metrics["active"] == true

    %{ok: true, metrics: metrics}
  end

  defp command(:cleanup, run_id) do
    m = read_manifest(run_id)
    ids = owned_ids!(m)
    rooms = m["rooms"]

    {:ok, :cleaned} =
      Repo.transact(fn ->
        Rooms.lock_gate!()

        if Repo.exists?(
             from p in Participation, where: p.room_id in ^rooms and p.user_id not in ^ids
           ),
           do: Repo.rollback(:foreign_participation)

        if Repo.exists?(
             from match in Match,
               where:
                 match.room_id in ^rooms and
                   (match.status not in ["settled", "refunded"] or is_nil(match.financial_receipt))
           ),
           do: Repo.rollback(:still_running)

        # Exact owned room/account IDs only. No blanket table, image or volume prune.
        Repo.delete_all(from r in Room, where: r.id in ^rooms)
        Repo.delete_all(from receipt in Payments.MockTransfer, where: receipt.user_id in ^ids)
        Repo.delete_all(from o in Operation, where: o.user_id in ^ids)
        Repo.delete_all(from w in Wallet, where: w.user_id in ^ids)
        Repo.delete_all(from u in User, where: u.id in ^ids)
        {:ok, :cleaned}
      end)

    File.rm!(path(run_id))
    %{ok: true, removed_accounts: length(ids)}
  end

  @doc "Read-only, guarded verification of an owned fixture cohort; no runtime or financial commands."
  def verify(m) do
    :ok = guard()
    ids = owned_ids!(m)
    rooms = m["rooms"]
    p = m["profile"]
    matches = Repo.all(from match in Match, where: match.room_id in ^rooms)
    true = length(matches) == 2 and Enum.all?(matches, &(&1.status == "settled"))
    operations = Repo.all(from o in Operation, where: o.user_id in ^ids)
    operation_ids = Enum.map(operations, & &1.id)
    entries = Repo.all(from e in Entry, where: e.operation_id in ^operation_ids)

    for {_, legs} <- Enum.group_by(entries, & &1.operation_id),
        do: true = Enum.sum(Enum.map(legs, & &1.delta_minor)) == 0

    competitors = m["actors"] |> Enum.take(p["competitors"]) |> Enum.map(& &1["id"])
    mixed_id = List.last(ids)

    players =
      for match <- matches, reduce: [] do
        players ->
          ps =
            Repo.all(
              from row in Participation, where: row.match_id == ^match.id, order_by: row.user_id
            )

          expected = expected_prizes(match, ps)

          true =
            length(ps) == p["seats"] and
              Enum.all?(
                ps,
                &(&1.status == "finished" and &1.prize_minor == expected[&1.user_id] and
                    &1.net_minor == expected[&1.user_id] - 1000)
              )

          true =
            Enum.count(
              operations,
              &(&1.kind == "match_settlement" and
                  &1.user_id in Enum.map(ps, fn row -> row.user_id end))
            ) == p["seats"]

          true =
            Enum.sum(for e <- entries, e.account == "match:#{match.id}:pot", do: e.delta_minor) ==
              0

          players ++
            Enum.map(ps, fn row ->
              prize = expected[row.user_id]
              receipt = Juegamuchachon.Settlements.owner_receipt(match, row.user_id)

              true =
                {receipt["entry_minor"], receipt["prize_minor"], receipt["net_minor"]} ==
                  {1000, prize, prize - 1000}

              %{
                user_id: row.user_id,
                match_id: match.id,
                prize_minor: prize,
                net_minor: prize - 1000,
                available_minor: 9000 + prize
              }
            end)
      end

    players = Enum.sort_by(players, & &1.user_id)
    true = Enum.map(players, & &1.user_id) == Enum.sort(competitors)
    expected_balances = Map.new(players, &{&1.user_id, &1.available_minor})

    for id <- ids do
      w = Repo.get!(Wallet, id)

      expected =
        cond do
          id in competitors -> Map.fetch!(expected_balances, id)
          id == mixed_id -> 10_000 + @mixed_credit_minor
          true -> 10_000
        end

      true = {w.available_minor, w.reserved_minor, w.incoming_capacity_minor} == {expected, 0, 0}

      if id in competitors do
        true = Enum.count(operations, &(&1.user_id == id and &1.kind == "room_commit")) == 1
        true = Enum.count(operations, &(&1.user_id == id and &1.kind == "match_settlement")) == 1
      end
    end

    true = Repo.get!(Operation, m["mixed"]["credit"]).status == "completed"
    true = Repo.get!(Operation, m["mixed"]["debit"]).status == "failed"
    house = Enum.sum(for e <- entries, e.account == "system:test_house_fee", do: e.delta_minor)
    true = Enum.all?(entries, &(&1.account != "system:test_house_fee" or &1.delta_minor > 0))
    wallets = Repo.all(from w in Wallet, where: w.user_id in ^ids)
    true = house == p["competitors"] * 150

    true =
      Enum.sum(Enum.map(wallets, & &1.available_minor)) + house ==
        length(ids) * 10_000 + @mixed_credit_minor

    %{
      ok: true,
      matches: 2,
      roster_each: p["seats"],
      commits: p["competitors"],
      settlements: p["competitors"],
      contracts: Enum.map(matches, & &1.contract),
      players: players,
      house_minor: house,
      issued_minor: length(ids) * 10_000 + @mixed_credit_minor,
      pot_minor: 0,
      reserved_minor: 0,
      incoming_minor: 0
    }
  end

  # Independent readback from saved scores/contract, not settlement receipts.
  defp expected_prizes(match, ps) do
    alias Juegamuchachon.Games.Contracts
    room = Repo.get!(Room, match.room_id)
    true = Contracts.valid?(match.contract, room)
    :ok = Contracts.validate_outcome(match.outcome, match.contract, Enum.map(ps, & &1.user_id))
    true = match.contract["entry_minor"] == 1000 and match.contract["fee_basis_points"] == 1500
    gross = length(ps) * 1000
    fee = div(gross * 1500, 10000)
    pool = gross - fee
    receipt = match.financial_receipt

    true =
      {receipt["gross_minor"], receipt["fee_minor"], receipt["pool_minor"]} == {gross, fee, pool}

    scores = match.outcome["players"]
    highest = hd(scores)["score"]

    winners =
      case match.contract["payout_version"] do
        "fixture-equal-v1" ->
          Enum.map(ps, & &1.user_id)

        "fixture-highest-score-v1" ->
          for row <- scores, row["score"] == highest, do: row["user_id"]
      end
      |> Enum.sort()

    Map.new(ps, fn p ->
      prize =
        case Enum.find_index(winners, &(&1 == p.user_id)) do
          nil ->
            0

          index ->
            div(pool, length(winners)) + if(index < rem(pool, length(winners)), do: 1, else: 0)
        end

      {p.user_id, prize}
    end)
  end

  defp owned_ids!(m) do
    prefix = "bench-#{m["run_id"]}-"
    actors = m["actors"]
    true = length(actors) in [6, 50]

    Enum.map(actors, fn a ->
      %User{email: email} = Repo.get!(User, a["id"])

      true =
        email == a["email"] and String.starts_with?(email, prefix) and
          String.ends_with?(email, "@example.test")

      a["id"]
    end)
  end

  defp guard do
    adapter = Application.get_env(:juegamuchachon, Juegamuchachon.Mailer)[:adapter]

    if Benchmarks.fixtures_enabled?() and adapter in [Swoosh.Adapters.Local, Swoosh.Adapters.Test] and
         Application.get_env(:juegamuchachon, :payment_adapter, Payments.Mock) == Payments.Mock,
       do: :ok,
       else: {:error, :fixture_disabled}
  end

  defp uuid(id) do
    case Ecto.UUID.cast(id) do
      {:ok, value} -> {:ok, value}
      _ -> {:error, :invalid_run}
    end
  end

  defp prepare_snake(run_id, profile) do
    {:ok, manifest} =
      Repo.transact(fn ->
        {:ok, manifest} = prepare(run_id, profile)
        :ok = write_manifest(run_id, manifest)
        {:ok, manifest}
      end)

    %{ok: true, actors: length(manifest.actors), manifest_path: path(run_id)}
  end

  defp open_snake(run_id, profile, rules) do
    m = read_manifest(run_id)
    :ok = policy(%{seats: 12, rules: rules})
    true = m["profile"]["rules"] == rules
    true = m["profile"]["name"] == profile and m["rooms"] == []

    {:ok, room} =
      Repo.transact(fn ->
        Rooms.lock_gate!()

        if Repo.exists?(from r in Room, where: r.status in ["waiting", "running"]),
          do: Repo.rollback(:window_busy)

        {:ok, room} = Rooms.open_game_room("snake-primitive")

        expected_release =
          Map.fetch!(
            %{
              "snake12" => "0.2.0",
              "snake12-feedback" => "0.5.0",
              "snake12-camera" => "0.5.1",
              "snake12-display" => "0.5.2"
            },
            profile
          )

        true = room.game_release == expected_release
        :ok = write_manifest(run_id, Map.put(m, "rooms", [room.id]))
        {:ok, room}
      end)

    %{ok: true, rooms: [room.id]}
  end

  defp profile("snake12"),
    do:
      {:ok,
       %{
         competitors: 12,
         lobbies: 0,
         seats: 12,
         duration_ms: 300_000,
         rules: "snake-configured-steering-rules-v1",
         input_hz: 5
       }}

  defp profile("snake12-camera"), do: profile("snake12-feedback")
  defp profile("snake12-display"), do: profile("snake12-feedback")

  defp profile("snake12-feedback") do
    {:ok, original} = profile("snake12")
    {:ok, %{original | rules: "snake-configured-feedback-rules-v1"}}
  end

  defp profile("staging50"),
    do:
      {:ok,
       %{
         competitors: 24,
         lobbies: 26,
         seats: 12,
         duration_ms: 90_000,
         rules: "fixture-rules-v1",
         input_hz: 5
       }}

  defp profile("local-smoke") do
    if Application.get_env(:juegamuchachon, :environment) == :test,
      do:
        {:ok,
         %{
           competitors: 4,
           lobbies: 2,
           seats: 2,
           duration_ms: 10_000,
           rules: "fixture-rules-short-v1",
           input_hz: 5
         }},
      else: {:error, :invalid_profile}
  end

  defp profile(_), do: {:error, :invalid_profile}

  defp policy(%{rules: rules})
       when rules in ["snake-configured-steering-rules-v1", "snake-configured-feedback-rules-v1"] do
    gate = Repo.get(Rooms.Settings, 1) || %Rooms.Settings{}
    s = Rooms.GameSettings.get("snake-primitive", gate)

    if Juegamuchachon.Games.Integration.enabled?("snake-primitive") and
         {s.min_players, s.max_players, s.entry_minor, s.fee_basis_points, s.duration_seconds,
          s.rules_version} ==
           {2, 12, 10_000, 1500, 300, rules},
       do: :ok,
       else: {:error, :policy_mismatch}
  end

  defp policy(p) do
    if p.seats == 2 and Application.get_env(:juegamuchachon, :environment) == :test do
      {:ok, _} =
        Rooms.configure_fixture(%{
          max_players: 2,
          max_active_rooms: 2,
          entry_minor: 1000,
          fee_basis_points: 1500,
          fee_version: "fixture-fee-v1",
          rules_version: p.rules
        })
    end

    settings = Rooms.GameSettings.get("internal-integration")

    if {settings.max_active_rooms, settings.min_players, settings.max_players,
        settings.entry_minor, settings.fee_basis_points, settings.fee_version,
        settings.rules_version} ==
         {2, 2, p.seats, 1000, 1500, "fixture-fee-v1", p.rules},
       do: :ok,
       else: {:error, :policy_mismatch}
  end

  defp path(run_id), do: "/tmp/jm-benchmark-#{run_id}.json"

  defp write_manifest(id, manifest) do
    # Create with private mode BEFORE writing credentials. Replace only our path.
    p = path(id)
    {:ok, file} = File.open(p <> ".next", [:write, :binary, :exclusive])
    :ok = File.chmod(p <> ".next", 0o600)

    try do
      :ok = IO.binwrite(file, Jason.encode!(manifest))
    after
      File.close(file)
    end

    File.rename!(p <> ".next", p)
  end

  @doc false
  def valid_saved_profile?(saved) when is_map(saved) and not is_struct(saved) do
    with {:ok, expected} <- profile(saved["name"]) do
      current = Map.new(expected, fn {k, v} -> {Atom.to_string(k), v} end)
      # Historical cohorts retain readback/cleanup. snake_open independently
      # requires the current profile before it can create a new offer.
      accepted =
        if saved["name"] == "snake12",
          do: [current, Map.put(current, "rules", "snake-configured-contact-rules-v1")],
          else: [current]

      Map.delete(saved, "name") in accepted
    else
      _ -> false
    end
  end

  def valid_saved_profile?(_), do: false

  defp read_manifest(id) do
    p = path(id)
    %{size: size, mode: mode, type: :regular} = File.stat!(p)
    true = size <= 65_536 and Bitwise.band(mode, 0o077) == 0
    manifest = File.read!(p) |> Jason.decode!()
    true = manifest["run_id"] == id and manifest["schema"] == "jm-benchmark-actors-v1"
    true = valid_saved_profile?(manifest["profile"])

    manifest
  end

  defp with_services(fun) do
    if Process.whereis(Juegamuchachon.Supervisor),
      do: raise("Operator requires an isolated no-start VM")

    Application.ensure_loaded(:juegamuchachon)
    Logger.configure(level: :error)

    for app <- [:ssl, :ecto_sql, :postgrex, :phoenix_pubsub, :bcrypt_elixir, :swoosh],
        do: {:ok, _} = Application.ensure_all_started(app)

    {:ok, pubsub} =
      Supervisor.start_link([{Phoenix.PubSub, name: Juegamuchachon.PubSub}],
        strategy: :one_for_one
      )

    {:ok, limiter} = Juegamuchachon.RateLimit.start_link()
    config = Application.fetch_env!(:juegamuchachon, Repo) |> Keyword.put(:log, false)
    Application.put_env(:juegamuchachon, Repo, config)

    try do
      {:ok, result, _} = Ecto.Migrator.with_repo(Repo, fn _ -> fun.() end)
      result
    after
      GenServer.stop(limiter)
      Supervisor.stop(pubsub)
    end
  end
end
