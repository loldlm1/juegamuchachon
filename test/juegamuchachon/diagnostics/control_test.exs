defmodule Juegamuchachon.Diagnostics.ControlTest do
  use ExUnit.Case, async: false
  alias Juegamuchachon.Diagnostics
  alias Diagnostics.{Control, Journal}

  setup do
    base =
      Path.join(System.tmp_dir!(), "game-trace-control-#{System.unique_integer([:positive])}")

    reports = Path.join(base, "reports")
    control = Path.join(base, "control")
    File.mkdir_p!(reports)
    File.chmod!(base, 0o700)
    File.chmod!(reports, 0o700)
    on_exit(fn -> File.rm_rf!(base) end)

    context = %{
      game: "snake-primitive",
      game_release: "0.2.0",
      mode: "practice",
      run_id: Diagnostics.id()
    }

    %{base: base, reports: reports, control: control, context: context}
  end

  test "a second no-start OS process controls the existing journal through bounded private files",
       %{reports: reports, control: control, context: context} do
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: control)
    assert :dropped = Diagnostics.trace(context, "snapshot_queued", %{}, journal)

    script = """
    before = Enum.all?([Juegamuchachon.Supervisor, Juegamuchachon.Repo, Juegamuchachon.Diagnostics.Journal], &(Process.whereis(&1) == nil))
    {:ok, request} = Juegamuchachon.Diagnostics.Control.request_trace(System.fetch_env!("JM_TRACE_RUN"), 1000, 2, directory: System.fetch_env!("JM_TRACE_CONTROL"))
    {:ok, status} = Juegamuchachon.Diagnostics.Control.status(directory: System.fetch_env!("JM_TRACE_CONTROL"))
    after_request = Enum.all?([Juegamuchachon.Supervisor, Juegamuchachon.Repo, Juegamuchachon.Diagnostics.Journal], &(Process.whereis(&1) == nil))
    IO.puts(Jason.encode!(%{pid: System.pid(), before: before, after: after_request, sequence: request.sequence, status_sequence: status["sequence"]}))
    """

    {output, 0} =
      System.cmd(
        System.find_executable("elixir"),
        [
          "-pa",
          Application.app_dir(:juegamuchachon, "ebin"),
          "-pa",
          Application.app_dir(:jason, "ebin"),
          "-e",
          script
        ],
        env: [
          {"ERL_FLAGS", "+S 1:1 +A 1"},
          {"JM_TRACE_RUN", context.run_id},
          {"JM_TRACE_CONTROL", control}
        ],
        stderr_to_stdout: true
      )

    proof = Jason.decode!(String.trim(output))
    assert proof["pid"] != System.pid()
    assert proof["before"] and proof["after"]
    assert proof["sequence"] == 1

    assert eventually(fn ->
             case Control.status(directory: control) do
               {:ok, %{"sequence" => 1, "result" => "applied"}} -> true
               _ -> false
             end
           end)

    assert :ok = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    assert :ok = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    assert :dropped = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    assert {:ok, events} = Journal.export(journal)
    assert length(events) == 2
    assert Enum.all?(events, &(&1["phase"] == "snapshot_queued"))
    assert Bitwise.band(File.stat!(control).mode, 0o777) == 0o700

    for name <- File.ls!(control),
        do: assert(Bitwise.band(File.lstat!(Path.join(control, name)).mode, 0o777) == 0o600)

    assert File.ls!(reports) != []
    refute File.exists?(Path.join(reports, "status.json"))
    GenServer.stop(journal)
  end

  test "one slot, bounded schema and private status never start a writer", %{
    control: control,
    reports: reports,
    context: context
  } do
    assert {:error, :unavailable} = Control.status(directory: control)

    assert {:error, :unavailable} =
             Control.request_trace(context.run_id, 1000, 1, directory: control)

    refute File.exists?(control)
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: control)
    :sys.suspend(journal)

    assert {:ok, %{sequence: 1, status: "queued"}} =
             Control.request_trace(context.run_id, 1000, 1, directory: control)

    assert {:error, :busy} = Control.request_trace(context.run_id, 1000, 1, directory: control)

    for {id, duration, events} <- [
          {"raw url", 1000, 1},
          {context.run_id, 30_001, 1},
          {context.run_id, 1000, 121},
          {context.run_id, 0, 1}
        ] do
      assert {:error, :invalid_request} =
               Control.request_trace(id, duration, events, directory: control)
    end

    assert File.stat!(Path.join(control, "request.json")).size <= 1024
    :sys.resume(journal)
    poll(journal)
    {:ok, status} = Control.status(directory: control)
    assert status["result"] == "applied"
    refute Map.has_key?(status, "boot_id")
    GenServer.stop(journal)
  end

  test "replay, active renewal and stale boot cannot reopen or extend a window", %{
    reports: reports,
    control: control,
    context: context
  } do
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: control)
    request = publish(journal, control, context.run_id, 1000, 2)
    poll(journal)
    {:ok, original} = Control.status(directory: control)
    write_request(journal, control, request)
    poll(journal)
    assert {:ok, %{"sequence" => 1, "result" => "replay"}} = Control.status(directory: control)
    publish(journal, control, context.run_id, 1000, 2)
    poll(journal)
    {:ok, renewal} = Control.status(directory: control)
    assert renewal["result"] == "active"
    assert renewal["active_until_ms"] == original["active_until_ms"]
    old_boot = Jason.decode!(request)["boot_id"]
    GenServer.stop(journal)

    {:ok, replacement} =
      Journal.start_link(name: nil, directory: reports, control_directory: control)

    refute Jason.decode!(File.read!(Path.join(control, "status.json")))["boot_id"] == old_boot
    write_request(replacement, control, request)
    poll(replacement)

    assert {:ok, %{"sequence" => 0, "result" => "wrong_boot"}} =
             Control.status(directory: control)

    assert :dropped = Diagnostics.trace(context, "snapshot_queued", %{}, replacement)
    GenServer.stop(replacement)
  end

  test "expired, oversized, unknown and future requests are consumed without trace activation", %{
    reports: reports,
    control: control,
    context: context
  } do
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: control)
    request = publish(journal, control, context.run_id, 1000, 1) |> Jason.decode!()
    now = System.system_time(:millisecond)
    stale = %{request | "issued_at_ms" => now - 6000, "expires_at_ms" => now - 1000}

    for {bytes, result} <- [
          {Jason.encode!(stale), "expired"},
          {"", "invalid_request"},
          {String.duplicate("x", 1025), "invalid_request"},
          {Jason.encode!(Map.put(request, "eval", "arbitrary code")), "invalid_request"},
          {Jason.encode!(%{
             request
             | "issued_at_ms" => now + 30_000,
               "expires_at_ms" => now + 35_000
           }), "expired"}
        ] do
      {:ok, status} = Control.status(directory: control)

      bytes =
        case Jason.decode(bytes) do
          {:ok, value} when is_map(value) ->
            value |> Map.put("sequence", status["sequence"] + 1) |> Jason.encode!()

          _ ->
            bytes
        end

      write_request(journal, control, bytes)
      poll(journal)
      assert {:ok, %{"result" => ^result}} = Control.status(directory: control)
      refute File.exists?(Path.join(control, "request.json"))
      assert :dropped = Diagnostics.trace(context, "snapshot_queued", %{}, journal)
    end

    GenServer.stop(journal)
  end

  test "four requests per minute and trace expiry remain bounded", %{
    reports: reports,
    control: control
  } do
    clock = :atomics.new(1, [])

    {:ok, journal} =
      Journal.start_link(
        name: nil,
        directory: reports,
        control_directory: control,
        control_clock: fn -> :atomics.get(clock, 1) end
      )

    for _ <- 1..4 do
      publish(journal, control, Diagnostics.id(), 1, 1)
      poll(journal)
      assert {:ok, %{"result" => "applied"}} = Control.status(directory: control)
    end

    run_id = Diagnostics.id()
    publish(journal, control, run_id, 1, 1)
    poll(journal)
    assert {:ok, %{"result" => "rate_limited"}} = Control.status(directory: control)
    :atomics.put(clock, 1, 60_001)
    publish(journal, control, run_id, 1, 1)
    poll(journal)
    assert {:ok, %{"result" => "applied"}} = Control.status(directory: control)
    Process.sleep(3)

    assert :dropped =
             Diagnostics.trace(
               %{
                 game: "snake-primitive",
                 game_release: "0.2.0",
                 mode: "practice",
                 run_id: run_id
               },
               "snapshot_queued",
               %{},
               journal
             )

    GenServer.stop(journal)
  end

  test "abandoned unpublished requests expire from the single private slot", %{
    reports: reports,
    control: control,
    context: context
  } do
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: control)
    next = Path.join(control, "request.next")
    File.write!(next, "{}")
    File.chmod!(next, 0o600)
    File.touch!(next, System.os_time(:second) - 6)
    assert {:error, :busy} = Control.request_trace(context.run_id, 1000, 1, directory: control)
    poll(journal)
    refute File.exists?(next)
    publish(journal, control, context.run_id, 1000, 1)
    poll(journal)
    assert {:ok, %{"result" => "applied"}} = Control.status(directory: control)
    GenServer.stop(journal)
  end

  test "unsafe control paths and recording failures stay isolated from the live journal", %{
    base: base,
    reports: reports,
    context: context
  } do
    unsafe = Path.join(base, "unsafe")
    File.ln_s!(reports, unsafe)
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: unsafe)

    assert {:error, :unavailable} =
             Control.request_trace(context.run_id, 1000, 1, directory: unsafe)

    assert :ok = Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, [_]} = Journal.export(journal)
    assert Process.alive?(journal)
    GenServer.stop(journal)
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: reports)
    assert :ok = Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, [_, _]} = Journal.export(journal)
    refute File.exists?(Path.join(reports, "status.json"))
    GenServer.stop(journal)
  end

  test "links, foreign permissions and IO errors disable control without affecting recording", %{
    reports: reports,
    control: control,
    context: context
  } do
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: control)
    path = Path.join(control, "request.json")
    File.ln_s!(Path.join(control, "status.json"), path)
    poll(journal)
    assert :ok = Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, [_]} = Journal.export(journal)
    assert Process.alive?(journal)
    GenServer.stop(journal)
    File.rm!(path)
    File.chmod!(control, 0o755)
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: control)
    assert {:error, :unavailable} = Control.status(directory: control)
    assert Process.alive?(journal)
    GenServer.stop(journal)
    File.chmod!(control, 0o700)
    {:ok, journal} = Journal.start_link(name: nil, directory: reports, control_directory: control)
    File.chmod!(control, 0o500)
    poll(journal)
    assert :ok = Diagnostics.record(context, "mount", %{}, journal)
    assert {:ok, [_, _]} = Journal.export(journal)
    assert Process.alive?(journal)
    GenServer.stop(journal)
    File.chmod!(control, 0o700)
  end

  defp publish(journal, directory, run_id, duration, events) do
    :sys.suspend(journal)
    {:ok, _} = Control.request_trace(run_id, duration, events, directory: directory)
    bytes = File.read!(Path.join(directory, "request.json"))
    :sys.resume(journal)
    bytes
  end

  defp write_request(journal, directory, bytes) do
    :sys.suspend(journal)
    path = Path.join(directory, "request.json")
    File.rm(path)
    File.write!(path, bytes)
    File.chmod!(path, 0o600)
    :sys.resume(journal)
  end

  defp poll(journal) do
    send(journal, :poll_control)
    assert {:ok, _} = Journal.export(journal)
  end

  defp eventually(fun, remaining \\ 5000)
  defp eventually(fun, remaining) when remaining <= 0, do: fun.()

  defp eventually(fun, remaining) do
    if fun.(),
      do: true,
      else:
        (
          Process.sleep(20)
          eventually(fun, remaining - 20)
        )
  end
end
