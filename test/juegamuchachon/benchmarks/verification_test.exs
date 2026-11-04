defmodule Juegamuchachon.Benchmarks.VerificationTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.{Accounts, Benchmarks.Verification, Repo}

  setup do
    old =
      for key <- [:environment, :benchmark_fixture_enabled, :rooms_fixture_enabled],
          into: %{},
          do: {key, Application.fetch_env(:juegamuchachon, key)}

    Application.put_env(:juegamuchachon, :environment, :test)
    Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    id = Ecto.UUID.generate()

    users =
      for name <- ~w(owner one two) do
        {:ok, user} =
          Accounts.register_user(%{
            email: "acceptance-#{name}-#{id}@example.test",
            username: "#{name}_#{String.slice(id, 0, 8)}",
            password: Juegamuchachon.AccountsFixtures.valid_user_password(),
            accept_terms: true,
            terms_version: Accounts.User.terms_version()
          })

        user
      end

    on_exit(fn ->
      for {key, value} <- old do
        case value do
          {:ok, v} -> Application.put_env(:juegamuchachon, key, v)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end

      File.rm("/tmp/jm-verification-#{id}.json")
    end)

    %{run_id: id, users: users}
  end

  test "ordinary local links never preconfirm accounts and owner promotion waits for normal consumption",
       %{run_id: id, users: users} do
    assert {:ok, %{path: path}} = Verification.run(:verify_links, id)
    assert Bitwise.band(File.stat!(path).mode, 0o077) == 0
    data = File.read!(path) |> Jason.decode!()
    for user <- users, do: assert(Repo.get!(Accounts.User, user.id).confirmed_at == nil)
    assert {:error, :unconfirmed} = Verification.run(:verify_owner, id)

    for actor <- data["actors"] do
      refute actor["token"]

      user =
        Accounts.get_user_by_identifier_and_password(
          actor["email"],
          Juegamuchachon.AccountsFixtures.valid_user_password()
        )

      session = Accounts.generate_user_session_token(user)
      assert {:ok, verified} = Accounts.verify_user_email(actor["verification_token"], session)
      Accounts.delete_user_session_token(session)
      assert Accounts.User.email_verified?(verified)
    end

    assert {:ok, %{owner_id: owner}} = Verification.run(:verify_owner, id)
    assert owner == hd(users).id
    assert Repo.get!(Accounts.User, owner).role == :admin
    for user <- tl(users), do: assert(Repo.get!(Accounts.User, user.id).role == :player)
  end

  test "production and unowned identities are rejected without accessing the fixture", %{
    run_id: id
  } do
    Application.put_env(:juegamuchachon, :environment, :production)

    for command <- [
          :verify_links,
          :verify_owner,
          :verify_open,
          :verify_receipts,
          :verify_complete,
          :verify_snapshot,
          :verify_cleanup
        ],
        do: assert({:error, :fixture_disabled} == Verification.run(command, id))

    Application.put_env(:juegamuchachon, :environment, :test)
    assert {:error, :invalid_run} = Verification.run(:verify_links, "invalid")

    assert {:error, :missing_scoped_accounts} =
             Verification.run(:verify_links, Ecto.UUID.generate())
  end

  test "scoped verification adds its own administrator and preserves an existing administrator",
       %{run_id: id} do
    {:ok, %{path: path}} = Verification.run(:verify_links, id)
    actors = File.read!(path) |> Jason.decode!() |> Map.fetch!("actors")

    users =
      for actor <- actors do
        authenticated =
          Accounts.get_user_by_identifier_and_password(
            actor["email"],
            Juegamuchachon.AccountsFixtures.valid_user_password()
          )

        session = Accounts.generate_user_session_token(authenticated)
        {:ok, user} = Accounts.verify_user_email(actor["verification_token"], session)
        Accounts.delete_user_session_token(session)
        user
      end

    {:ok, existing} = Juegamuchachon.Admin.promote_owner(List.last(users).email)
    assert {:ok, %{owner_id: owner_id}} = Verification.run(:verify_owner, id)
    assert owner_id == hd(users).id
    assert Repo.get!(Accounts.User, existing.id).role == :admin
    assert Repo.get!(Accounts.User, hd(users).id).role == :admin
  end
end
