defmodule Juegamuchachon.Benchmarks.SnakeCohortTest do
  use Juegamuchachon.DataCase, async: false

  alias Juegamuchachon.{
    Accounts,
    Benchmarks.Operator,
    Benchmarks.SnakeCohort,
    GameFixtures,
    Repo,
    Rooms
  }

  defmodule RuntimeWallClock do
    @behaviour Juegamuchachon.Clock
    def utc_now do
      DateTime.add(DateTime.utc_now(:second), div(GameFixtures.Clock.monotonic_ms(), 1000))
    end
  end

  setup do
    GameFixtures.runtime_setup()
    keys = [:benchmark_fixture_enabled, :snake_preview_enabled, :clock]
    old = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :clock, RuntimeWallClock)
    Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :snake_preview_enabled, true)

    on_exit(fn ->
      Enum.each(old, fn
        {key, {:ok, value}} -> Application.put_env(:juegamuchachon, key, value)
        {key, :error} -> Application.delete_env(:juegamuchachon, key)
      end)
    end)

    # This suite replays the immutable original-source baseline reader, not the new candidate launcher.
    {:ok, _} =
      Repo.transact(fn ->
        gate = Rooms.lock_gate!()
        settings = Rooms.GameSettings.ensure!("snake-primitive", gate)

        settings
        |> Ecto.Changeset.change(rules_version: "snake-configured-steering-rules-v1")
        |> Repo.update()
      end)

    :ok
  end

  test "fixed twelve-player profile provisions genuine confirmed dummy players and no owner or pending transfer" do
    assert {:ok, manifest} = Operator.prepare(Ecto.UUID.generate(), "snake12")
    assert manifest.profile.rules == "snake-configured-steering-rules-v1"
    assert length(manifest.actors) == 12
    assert manifest.mixed == nil
    assert Repo.aggregate(Rooms.Room, :count) == 0

    for actor <- manifest.actors do
      user = Accounts.get_user_by_email_and_password(actor.email, actor.password)
      assert user.role == :player and Accounts.User.email_verified?(user)
    end
  end

  test "original-source baseline operator fails closed against the newly selected candidate policy" do
    settings = Repo.get!(Rooms.GameSettings, "snake-primitive")

    for rules <- ["snake-configured-impulso-rules-v1", "snake-configured-coiling-rules-v1"] do
      settings
      |> Ecto.Changeset.change(rules_version: rules)
      |> Repo.update!()

      users = Repo.aggregate(Accounts.User, :count)
      assert {:error, :policy_mismatch} = Operator.prepare(Ecto.UUID.generate(), "snake12")
      assert Repo.aggregate(Accounts.User, :count) == users
      assert Repo.aggregate(Rooms.Room, :count) == 0
    end
  end

  test "saved contact0.1 reader preserves exact legacy contract while rejecting a current-profile mismatch" do
    alias Juegamuchachon.{GameRuntime, Games, Settlements}
    alias Juegamuchachon.Games.SnakeConfiguredProfile
    {:ok, m} = Operator.prepare(Ecto.UUID.generate(), "snake12")
    {:ok, quote} = SnakeConfiguredProfile.quote()
    room = Repo.insert!(struct(Rooms.Room, quote))

    identities =
      for actor <- m.actors do
        user = Accounts.get_user!(actor.id)

        {:ok, _} =
          Rooms.join(Accounts.Scope.for_user(user), room.id, %{
            "operation_id" => Ecto.UUID.generate(),
            "quote_id" => room.id
          })

        token = Accounts.generate_user_session_token(user)
        {:ok, _} = Rooms.connect(token, room.id)
        {:ok, identity} = Games.authenticate(token)

        identity
      end

    match = Repo.get_by!(Rooms.Match, room_id: room.id)

    for identity <- identities,
        do:
          {:ok, _} =
            GameRuntime.input(identity, match.id, %{"seq" => 1, "angle" => 0.0, "boost" => false})

    for _ <- 1..6 do
      GameFixtures.Clock.advance(50_000)
      {:ok, _} = GameRuntime.advance(match.id)
    end

    {:ok, _} = Settlements.settle(match.id)
    saved = m |> Map.put(:rooms, [room.id]) |> Jason.encode!() |> Jason.decode!()
    assert_raise MatchError, fn -> SnakeCohort.verify(saved) end
    saved = put_in(saved, ["profile", "rules"], "snake-configured-contact-rules-v1")

    assert %{
             ok: true,
             contract: %{"game_release" => "0.1.0", "adapter" => "snake-configured-contact-v1"}
           } = SnakeCohort.verify(saved)
  end

  test "independent saved-score tie readback uses occupied positions and saved user ID cents order" do
    scores =
      [
        %{"user_id" => 19, "score" => 8},
        %{"user_id" => 7, "score" => 8},
        %{"user_id" => 3, "score" => 8}
      ] ++
        for id <- 20..28, do: %{"user_id" => id, "score" => div(28 - id, 2)}

    prizes = SnakeCohort.prizes(scores)
    assert prizes[3] == 12434
    assert prizes[7] == 12433
    assert prizes[19] == 12433
    assert Enum.sum(Map.values(prizes)) == 102_000
    assert Enum.all?(Map.values(prizes), &(&1 > 0))
    all = SnakeCohort.prizes(for id <- 1..12, do: %{"user_id" => id, "score" => 0})
    assert Enum.uniq(Map.values(all)) == [8500]
  end

  test "saved real N12 outcome verifies exact ledger, owner amounts and original identities; altered award is rejected" do
    alias Juegamuchachon.{GameRuntime, Games, Settlements}
    {:ok, m} = Operator.prepare(Ecto.UUID.generate(), "snake12")
    {:ok, quote} = Juegamuchachon.Games.SnakeSteeringProfile.quote()
    {:ok, room} = Repo.insert(struct(Rooms.Room, quote))

    identities =
      for actor <- m.actors do
        user = Accounts.get_user!(actor.id)

        {:ok, _} =
          Rooms.join(Accounts.Scope.for_user(user), room.id, %{
            "operation_id" => Ecto.UUID.generate(),
            "quote_id" => room.id
          })

        token = Accounts.generate_user_session_token(user)
        {:ok, _} = Rooms.connect(token, room.id)
        {:ok, identity} = Games.authenticate(token)
        identity
      end

    match = Repo.get_by!(Rooms.Match, room_id: room.id)

    for identity <- identities,
        do:
          assert(
            {:ok, _} =
              GameRuntime.input(identity, match.id, %{
                "seq" => 1,
                "angle" => 0.0,
                "boost" => false
              })
          )

    for _ <- 1..6 do
      GameFixtures.Clock.advance(50_000)
      assert {:ok, _} = GameRuntime.advance(match.id)
    end

    assert {:ok, _} = Settlements.settle(match.id)
    saved = m |> Map.put(:rooms, [room.id]) |> Jason.encode!() |> Jason.decode!()
    result = SnakeCohort.verify(saved)
    assert result.commits == 12 and result.settlements == 12 and result.house_minor == 18000
    assert result.outcome["elapsed_ms"] == 300_000
    assert result.contract["game_release"] == "0.2.0"
    assert result.contract["movement_version"] == "size-aware-radius-v1"
    assert length(result.operation_ids) == length(Enum.uniq(result.operation_ids))
    p = Repo.get_by!(Rooms.Participation, user_id: hd(m.actors).id)
    import Ecto.Query
    alias Juegamuchachon.Wallets.{Entry, Operation}
    legs = Repo.all(from e in Entry, where: e.operation_id == ^p.join_operation_id)
    assert length(legs) == 2
    Repo.delete_all(from e in Entry, where: e.operation_id == ^p.join_operation_id)
    assert_raise MatchError, fn -> SnakeCohort.verify(saved) end

    Repo.insert_all(
      Entry,
      Enum.map(legs, &Map.take(&1, [:id, :operation_id, :account, :delta_minor, :inserted_at]))
    )

    leg = hd(legs)

    Repo.get!(Entry, leg.id)
    |> Ecto.Changeset.change(account: "wrong:owned:account")
    |> Repo.update!()

    assert_raise MatchError, fn -> SnakeCohort.verify(saved) end
    Repo.get!(Entry, leg.id) |> Ecto.Changeset.change(account: leg.account) |> Repo.update!()
    operation = Repo.get!(Operation, p.commit_operation_id)
    Repo.update!(Ecto.Changeset.change(operation, amount_minor: 9999))
    assert_raise MatchError, fn -> SnakeCohort.verify(saved) end

    Repo.get!(Operation, operation.id)
    |> Ecto.Changeset.change(amount_minor: 10000)
    |> Repo.update!()

    assert SnakeCohort.verify(saved).operation_ids == result.operation_ids
    Repo.update!(Ecto.Changeset.change(p, prize_minor: p.prize_minor + 1))
    # The ranking reader excludes an invalid saved award before this verifier's own amount check.
    assert_raise BadMapError, fn -> SnakeCohort.verify(saved) end
  end

  test "cleanup retains private ownership while pending transfers or held balances exist, then deletes only the twelve actors" do
    alias Juegamuchachon.{Payments, Wallets}
    {:ok, m} = Operator.prepare(Ecto.UUID.generate(), "snake12")
    saved = Jason.decode!(Jason.encode!(m))
    actor = hd(m.actors)
    id = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(id, %{
        user_id: actor.id,
        kind: "withdrawal",
        amount_minor: 100,
        outcome: "pending"
      })

    {:ok, _} =
      Payments.request_withdrawal(Accounts.Scope.for_user(Accounts.get_user!(actor.id)), %{
        "operation_id" => id,
        "amount" => "1"
      })

    assert %{ok: false, error: "pending_payment"} = SnakeCohort.cleanup(saved)
    assert Accounts.get_user!(actor.id)
    {:ok, _} = Payments.MockControl.set_outcome(id, "failed")
    {:ok, _} = Payments.process(id)
    w = Repo.get!(Wallets.Wallet, actor.id)
    Repo.update!(Ecto.Changeset.change(w, reserved_minor: 100))
    assert %{ok: false, error: "held_balance"} = SnakeCohort.cleanup(saved)

    Repo.get!(Wallets.Wallet, actor.id)
    |> Ecto.Changeset.change(reserved_minor: 0)
    |> Repo.update!()

    assert %{ok: true, removed_accounts: 12} = SnakeCohort.cleanup(saved)
    refute Repo.get(Accounts.User, actor.id)
  end

  test "cleanup rejects foreign participants even in an unlisted room reached by an owned player" do
    import Juegamuchachon.AccountsFixtures
    alias Juegamuchachon.Wallets
    {:ok, m} = Operator.prepare(Ecto.UUID.generate(), "snake12")
    {:ok, quote} = Juegamuchachon.Games.SnakeSteeringProfile.quote()
    {:ok, room} = Repo.insert(struct(Rooms.Room, quote))
    foreign = user_fixture()

    {:ok, _} =
      Wallets.recharge(Accounts.Scope.for_user(foreign), %{
        "operation_id" => Ecto.UUID.generate(),
        "amount" => "100"
      })

    for user <- [Accounts.get_user!(hd(m.actors).id), foreign] do
      {:ok, _} =
        Rooms.join(Accounts.Scope.for_user(user), room.id, %{
          "operation_id" => Ecto.UUID.generate(),
          "quote_id" => room.id
        })
    end

    assert %{ok: false, error: "foreign_participation"} =
             SnakeCohort.cleanup(Jason.decode!(Jason.encode!(m)))

    assert Repo.get(Accounts.User, foreign.id)
  end
end
