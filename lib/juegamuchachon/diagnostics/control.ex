defmodule Juegamuchachon.Diagnostics.Control do
  @moduledoc """
  One private tmpfs slot for a typed trace request from a separate no-start eval.
  It never starts an application, Repo, journal, network listener or code evaluator.
  Only the existing live Journal consumes requests and changes trace admission.
  """
  import Bitwise
  alias Juegamuchachon.Diagnostics
  alias Diagnostics.Envelope
  @files ~w(status.json status.next request.json request.next)
  @request_keys ~w(schema boot_id sequence run_id duration_ms events issued_at_ms expires_at_ms)
  @status_keys ~w(schema boot_id sequence result run_id active_until_ms observed_at_ms)
  @results ~w(ready processing applied replay wrong_boot expired invalid_request rate_limited active limit)

  def request_trace(run_id, duration, events, opts \\ []) do
    if valid_trace?(run_id, duration, events) do
      directory = directory(opts)
      uid = uid()

      with {:ok, status} <- read_status(directory, uid),
           true <- status["sequence"] < 1_000_000 do
        now = System.system_time(:millisecond)

        request = %{
          "schema" => "game-trace-request-v1",
          "boot_id" => status["boot_id"],
          "sequence" => status["sequence"] + 1,
          "run_id" => run_id,
          "duration_ms" => duration,
          "events" => events,
          "issued_at_ms" => now,
          "expires_at_ms" => now + 5000
        }

        with :ok <- publish_request(directory, uid, Jason.encode!(request)) do
          {:ok, %{sequence: request["sequence"], run_id: run_id, status: "queued"}}
        end
      else
        _ -> {:error, :unavailable}
      end
    else
      {:error, :invalid_request}
    end
  rescue
    _ -> {:error, :unavailable}
  end

  def status(opts \\ []) do
    with {:ok, value} <- read_status(directory(opts), uid()),
         do: {:ok, Map.delete(value, "boot_id")}
  rescue
    _ -> {:error, :unavailable}
  end

  @doc false
  def open(opts) do
    clock = Keyword.get(opts, :control_clock, fn -> System.monotonic_time(:millisecond) end)

    state = %{
      directory: Keyword.get(opts, :control_directory, directory([])),
      uid: uid(),
      boot_id: Diagnostics.id(),
      sequence: 0,
      result: "ready",
      run_id: nil,
      active_until_ms: 0,
      clock: clock,
      window_at: clock.(),
      requests: 0,
      enabled: false
    }

    guarded(state, fn ->
      report_directory =
        Keyword.get(
          opts,
          :directory,
          Application.get_env(:juegamuchachon, :game_incident_directory)
        )

      true = separate?(state.directory, report_directory)
      :ok = create_directory(state.directory, state.uid)
      true = namespace?(state.directory, state.uid)

      for name <- ~w(request.json request.next status.next),
          do: remove_if_present(state.directory, name)

      publish_status(%{state | enabled: true})
    end)
  end

  @doc false
  def poll(%{enabled: false} = state), do: {state, nil}

  def poll(state) do
    try do
      true = namespace?(state.directory, state.uid)
      expire_unpublished(state.directory)
      path = Path.join(state.directory, "request.json")

      case File.lstat(path) do
        {:error, :enoent} ->
          {state, nil}

        {:ok, _} ->
          {:ok, bytes} = read_bound(path)
          now = state.clock.()

          state =
            if now - state.window_at >= 60_000,
              do: %{state | window_at: now, requests: 0},
              else: state

          state = %{state | requests: min(state.requests + 1, 5)}
          {state, request} = classify(state, bytes)
          # Acknowledge sequence before freeing the single pending slot.
          state = publish_status(state)
          :ok = File.rm(path)
          {state, request}

        _ ->
          {%{state | enabled: false}, nil}
      end
    rescue
      _ -> {%{state | enabled: false}, nil}
    end
  end

  @doc false
  def complete(state, request, result) do
    guarded(state, fn ->
      state =
        case result do
          :ok ->
            %{
              state
              | result: "applied",
                run_id: request["run_id"],
                active_until_ms: System.system_time(:millisecond) + request["duration_ms"]
            }

          :active ->
            %{state | result: "active"}

          :limit ->
            %{state | result: "limit"}
        end

      publish_status(state)
    end)
  end

  defp classify(state, bytes) do
    with true <- byte_size(bytes) <= 1024,
         {:ok, request} <- Jason.decode(bytes),
         true <- request_schema?(request) do
      cond do
        request["boot_id"] != state.boot_id ->
          {%{state | result: "wrong_boot"}, nil}

        request["sequence"] <= state.sequence ->
          {%{state | result: "replay"}, nil}

        request["sequence"] != state.sequence + 1 ->
          {%{state | result: "invalid_request"}, nil}

        true ->
          state = %{state | sequence: request["sequence"]}
          now = System.system_time(:millisecond)

          cond do
            request["issued_at_ms"] > now or request["expires_at_ms"] < now or
                (request["expires_at_ms"] - request["issued_at_ms"]) not in 1..5000 ->
              {%{state | result: "expired"}, nil}

            state.requests > 4 ->
              {%{state | result: "rate_limited"}, nil}

            true ->
              {%{state | result: "processing"}, request}
          end
      end
    else
      _ -> {%{state | result: "invalid_request"}, nil}
    end
  end

  defp request_schema?(request) when is_map(request) do
    Enum.sort(Map.keys(request)) == Enum.sort(@request_keys) and
      request["schema"] == "game-trace-request-v1" and Envelope.id?(request["boot_id"]) and
      is_integer(request["sequence"]) and request["sequence"] in 1..1_000_000 and
      valid_trace?(request["run_id"], request["duration_ms"], request["events"]) and
      is_integer(request["issued_at_ms"]) and is_integer(request["expires_at_ms"])
  end

  defp request_schema?(_), do: false

  defp valid_trace?(id, duration, events),
    do:
      Envelope.id?(id) and is_integer(duration) and
        duration in 1..30_000 and is_integer(events) and events in 1..120

  defp read_status(directory, uid) do
    with true <- namespace?(directory, uid),
         {:ok, bytes} <- read_bound(Path.join(directory, "status.json")),
         true <- byte_size(bytes) <= 1024,
         {:ok, value} <- Jason.decode(bytes),
         true <- status_schema?(value) do
      {:ok, value}
    else
      _ -> {:error, :unavailable}
    end
  end

  defp status_schema?(value) when is_map(value) do
    Enum.sort(Map.keys(value)) == Enum.sort(@status_keys) and
      value["schema"] == "game-trace-control-v1" and
      Envelope.id?(value["boot_id"]) and is_integer(value["sequence"]) and
      value["sequence"] in 0..1_000_000 and
      value["result"] in @results and (is_nil(value["run_id"]) or Envelope.id?(value["run_id"])) and
      is_integer(value["active_until_ms"]) and is_integer(value["observed_at_ms"])
  end

  defp status_schema?(_), do: false

  defp publish_request(directory, uid, bytes) when byte_size(bytes) <= 1024 do
    path = Path.join(directory, "request.json")
    next = Path.join(directory, "request.next")

    with true <- namespace?(directory, uid), true <- absent?(path) do
      case File.open(next, [:write, :binary, :exclusive], fn file ->
             :ok = File.chmod(next, 0o600)
             if absent?(path), do: IO.binwrite(file, bytes), else: {:error, :busy}
           end) do
        {:ok, :ok} ->
          case File.rename(next, path) do
            :ok ->
              :ok

            _ ->
              File.rm(next)
              {:error, :unavailable}
          end

        {:ok, _} ->
          File.rm(next)
          {:error, :busy}

        {:error, :eexist} ->
          {:error, :busy}

        _ ->
          {:error, :unavailable}
      end
    else
      false -> if(absent?(path), do: {:error, :unavailable}, else: {:error, :busy})
    end
  end

  defp publish_status(state) do
    true = namespace?(state.directory, state.uid)

    value = %{
      "schema" => "game-trace-control-v1",
      "boot_id" => state.boot_id,
      "sequence" => state.sequence,
      "result" => state.result,
      "run_id" => state.run_id,
      "active_until_ms" => state.active_until_ms,
      "observed_at_ms" => System.system_time(:millisecond)
    }

    bytes = Jason.encode!(value)
    true = byte_size(bytes) <= 1024
    next = Path.join(state.directory, "status.next")

    {:ok, :ok} =
      File.open(next, [:write, :binary, :exclusive], fn file ->
        :ok = File.chmod(next, 0o600)
        IO.binwrite(file, bytes)
      end)

    :ok = File.rename(next, Path.join(state.directory, "status.json"))
    state
  end

  defp read_bound(path) do
    File.open(path, [:read, :binary], fn file ->
      case IO.binread(file, 1025) do
        :eof -> ""
        bytes when is_binary(bytes) -> bytes
        _ -> raise "control_read_failed"
      end
    end)
  end

  defp expire_unpublished(directory) do
    path = Path.join(directory, "request.next")

    case File.lstat(path, time: :posix) do
      {:ok, %{mtime: modified}} ->
        if System.system_time(:millisecond) - modified * 1000 > 5000, do: File.rm!(path)

      {:error, :enoent} ->
        :ok
    end
  end

  defp absent?(path), do: match?({:error, :enoent}, File.lstat(path))

  defp remove_if_present(directory, name) do
    path = Path.join(directory, name)
    if not absent?(path), do: File.rm!(path)
  end

  defp create_directory(path, uid) do
    true = is_binary(path) and Path.type(path) == :absolute and Path.expand(path) == path

    if absent?(path) do
      true = ancestors?(Path.dirname(path))
      :ok = File.mkdir(path)
      :ok = File.chmod(path, 0o700)
    end

    true = safe_directory?(path, uid)
    :ok
  end

  defp namespace?(directory, uid) do
    safe_directory?(directory, uid) and
      case File.ls(directory) do
        {:ok, names} ->
          length(names) <= 4 and
            Enum.all?(names, fn name ->
              name in @files and
                case File.lstat(Path.join(directory, name)) do
                  {:ok, %{type: :regular, uid: ^uid, links: 1, mode: mode, size: size}} ->
                    band(mode, 0o777) == 0o600 or
                      (String.ends_with?(name, ".next") and size == 0 and band(mode, 0o022) == 0)

                  _ ->
                    false
                end
            end)

        _ ->
          false
      end
  end

  defp safe_directory?(path, uid) do
    is_binary(path) and is_integer(uid) and Path.type(path) == :absolute and
      Path.expand(path) == path and
      ancestors?(path) and
      case File.lstat(path) do
        {:ok, %{uid: ^uid, mode: mode}} -> band(mode, 0o777) == 0o700
        _ -> false
      end
  end

  defp ancestors?("/"), do: true

  defp ancestors?(path),
    do: match?({:ok, %{type: :directory}}, File.lstat(path)) and ancestors?(Path.dirname(path))

  defp separate?(control, report) do
    is_binary(control) and
      (is_nil(report) or
         (is_binary(report) and control != report and
            not String.starts_with?(control, report <> "/") and
            not String.starts_with?(report, control <> "/")))
  end

  defp directory(opts),
    do:
      Keyword.get(
        opts,
        :directory,
        Application.get_env(:juegamuchachon, :game_incident_control_directory)
      )

  defp uid do
    case File.stat("/proc/self") do
      {:ok, %{uid: uid}} -> uid
      _ -> nil
    end
  end

  defp guarded(state, fun) do
    fun.()
  rescue
    _ -> %{state | enabled: false}
  end
end
