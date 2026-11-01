defmodule Juegamuchachon.RateLimit do
  @moduledoc """
  Bounded fixed-window budgets for this application instance.

  Keys are hashed before storage, with at most 10,000 active keys and 1,024 bytes
  per caller-supplied key. Expiry uses monotonic milliseconds. Full or unavailable
  limiters deny new requests; expired entries are pruned once per second.

  Counters reset when the supervised process restarts. These limits protect one
  application instance; additional instances would need a shared limiter.
  """
  use GenServer

  @max_key_bytes 1_024
  @prune_interval 1_000

  def start_link(opts \\ []) do
    name = Keyword.get(opts, :name, __MODULE__)
    GenServer.start_link(__MODULE__, opts, if(name, do: [name: name], else: []))
  end

  @doc "Checks and consumes a budget atomically; `server` permits an isolated instance."
  def allow?(key, limit \\ 10, window_ms \\ 60_000, server \\ __MODULE__)

  def allow?(key, limit, window_ms, server)
      when is_integer(limit) and limit > 0 and is_integer(window_ms) and window_ms > 0 do
    if :erlang.external_size(key) <= @max_key_bytes do
      digest = :crypto.hash(:sha256, :erlang.term_to_binary(key))
      GenServer.call(server, {:allow, digest, limit, window_ms})
    else
      false
    end
  catch
    :exit, _reason -> false
  end

  def allow?(_key, _limit, _window_ms, _server), do: false

  @impl true
  def init(opts) do
    clock = Keyword.get(opts, :clock, fn -> System.monotonic_time(:millisecond) end)
    schedule_prune()

    {:ok,
     %{
       buckets: %{},
       max_keys: min(Keyword.get(opts, :max_keys, 10_000), 10_000),
       clock: clock,
       next_prune: clock.() + @prune_interval
     }}
  end

  @impl true
  def handle_call({:allow, key, limit, window_ms}, _from, state) do
    now = state.clock.()
    state = if now >= state.next_prune, do: prune(state, now), else: state

    case Map.get(state.buckets, key) do
      {_count, expires} when expires <= now ->
        {:reply, true, put_bucket(state, key, 1, now + window_ms)}

      {count, expires} when count < limit ->
        {:reply, true, put_bucket(state, key, count + 1, expires)}

      {_count, _expires} ->
        {:reply, false, state}

      nil when map_size(state.buckets) < state.max_keys ->
        {:reply, true, put_bucket(state, key, 1, now + window_ms)}

      nil ->
        {:reply, false, state}
    end
  end

  @impl true
  def handle_info(:prune, state) do
    schedule_prune()
    {:noreply, prune(state, state.clock.())}
  end

  defp put_bucket(state, key, count, expires) do
    %{state | buckets: Map.put(state.buckets, key, {count, expires})}
  end

  defp prune(state, now) do
    buckets = Map.reject(state.buckets, fn {_key, {_count, expires}} -> expires <= now end)
    %{state | buckets: buckets, next_prune: now + @prune_interval}
  end

  defp schedule_prune, do: Process.send_after(self(), :prune, @prune_interval)
end
