defmodule Juegamuchachon.Mail.AccountDeliveryTest do
  use Juegamuchachon.DataCase, async: false

  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Mailer}

  defmodule ControlledClock do
    def utc_now, do: Application.fetch_env!(:juegamuchachon, :account_delivery_test_time)
  end

  defmodule ControlledSMTP do
    def deliver(_email, config) do
      send(config[:test_pid], :transport_attempt)

      case config[:test_result] do
        :timeout -> Process.sleep(:infinity)
        result -> result
      end
    end
  end

  setup do
    mailer = Application.fetch_env!(:juegamuchachon, Mailer)
    clock = Application.fetch_env(:juegamuchachon, :clock)
    Application.put_env(:juegamuchachon, :clock, ControlledClock)
    set_time(~U[2026-11-02 23:00:00Z])

    on_exit(fn ->
      Application.put_env(:juegamuchachon, Mailer, mailer)

      case clock do
        {:ok, value} -> Application.put_env(:juegamuchachon, :clock, value)
        :error -> Application.delete_env(:juegamuchachon, :clock)
      end

      Application.delete_env(:juegamuchachon, :account_delivery_test_time)
    end)

    :ok
  end

  test "rejected and uncertain deliveries consume attempts and preserve an earlier live link" do
    for failure <- [{:error, :rejected}, :timeout] do
      user =
        unconfirmed_user_fixture(
          email: "controlled-#{System.unique_integer([:positive])}@realmail.com"
        )

      configure_smtp(user, {:ok, "accepted"})
      earlier = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))
      assert_receive :transport_attempt
      set_time(~U[2026-11-02 23:01:00Z])
      configure_smtp(user, failure)
      assert {:error, _} = Accounts.deliver_verification_instructions(user, & &1)
      assert_receive :transport_attempt
      assert {:error, :rate_limited} = Accounts.deliver_verification_instructions(user, & &1)
      refute_receive :transport_attempt
      assert Accounts.get_user_by_verification_token(earlier).id == user.id

      assert Repo.aggregate(from(t in Accounts.UserToken, where: t.user_id == ^user.id), :count) ==
               1

      set_time(~U[2026-11-02 23:00:00Z])
    end
  end

  test "the hundredth staging SMTP attempt exhausts the shared UTC day, fake mail does not" do
    first = unconfirmed_user_fixture(email: "budget-first@realmail.com")
    second = unconfirmed_user_fixture(email: "budget-second@realmail.com")
    now = ControlledClock.utc_now()

    # An exhausted persisted budget is an explicit fixture boundary. No provider
    # traffic is needed to create the preceding 99 reservations.
    Repo.insert_all("account_mail_budgets", [
      %{
        key: :crypto.hash(:sha256, "staging-account-mail"),
        kind: "staging",
        attempts: List.duplicate(now, 99),
        expires_at: ~U[2026-11-03 00:00:00Z]
      }
    ])

    configure_smtp(first, {:ok, "accepted"})
    assert {:ok, _} = Accounts.deliver_verification_instructions(first, & &1)
    assert_receive :transport_attempt
    configure_smtp(second, {:ok, "accepted"})

    assert {:error, :rate_limited} =
             Accounts.deliver_user_update_email_instructions(second, "older@example.com", & &1)

    refute_receive :transport_attempt

    assert Repo.aggregate(from(t in Accounts.UserToken, where: t.user_id == ^second.id), :count) ==
             0

    Application.put_env(:juegamuchachon, Mailer, adapter: Swoosh.Adapters.Test)
    fake = unconfirmed_user_fixture()
    assert {:ok, _} = Accounts.deliver_verification_instructions(fake, & &1)

    configure_smtp(second, {:ok, "accepted"})
    set_time(~U[2026-11-03 00:00:00Z])
    assert {:ok, _} = Accounts.deliver_verification_instructions(second, & &1)
    assert_receive :transport_attempt
  end

  test "full durable state denies new recipients and prunes expired entries before admission" do
    now = ControlledClock.utc_now()

    rows =
      for number <- 1..10_000 do
        %{
          key: :crypto.hash(:sha256, "capacity-fixture-#{number}"),
          kind: "recipient",
          attempts: [now],
          expires_at: DateTime.add(now, 3600, :second)
        }
      end

    Repo.insert_all("account_mail_budgets", rows)
    user = unconfirmed_user_fixture()
    assert {:error, :rate_limited} = Accounts.deliver_verification_instructions(user, & &1)
    refute Repo.exists?(from t in Accounts.UserToken, where: t.user_id == ^user.id)
    set_time(DateTime.add(now, 3600, :second))
    assert {:ok, _} = Accounts.deliver_verification_instructions(user, & &1)
    expired_keys = Enum.map(rows, & &1.key)
    refute Repo.exists?(from b in "account_mail_budgets", where: b.key in ^expired_keys)
    recipient = :crypto.hash(:sha256, String.downcase(user.email))
    assert Repo.exists?(from b in "account_mail_budgets", where: b.key == ^recipient)
  end

  test "admitted mail prunes expired email tokens without touching live or unrelated credentials" do
    user = unconfirmed_user_fixture()
    now = DateTime.utc_now(:second)

    tokens =
      for {context, age} <- [
            {"login", 901},
            {"change:old@example.com", 7 * 86_400 + 1},
            {"login", 30},
            {"change:old@example.com", 30},
            {"session", 30 * 86_400}
          ] do
        {_, token} = Accounts.UserToken.build_email_token(user, context)
        Repo.insert!(%{token | inserted_at: DateTime.add(now, -age, :second)})
      end

    assert {:ok, _} = Accounts.deliver_verification_instructions(user, & &1)
    [expired_login, expired_change | preserved] = tokens
    refute Repo.get(Accounts.UserToken, expired_login.id)
    refute Repo.get(Accounts.UserToken, expired_change.id)
    for token <- preserved, do: assert(Repo.get(Accounts.UserToken, token.id))
  end

  defp configure_smtp(user, result) do
    Application.put_env(:juegamuchachon, Mailer,
      adapter: Juegamuchachon.Mail.SMTP,
      environment: :staging,
      recipient_allowlist: [user.email],
      smtp_adapter: ControlledSMTP,
      delivery_timeout: 100,
      test_pid: self(),
      test_result: result
    )
  end

  defp set_time(now), do: Application.put_env(:juegamuchachon, :account_delivery_test_time, now)
end
