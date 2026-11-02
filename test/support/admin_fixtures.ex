defmodule Juegamuchachon.AdminFixtures do
  @moduledoc false
  import Phoenix.ConnTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Admin, Clock}
  @endpoint JuegamuchachonWeb.Endpoint

  def mfa_owner(conn, opts \\ []) do
    user = user_fixture()
    user = if Keyword.get(opts, :password, false), do: set_password(user), else: user
    {:ok, user} = Admin.promote_owner(user.email)
    conn = JuegamuchachonWeb.ConnCase.log_in_user(conn, user)
    prepared = post(conn, "/admin/mfa/start") |> html_response(200)
    [_, encoded] = Regex.run(~r/id="mfa-setup-key"[^>]*>([^<]+)</, prepared)
    secret = Base.decode32!(String.trim(encoded), padding: false)

    response =
      post(conn, "/admin/mfa/enroll", %{
        "mfa" => %{"code" => NimbleTOTP.verification_code(secret, time: Clock.utc_now())}
      })

    codes =
      Regex.scan(~r/<li>([A-Z2-7]{26})<\/li>/, html_response(response, 200),
        capture: :all_but_first
      )
      |> List.flatten()

    %{
      conn: init_test_session(recycle(response), Plug.Conn.get_session(response)),
      user: user,
      codes: codes,
      session: Admin.session_id(Plug.Conn.get_session(response, :user_token))
    }
  end
end
