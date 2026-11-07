defmodule Juegamuchachon.Benchmarks.ProducerCapture do
  @moduledoc "Private opt-in numeric diagnostic; enabled bookkeeping is not quality evidence."
  import Bitwise
  alias Juegamuchachon.Benchmarks
  @key {__MODULE__, :handle}
  @capacity 20_480
  @missing 0xFFFFFFFFFFFFFFFF
  @counter_max 0xFFFFFFFF
  @base "4586e36a4ef6852eae0d994443669f18c11010bf"
  @names ~w(native.bin main.bin peer.bin)

  def handle, do: :persistent_term.get(@key, nil)

  def arm(run, config \\ Application.get_env(:juegamuchachon, :benchmark_producer_capture)) do
    if Application.get_env(:juegamuchachon, :environment) == :test and Benchmarks.enabled?() and
         Application.get_env(:juegamuchachon, :benchmark_producer_diagnostic, false) == true and
         is_map(config) do
      abandon_previous(handle())

      with {:ok, config} <- validate(run, config),
           true <- File.ls!(config.directory) == [] do
        generation = :erlang.unique_integer([:positive, :monotonic])

        h =
          Map.merge(config, %{
            rows: :atomics.new(@capacity * 3, signed: false),
            control: :atomics.new(64, signed: false),
            generation: generation,
            scope: :ets.new(__MODULE__, [:set, :public]),
            native_origin: System.monotonic_time(),
            game_origin: Juegamuchachon.GameRuntime.Clock.now()
          })

        :atomics.put(h.control, 2, generation)
        initial = header(h)

        for name <- @names,
            do: create_file!(h, name, encode_header(%{initial | "role" => role(name)}))

        files = Map.new(@names, &{&1, identity!(Path.join(h.directory, &1))})
        h = Map.put(h, :files, files)
        :atomics.put(h.control, 1, 1)
        :persistent_term.put(@key, h)
        h
      else
        _ -> nil
      end
    end
  rescue
    _ -> nil
  catch
    _, _ -> nil
  end

  defp abandon_previous(nil), do: :ok

  defp abandon_previous(h) do
    # A killed Collector can leave publication behind. Close that generation
    # without exporting or turning abrupt termination into a completed trace.
    :atomics.exchange(h.control, 1, 0)
    :atomics.put(h.control, 10, 1)
    if handle() == h, do: :persistent_term.erase(@key)
    quiesce(h, System.monotonic_time(:millisecond) + 100)
    :ok
  end

  # All raw scope values stay in this small, ephemeral in-memory handle/ETS.
  def bind_match(h, match) do
    if match.room_id == h.room and match.contract["game_release"] == "0.5.2",
      do: :ets.insert_new(h.scope, {:match, match.id})

    :ok
  rescue
    _ -> :ok
  end

  def connection(h, match, user, pid) do
    if scoped?(h, match) and user in h.roles,
      do: :ets.insert_new(h.scope, {{:connection, user}, pid})

    :ok
  rescue
    _ -> :ok
  end

  def tick(h, state, actual, due) do
    if scoped?(h, state.match.id) do
      record(h, 1, 0, state.simulation.elapsed_ms, game_time(h, actual), game_time(h, due), 0)
    end

    :ok
  rescue
    _ -> :ok
  end

  def sent(h, state, user, pid, payload, message, queue) do
    if scoped?(h, state.match.id) and user in h.roles do
      slot = slot(h, user, pid)

      sent_at =
        case message do
          {:game_state, _, at} when is_integer(at) -> at
          _ -> nil
        end

      record(
        h,
        2,
        slot,
        elapsed(payload),
        native_time(h, sent_at),
        queue,
        if(slot == 3, do: 32, else: 1)
      )
    end

    :ok
  rescue
    _ -> :ok
  end

  def delivery(h, socket, payload, started, ended, flags) do
    if scoped?(h, socket.assigns.match_id) and socket.assigns.identity.user_id in h.roles do
      slot = slot(h, socket.assigns.identity.user_id, self())

      record(
        h,
        3,
        slot,
        elapsed(payload),
        native_time(h, started),
        native_time(h, ended),
        flags ||| if(slot == 3, do: 32, else: 0)
      )
    end

    :ok
  rescue
    _ -> :ok
  end

  def reply(h, socket, payload, kind) when kind in 4..7 do
    # Seq-only input ACKs carry no authoritative state origin to capture.
    if (kind != 5 or is_map_key(payload, "status")) and
         scoped?(h, socket.assigns.match_id) and socket.assigns.identity.user_id in h.roles do
      slot = slot(h, socket.assigns.identity.user_id, self())
      value = elapsed(payload)

      record(
        h,
        kind,
        slot,
        value || 0,
        nil,
        nil,
        if(is_nil(value), do: 32, else: 1) ||| if(slot == 3, do: 32, else: 0) |||
          if(payload["status"] in ["pending_settlement", "settled", "interrupted", "refunded"],
            do: 16,
            else: 0
          )
      )
    end

    :ok
  rescue
    _ -> :ok
  end

  defp scoped?(h, match), do: :ets.lookup(h.scope, :match) == [{:match, match}]

  defp slot(h, user, pid) do
    if :ets.lookup(h.scope, {:connection, user}) == [{{:connection, user}, pid}],
      do: Enum.find_index(h.roles, &(&1 == user)) + 1,
      else: 3
  end

  defp elapsed(p), do: p["elapsed_ms"] || get_in(p, ["outcome", "elapsed_ms"])
  defp game_time(_, nil), do: nil
  defp game_time(h, value), do: (value - h.game_origin) * 1000
  defp native_time(_, nil), do: nil

  defp native_time(h, value),
    do: System.convert_time_unit(value - h.native_origin, :native, :microsecond)

  def record(h, kind, slot, elapsed, w1, w2, flags) do
    with_admission(h, fn write -> write.(kind, slot, elapsed, w1, w2, flags) end)
  end

  @doc false
  def with_admission(h, fun) do
    # Increment before checking closed/generation, including cached old handles.
    :atomics.add(h.control, 3, 1)
    admitted = :atomics.get(h.control, 1) == 1 and :atomics.get(h.control, 2) == h.generation

    try do
      if admitted do
        ordinal = increment(h.control, 4)

        if ordinal <= @capacity do
          fun.(fn kind, slot, elapsed, w1, w2, flags ->
            commit(h, ordinal, kind, slot, elapsed, w1, w2, flags)
          end)
        else
          increment(h.control, 6)
          :overflow
        end
      else
        :closed
      end
    rescue
      _ ->
        if admitted, do: increment(h.control, 8)
        :unavailable
    after
      :atomics.sub(h.control, 3, 1)
    end
  rescue
    _ -> :unavailable
  end

  defp commit(h, ordinal, kind, slot, elapsed, w1, w2, flags) do
    if kind in 1..7 and slot in 0..3 and is_integer(elapsed) and elapsed in 0..0xFFFFFFFF and
         is_integer(flags) and flags in 0..63 and valid_word?(w1) and valid_word?(w2) do
      if kind in 1..3 and (is_nil(w1) or is_nil(w2)), do: increment(h.control, 7)
      index = (ordinal - 1) * 3
      :atomics.put(h.rows, index + 2, w1 || @missing)
      :atomics.put(h.rows, index + 3, w2 || @missing)
      # Commit marker is last; ordinal starts at one, so W0 can never be zero.
      :atomics.put(
        h.rows,
        index + 1,
        elapsed <<< 32 ||| ordinal <<< 12 ||| flags <<< 6 ||| slot <<< 4 ||| kind
      )

      increment(h.control, 5)
      :ok
    else
      increment(h.control, 8)
      :invalid
    end
  end

  defp valid_word?(nil), do: true
  defp valid_word?(n), do: is_integer(n) and n >= 0 and n < @missing
  defp increment(ref, cell, retries \\ 64)

  defp increment(ref, _, 0),
    do:
      (
        :atomics.put(ref, 9, 1)
        @counter_max
      )

  defp increment(ref, cell, retries) do
    previous = :atomics.get(ref, cell)

    if previous >= @counter_max do
      :atomics.put(ref, 9, 1)
      @counter_max
    else
      case :atomics.compare_exchange(ref, cell, previous, previous + 1) do
        :ok -> previous + 1
        _ -> increment(ref, cell, retries - 1)
      end
    end
  end

  def header(h) do
    %{
      "schema" => "jm-producer-capture-v1",
      "role" => "native",
      "source" => h.source,
      "base" => @base,
      "binding" => h.binding,
      "capacity" => @capacity,
      "header_bytes" => 4096,
      "row_bytes" => 24,
      "attempted" => :atomics.get(h.control, 4),
      "stored" => :atomics.get(h.control, 5),
      "overflow" => :atomics.get(h.control, 6),
      "missing" => :atomics.get(h.control, 7),
      "errors" => :atomics.get(h.control, 8),
      "saturation" => :atomics.get(h.control, 9),
      "complete" => false,
      "unfinished" => true,
      "backing_bytes" => :atomics.info(h.rows).memory,
      "control_backing_bytes" => :atomics.info(h.control).memory,
      "data_payload_bytes" => 491_520,
      "control_payload_bytes" => 512,
      "quantum_us" => 1,
      "tick_quantum_us" => 1000
    }
  end

  def shutdown(h, budget_ms \\ 1000)
  def shutdown(nil, _), do: :disabled

  def shutdown(h, budget_ms) do
    if :atomics.compare_exchange(h.control, 10, 0, 1) == :ok do
      close_and_export(h, budget_ms)
    else
      {:error, :already_closed}
    end
  rescue
    _ -> {:error, :unavailable}
  catch
    _, _ -> {:error, :unavailable}
  end

  defp close_and_export(h, budget_ms) do
    deadline = System.monotonic_time(:millisecond) + min(max(budget_ms, 0), 1000)
    :atomics.exchange(h.control, 1, 0)
    if handle() == h, do: :persistent_term.erase(@key)

    with true <- quiesce(h, min(deadline, System.monotonic_time(:millisecond) + 100)),
         report = header(h),
         true <- complete?(h, report),
         report = %{report | "complete" => true, "unfinished" => false},
         :ok <- export_monitored(h, report, deadline) do
      {:ok, report}
    else
      false -> {:error, :unfinished}
      {:error, _} = error -> error
    end
  rescue
    _ -> {:error, :unavailable}
  catch
    _, _ -> {:error, :unavailable}
  end

  defp quiesce(h, deadline) do
    cond do
      :atomics.get(h.control, 3) == 0 ->
        true

      System.monotonic_time(:millisecond) >= deadline ->
        false

      true ->
        Process.sleep(1)
        quiesce(h, deadline)
    end
  end

  defp complete?(h, r) do
    r["attempted"] == r["stored"] and r["stored"] <= @capacity and
      Enum.all?(~w(overflow missing errors saturation), &(r[&1] == 0)) and
      committed?(h, 1, r["stored"])
  end

  defp committed?(_, ordinal, bound) when ordinal > bound, do: true

  defp committed?(h, ordinal, bound) do
    w0 = :atomics.get(h.rows, (ordinal - 1) * 3 + 1)
    w0 != 0 and (w0 >>> 12 &&& 0xFFFFF) == ordinal and committed?(h, ordinal + 1, bound)
  end

  defp export_monitored(h, report, deadline) do
    owner = self()
    token = make_ref()

    {pid, monitor} =
      spawn_monitor(fn ->
        result =
          try do
            create_file!(h, "native.bin.next", encode_header(report), fn file ->
              stream(h, file, 1, report["stored"])
            end)

            :ok
          rescue
            _ -> {:error, :export_failed}
          catch
            _, _ -> {:error, :export_failed}
          end

        send(owner, {token, result})
      end)

    remaining = max(deadline - System.monotonic_time(:millisecond), 0)

    receive do
      {^token, :ok} ->
        Process.demonitor(monitor, [:flush])

        if System.monotonic_time(:millisecond) < deadline do
          validate_namespace!(h)
          true = identity!(Path.join(h.directory, "native.bin")) == h.files["native.bin"]
          private_file!(Path.join(h.directory, "native.bin.next"), h.uid)
          true = System.monotonic_time(:millisecond) < deadline

          File.rename(
            Path.join(h.directory, "native.bin.next"),
            Path.join(h.directory, "native.bin")
          )
        else
          {:error, :deadline}
        end

      {^token, error} ->
        Process.demonitor(monitor, [:flush])
        error

      {:DOWN, ^monitor, :process, ^pid, _} ->
        {:error, :export_failed}
    after
      remaining ->
        Process.exit(pid, :kill)
        Process.demonitor(monitor, [:flush])
        {:error, :deadline}
    end
  end

  defp stream(_, _, ordinal, bound) when ordinal > bound, do: :ok

  defp stream(h, file, ordinal, bound) do
    last = min(ordinal + 127, bound)

    chunk =
      for row <- ordinal..last, into: <<>> do
        i = (row - 1) * 3

        <<:atomics.get(h.rows, i + 1)::little-unsigned-64,
          :atomics.get(h.rows, i + 2)::little-unsigned-64,
          :atomics.get(h.rows, i + 3)::little-unsigned-64>>
      end

    :ok = IO.binwrite(file, chunk)
    stream(h, file, last + 1, bound)
  end

  defp encode_header(report) do
    json = Jason.encode!(report)
    true = byte_size(json) <= 4096
    json <> :binary.copy(" ", 4096 - byte_size(json))
  end

  defp create_file!(h, name, bytes, continuation \\ fn _ -> :ok end) do
    true = name in (@names ++ Enum.map(@names, &(&1 <> ".next")))
    validate_namespace!(h)
    path = Path.join(h.directory, name)
    {:ok, file} = File.open(path, [:write, :binary, :exclusive])

    try do
      File.chmod!(path, 0o600)
      private_file!(path, h.uid)
      :ok = IO.binwrite(file, bytes)
      :ok = continuation.(file)
    after
      File.close(file)
    end
  end

  defp validate(run, config) do
    with {:ok, ^run} <- Ecto.UUID.cast(run),
         %{
           root: root,
           directory: directory,
           selection: "feedback-0.5.2",
           profile: "snake12-display",
           source: source,
           room: room,
           roles: [main, peer]
         } <- config,
         true <- is_integer(main) and main > 0 and is_integer(peer) and peer > 0 and main != peer,
         true <- is_binary(source) and source =~ ~r/^[a-f0-9]{40}$/,
         true <- source == Application.get_env(:juegamuchachon, :release_revision),
         true <- is_binary(root) and byte_size(root) in 1..1024 and Path.expand(root) == root,
         true <- directory == Path.join(root, run),
         {:ok, ^room} <- Ecto.UUID.cast(room) do
      uid = File.stat!("/proc/self").uid
      h = Map.merge(config, %{uid: uid, run: run})
      validate_namespace!(h)
      manifest_path = "/tmp/jm-benchmark-#{run}.json"
      private_file!(manifest_path, uid)
      true = File.stat!(manifest_path).size <= 65_536
      manifest = File.read!(manifest_path) |> Jason.decode!()
      true = manifest["schema"] == "jm-benchmark-actors-v1" and manifest["run_id"] == run
      true = manifest["rooms"] == [room] and manifest["profile"]["name"] == "snake12-display"
      true = Benchmarks.Operator.valid_saved_profile?(manifest["profile"])
      true = manifest["actors"] |> Enum.take(2) |> Enum.map(& &1["id"]) == [main, peer]
      true = manifest["actors"] |> Enum.take(2) |> Enum.map(& &1["index"]) == [0, 1]

      binding =
        :crypto.hash(:sha256, Enum.join([run, room, main, peer], ":"))
        |> Base.encode16(case: :lower)

      {:ok, Map.put(h, :binding, binding)}
    else
      _ -> {:error, :invalid}
    end
  end

  defp validate_namespace!(h) do
    for path <- [h.root, h.directory] do
      %{type: :directory, uid: uid, mode: mode} = File.lstat!(path)
      true = uid == h.uid and (mode &&& 0o777) == 0o700
    end

    Enum.reduce(tl(Path.split(h.directory)), "/", fn part, previous ->
      current = Path.join(previous, part)
      true = File.lstat!(current).type == :directory
      current
    end)

    true =
      Enum.all?(
        File.ls!(h.directory),
        &(&1 in (@names ++ Enum.map(@names, fn n -> n <> ".next" end)))
      )

    :ok
  end

  defp private_file!(path, uid) do
    %{type: :regular, uid: owner, mode: mode, links: links} = File.lstat!(path)
    true = owner == uid and (mode &&& 0o777) == 0o600 and links == 1
    :ok
  end

  defp identity!(path) do
    s = File.lstat!(path)
    {s.inode, s.major_device, s.minor_device, s.size, s.uid, s.mode, s.type}
  end

  defp role("native.bin"), do: "native"
  defp role("main.bin"), do: "main"
  defp role("peer.bin"), do: "peer"
end
