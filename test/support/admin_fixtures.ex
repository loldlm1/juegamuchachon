defmodule Juegamuchachon.AdminFixtures do
  @moduledoc false
  import ExUnit.Assertions
  import Plug.Conn
  import Phoenix.ConnTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Admin, Clock}
  @endpoint JuegamuchachonWeb.Endpoint

  def mfa_owner(conn, opts \\ []) do
    user = user_fixture()
    user = if Keyword.get(opts, :password, false), do: set_password(user), else: user
    {:ok, user} = Admin.promote_owner(user.email)
    conn = JuegamuchachonWeb.ConnCase.log_in_user(conn, user)
    prepared = post(conn, "/admin/mfa/start") |> private_html()
    [_, encoded] = Regex.run(~r/id="mfa-setup-key"[^>]*>([^<]+)</, prepared)
    secret = Base.decode32!(String.trim(encoded), padding: false)

    response =
      post(conn, "/admin/mfa/enroll", %{
        "mfa" => %{"code" => NimbleTOTP.verification_code(secret, time: Clock.utc_now())}
      })

    codes =
      Regex.scan(~r/<li>([A-Z2-7]{26})<\/li>/, private_html(response), capture: :all_but_first)
      |> List.flatten()

    %{
      conn: init_test_session(recycle(response), Plug.Conn.get_session(response)),
      user: user,
      codes: codes,
      session: Admin.session_id(Plug.Conn.get_session(response, :user_token))
    }
  end

  defp private_html(conn) do
    assert conn.status == 200
    assert get_resp_header(conn, "content-type") == ["text/html; charset=utf-8"]
    conn.resp_body
  end
end
