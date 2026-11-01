defmodule JuegamuchachonWeb.CookieIsolationTest do
  use ExUnit.Case, async: true

  alias JuegamuchachonWeb.CookieConfig
  import Plug.Conn
  import Plug.Test

  test "release session and remember cookies are secure, host-only and environment-specific" do
    staging = CookieConfig.session_options(:staging)
    production = CookieConfig.session_options(:production)

    assert staging[:key] != production[:key]
    assert String.starts_with?(staging[:key], "__Host-")
    assert String.starts_with?(production[:key], "__Host-")

    for options <- [staging, production, CookieConfig.remember_me_options(:staging)] do
      assert options[:secure]
      assert options[:http_only]
      assert options[:path] == "/"
      assert options[:same_site] == "Lax"
      refute options[:domain]
    end

    assert CookieConfig.remember_me_cookie(:staging) !=
             CookieConfig.remember_me_cookie(:production)
  end

  test "a staging session cannot be accepted by the production configuration even under its cookie name" do
    staging = CookieConfig.session_options(:staging)
    production = CookieConfig.session_options(:production)

    response =
      session_conn(staging)
      |> put_session(:subject, "isolated-staging-fixture")
      |> send_resp(200, "ok")

    encoded = response.resp_cookies[staging[:key]].value

    own = session_conn(staging, {staging[:key], encoded})
    foreign = session_conn(production, {production[:key], encoded})

    assert get_session(own, :subject) == "isolated-staging-fixture"
    refute get_session(foreign, :subject)
  end

  test "development and tests retain their separate local cookie contract" do
    assert CookieConfig.session_options(:test)[:key] == "_juegamuchachon_key"
    refute CookieConfig.session_options(:test)[:secure]
    assert CookieConfig.remember_me_cookie(:test) == "_juegamuchachon_web_user_remember_me"
  end

  defp session_conn(options, cookie \\ nil) do
    conn = %{conn(:get, "/") | secret_key_base: String.duplicate("public-fixture-", 8)}
    conn = if cookie, do: put_req_cookie(conn, elem(cookie, 0), elem(cookie, 1)), else: conn

    conn
    |> Plug.Session.call(Plug.Session.init(options))
    |> fetch_session()
  end
end
