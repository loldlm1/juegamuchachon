defmodule Juegamuchachon.Benchmarks.VerificationSnapshotTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Accounts, Admin, Benchmarks.Verification, Payments, Repo, Rooms, Wallets}

  test "real independent Repo snapshot preserves encrypted MFA and pending effects without retaining credentials" do
    previous =
      for key <- [:environment, :rooms_fixture_enabled, :benchmark_fixture_enabled],
          into: %{},
          do: {key, Application.fetch_env(:juegamuchachon, key)}

    Application.put_env(:juegamuchachon, :environment, :test)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true)
    id = Ecto.UUID.generate()
    path = "/tmp/jm-verification-#{id}.json"

    try do
      Sandbox.unboxed_run(Repo, fn ->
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

        try do
          {:ok, _} = Verification.run(:verify_links, id)
          actors = File.read!(path) |> Jason.decode!() |> Map.fetch!("actors")

          for actor <- actors do
            authenticated =
              Accounts.get_user_by_identifier_and_password(
                actor["email"],
                Juegamuchachon.AccountsFixtures.valid_user_password()
              )

            session = Accounts.generate_user_session_token(authenticated)
            {:ok, _} = Accounts.verify_user_email(actor["verification_token"], session)
            Accounts.delete_user_session_token(session)
          end

          {:ok, _} = Verification.run(:verify_owner, id)
          owner = Accounts.get_user!(hd(users).id)
          raw_token = Accounts.generate_user_session_token(owner)
          session = Admin.session_id(raw_token)
          {:ok, secret} = Admin.begin_enrollment(session)
          {:ok, codes} = Admin.confirm_enrollment(session, NimbleTOTP.verification_code(secret))
          player = Accounts.get_user!(Enum.at(users, 1).id)
          scope = Accounts.Scope.for_user(player)

          {:ok, _} =
            Wallets.recharge(scope, %{
              "amount" => "100,00",
              "operation_id" => Ecto.UUID.generate()
            })

          {:ok, pair} = Verification.run(:verify_receipts, id)

          {:ok, _} =
            Wallets.recharge(scope, %{"amount" => "12,34", "operation_id" => pair["credit"]})

          {:ok, _} =
            Payments.request_withdrawal(scope, %{
              "amount" => "2,34",
              "operation_id" => pair["debit"]
            })

          assert {:ok, %{snapshot: snapshot}} = Verification.run(:verify_snapshot, id)
          assert snapshot.owner_mfa.secret_roundtrip
          assert snapshot.owner_mfa.recovery_codes_count == 8

          assert Enum.find(snapshot.wallets, &(&1.user_id == player.id)) == %{
                   user_id: player.id,
                   available_minor: 9766,
                   reserved_minor: 234,
                   incoming_capacity_minor: 1234
                 }

          assert Enum.count(snapshot.operations, &(&1.status == "pending")) == 2
          assert {:ok, %{snapshot: ^snapshot}} = Verification.run(:verify_snapshot, id)
          encoded = Jason.encode!(snapshot)
          refute encoded =~ Base.encode64(raw_token)
          refute encoded =~ Base.encode32(secret, padding: false)
          for code <- codes, do: refute(encoded =~ code)
          assert {:error, :pending_payment} = Verification.run(:verify_cleanup, id)
          assert File.exists?(path)
          # The app's tmpfs disappears on restart/clone. Provider completion must
          # derive its exact owned DB scope rather than silently lose these IDs.
          File.rm!(path)
          assert {:ok, _} = Verification.run(:verify_complete, id)
          {:ok, _} = Payments.process(pair["credit"])
          {:ok, _} = Payments.process(pair["debit"])
          assert {:ok, %{removed_accounts: 3}} = Verification.run(:verify_cleanup, id)
          refute Repo.get(Accounts.User, owner.id)
        after
          ids = Enum.map(users, & &1.id)

          Repo.transact(fn ->
            Rooms.lock_gate!()
            Repo.delete_all(from r in Payments.MockTransfer, where: r.user_id in ^ids)
            Repo.delete_all(from o in Wallets.Operation, where: o.user_id in ^ids)
            Repo.delete_all(from w in Wallets.Wallet, where: w.user_id in ^ids)
            Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
            {:ok, :cleaned}
          end)
        end
      end)
    after
      File.rm(path)

      for {key, value} <- previous do
        case value do
          {:ok, v} -> Application.put_env(:juegamuchachon, key, v)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end
  end
end
