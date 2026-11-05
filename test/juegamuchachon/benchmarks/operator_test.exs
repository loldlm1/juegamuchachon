defmodule Juegamuchachon.Benchmarks.OperatorTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.{Accounts, Benchmarks.Operator, GameFixtures, Repo, Rooms, Wallets}

  setup do
    GameFixtures.runtime_setup()
    original = Application.get_env(:juegamuchachon, :benchmark_fixture_enabled)
    environment = Application.get_env(:juegamuchachon, :environment)
    Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true)

    on_exit(fn ->
      Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, original)
      Application.put_env(:juegamuchachon, :environment, environment)
    end)

    :ok
  end

  @tag :saved_profile
  test "saved current and historical cohort profiles preserve exact identities and reject altered bounds" do
    current = %{
      "name" => "snake12",
      "competitors" => 12,
      "lobbies" => 0,
      "seats" => 12,
      "duration_ms" => 300_000,
      "rules" => "snake-configured-steering-rules-v1",
      "input_hz" => 5
    }

    legacy = Map.put(current, "rules", "snake-configured-contact-rules-v1")
    assert Operator.valid_saved_profile?(current)
    assert Operator.valid_saved_profile?(legacy)

    for invalid <- [
          nil,
          %{},
          Map.put(current, "seats", 2),
          Map.put(legacy, "duration_ms", 30_000),
          Map.put(current, "rules", "unknown"),
          Map.put(current, "extra", true),
          Map.put(current, "name", "unknown")
        ] do
      refute Operator.valid_saved_profile?(invalid)
    end
  end

  test "scoped actors use consent, normal local confirmation and password contracts with no owner promotion" do
    assert {:ok, manifest} = Operator.prepare(Ecto.UUID.generate(), "local-smoke")
    assert length(manifest.actors) == 6

    for actor <- manifest.actors do
      user = Accounts.get_user_by_email(actor.email)
      assert Accounts.User.email_verified?(user) && user.terms_accepted_at
      refute Accounts.User.mailbox_verified?(user)
      refute user.adult_declared_at
      assert user.role == :player
      assert Accounts.get_user_by_email_and_password(actor.email, actor.password).id == actor.id

      assert {:ok, %{wallet: %{available_minor: 10_000, reserved_minor: 0}}} =
               Wallets.overview(Accounts.Scope.for_user(user))
    end

    assert Repo.aggregate(Rooms.Room, :count) == 0
  end

  test "staging preparation cannot silently change the accepted live room policy" do
    {:ok, _} = Rooms.configure_fixture(%{max_players: 3})
    Application.put_env(:juegamuchachon, :environment, :staging)
    assert {:error, :policy_mismatch} = Operator.prepare(Ecto.UUID.generate(), "staging50")
    assert Repo.get!(Rooms.Settings, 1).max_players == 3
  end

  test "scoped financial readback verifies winner amounts from outcomes and rejects altered awards" do
    alias Juegamuchachon.{GameRuntime, Games, Payments, Settlements}
    alias Accounts.Scope
    assert {:ok, manifest} = Operator.prepare(Ecto.UUID.generate(), "local-smoke")

    rooms =
      for pair <- manifest.actors |> Enum.take(4) |> Enum.chunk_every(2) do
        {:ok, room} = Rooms.open_fixture_room()

        identities =
          for actor <- pair do
            user = Accounts.get_user!(actor.id)

            {:ok, _} =
              Rooms.join(Scope.for_user(user), room.id, %{
                "operation_id" => Ecto.UUID.generate(),
                "quote_id" => room.id
              })

            token = Accounts.generate_user_session_token(user)
            {:ok, _} = Rooms.connect(token, room.id)
            {:ok, identity} = Games.authenticate(token)
            identity
          end

        match = Repo.get_by!(Rooms.Match, room_id: room.id)
        {:ok, _} = GameRuntime.input(hd(identities), match.id, %{"seq" => 1, "action" => "right"})
        GameFixtures.Clock.advance(10000)
        {:ok, _} = GameRuntime.advance(match.id)
        {:ok, _} = Settlements.settle(match.id)
        room.id
      end

    mixed = Accounts.get_user!(List.last(manifest.actors).id) |> Scope.for_user()

    {:ok, _} =
      Wallets.recharge(mixed, %{"operation_id" => manifest.mixed.credit, "amount" => "2"})

    {:ok, _} =
      Payments.request_withdrawal(mixed, %{
        "operation_id" => manifest.mixed.debit,
        "amount" => "1,00"
      })

    for {id, status} <- [{manifest.mixed.credit, "completed"}, {manifest.mixed.debit, "failed"}] do
      {:ok, _} = Payments.MockControl.set_outcome(id, status)
      {:ok, _} = Payments.process(id)
    end

    saved = manifest |> Map.put(:rooms, rooms) |> Jason.encode!() |> Jason.decode!()
    result = Operator.verify(saved)
    assert result.ok
    assert result.house_minor == 600
    assert result.issued_minor == length(manifest.actors) * 10_000 + 200
    assert Enum.map(result.players, & &1.prize_minor) == [1700, 0, 1700, 0]
    assert Enum.map(result.players, & &1.net_minor) == [700, -1000, 700, -1000]
    assert Enum.map(result.players, & &1.available_minor) == [10700, 9000, 10700, 9000]

    participation = Repo.get_by!(Rooms.Participation, user_id: hd(manifest.actors).id)
    Repo.update!(Ecto.Changeset.change(participation, prize_minor: 850, net_minor: -150))
    assert_raise MatchError, fn -> Operator.verify(saved) end
  end

  test "all production roles and invalid identities refuse fixture preparation" do
    assert {:error, :invalid_run} = Operator.prepare("unsafe", "local-smoke")
    Application.put_env(:juegamuchachon, :environment, :production)
    assert {:error, :fixture_disabled} = Operator.prepare(Ecto.UUID.generate(), "staging50")
    # This VM already has an application: denial must happen before the
    # no-start/process/Repo boundary, not after opening a production Repo.
    assert {:error, :fixture_disabled} = Operator.execute(:metrics, Ecto.UUID.generate())
  end
end
