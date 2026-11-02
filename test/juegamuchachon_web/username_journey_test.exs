defmodule JuegamuchachonWeb.UsernameJourneyTest do
  use JuegamuchachonWeb.ConnCase, async: false
  import Phoenix.LiveViewTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Repo, Rooms, Wallets}
  alias Juegamuchachon.Accounts.Scope

  test "registration validates public names and keeps private email unique", %{conn: conn} do
    for username <- [
          "",
          "ab",
          String.duplicate("a", 21),
          "niño",
          "with space",
          "<script>",
          "abc\n"
        ] do
      {:ok, view, _} = live(conn, "/users/register")
      attrs = valid_user_attributes(%{username: username})
      html = render_submit(view, "save", %{"user" => attrs})
      assert is_binary(html)
      assert html =~ "nombre de usuario"
      refute Accounts.get_user_by_email(attrs.email)
    end

    for username <- ["ABC", "A_z09", String.duplicate("z", 20)] do
      {:ok, view, _} = live(conn, "/users/register")
      attrs = valid_user_attributes(%{username: username})
      render_submit(view, "save", %{"user" => attrs})
      assert_redirect(view, "/users/log-in")
      user = Accounts.get_user_by_email(attrs.email)
      assert Map.get(user, :username) == username
      assert is_nil(user.confirmed_at)
      assert user.role == :player
    end

    {:ok, view, _} = live(conn, "/users/register")
    attrs = valid_user_attributes(%{username: "aBc"})
    assert render_submit(view, "save", %{"user" => attrs}) =~ "nombre de usuario ya está en uso"
    refute Accounts.get_user_by_email(attrs.email)
  end

  test "legacy completion keeps account credentials, ownership and financial history", %{
    conn: conn
  } do
    user = legacy_user() |> set_password()
    {:ok, user} = Repo.update(Ecto.Changeset.change(user, role: :admin))
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "12,34", "operation_id" => Ecto.UUID.generate()})

    {:ok, before} = Wallets.overview(scope)
    conn = log_in_user(conn, user)
    token = get_session(conn, :user_token)
    assert html_response(get(conn, "/users/username"), 200) =~ "Elige tu nombre de usuario"

    response =
      post(conn, "/users/username", %{
        "user" => %{
          "username" => "Legacy_Owner",
          "email" => "other@example.com",
          "role" => "player",
          "password" => "injected"
        }
      })

    assert redirected_to(response) == "/"
    saved = Accounts.get_user!(user.id)
    assert saved.username == "Legacy_Owner"

    assert Map.drop(Map.from_struct(saved), [:username, :updated_at]) ==
             Map.drop(Map.from_struct(user), [:username, :updated_at])

    assert get_session(response, :user_token) == token
    {:ok, after_completion} = Wallets.overview(Scope.for_user(saved))
    assert before == after_completion

    fixed =
      post(recycle(response), "/users/username", %{"user" => %{"username" => "Replacement"}})

    assert html_response(fixed, 422) =~ "no se puede cambiar"
    assert Accounts.get_user!(user.id).username == "Legacy_Owner"
  end

  test "owner completion preserves enrolled MFA, recovery state and its existing deadline", %{
    conn: conn
  } do
    %{conn: conn, user: user, session: session_id} = Juegamuchachon.AdminFixtures.mfa_owner(conn)
    clear_username(user)
    credential = Repo.get_by!(Juegamuchachon.Admin.Credential, user_id: user.id)
    session = Repo.get!(Accounts.UserToken, session_id)
    response = post(conn, "/users/username", %{"user" => %{"username" => "Enrolled_Owner"}})
    assert redirected_to(response) == "/"
    assert Repo.get_by!(Juegamuchachon.Admin.Credential, user_id: user.id) == credential
    assert Repo.get!(Accounts.UserToken, session_id) == session
    assert {:ok, _, :verified} = Juegamuchachon.Admin.session_status(session_id)
    assert Accounts.get_user!(user.id).role == :admin
  end

  test "username is required for competition but not practice or existing wallet access", %{
    conn: conn
  } do
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    on_exit(fn -> Application.delete_env(:juegamuchachon, :rooms_fixture_enabled) end)
    user = legacy_user()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100,00", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_fixture_room()
    conn = log_in_user(conn, user)
    attrs = %{"join" => %{"quote_id" => room.id, "operation_id" => Ecto.UUID.generate()}}
    assert redirected_to(post(conn, "/salas/#{room.id}/entrar", attrs)) == "/users/username"
    assert {:error, :username_required} = Rooms.join(scope, room.id, attrs["join"])
    assert html_response(get(conn, "/practica/integracion"), 200) =~ "Práctica"
    assert html_response(get(conn, "/saldo"), 200) =~ "Chapitas de prueba"
    {:ok, overview} = Wallets.overview(scope)
    assert overview.wallet.reserved_minor == 0
    assert overview.wallet.available_minor == 10_000
    saved = post(conn, "/users/username", %{"user" => %{"username" => "New_Player"}})
    assert redirected_to(saved) == "/"

    assert redirected_to(post(recycle(saved), "/salas/#{room.id}/entrar", attrs)) ==
             "/salas/#{room.id}"
  end

  test "legacy reserved participants reach completion instead of another login", %{conn: conn} do
    Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true)
    on_exit(fn -> Application.delete_env(:juegamuchachon, :rooms_fixture_enabled) end)
    user = user_fixture()
    scope = Scope.for_user(user)

    {:ok, _} =
      Wallets.recharge(scope, %{"amount" => "100,00", "operation_id" => Ecto.UUID.generate()})

    {:ok, room} = Rooms.open_fixture_room()

    {:ok, _} =
      Rooms.join(scope, room.id, %{"quote_id" => room.id, "operation_id" => Ecto.UUID.generate()})

    user = clear_username(user)

    assert {:error, {:redirect, %{to: "/users/username"}}} =
             live(log_in_user(conn, user), "/salas/#{room.id}")

    {:ok, overview} = Wallets.overview(Scope.for_user(user))
    assert overview.wallet.reserved_minor == room.entry_minor
  end

  test "completion requires a valid normal session and grants no mailbox proof", %{conn: conn} do
    assert redirected_to(get(conn, "/users/username")) == "/users/log-in"

    assert redirected_to(post(conn, "/users/username", %{"user" => %{"username" => "Anonymous"}})) ==
             "/users/log-in"

    user = unconfirmed_user_fixture() |> clear_username()
    conn = log_in_user(conn, user)
    response = post(conn, "/users/username", %{"user" => %{"username" => "Unverified"}})
    assert redirected_to(response) == "/"
    saved = Accounts.get_user!(user.id)
    assert saved.username == "Unverified"
    assert is_nil(saved.confirmed_at)
    refute Accounts.User.eligible?(saved)
    assert saved.role == :player
    Accounts.delete_user_session_token(get_session(conn, :user_token))

    assert redirected_to(post(conn, "/users/username", %{"user" => %{"username" => "Revoked"}})) ==
             "/users/log-in"
  end

  defp legacy_user, do: user_fixture() |> clear_username()
  defp clear_username(user), do: Repo.update!(Ecto.Changeset.change(user, username: nil))
end
