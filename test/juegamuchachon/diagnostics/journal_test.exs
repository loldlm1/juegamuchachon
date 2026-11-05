defmodule Juegamuchachon.Diagnostics.JournalTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Diagnostics
  alias Juegamuchachon.Diagnostics.Journal

  setup do
    directory =
      Path.join(System.tmp_dir!(), "game-incidents-#{System.unique_integer([:positive])}")

    File.mkdir_p!(directory)
    File.chmod!(directory, 0o700)
    on_exit(fn -> File.rm_rf!(directory) end)

    %{
      directory: directory,
      context: %{
        game: "snake-primitive",
        game_release: "0.2.0",
        mode: "practice",
        run_id: Diagnostics.id()
      }
    }
  end

  test "safe versioned observations survive journal replacement and exclude supplied secrets", %{
    directory: directory,
    context: context
  } do
    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    assert :ok = Diagnostics.record(context, "mount", %{}, journal)

    assert :dropped =
             Diagnostics.record(
               context,
               "render_failed",
               %{message: "password=secret", cookie: "secret"},
               journal
             )

    assert {:ok, [event]} = Journal.export(journal)
    assert event["schema"] == "game-incident-v1"
    assert event["source"] == "server"
    assert event["causality"] == "observation_only"
    assert event["run_id"] == context.run_id
    refute Jason.encode!(event) =~ "secret"
    GenServer.stop(journal)
    {:ok, replacement} = Journal.start_link(directory: directory, name: nil)
    assert {:ok, [^event]} = Journal.export(replacement)
    assert Bitwise.band(File.stat!(directory).mode, 0o777) == 0o700

    for name <- File.ls!(directory),
        do: assert(Bitwise.band(File.lstat!(Path.join(directory, name)).mode, 0o777) == 0o600)

    GenServer.stop(replacement)
  end

  test "retention and total bytes evict oldest segments before writing", %{
    directory: directory,
    context: context
  } do
    {:ok, clock} = Agent.start_link(fn -> 2_000_000 end)

    {:ok, journal} =
      Journal.start_link(
        directory: directory,
        name: nil,
        clock: fn -> Agent.get(clock, & &1) end,
        max_bytes: 1800,
        segment_bytes: 600,
        retention_ms: 1000
      )

    for _ <- 1..8, do: Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, retained} = Journal.export(journal)
    assert length(retained) in 1..4
    assert total_bytes(directory) <= 1800
    Agent.update(clock, &(&1 + 1001))
    assert {:ok, []} = Journal.export(journal)
    assert total_bytes(directory) == 0
    GenServer.stop(journal)
  end

  test "bounded queue and global producer budget drop without waiting for filesystem", %{
    directory: directory,
    context: context
  } do
    {:ok, journal} =
      Journal.start_link(directory: directory, name: nil, admission_clock: fn -> 0 end)

    :sys.suspend(journal)
    results = for _ <- 1..1000, do: Diagnostics.record(context, "mount", %{}, journal)
    assert Enum.count(results, &(&1 == :ok)) == 250
    assert {:message_queue_len, count} = Process.info(journal, :message_queue_len)
    assert count <= 256
    :sys.resume(journal)
    assert await_empty_queue(journal, 30_000)
    assert Process.alive?(journal)
    assert {:ok, events} = Journal.export(journal, limit: 1000, max_bytes: 1_000_000)
    assert length(events) == 250
    GenServer.stop(journal)
    assert :dropped = Diagnostics.record(context, "mount", %{}, journal)
  end

  test "unavailable storage stays alive and does not interrupt producers", %{
    directory: directory,
    context: context
  } do
    bad = Path.join(directory, "missing/parent")
    {:ok, journal} = Journal.start_link(directory: bad, name: nil)
    assert :ok = Diagnostics.record(context, "worker_failed", %{}, journal)
    assert {:ok, []} = Journal.export(journal)
    assert Process.alive?(journal)
    GenServer.stop(journal)
  end

  test "foreign permissions, symlinks and unsafe paths fail closed", %{
    directory: directory,
    context: context
  } do
    link = directory <> "-link"
    File.ln_s!(directory, link)
    on_exit(fn -> File.rm(link) end)
    {:ok, journal} = Journal.start_link(directory: link, name: nil)
    Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, []} = Journal.export(journal)
    GenServer.stop(journal)
    File.chmod!(directory, 0o755)
    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, []} = Journal.export(journal)
    GenServer.stop(journal)
  end

  test "corrupt, oversized and partial records never escape bounded export", %{
    directory: directory,
    context: context
  } do
    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, [_]} = Journal.export(journal)
    GenServer.stop(journal)
    [file] = File.ls!(directory)

    File.write!(
      Path.join(directory, file),
      "{bad\n" <> String.duplicate("x", 5000) <> "\n{\"cookie\":\"secret\"}\n{",
      [:append]
    )

    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    assert {:ok, [_]} = Journal.export(journal, limit: 1, max_bytes: 2048)
    assert {:error, :invalid_options} = Journal.export(journal, limit: 1001)
    assert {:error, :invalid_options} = Journal.export(journal, run_id: "arbitrary raw url")
    GenServer.stop(journal)
  end

  test "detailed traces require a short bounded operator window", %{
    directory: directory,
    context: context
  } do
    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    assert :dropped = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    assert :ok = Journal.trace_window(journal, context.run_id, 30_000, 3)
    assert :error = Journal.trace_window(journal, context.run_id, 30_001, 3)
    assert :ok = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    assert :ok = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    assert :ok = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    assert :dropped = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    assert {:ok, events} = Journal.export(journal)
    assert length(events) == 3
    GenServer.stop(journal)
  end

  test "queue stays bounded over multiple rate windows and tracing metadata expires", %{
    directory: directory,
    context: context
  } do
    clock = :atomics.new(1, [])

    {:ok, journal} =
      Journal.start_link(
        directory: directory,
        name: nil,
        admission_clock: fn -> :atomics.get(clock, 1) end
      )

    :sys.suspend(journal)

    for second <- 0..2 do
      :atomics.put(clock, 1, second * 1000)
      for _ <- 1..100, do: Diagnostics.record(context, "mount", %{}, journal)
    end

    assert {:message_queue_len, 256} = Process.info(journal, :message_queue_len)
    :sys.resume(journal)
    # Admission is asynchronous. Wait for this deliberately suspended fixture's
    # bounded queue to drain before exercising the unchanged 5-second export API.
    assert await_empty_queue(journal, 30_000)
    assert Process.alive?(journal)
    assert {:ok, events} = Journal.export(journal, limit: 1000)
    assert length(events) <= 256
    assert :ok = Journal.trace_window(journal, context.run_id, 1, 1)
    Process.sleep(3)
    assert :dropped = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    for _ <- 1..64, do: assert(:ok = Journal.trace_window(journal, Diagnostics.id(), 1000, 1))
    assert :error = Journal.trace_window(journal, Diagnostics.id(), 1000, 1)
    GenServer.stop(journal)
  end

  test "unwritable storage, unsafe segment links and a full configured cap cannot crash recording",
       %{directory: directory, context: context} do
    {:ok, journal} = Journal.start_link(directory: directory, name: nil, max_bytes: 1)
    Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, []} = Journal.export(journal)
    assert Process.alive?(journal)
    GenServer.stop(journal)
    File.chmod!(directory, 0o500)
    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, []} = Journal.export(journal)
    GenServer.stop(journal)
    File.chmod!(directory, 0o700)
    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, [_]} = Journal.export(journal)
    GenServer.stop(journal)
    [name] = File.ls!(directory)
    file = Path.join(directory, name)
    File.rm!(file)
    File.ln_s!("/etc/passwd", file)
    {:ok, journal} = Journal.start_link(directory: directory, name: nil)
    assert {:ok, []} = Journal.export(journal)
    assert Process.alive?(journal)
    GenServer.stop(journal)
  end

  defp await_empty_queue(journal, remaining) do
    case Process.info(journal, :message_queue_len) do
      {:message_queue_len, 0} ->
        true

      {:message_queue_len, _} when remaining > 0 ->
        Process.sleep(10)
        await_empty_queue(journal, remaining - 10)

      _ ->
        false
    end
  end

  defp total_bytes(directory),
    do: Enum.sum(for file <- File.ls!(directory), do: File.stat!(Path.join(directory, file)).size)
end
