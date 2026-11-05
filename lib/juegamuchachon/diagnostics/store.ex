defmodule Juegamuchachon.Diagnostics.Store do
  @moduledoc false
  # This dedicated namespace contains only bounded JSONL segments. Logger's wrap
  # handler has useful overload controls, but cannot apply our per-record schema,
  # age/export policy and private owned-path checks. No general Logger is changed.
  import Bitwise
  alias Juegamuchachon.Diagnostics.Envelope
  @retention_ms 7 * 24 * 60 * 60 * 1000
  @max_bytes 50_000_000
  @max_segments 512
  @max_segment_bytes 128_000
  @segment_name ~r/^\d{13}-[A-Za-z0-9_-]{24}\.jsonl$/

  def open(opts) do
    state = %{
      directory:
        Keyword.get(
          opts,
          :directory,
          Application.get_env(:juegamuchachon, :game_incident_directory)
        ),
      clock: Keyword.get(opts, :clock, fn -> System.system_time(:millisecond) end),
      retention: bounded(opts, :retention_ms, @retention_ms),
      maximum: bounded(opts, :max_bytes, @max_bytes),
      segment_bytes: bounded(opts, :segment_bytes, @max_segment_bytes),
      segments: [],
      active: nil,
      read_only: Keyword.get(opts, :read_only, false),
      disabled: false,
      uid: uid()
    }

    guarded(state, fn ->
      true = safe_directory?(state)
      {:ok, names} = File.ls(state.directory)
      true = length(names) <= @max_segments
      segments = Enum.map(names, &inspect_segment!(state, &1)) |> Enum.sort_by(& &1.name)
      state = %{state | segments: segments}

      if state.read_only do
        true = total(state) <= state.maximum
        state
      else
        prune(state)
      end
    end)
  end

  def append(%{disabled: true} = state, _), do: state
  def append(%{read_only: true} = state, _), do: state

  def append(state, encoded) do
    guarded(state, fn ->
      true = safe_directory?(state)
      state = prune(state)
      state = make_room(state, byte_size(encoded))

      if byte_size(encoded) > state.maximum do
        state
      else
        state = ensure_active(state, byte_size(encoded))
        path = Path.join(state.directory, state.active)
        segment = Enum.find(state.segments, &(&1.name == state.active))
        true = safe_file?(state, path)
        :ok = File.write(path, encoded, [:append, :binary])

        segments =
          List.replace_at(state.segments, length(state.segments) - 1, %{
            segment
            | size: segment.size + byte_size(encoded)
          })

        %{state | segments: segments}
      end
    end)
  end

  def prune(%{disabled: true} = state), do: state
  def prune(%{read_only: true} = state), do: state

  def prune(state) do
    guarded(state, fn ->
      true = safe_directory?(state)
      cutoff = state.clock.() - state.retention
      {expired, kept} = Enum.split_while(state.segments, &(&1.at <= cutoff))
      Enum.each(expired, &remove!(state, &1))

      state = %{
        state
        | segments: kept,
          active: if(Enum.any?(kept, &(&1.name == state.active)), do: state.active)
      }

      make_room(state, 0)
    end)
  end

  def export(%{disabled: true}, _opts), do: []

  def export(state, opts) do
    try do
      true = safe_directory?(state)
      limit = Keyword.get(opts, :limit, 200)
      maximum = Keyword.get(opts, :max_bytes, 65_536)
      cutoff = state.clock.() - state.retention

      state.segments
      |> Stream.flat_map(fn segment ->
        path = Path.join(state.directory, segment.name)

        if safe_file?(state, path) do
          # Reading a segment is bounded even when a partial/corrupt line exists.
          {:ok, data} =
            File.open(path, [:read, :binary], fn file ->
              # A read-only concurrent snapshot cannot decode bytes appended
              # after inspection. Sum of inspected sizes is at most 50 MB.
              IO.binread(file, min(segment.size, @max_segment_bytes + 2048))
            end)

          decode(if(is_binary(data), do: data, else: ""), cutoff, opts)
        else
          []
        end
      end)
      |> Enum.reduce_while({[], 2}, fn event, {events, bytes} ->
        size = byte_size(Jason.encode!(event)) + 1

        if length(events) >= limit or bytes + size > maximum,
          do: {:halt, {events, bytes}},
          else: {:cont, {[event | events], bytes + size}}
      end)
      |> elem(0)
      |> Enum.reverse()
    rescue
      _ -> []
    catch
      _, _ -> []
    end
  end

  defp decode(data, cutoff, opts) do
    # Never accept a trailing partial record, or arbitrary JSON recovered from disk.
    data
    |> String.split("\n")
    |> Enum.drop(-1)
    |> Enum.flat_map(fn line ->
      with true <- byte_size(line) <= 2048,
           {:ok, event} <- Jason.decode(line),
           true <- Envelope.valid?(event),
           true <- event["observed_at_ms"] > cutoff,
           true <- is_nil(opts[:run_id]) or event["run_id"] == opts[:run_id],
           true <- is_nil(opts[:match_id]) or event["match_id"] == opts[:match_id] do
        [event]
      else
        _ -> []
      end
    end)
  end

  defp make_room(state, extra) do
    if state.segments != [] and
         (total(state) + extra > state.maximum or length(state.segments) >= @max_segments) do
      [first | rest] = state.segments
      remove!(state, first)

      make_room(
        %{
          state
          | segments: rest,
            active: if(state.active == first.name, do: nil, else: state.active)
        },
        extra
      )
    else
      state
    end
  end

  defp ensure_active(state, size) do
    segment = Enum.find(state.segments, &(&1.name == state.active))

    if segment && segment.size + size <= state.segment_bytes do
      state
    else
      at = state.clock.()

      name =
        String.pad_leading(Integer.to_string(at), 13, "0") <>
          "-" <> Juegamuchachon.Diagnostics.id() <> ".jsonl"

      path = Path.join(state.directory, name)

      {:ok, :ok} =
        File.open(path, [:write, :binary, :exclusive], fn _ -> File.chmod(path, 0o600) end)

      %{state | active: name, segments: state.segments ++ [%{name: name, at: at, size: 0}]}
    end
  end

  defp inspect_segment!(state, name) do
    true = name =~ @segment_name
    path = Path.join(state.directory, name)
    true = safe_file?(state, path)
    {:ok, stat} = File.lstat(path)
    true = stat.size <= @max_segment_bytes + 2048
    %{name: name, at: String.to_integer(binary_part(name, 0, 13)), size: stat.size}
  end

  defp remove!(state, segment) do
    path = Path.join(state.directory, segment.name)
    true = safe_file?(state, path)
    :ok = File.rm(path)
  end

  defp safe_directory?(%{directory: path, uid: uid}) do
    is_binary(path) and is_integer(uid) and Path.type(path) == :absolute and
      Path.expand(path) == path and
      Enum.all?(ancestors(path), fn parent ->
        case File.lstat(parent) do
          {:ok, %{type: :directory}} -> true
          _ -> false
        end
      end) and
      case File.lstat(path) do
        {:ok, %{type: :directory, uid: ^uid, mode: mode}} -> band(mode, 0o777) == 0o700
        _ -> false
      end
  end

  defp ancestors("/"), do: ["/"]
  defp ancestors(path), do: [path | ancestors(Path.dirname(path))]

  defp safe_file?(state, path) do
    case File.lstat(path) do
      {:ok, %{type: :regular, uid: uid, mode: mode, links: 1}} ->
        uid == state.uid and band(mode, 0o777) == 0o600

      _ ->
        false
    end
  end

  defp guarded(state, function) do
    function.()
  rescue
    _ -> %{state | disabled: true}
  catch
    _, _ -> %{state | disabled: true}
  end

  defp uid do
    case File.stat("/proc/self") do
      {:ok, %{uid: uid}} -> uid
      _ -> nil
    end
  end

  defp bounded(opts, key, maximum) do
    case Keyword.get(opts, key, maximum) do
      value when is_integer(value) and value > 0 -> min(value, maximum)
      _ -> maximum
    end
  end

  defp total(state), do: Enum.sum(Enum.map(state.segments, & &1.size))
end
