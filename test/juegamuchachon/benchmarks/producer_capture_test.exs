defmodule Juegamuchachon.Benchmarks.ProducerCaptureTest do
  use ExUnit.Case, async: false
  import Juegamuchachon.ProducerCaptureFixtures
  alias Juegamuchachon.Benchmarks.{Collector, ProducerCapture}

  setup do
    capture_environment()
    on_exit(fn -> ProducerCapture.shutdown(ProducerCapture.handle()) end)
    :ok
  end

  test "arm creates private unfinished files and fixed unsigned backing before publication" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    assert is_map(h)
    assert ProducerCapture.handle() == h
    assert :atomics.info(h.rows).size == 20_480 * 3
    assert :atomics.info(h.control).size == 64
    assert :atomics.info(h.rows).memory >= 491_520
    assert :atomics.info(h.control).memory >= 512

    for name <- ~w(native.bin main.bin peer.bin) do
      p = Path.join(f.directory, name)
      assert Bitwise.band(File.stat!(p).mode, 0o777) == 0o600
      assert File.stat!(p).size == 4096
      assert decode_header(p)["unfinished"]
    end

    refute Jason.encode!(decode_header(Path.join(f.directory, "native.bin"))) =~ f.room
  end

  test "disabled, foreign environment, selection, cohort and source never arm" do
    f = prepare_capture()
    Application.put_env(:juegamuchachon, :benchmark_producer_diagnostic, false)
    assert ProducerCapture.arm(f.run, f.config) == nil
    Application.put_env(:juegamuchachon, :benchmark_producer_diagnostic, true)

    for {key, value} <- [
          environment: :staging,
          environment: :production,
          benchmark_enabled: false
        ] do
      previous = Application.get_env(:juegamuchachon, key)
      Application.put_env(:juegamuchachon, key, value)
      assert ProducerCapture.arm(f.run, f.config) == nil
      Application.put_env(:juegamuchachon, key, previous)
    end

    for {key, value} <- [
          selection: "feedback-0.5.1",
          profile: "snake12",
          room: Ecto.UUID.generate(),
          roles: [102, 101],
          roles: [101, 103],
          source: "development"
        ] do
      assert ProducerCapture.arm(f.run, Map.put(f.config, key, value)) == nil
    end

    assert File.ls!(f.directory) == []
  end

  test "shifted actor indexes fail before any capture files are written" do
    f = prepare_capture()
    manifest = File.read!(f.manifest) |> Jason.decode!()
    shifted = Enum.map(manifest["actors"], &Map.update!(&1, "index", fn index -> index + 1 end))
    File.write!(f.manifest, Jason.encode!(Map.put(manifest, "actors", shifted)))
    assert ProducerCapture.arm(f.run, f.config) == nil
    assert File.ls!(f.directory) == []
  end

  test "private namespace refuses aliases, extra files, symlinks and unsafe modes" do
    for variation <- [:mode, :symlink, :extra, :existing, :manifest, :alias] do
      f = prepare_capture()

      config =
        case variation do
          :mode ->
            File.chmod!(f.directory, 0o755)
            f.config

          :symlink ->
            alias_path = f.root <> "-alias"
            File.ln_s!(f.root, alias_path)
            on_exit(fn -> File.rm(alias_path) end)
            %{f.config | root: alias_path, directory: Path.join(alias_path, f.run)}

          :extra ->
            File.write!(Path.join(f.directory, "foreign"), "x")
            f.config

          :existing ->
            File.write!(Path.join(f.directory, "native.bin"), "owned")
            f.config

          :manifest ->
            File.chmod!(f.manifest, 0o644)
            f.config

          :alias ->
            %{f.config | directory: f.directory <> "/../" <> f.run}
        end

      assert ProducerCapture.arm(f.run, config) == nil
    end
  end

  test "commits preserve unsigned missing values, relative units and immutable closed exports" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    assert :ok = ProducerCapture.record(h, 1, 0, 100, 100_000, 99_000, 0)
    assert :ok = ProducerCapture.record(h, 2, 1, 100, 123, 2, 1)
    assert {:ok, header} = ProducerCapture.shutdown(h)
    assert header["complete"]
    assert header["stored"] == 2
    p = Path.join(f.directory, "native.bin")
    bytes = File.read!(p)
    assert byte_size(bytes) == 4096 + 48

    assert <<_::binary-size(4096), w0::little-unsigned-64, 100_000::little-64, 99_000::little-64,
             _::little-64, 123::little-64, 2::little-64>> = bytes

    assert Bitwise.bsr(w0, 32) == 100
    assert :closed = ProducerCapture.record(h, 1, 0, 200, 1, 1, 0)
    assert File.read!(p) == bytes
    assert ProducerCapture.handle() == nil
    assert ProducerCapture.arm(f.run, f.config) == nil
  end

  test "a writer paused after admission seals only after its commit, and old handles cannot contaminate restart" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    parent = self()

    pid =
      spawn(fn ->
        ProducerCapture.with_admission(h, fn write ->
          send(parent, :admitted)

          receive do
            :continue -> write.(1, 0, 50, 50_000, 50_000, 0)
          end
        end)
      end)

    assert_receive :admitted
    task = Task.async(fn -> ProducerCapture.shutdown(h) end)
    Process.sleep(5)
    send(pid, :continue)
    assert {:ok, %{"stored" => 1}} = Task.await(task)
    f2 = prepare_capture()
    h2 = ProducerCapture.arm(f2.run, f2.config)
    refute h2.generation == h.generation
    before = ProducerCapture.header(h2)
    assert :closed = ProducerCapture.record(h, 1, 0, 60, 1, 1, 0)
    assert ProducerCapture.header(h2) == before
  end

  test "killed writer and committed-prefix holes leave unfinished final headers" do
    for mode <- [:killed, :hole] do
      f = prepare_capture()
      h = ProducerCapture.arm(f.run, f.config)
      parent = self()

      pid =
        spawn(fn ->
          ProducerCapture.with_admission(h, fn _ ->
            send(parent, :admitted)

            receive do
              :release -> :ok
            end
          end)
        end)

      assert_receive :admitted
      if mode == :killed, do: Process.exit(pid, :kill), else: send(pid, :release)
      assert {:error, :unfinished} = ProducerCapture.shutdown(h)
      assert decode_header(Path.join(f.directory, "native.bin"))["unfinished"]
      refute File.exists?(Path.join(f.directory, "native.bin.next"))
    end
  end

  test "overflow, invalid numeric values and missing stamps cannot claim complete" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    assert :ok = ProducerCapture.record(h, 1, 1, 0, nil, nil, 0)
    assert :invalid = ProducerCapture.record(h, 1, 0, -1, 0, 0, 0)
    for i <- 1..20_481, do: ProducerCapture.record(h, 1, 0, i, i, i, 0)
    header = ProducerCapture.header(h)
    assert header["stored"] == 20_479
    assert header["overflow"] == 3
    assert header["missing"] == 1
    assert header["errors"] == 1
    assert {:error, :unfinished} = ProducerCapture.shutdown(h)
    assert File.stat!(Path.join(f.directory, "native.bin")).size == 4096
  end

  test "export failures and deadline expiry preserve unfinished and never publish next" do
    for failure <- [:namespace, :deadline] do
      f = prepare_capture()
      h = ProducerCapture.arm(f.run, f.config)
      ProducerCapture.record(h, 1, 0, 50, 50_000, 50_000, 0)
      if failure == :namespace, do: File.chmod!(f.directory, 0o755)

      assert {:error, _} =
               ProducerCapture.shutdown(h, if(failure == :deadline, do: 0, else: 1000))

      assert decode_header(Path.join(f.directory, "native.bin"))["unfinished"]
    end

    assert ProducerCapture.shutdown(nil) == :disabled
    assert ProducerCapture.record(%{}, 1, 0, 0, 0, 0, 0) == :unavailable
  end

  test "actual Collector lifecycle arms before telemetry and graceful stop exports separately" do
    f = prepare_capture()

    pid =
      start_supervised!(
        {Collector, name: nil, export: false, run_id: f.run, producer_capture: f.config}
      )

    h = ProducerCapture.handle()
    assert is_map(h)
    ProducerCapture.record(h, 1, 0, 50, 50_000, 50_000, 0)
    legacy = Collector.snapshot(pid)
    assert map_size(legacy.histograms) == 25
    assert map_size(legacy.counters) == 10
    stop_supervised!(Collector)
    assert decode_header(Path.join(f.directory, "native.bin"))["complete"]
  end

  test "selected scope, both ordered roles and explicit reply sources use only saved stamps" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    match = %{id: Ecto.UUID.generate(), room_id: f.room, contract: %{"game_release" => "0.5.2"}}
    ProducerCapture.bind_match(h, %{match | room_id: Ecto.UUID.generate()})
    ProducerCapture.bind_match(h, %{match | contract: %{"game_release" => "0.5.1"}})
    ProducerCapture.bind_match(h, match)
    state = %{match: match, simulation: %{elapsed_ms: 50}}
    ProducerCapture.tick(h, state, h.game_origin + 50, h.game_origin + 50)

    for user <- f.roles do
      ProducerCapture.connection(h, match.id, user, self())
      socket = %{assigns: %{match_id: match.id, identity: %{user_id: user}}}
      payload = %{"elapsed_ms" => 50, "status" => "running"}

      ProducerCapture.sent(
        h,
        state,
        user,
        self(),
        payload,
        {:game_state, payload, h.native_origin},
        0
      )

      ProducerCapture.delivery(h, socket, payload, h.native_origin, h.native_origin, 1)
      for kind <- 4..7, do: ProducerCapture.reply(h, socket, payload, kind)
      ProducerCapture.reply(h, socket, %{"status" => "running"}, 5)

      ProducerCapture.delivery(
        h,
        socket,
        %{"outcome" => %{"elapsed_ms" => 300_000}},
        h.native_origin,
        h.native_origin,
        17
      )

      ProducerCapture.sent(
        h,
        state,
        user,
        spawn(fn -> :ok end),
        payload,
        {:game_state, payload, h.native_origin},
        3
      )
    end

    before = ProducerCapture.header(h)
    ProducerCapture.tick(h, put_in(state.match.id, Ecto.UUID.generate()), 0, 0)
    ProducerCapture.sent(h, state, -1, self(), %{}, {}, 0)
    ProducerCapture.delivery(h, %{assigns: %{match_id: Ecto.UUID.generate()}}, %{}, 0, 0, 0)
    ProducerCapture.reply(h, %{}, %{}, 4)
    ProducerCapture.tick(%{}, %{}, 0, 0)
    assert ProducerCapture.header(h) == before
    assert {:ok, header} = ProducerCapture.shutdown(h)
    assert header["stored"] == 19
  end

  test "sequence-only input ACKs allocate no rows while state-bearing replies remain explicit" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    match = %{id: Ecto.UUID.generate(), room_id: f.room, contract: %{"game_release" => "0.5.2"}}
    ProducerCapture.bind_match(h, match)
    ProducerCapture.connection(h, match.id, hd(f.roles), self())
    socket = %{assigns: %{match_id: match.id, identity: %{user_id: hd(f.roles)}}}
    ProducerCapture.reply(h, socket, %{"seq" => 1}, 5)
    assert ProducerCapture.header(h)["attempted"] == 0
    assert ProducerCapture.header(h)["stored"] == 0

    ProducerCapture.reply(h, socket, %{"status" => "running", "elapsed_ms" => 50}, 5)
    # A state reply with absent elapsed stays an explicit unknown origin.
    ProducerCapture.reply(h, socket, %{"status" => "running"}, 5)

    ProducerCapture.reply(
      h,
      socket,
      %{"status" => "settled", "outcome" => %{"elapsed_ms" => 300_000}},
      5
    )

    assert {:ok, header} = ProducerCapture.shutdown(h)
    assert header["stored"] == 3

    <<_::binary-size(4096), first::little-64, _::binary-size(16), unknown::little-64,
      _::binary-size(16), terminal::little-64, _::binary-size(16)>> =
      File.read!(Path.join(f.directory, "native.bin"))

    assert Bitwise.band(first, 15) == 5
    assert Bitwise.band(Bitwise.bsr(first, 6), 63) == 1
    assert Bitwise.band(Bitwise.bsr(unknown, 6), 63) == 32
    assert Bitwise.band(Bitwise.bsr(terminal, 6), 63) == 17
  end

  test "full two-controller population retains every state row within unchanged native and byte caps" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    match = %{id: Ecto.UUID.generate(), room_id: f.room, contract: %{"game_release" => "0.5.2"}}
    ProducerCapture.bind_match(h, match)

    sockets =
      for user <- f.roles do
        ProducerCapture.connection(h, match.id, user, self())
        %{assigns: %{match_id: match.id, identity: %{user_id: user}}}
      end

    for socket <- sockets,
        do: ProducerCapture.reply(h, socket, %{"status" => "running", "elapsed_ms" => 0}, 4)

    # Functional population fixture: 20Hz ticks, 10Hz states and 5Hz ACKs per
    # selected controller for 300s. These numbers do not measure gameplay.
    for i <- 1..6000 do
      elapsed = i * 50
      state = %{match: match, simulation: %{elapsed_ms: elapsed}}
      ProducerCapture.tick(h, state, h.game_origin + elapsed, h.game_origin + elapsed)
      payload = %{"status" => "running", "elapsed_ms" => elapsed}
      stamp = h.native_origin + System.convert_time_unit(elapsed, :millisecond, :native)

      for socket <- sockets do
        if rem(i, 2) == 0 do
          ProducerCapture.sent(
            h,
            state,
            socket.assigns.identity.user_id,
            self(),
            payload,
            {:game_state, payload, stamp},
            0
          )

          ProducerCapture.delivery(h, socket, payload, stamp, stamp, 1)
        end

        if rem(i, 4) == 0, do: ProducerCapture.reply(h, socket, %{"seq" => div(i, 4)}, 5)
        if i == 3000, do: ProducerCapture.reply(h, socket, payload, 5)
      end
    end

    for socket <- sockets, kind <- 6..7 do
      ProducerCapture.reply(
        h,
        socket,
        %{"status" => "settled", "outcome" => %{"elapsed_ms" => 300_000}},
        kind
      )
    end

    assert {:ok, header} = ProducerCapture.shutdown(h)
    assert header["capacity"] == 20_480
    assert header["attempted"] == 18_008
    assert header["stored"] == 18_008
    assert Enum.all?(~w(overflow missing errors saturation), &(header[&1] == 0))
    <<_::binary-size(4096), body::binary>> = File.read!(Path.join(f.directory, "native.bin"))

    counts =
      for <<word::little-64, _::binary-size(16) <- body>>, reduce: %{} do
        acc -> Map.update(acc, Bitwise.band(word, 15), 1, &(&1 + 1))
      end

    assert counts == %{1 => 6000, 2 => 6000, 3 => 6000, 4 => 2, 5 => 2, 6 => 2, 7 => 2}
    assert File.stat!(Path.join(f.directory, "native.bin")).size == 436_288
    assert 436_288 + 2 * 200_704 + 4096 < 1_048_576
  end

  test "counter saturation and callback errors remain unavailable, and missing sent stamps stay missing" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    assert :unavailable = ProducerCapture.with_admission(h, fn _ -> raise "capture-only" end)
    :atomics.put(h.control, 4, 0xFFFFFFFF)
    assert :overflow = ProducerCapture.record(h, 1, 0, 0, 0, 0, 0)
    assert ProducerCapture.header(h)["saturation"] == 1
    assert {:error, :unfinished} = ProducerCapture.shutdown(h)
    f2 = prepare_capture()
    h2 = ProducerCapture.arm(f2.run, f2.config)
    match = %{id: Ecto.UUID.generate(), room_id: f2.room, contract: %{"game_release" => "0.5.2"}}
    ProducerCapture.bind_match(h2, match)
    ProducerCapture.connection(h2, match.id, 101, self())

    ProducerCapture.sent(
      h2,
      %{match: match},
      101,
      self(),
      %{"elapsed_ms" => 1},
      {:game_state, %{}},
      0
    )

    assert ProducerCapture.header(h2)["missing"] == 1
    assert {:error, :unfinished} = ProducerCapture.shutdown(h2)
  end

  test "a full native buffer streams bounded chunks with exact committed size below the total cap" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)

    for i <- 1..20_480,
        do: assert(:ok = ProducerCapture.record(h, 1, 0, i, i * 1000, i * 1000, 0))

    assert {:ok, header} = ProducerCapture.shutdown(h)
    assert header["stored"] == 20_480
    assert File.stat!(Path.join(f.directory, "native.bin")).size == 495_616
    assert 495_616 + 2 * 200_704 == 897_024
    assert 897_024 + 4096 < 1_048_576
  end

  test "a sealed export attempt cannot create a second staged body or retry after failure" do
    for budget <- [1000, 0] do
      f = prepare_capture()
      h = ProducerCapture.arm(f.run, f.config)
      ProducerCapture.record(h, 1, 0, 50, 50_000, 50_000, 0)
      ProducerCapture.shutdown(h, budget)
      before = File.read!(Path.join(f.directory, "native.bin"))
      next = Path.join(f.directory, "native.bin.next")
      staged = if File.exists?(next), do: File.read!(next), else: nil
      assert ProducerCapture.shutdown(h) == {:error, :already_closed}
      assert File.read!(Path.join(f.directory, "native.bin")) == before
      assert if(File.exists?(next), do: File.read!(next), else: nil) == staged
    end
  end

  test "an untrappable Collector restart closes old admission without completing the killed generation" do
    f = prepare_capture()
    name = __MODULE__.KilledCapture

    pid =
      start_supervised!(
        {Collector, name: name, export: false, run_id: f.run, producer_capture: f.config}
      )

    h = ProducerCapture.handle()
    ProducerCapture.record(h, 1, 0, 50, 50_000, 50_000, 0)
    monitor = Process.monitor(pid)
    Process.exit(pid, :kill)
    assert_receive {:DOWN, ^monitor, :process, ^pid, :killed}
    restarted = await_collector(name, pid, 100)
    Collector.snapshot(restarted)
    assert decode_header(Path.join(f.directory, "native.bin"))["unfinished"]
    assert ProducerCapture.handle() == nil
    assert ProducerCapture.record(h, 1, 0, 60, 0, 0, 0) == :closed
    stop_supervised!(Collector)
  end

  test "whole-VM SIGTERM exports through actual application shutdown without Repo or Endpoint" do
    f = prepare_capture()
    script = Path.join(f.root, "lifecycle.exs")
    ready = Path.join(f.root, "ready")

    File.write!(script, """
    Application.load(:juegamuchachon)
    Application.put_env(:juegamuchachon, :environment, :test)
    Application.put_env(:juegamuchachon, :benchmark_enabled, true)
    Application.put_env(:juegamuchachon, :benchmark_producer_diagnostic, true)
    Application.put_env(:juegamuchachon, :release_revision, #{inspect(f.config.source)})
    defmodule ProducerCaptureLifecycle do
      use Application
      def start(_, _) do
        Supervisor.start_link([{Juegamuchachon.Benchmarks.Collector,
          [run_id: #{inspect(f.run)}, producer_capture: #{inspect(f.config)}, export: false]}], strategy: :one_for_one)
      end
    end
    :application.load({:application, :producer_capture_lifecycle,
      [vsn: ~c"1", modules: [ProducerCaptureLifecycle], registered: [],
       applications: [:kernel, :stdlib, :elixir, :logger, :telemetry, :jason], mod: {ProducerCaptureLifecycle, []}]})
    {:ok, _} = Application.ensure_all_started(:producer_capture_lifecycle)
    h = Juegamuchachon.Benchmarks.ProducerCapture.handle()
    :ok = Juegamuchachon.Benchmarks.ProducerCapture.record(h, 1, 0, 50, 50_000, 50_000, 0)
    File.write!(#{inspect(ready)}, System.pid())
    Process.sleep(:infinity)
    """)

    File.chmod!(script, 0o600)

    port =
      Port.open(
        {:spawn_executable, System.find_executable("elixir")},
        [
          :binary,
          :exit_status,
          :stderr_to_stdout,
          args: ["--erl", "+S 2:2", "-pa", Path.expand("_build/test/lib/*/ebin"), script]
        ]
      )

    {:os_pid, pid} = Port.info(port, :os_pid)

    try do
      await_file(ready, 100, port)
      assert File.read!(ready) == Integer.to_string(pid)
      assert decode_header(Path.join(f.directory, "native.bin"))["unfinished"]
      assert {_, 0} = System.cmd("kill", ["-TERM", Integer.to_string(pid)])
      assert_receive {^port, {:exit_status, 0}}, 5000
      assert decode_header(Path.join(f.directory, "native.bin"))["complete"]
      assert File.stat!(Path.join(f.directory, "native.bin")).size == 4120
    after
      if Port.info(port) do
        System.cmd("kill", ["-TERM", Integer.to_string(pid)])
        Port.close(port)
      end
    end
  end

  defp await_file(_, 0, port) do
    {:messages, messages} = Process.info(self(), :messages)
    output = for {^port, {:data, bytes}} <- messages, into: "", do: bytes
    flunk("Lifecycle child did not become ready: #{String.slice(output, 0, 1500)}")
  end

  defp await_file(path, left, port) do
    if File.exists?(path),
      do: :ok,
      else:
        (
          Process.sleep(25)
          await_file(path, left - 1, port)
        )
  end

  test "actual native and browser binary writers satisfy the offline schema without inventing natural-run proof" do
    f = prepare_capture()
    h = ProducerCapture.arm(f.run, f.config)
    ProducerCapture.record(h, 1, 0, 50, 50_000, 50_000, 0)
    assert {:ok, _} = ProducerCapture.shutdown(h)
    context = Path.join(f.root, "fixture-context.json")

    config =
      Jason.encode!(%{
        root: f.root,
        directory: f.directory,
        run: f.run,
        source: h.source,
        binding: h.binding
      })

    script = """
    import {writeFileSync} from 'node:fs';
    import {createProducerCapture} from './deployment/benchmark/culebreo-producer-capture.mjs';
    import {exportBrowserCapture} from './deployment/benchmark/producer-capture-export.mjs';
    import {createSnapshotAgeWindow} from './deployment/benchmark/culebreo-age-window.mjs';
    const namespace = #{config};
    for (const role of ['main','peer']) {
      const capture = createProducerCapture({role,source:namespace.source,binding:namespace.binding},()=>1);
      capture.entry(); capture.decoded(50,false); capture.canonical(true); capture.finalize(true);
      if (!exportBrowserCapture({...namespace,role},capture.seal()).ok) throw new Error('export_unavailable');
    }
    const window = {...createSnapshotAgeWindow().report(),diagnostic_errors:0};
    writeFileSync(#{Jason.encode!(context)},JSON.stringify({schema:'jm-producer-context-v1',
      source:namespace.source,binding:namespace.binding,base:'4586e36a4ef6852eae0d994443669f18c11010bf',
      run:{},roles:{main:window,peer:window}}),{mode:0o600,flag:'wx'});
    """

    assert {_, 0} = System.cmd("node", ["--input-type=module", "-e", script])

    assert {output, 0} =
             System.cmd("python3", [
               "deployment/benchmark/producer_join.py",
               Path.join(f.directory, "native.bin"),
               Path.join(f.directory, "main.bin"),
               Path.join(f.directory, "peer.bin"),
               context,
               h.source
             ])

    report = Jason.decode!(output)
    assert report["structural_capture_valid"]
    refute report["provided_run_evidence_valid"]
    assert report["reason"] == "run_evidence_unavailable"
  end

  defp await_collector(_, _, 0), do: flunk("Collector did not restart")

  defp await_collector(name, old, left) do
    case Process.whereis(name) do
      pid when is_pid(pid) and pid != old ->
        pid

      _ ->
        Process.sleep(10)
        await_collector(name, old, left - 1)
    end
  end

  defp decode_header(path) do
    <<header::binary-size(4096), _::binary>> = File.read!(path)
    Jason.decode!(String.trim(header))
  end
end
