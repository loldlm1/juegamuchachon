defmodule Juegamuchachon.Mail.NotifierTest do
  use ExUnit.Case, async: false
  import Swoosh.TestAssertions
  alias Juegamuchachon.Accounts.{User, UserNotifier}

  setup do
    previous = Application.fetch_env(:juegamuchachon, :mail_from)
    Application.put_env(:juegamuchachon, :mail_from, "sender@gmail.com")

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :mail_from, value)
        :error -> Application.delete_env(:juegamuchachon, :mail_from)
      end
    end)

    :ok
  end

  test "verification, password recovery and email changes use the configured sender" do
    user = %User{email: "owner@realmail.com"}
    url = "https://staging.invalid/users/verify-email/isolated-token"
    assert {:ok, confirmation} = UserNotifier.deliver_verification_instructions(user, url)
    assert confirmation.subject == "Verifica tu correo"

    assert {:ok, recovery} =
             UserNotifier.deliver_password_reset_instructions(
               %{user | confirmed_at: DateTime.utc_now()},
               url
             )

    assert recovery.subject == "Restablece tu contraseña"
    assert {:ok, change} = UserNotifier.deliver_update_email_instructions(user, url)
    assert change.subject == "Confirma tu nuevo correo"

    for message <- [confirmation, recovery, change] do
      assert message.from == {"Juegamuchachon", "sender@gmail.com"}
      assert message.to == [{"", "owner@realmail.com"}]
      assert message.text_body =~ url
      assert_email_sent(message)
    end
  end
end
