defmodule JuegamuchachonWeb.ConnCase do
  @moduledoc """
  This module defines the test case to be used by
  tests that require setting up a connection.

  Such tests rely on `Phoenix.ConnTest` and also
  import other functionality to make it easier
  to build common data structures and query the data layer.

  Finally, if the test case interacts with the database,
  we enable the SQL sandbox, so changes done to the database
  are reverted at the end of every test. If you are using
  PostgreSQL, you can even run database tests asynchronously
  by setting `use JuegamuchachonWeb.ConnCase, async: true`, although
  this option is not recommended for other databases.
  """

  use ExUnit.CaseTemplate

  using do
    quote do
      # The default endpoint for testing
      @endpoint JuegamuchachonWeb.Endpoint

      use JuegamuchachonWeb, :verified_routes

      # Import conveniences for testing with connections
      import Plug.Conn
      import Phoenix.ConnTest, except: [build_conn: 0]
      import JuegamuchachonWeb.ConnCase
    end
  end

  setup tags do
    Juegamuchachon.DataCase.setup_sandbox(tags)
    Process.put(:account_test_client_ip, unique_client_ip())
    {:ok, conn: build_conn()}
  end

  # A test owns one client IP across all of its requests. This isolates real
  # HTTP budgets between tests without disabling them within a journey.
  def build_conn do
    ip = Process.get(:account_test_client_ip) || unique_client_ip()
    Process.put(:account_test_client_ip, ip)

    Phoenix.ConnTest.build_conn()
    |> Map.put(:remote_ip, ip)
    |> Plug.Test.put_peer_data(%{address: ip, port: 40_000, ssl_cert: nil})
  end

  defp unique_client_ip do
    id = rem(System.unique_integer([:positive, :monotonic]), 65_536)
    {198, 18, div(id, 256), rem(id, 256)}
  end

  @doc """
  Setup helper that registers and logs in users.

      setup :register_and_log_in_user

  It stores an updated connection and a registered user in the
  test context.
  """
  def register_and_log_in_user(%{conn: conn} = context) do
    user = Juegamuchachon.AccountsFixtures.user_fixture()
    scope = Juegamuchachon.Accounts.Scope.for_user(user)

    opts =
      context
      |> Map.take([:token_authenticated_at])
      |> Enum.into([])

    %{conn: log_in_user(conn, user, opts), user: user, scope: scope}
  end

  @doc """
  Logs the given `user` into the `conn`.

  It returns an updated `conn`.
  """
  def log_in_user(conn, user, opts \\ []) do
    token = Juegamuchachon.Accounts.generate_user_session_token(user)

    maybe_set_token_authenticated_at(token, opts[:token_authenticated_at])

    conn
    |> Phoenix.ConnTest.init_test_session(%{})
    |> Plug.Conn.put_session(:user_token, token)
  end

  defp maybe_set_token_authenticated_at(_token, nil), do: nil

  defp maybe_set_token_authenticated_at(token, authenticated_at) do
    Juegamuchachon.AccountsFixtures.override_token_authenticated_at(token, authenticated_at)
  end
end
