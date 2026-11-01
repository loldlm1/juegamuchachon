defmodule JuegamuchachonWeb.AccountLimitsTest do
  use JuegamuchachonWeb.ConnCase, async: false
  alias Juegamuchachon.RateLimit

  setup do
    id = System.unique_integer([:positive, :monotonic])
    %{ip: {198, 18, div(id, 256), rem(id, 256)}, email: "limit-#{id}@example.test"}
  end

  test "repeated invalid password logins are limited through the HTTP boundary", %{
    conn: conn,
    ip: ip,
    email: email
  } do
    for _ <- 1..10 do
      assert conn |> login(email, ip) |> redirected_to() == "/users/log-in"
    end

    assert conn |> login(email, ip) |> html_response(429) ==
             "Demasiados intentos. Intenta más tarde."
  end

  test "other email and IP pairs retain their own budgets", %{conn: conn, ip: ip, email: email} do
    for _ <- 1..10, do: assert(login(conn, email, ip).status == 302)

    assert login(conn, email, ip).status == 429
    assert login(conn, "other-#{email}", ip).status == 302
    assert login(conn, email, {203, 0, 113, 5}).status == 302
  end

  test "email casing and forwarded IP headers cannot reset a subject budget", %{
    conn: conn,
    ip: ip,
    email: email
  } do
    for _ <- 1..10, do: assert(login(conn, email, ip).status == 302)

    response =
      conn
      |> put_req_header("x-forwarded-for", "203.0.113.80")
      |> login(" #{String.upcase(email)} ", ip)

    assert response.status == 429
    assert get_resp_header(response, "retry-after") == ["60"]
  end

  test "one IP cannot evade its budget by rotating email addresses and can still log out", %{
    conn: conn,
    ip: ip,
    email: email
  } do
    for id <- 1..100, do: assert(login(conn, "#{id}-#{email}", ip).status == 302)
    assert login(conn, "next-#{email}", ip).status == 429
    assert conn |> Map.put(:remote_ip, ip) |> delete("/users/log-out") |> redirected_to() == "/"
    assert conn |> Map.put(:remote_ip, ip) |> get("/") |> html_response(200) =~ "Catálogo"
  end

  test "magic-link consumption and password-update requests are limited", %{
    conn: conn,
    ip: ip,
    email: email
  } do
    token = Base.url_encode64(:crypto.hash(:sha256, email), padding: false)

    for _ <- 1..10 do
      response =
        conn
        |> Map.put(:remote_ip, ip)
        |> post("/users/log-in", %{"user" => %{"token" => token}})

      assert redirected_to(response) == "/users/log-in"
    end

    assert conn
           |> Map.put(:remote_ip, ip)
           |> post("/users/log-in", %{"user" => %{"token" => token}})
           |> html_response(429) =~ "Demasiados intentos"

    for _ <- 1..10 do
      response = password_update(conn, email, ip)
      assert redirected_to(response) == "/users/log-in"
    end

    assert password_update(conn, email, ip) |> html_response(429) =~ "Demasiados intentos"
  end

  test "malformed and oversized credentials fail before credential processing", %{
    conn: conn,
    ip: ip,
    email: email
  } do
    for params <- [
          %{},
          %{"user" => []},
          %{"user" => %{"email" => [email], "password" => "wrong"}},
          %{"user" => %{"email" => String.duplicate("x", 161), "password" => "wrong"}},
          %{"user" => %{"email" => email, "password" => String.duplicate("x", 73)}},
          %{"user" => %{"token" => String.duplicate("x", 257)}},
          %{
            "user" => %{"email" => email, "password" => "wrong"},
            "extra" => String.duplicate("x", 9_000)
          }
        ] do
      assert conn
             |> Map.put(:remote_ip, ip)
             |> post("/users/log-in", params)
             |> html_response(422) == "Solicitud inválida."
    end
  end

  test "authenticated password updates use the current account instead of a supplied email", %{
    conn: conn,
    ip: ip,
    email: email
  } do
    scope = %Juegamuchachon.Accounts.Scope{user: %Juegamuchachon.Accounts.User{email: email}}

    for id <- 1..10 do
      response = limited_password_update(conn, scope, "#{id}-#{email}", ip)
      refute response.halted
    end

    assert limited_password_update(conn, scope, "different-#{email}", ip).status == 429
  end

  test "concurrent requests cannot consume the same remaining budget twice" do
    key = {:concurrent, make_ref()}

    results =
      1..30
      |> Task.async_stream(fn _ -> RateLimit.allow?(key, 5) end, max_concurrency: 30)
      |> Enum.map(fn {:ok, result} -> result end)

    assert Enum.count(results, & &1) == 5
  end

  test "fixed windows expire without extending on each request" do
    {server, clock} = isolated_limiter(2)
    assert RateLimit.allow?(:login, 2, 1_000, server)
    :atomics.put(clock, 1, 900)
    assert RateLimit.allow?(:login, 2, 1_000, server)
    :atomics.put(clock, 1, 999)
    refute RateLimit.allow?(:login, 2, 1_000, server)
    :atomics.put(clock, 1, 1_000)
    assert RateLimit.allow?(:login, 2, 1_000, server)
  end

  test "full storage denies new keys without evicting budgets and reuses expired capacity" do
    {server, clock} = isolated_limiter(2)
    assert RateLimit.allow?(:first, 2, 1_000, server)
    assert RateLimit.allow?(:second, 1, 1_000, server)
    refute RateLimit.allow?(:third, 1, 1_000, server)
    assert RateLimit.allow?(:first, 2, 1_000, server)
    refute RateLimit.allow?(:first, 2, 1_000, server)
    :atomics.put(clock, 1, 1_000)
    assert RateLimit.allow?(:third, 1, 1_000, server)
  end

  test "invalid budgets, oversized keys and unavailable limiters fail closed" do
    refute RateLimit.allow?(:key, 0)
    refute RateLimit.allow?(:key, 1, 0)
    refute RateLimit.allow?(String.duplicate("x", 1_025))
    refute RateLimit.allow?(:key, 1, 1_000, :unavailable_account_limiter)
  end

  defp isolated_limiter(max_keys) do
    clock = :atomics.new(1, signed: true)

    server =
      start_supervised!(
        {RateLimit, name: nil, max_keys: max_keys, clock: fn -> :atomics.get(clock, 1) end}
      )

    {server, clock}
  end

  defp password_update(conn, email, ip) do
    conn
    |> Map.put(:remote_ip, ip)
    |> post("/users/update-password", %{
      "user" => %{"email" => email, "password" => "invalid-password"}
    })
  end

  defp limited_password_update(conn, scope, email, ip) do
    conn
    |> Map.put(:remote_ip, ip)
    |> Map.put(:method, "POST")
    |> Map.put(:request_path, "/users/update-password")
    |> Map.put(:body_params, %{
      "user" => %{"email" => email, "token" => email, "password" => "invalid-password"}
    })
    |> assign(:current_scope, scope)
    |> JuegamuchachonWeb.AccountLimits.call([])
  end

  defp login(conn, email, ip) do
    conn
    |> Map.put(:remote_ip, ip)
    |> post("/users/log-in", %{
      "user" => %{"email" => email, "password" => "invalid-password"}
    })
  end
end
