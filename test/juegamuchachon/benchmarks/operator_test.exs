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

  test "all production roles and invalid identities refuse fixture preparation" do
    assert {:error, :invalid_run} = Operator.prepare("unsafe", "local-smoke")
    Application.put_env(:juegamuchachon, :environment, :production)
    assert {:error, :fixture_disabled} = Operator.prepare(Ecto.UUID.generate(), "staging50")
    # This VM already has an application: denial must happen before the
    # no-start/process/Repo boundary, not after opening a production Repo.
    assert {:error, :fixture_disabled} = Operator.execute(:metrics, Ecto.UUID.generate())
  end
end
