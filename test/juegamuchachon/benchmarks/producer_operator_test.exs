defmodule Juegamuchachon.Benchmarks.ProducerOperatorTest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.ProducerCaptureFixtures
  alias Juegamuchachon.{Accounts, Rooms}
  alias Juegamuchachon.Benchmarks.{Operator, ProducerCapture}

  setup do
    capture_environment()

    keys = [
      benchmark_fixture_enabled: true,
      rooms_fixture_enabled: true,
      snake_preview_enabled: true
    ]

    old = Map.new(keys, fn {key, _} -> {key, Application.fetch_env(:juegamuchachon, key)} end)
    for {key, value} <- keys, do: Application.put_env(:juegamuchachon, key, value)

    on_exit(fn ->
      ProducerCapture.shutdown(ProducerCapture.handle())

      for {key, value} <- old do
        case value do
          {:ok, value} -> Application.put_env(:juegamuchachon, key, value)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()

        Rooms.GameSettings.ensure!("snake-primitive", gate)
        |> Ecto.Changeset.change(rules_version: "snake-configured-feedback-rules-v1")
        |> Repo.update()
      end)

    :ok
  end

  test "ordinary PostgreSQL operator actors and empty offer arm without rewriting their indexes" do
    f = prepare_capture_namespace()
    assert {:ok, manifest} = Operator.prepare(f.run, "snake12-display")
    assert Enum.map(manifest.actors, & &1.index) == Enum.to_list(0..11)
    assert {:ok, room} = Rooms.open_game_room("snake-primitive")
    assert room.game_release == "0.5.2"

    # Same room assignment as Operator.open_snake; actors/profile come unchanged
    # from the real PostgreSQL preparation. The no-start CLI writer is not used.
    {:ok, file} = File.open(f.manifest, [:write, :binary, :exclusive])

    try do
      File.chmod!(f.manifest, 0o600)
      :ok = IO.binwrite(file, Jason.encode!(%{manifest | rooms: [room.id]}))
    after
      File.close(file)
    end

    roles = manifest.actors |> Enum.take(2) |> Enum.map(& &1.id)

    config = %{
      root: f.root,
      directory: f.directory,
      selection: "feedback-0.5.2",
      profile: "snake12-display",
      room: room.id,
      roles: roles,
      source: Application.fetch_env!(:juegamuchachon, :release_revision)
    }

    h = ProducerCapture.arm(f.run, config)

    try do
      assert is_map(h)
      assert h.roles == roles
      assert Enum.sort(File.ls!(f.directory)) == ~w(main.bin native.bin peer.bin)
      assert Repo.aggregate(Accounts.User, :count) == 12
      assert Repo.aggregate(Rooms.Participation, :count) == 0
      assert Repo.aggregate(Rooms.Match, :count) == 0
    after
      ProducerCapture.shutdown(h)
    end
  end
end
