defmodule Juegamuchachon.Staging.QATest do
  use Juegamuchachon.DataCase, async: false
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Staging.QA}

  test "old private access commands fail closed without modifying accounts, tokens or output" do
    user = user_fixture()
    id = Ecto.UUID.generate()
    directory = "/tmp/jm-staging-qa-#{id}"
    token = Accounts.generate_user_session_token(user)
    assert {:error, :access_links_retired} = QA.handoff(user.email, id)
    assert Accounts.get_user!(user.id) == user
    assert Accounts.get_user_by_session_token(token)
    assert Repo.aggregate(Accounts.UserToken, :count) == 1
    refute File.exists?(directory)
    refute_received {:email, _}
  end
end
