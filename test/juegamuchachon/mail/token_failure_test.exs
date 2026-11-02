defmodule Juegamuchachon.Mail.TokenFailureTest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Mailer}

  defmodule FailingAdapter do
    use Swoosh.Adapter
    def deliver(_email, _config), do: {:error, :delivery_failed}
  end

  setup do
    previous = Application.fetch_env!(:juegamuchachon, Mailer)
    on_exit(fn -> Application.put_env(:juegamuchachon, Mailer, previous) end)
    :ok
  end

  test "failed delivery safely cleans an already-removed token and retains older successful links" do
    user = unconfirmed_user_fixture()
    assert {:ok, _} = Accounts.deliver_login_instructions(user, fn _ -> "isolated-url" end)
    older = Repo.get_by!(Accounts.UserToken, user_id: user.id, context: "login")
    Application.put_env(:juegamuchachon, Mailer, adapter: FailingAdapter)

    assert {:error, :delivery_failed} =
             Accounts.deliver_login_instructions(user, fn _ ->
               fresh =
                 Repo.one!(
                   from token in Accounts.UserToken,
                     where: token.user_id == ^user.id and token.id != ^older.id
                 )

               Repo.delete!(fresh)
               "isolated-url"
             end)

    assert Repo.get!(Accounts.UserToken, older.id)

    assert Repo.aggregate(
             from(token in Accounts.UserToken, where: token.user_id == ^user.id),
             :count
           ) == 1
  end
end
