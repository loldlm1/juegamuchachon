defmodule JuegamuchachonWeb.UserLive.RetiredConfirmationTest do
  use JuegamuchachonWeb.ConnCase, async: true
  import Juegamuchachon.AccountsFixtures

  test "historical valid access links have no public route or credential consumer", %{conn: conn} do
    for user <- [user_fixture(), legacy_user_fixture()] do
      {token, _} = generate_user_magic_link_token(user)
      assert get(conn, "/users/log-in/#{token}").status == 404
      response = post(conn, "/users/log-in", %{"user" => %{"token" => token}})
      assert response.status == 422
      refute get_session(response, :user_token)
      assert Juegamuchachon.Accounts.get_user!(user.id) == user
    end
  end
end
