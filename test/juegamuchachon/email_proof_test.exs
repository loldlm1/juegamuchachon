defmodule Juegamuchachon.EmailProofTest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Mailer}
  alias Accounts.User

  defmodule ControlledSMTP do
    def deliver(_, _), do: {:ok, "isolated-accepted"}
  end

  defmodule FailingAdapter do
    use Swoosh.Adapter
    def deliver(_, _), do: {:error, :delivery_failed}
  end

  defmodule Clock do
    def utc_now, do: Application.fetch_env!(:juegamuchachon, :proof_test_time)
  end

  setup do
    keys = [
      :environment,
      :clock,
      :proof_test_time,
      :rooms_fixture_enabled,
      :benchmark_fixture_enabled,
      Mailer
    ]

    before = Map.new(keys, &{&1, Application.fetch_env(:juegamuchachon, &1)})
    Application.put_env(:juegamuchachon, :clock, Clock)
    Application.put_env(:juegamuchachon, :proof_test_time, DateTime.utc_now(:second))

    on_exit(fn ->
      for {key, value} <- before do
        case value do
          {:ok, v} -> Application.put_env(:juegamuchachon, key, v)
          :error -> Application.delete_env(:juegamuchachon, key)
        end
      end
    end)

    :ok
  end

  test "only owned fixture identities can prove the isolated staging protocol" do
    Application.put_env(:juegamuchachon, :environment, :staging)
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true)
    run = Ecto.UUID.generate()

    for email <- ["bench-#{run}-1@example.test", "acceptance-owner-#{run}@example.test"] do
      user = unconfirmed_user_fixture(email: email)
      proof = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
      assert {:ok, verified} = Accounts.verify_user_email(proof)
      assert verified.email_verification_source == "test_protocol"
      refute User.mailbox_verified?(verified)
      assert Repo.exists?(from u in User.verified_users_query(), where: u.id == ^user.id)
      previous_mailer = Application.fetch_env!(:juegamuchachon, Mailer)
      Application.put_env(:juegamuchachon, Mailer, adapter: Juegamuchachon.Mail.SMTP)
      refute User.email_verified?(verified)
      refute Repo.exists?(from u in User.verified_users_query(), where: u.id == ^user.id)
      Application.put_env(:juegamuchachon, Mailer, previous_mailer)
      Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, false)
      refute User.email_verified?(verified)
      refute Repo.exists?(from u in User.verified_users_query(), where: u.id == ^user.id)
      Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true)
    end

    for email <- [
          "public@example.test",
          "acceptance-owner-not-a-run@example.test",
          "owner@realmail.com"
        ] do
      user = unconfirmed_user_fixture(email: email)
      proof = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
      assert {:error, :unproven_delivery} = Accounts.verify_user_email(proof)
    end
  end

  test "controlled SMTP transport records separate provenance that survives later fake delivery" do
    # This controlled adapter never reaches a network or an actual recipient.
    user = unconfirmed_user_fixture(email: "isolated-proof@realmail.com")

    Application.put_env(:juegamuchachon, Mailer,
      adapter: Juegamuchachon.Mail.SMTP,
      environment: :staging,
      recipient_allowlist: [user.email],
      smtp_adapter: ControlledSMTP,
      delivery_timeout: 100
    )

    proof = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
    Application.put_env(:juegamuchachon, Mailer, adapter: Swoosh.Adapters.Test)
    assert {:ok, user} = Accounts.verify_user_email(proof)
    assert User.mailbox_verified?(user)
    Application.put_env(:juegamuchachon, :environment, :production)
    assert User.mailbox_verified?(user)
    assert Repo.exists?(from u in User.verified_users_query(), where: u.id == ^user.id)
  end

  test "failed bundled registration cleans both new credentials but preserves older valid verification" do
    user = unconfirmed_user_fixture()
    old = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
    advance(60)
    Application.put_env(:juegamuchachon, Mailer, adapter: FailingAdapter)

    assert {:error, :delivery_failed} =
             Accounts.deliver_registration_instructions(user, & &1, & &1)

    assert Repo.aggregate(from(t in Accounts.UserToken, where: t.user_id == ^user.id), :count) ==
             1

    assert {:ok, _} = Accounts.verify_user_email(old)
  end

  test "deliberate issuance prunes expired verification and preserves live session credentials" do
    user = unconfirmed_user_fixture()
    expired = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
    session = Accounts.generate_user_session_token(user)
    advance(7 * 86_400)
    fresh = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
    assert {:error, :invalid_token} = Accounts.verify_user_email(expired)
    assert Accounts.get_user_by_session_token(session)

    assert Repo.aggregate(
             from(t in Accounts.UserToken,
               where: t.user_id == ^user.id and t.context == "verify_email"
             ),
             :count
           ) == 1

    assert {:ok, _} = Accounts.verify_user_email(fresh)
  end

  defp advance(seconds),
    do:
      Application.put_env(
        :juegamuchachon,
        :proof_test_time,
        DateTime.add(Clock.utc_now(), seconds, :second)
      )
end
