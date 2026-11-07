defmodule Juegamuchachon.ProducerCaptureFixtures do
  def prepare_capture(roles \\ [101, 102], room \\ Ecto.UUID.generate()) do
    run = Ecto.UUID.generate()
    root = Path.join(System.tmp_dir!(), "jm-producer-test-#{run}")
    directory = Path.join(root, run)
    File.mkdir!(root)
    File.chmod!(root, 0o700)
    File.mkdir!(directory)
    File.chmod!(directory, 0o700)
    manifest = "/tmp/jm-benchmark-#{run}.json"

    profile = %{
      name: "snake12-display",
      competitors: 12,
      lobbies: 0,
      seats: 12,
      duration_ms: 300_000,
      rules: "snake-configured-feedback-rules-v1",
      input_hz: 5
    }

    actors = Enum.with_index(roles, 1) |> Enum.map(fn {id, index} -> %{id: id, index: index} end)

    File.write!(
      manifest,
      Jason.encode!(%{
        schema: "jm-benchmark-actors-v1",
        run_id: run,
        profile: profile,
        rooms: [room],
        actors: actors
      })
    )

    File.chmod!(manifest, 0o600)

    ExUnit.Callbacks.on_exit(fn ->
      File.rm_rf!(root)
      File.rm(manifest)
    end)

    %{
      run: run,
      room: room,
      roles: roles,
      root: root,
      directory: directory,
      manifest: manifest,
      config: %{
        root: root,
        directory: directory,
        selection: "feedback-0.5.2",
        profile: "snake12-display",
        room: room,
        roles: roles,
        source: String.duplicate("a", 40)
      }
    }
  end

  def capture_environment do
    keys = [
      environment: :test,
      benchmark_enabled: true,
      benchmark_producer_diagnostic: true,
      release_revision: String.duplicate("a", 40)
    ]

    old = Map.new(keys, fn {key, _} -> {key, Application.fetch_env(:juegamuchachon, key)} end)
    for {key, value} <- keys, do: Application.put_env(:juegamuchachon, key, value)

    ExUnit.Callbacks.on_exit(fn ->
      for {key, value} <- old do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)
  end
end
