defmodule Juegamuchachon.Diagnostics.Journal do
  @moduledoc """
  Private asynchronous incident journal. Producers never perform filesystem IO or
  wait on this process. Admission is at most 250 events/second and 256 pending
  messages; short operator trace windows share a 10 events/second budget.

  `export/1` and `trace_window/3` are in-process helpers, not release-eval APIs.
  Private no-start eval uses Control's typed files to command this live writer.
  Export is bounded to 1,000 records / 1 MB, and supports run_id and match_id.
  """
  use GenServer
  alias Juegamuchachon.Diagnostics.{Control, Envelope, Store}
  @max_record_bytes 2048

  def start_link(opts \\ []) do
    name = Keyword.get(opts, :name, __MODULE__)

    GenServer.start_link(
      __MODULE__,
      Keyword.put(opts, :identity, name),
      if(name, do: [name: name], else: [])
    )
  end

  def record(server, event, trace? \\ false) do
    table = :persistent_term.get({__MODULE__, server}, nil)

    with true <- is_map(event) and :erlang.external_size(event) <= 4096 and Envelope.valid?(event),
         encoded = Jason.encode!(event) <> "\n",
         true <- byte_size(encoded) <= @max_record_bytes,
         true <- not trace? or trace_allowed?(table, event["run_id"]),
         true <- rate?(table, :rate, 250),
         count <- :ets.update_counter(table, :pending, {2, 1}),
         true <- reserve(table, count) do
      send(resolve(server), {:record, encoded})
      :ok
    else
      _ -> :dropped
    end
  rescue
    _ -> :dropped
  catch
    _, _ -> :dropped
  end

  def trace_enabled?(server, id) do
    table = :persistent_term.get({__MODULE__, server}, nil)

    case :ets.lookup(table, {:trace, id}) do
      [{_, deadline, remaining}] -> deadline > monotonic() and remaining > 0
      _ -> false
    end
  rescue
    _ -> false
  end

  def export(opts) when is_list(opts), do: export(__MODULE__, opts)

  def export(server \\ __MODULE__, opts \\ []) do
    if valid_options?(opts),
      do: safe_call(server, {:export, opts}),
      else: {:error, :invalid_options}
  end

  @doc "Read-only release-eval retrieval. Does not start another writer or mutate stored files."
  def read(opts \\ []) do
    if valid_options?(opts) do
      store = Store.open(read_only: true)

      if store.disabled,
        do: {:error, :storage_unavailable},
        else: {:ok, Store.export(store, opts)}
    else
      {:error, :invalid_options}
    end
  end

  def trace_window(run_id, duration_ms, events),
    do: trace_window(__MODULE__, run_id, duration_ms, events)

  def trace_window(server, run_id, duration_ms, events) do
    if Envelope.id?(run_id) and is_integer(duration_ms) and duration_ms in 1..30_000 and
         is_integer(events) and events in 1..120,
       do: safe_call(server, {:trace_window, run_id, duration_ms, events}),
       else: :error
  end

  @impl true
  def init(opts) do
    table = :ets.new(__MODULE__, [:set, :public, write_concurrency: true])

    :ets.insert(table, [
      {:pending, 0},
      {:rate, -1, 0},
      {:trace_rate, -1, 0},
      {:clock, Keyword.get(opts, :admission_clock, fn -> monotonic() end)}
    ])

    identity = Keyword.get(opts, :identity) || self()
    :persistent_term.put({__MODULE__, identity}, table)
    Process.send_after(self(), :prune, 10_000)
    control = Control.open(opts)
    if control.enabled, do: Process.send_after(self(), :control, 1000)
    {:ok, %{table: table, identity: identity, store: Store.open(opts), control: control}}
  end

  @impl true
  def handle_info({:record, encoded}, state) do
    :ets.update_counter(state.table, :pending, {2, -1})
    {:noreply, %{state | store: Store.append(state.store, encoded)}}
  end

  def handle_info(:prune, state) do
    prune_traces(state.table)
    Process.send_after(self(), :prune, 10_000)
    {:noreply, %{state | store: Store.prune(state.store)}}
  end

  def handle_info(:control, state) do
    state = poll_control(state)
    if state.control.enabled, do: Process.send_after(self(), :control, 1000)
    {:noreply, state}
  end

  def handle_info(:poll_control, state), do: {:noreply, poll_control(state)}

  def handle_info(_, state), do: {:noreply, state}

  @impl true
  def handle_call({:export, opts}, _from, state) do
    store = Store.prune(state.store)
    {:reply, {:ok, Store.export(store, opts)}, %{state | store: store}}
  end

  def handle_call({:trace_window, id, duration, events}, _from, state) do
    result = open_window(state.table, id, duration, events)
    {:reply, if(result == :ok, do: :ok, else: :error), state}
  end

  @impl true
  def terminate(_, state), do: :persistent_term.erase({__MODULE__, state.identity})

  defp poll_control(state) do
    {control, request} = Control.poll(state.control)

    control =
      if request do
        result =
          open_window(state.table, request["run_id"], request["duration_ms"], request["events"])

        Control.complete(control, request, result)
      else
        control
      end

    %{state | control: control}
  end

  defp open_window(table, id, duration, events) do
    prune_traces(table)

    cond do
      :ets.member(table, {:trace, id}) ->
        :active

      :ets.info(table, :size) >= 68 ->
        :limit

      true ->
        :ets.insert(table, {{:trace, id}, monotonic() + duration, events})
        :ok
    end
  end

  defp safe_call(server, message) do
    GenServer.call(server, message, 5000)
  catch
    :exit, _ -> {:error, :unavailable}
  end

  defp resolve(server) when is_pid(server), do: server
  defp resolve(server), do: Process.whereis(server)
  defp reserve(_table, count) when count <= 256, do: true

  defp reserve(table, _),
    do:
      (
        :ets.update_counter(table, :pending, {2, -1})
        false
      )

  defp rate?(table, key, limit) do
    second = div(:ets.lookup_element(table, :clock, 2).(), 1000)

    case :ets.lookup(table, key) do
      [{^key, ^second, _}] ->
        :ets.update_counter(table, key, {3, 1}) <= limit

      [old] ->
        if :ets.select_replace(table, [{old, [], [{:const, {key, second, 1}}]}]) == 1,
          do: true,
          else: false

      _ ->
        false
    end
  end

  defp trace_allowed?(table, id) do
    case :ets.lookup(table, {:trace, id}) do
      [{_, deadline, _}] ->
        deadline > monotonic() and rate?(table, :trace_rate, 10) and
          :ets.update_counter(table, {:trace, id}, {3, -1}) >= 0

      _ ->
        false
    end
  end

  defp prune_traces(table) do
    :ets.select_delete(table, [{{{:trace, :_}, :"$1", :_}, [{:"=<", :"$1", monotonic()}], [true]}])
  end

  defp valid_options?(opts) do
    is_list(opts) and Keyword.keyword?(opts) and
      Keyword.keys(opts) -- [:limit, :max_bytes, :run_id, :match_id] == [] and
      is_integer(Keyword.get(opts, :limit, 200)) and Keyword.get(opts, :limit, 200) in 1..1000 and
      is_integer(Keyword.get(opts, :max_bytes, 65_536)) and
      Keyword.get(opts, :max_bytes, 65_536) in 1..1_000_000 and
      (not Keyword.has_key?(opts, :run_id) or Envelope.id?(opts[:run_id])) and
      (not Keyword.has_key?(opts, :match_id) or match?({:ok, _}, Ecto.UUID.cast(opts[:match_id])))
  end

  defp monotonic, do: System.monotonic_time(:millisecond)
end
