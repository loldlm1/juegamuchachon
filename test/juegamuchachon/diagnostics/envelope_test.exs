defmodule Juegamuchachon.Diagnostics.EnvelopeTest do
  use ExUnit.Case, async: false
  alias Juegamuchachon.Diagnostics
  alias Diagnostics.{Envelope, Journal}

  test "fixed schema rejects personal/raw values, unknown enums and invalid bounds" do
    context = %{
      game: "snake-primitive",
      game_release: "0.2.0",
      mode: "practice",
      run_id: Diagnostics.id()
    }

    for {phase, component, reason} <- [
          {"invalid_state", "browser", "invalid_schema"},
          {"worker_timeout", "practice_worker", "timeout"},
          {"auth_rejected", "socket", "rejected"},
          {"channel_closed", "channel", "closed"},
          {"runtime_failed", "runtime", "exception"},
          {"missing_mount", "browser", "missing_element"}
        ] do
      assert {:ok, event} =
               Envelope.build(
                 context,
                 phase,
                 %{duration_ms: 0, queue_ms: 3_600_000, count: 1_000_000},
                 "server"
               )

      assert event["component"] == component
      assert event["reason"] == reason
      assert Envelope.valid?(event)
      refute Envelope.valid?(Map.put(event, "cookie", "private"))
    end

    for attrs <- [
          %{duration_ms: -1},
          %{duration_ms: 3_600_001},
          %{count: 1_000_001},
          %{reason: "raw exception"},
          %{connection_id: "cookie"},
          %{email: "private"}
        ] do
      assert :dropped = Envelope.build(context, "mount", attrs, "browser")
    end

    for change <- [
          %{game: "an email@example.test"},
          %{run_id: "raw url"},
          %{mode: "result"},
          %{rules_version: "raw words"},
          %{match_id: "bad"},
          %{name: "Private"}
        ] do
      assert :dropped = Envelope.build(Map.merge(context, change), "mount", %{}, "server")
    end

    assert :dropped = Envelope.build(context, "raw_exception", %{}, "server")
    assert :dropped = Envelope.build(context, "runtime_failed", %{}, "browser")
    assert :dropped = Envelope.build(nil, "mount", %{}, "server")
    refute Envelope.valid?(nil)
    assert :dropped = Journal.record(:missing_journal, %{cookie: "private"})
    assert {:error, :invalid_options} = Journal.export(max_bytes: 1_000_001)
  end

  test "staging and production are primary runtime identities, independent of benchmark flags" do
    old = Application.get_env(:juegamuchachon, :environment)
    old_revision = Application.get_env(:juegamuchachon, :release_revision)

    on_exit(fn ->
      Application.put_env(:juegamuchachon, :environment, old)
      Application.put_env(:juegamuchachon, :release_revision, old_revision)
    end)

    context = %{
      game: "future-game",
      game_release: "1.2.3",
      mode: "practice",
      run_id: Diagnostics.id()
    }

    for environment <- [:staging, :production] do
      Application.put_env(:juegamuchachon, :environment, environment)
      Application.put_env(:juegamuchachon, :release_revision, "abcdef0123456789")
      assert {:ok, event} = Envelope.build(context, "mount", %{}, "browser")
      assert event["environment"] == Atom.to_string(environment)
      assert event["deployment_release"] == "abcdef0123456789"
    end

    Application.put_env(:juegamuchachon, :environment, :invalid)
    Application.put_env(:juegamuchachon, :release_revision, "private value")
    assert {:ok, event} = Envelope.build(context, "mount", %{}, "server")
    assert event["environment"] == "unknown"
    assert event["deployment_release"] == "unknown"
  end

  test "read-only eval retrieval needs no journal process and never deletes expired reports" do
    directory =
      Path.join(System.tmp_dir!(), "game-readonly-#{System.unique_integer([:positive])}")

    File.mkdir_p!(directory)
    File.chmod!(directory, 0o700)
    old = Application.get_env(:juegamuchachon, :game_incident_directory)

    on_exit(fn ->
      Application.put_env(:juegamuchachon, :game_incident_directory, old)
      File.rm_rf!(directory)
    end)

    Application.put_env(:juegamuchachon, :game_incident_directory, directory)

    context = %{
      game: "snake-primitive",
      game_release: "0.2.0",
      mode: "practice",
      run_id: Diagnostics.id()
    }

    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, [event]} = Journal.export(journal)
    GenServer.stop(journal)
    assert {:ok, [^event]} = Journal.read(run_id: context.run_id, max_bytes: 65_536)
    assert {:ok, []} = Journal.read(run_id: Diagnostics.id())
    assert {:error, :invalid_options} = Journal.read(limit: 1001)
    assert {:error, :unavailable} = Journal.export(:missing_journal)
    assert :dropped = Diagnostics.trace(context, "snapshot_queued")
    Application.put_env(:juegamuchachon, :game_incident_directory, directory <> "-missing")
    assert {:error, :storage_unavailable} = Journal.read()
  end
end
