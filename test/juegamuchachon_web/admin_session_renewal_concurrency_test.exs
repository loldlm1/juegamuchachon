defmodule JuegamuchachonWeb.AdminSessionRenewalConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Plug.Conn
  import Phoenix.ConnTest
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Accounts, Admin, Clock, Repo}
  alias Juegamuchachon.Accounts.User
  @endpoint JuegamuchachonWeb.Endpoint
  @remember "_juegamuchachon_web_user_remember_me"

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
  end

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    now = DateTime.utc_now(:second)

    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> now end, [name: TestClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, TestClock)
    user = user_fixture()
    {:ok, user} = Admin.promote_owner(user.email)
    token = extract_user_token(&Accounts.deliver_login_instructions(user, &1))

    conn =
      post(build_conn(), "/users/log-in", %{
        "user" => %{"token" => token, "remember_me" => "true"}
      })

    raw = get_session(conn, :user_token)
    id = Admin.session_id(raw)
    {:ok, secret} = Admin.begin_enrollment(id)

    {:ok, _codes} =
      Admin.confirm_enrollment(id, NimbleTOTP.verification_code(secret, time: Clock.utc_now()))

    Agent.update(TestClock, &DateTime.add(&1, 7, :day))

    on_exit(fn ->
      Application.delete_env(:juegamuchachon, :clock)

      Sandbox.unboxed_run(Repo, fn -> Repo.delete_all(from u in User, where: u.id == ^user.id) end)
    end)

    %{conn: conn, user: user, raw: raw}
  end

  for mode <- [:session, :remember_only] do
    @mode mode
    test "overlapping #{@mode} day-seven requests cannot overwrite the winning new cookies",
         context do
      request = request(context.conn, @mode)
      {held, gate_backend} = hold_user(context.user)

      try do
        workers = for _ <- 1..2, do: requesting(request)

        for _ <- workers do
          assert_receive {:requesting, backend}, 5_000

          assert wait_for_block(
                   backend,
                   gate_backend,
                   System.monotonic_time(:millisecond) + 4_000
                 )
        end

        send(held.pid, :release)
        assert Task.await(held, 5_000) == {:ok, :released}
        responses = Enum.map(workers, &Task.await(&1, 5_000))
        assert Enum.sort(Enum.map(responses, & &1.status)) == [200, 302]
        winner = Enum.find(responses, &(&1.status == 200))
        loser = Enum.find(responses, &(&1.status == 302))
        assert Accounts.get_user_by_session_token(get_session(winner, :user_token))

        assert {:ok, _, :verified} =
                 Admin.session_status(Admin.session_id(get_session(winner, :user_token)))

        refute Accounts.get_user_by_session_token(context.raw)
        assert get_resp_header(loser, "set-cookie") == []
        assert winner.resp_cookies[@remember].max_age == 14 * 86_400
      after
        send(held.pid, :release)
      end
    end
  end

  test "password revocation while a renewal waits for authorization cannot resurrect the old proof",
       context do
    {held, gate_backend} = hold_user(context.user)

    try do
      worker = requesting(request(context.conn, :session))
      assert_receive {:requesting, backend}, 5_000
      assert wait_for_block(backend, gate_backend, System.monotonic_time(:millisecond) + 4_000)
      send(held.pid, {:revoke_password, context.user})
      assert Task.await(held, 5_000) == {:ok, :revoked}
      response = Task.await(worker, 5_000)
      assert response.status == 302
      assert get_resp_header(response, "location") == ["/users/log-in"]
      refute Accounts.get_user_by_session_token(context.raw)

      refute Repo.exists?(
               from t in Accounts.UserToken,
                 where: t.user_id == ^context.user.id and t.context == "session"
             )
    after
      send(held.pid, :release)
    end
  end

  defp request(conn, :session), do: recycle(conn)

  defp request(conn, :remember_only),
    do: put_req_cookie(build_conn(), @remember, conn.resp_cookies[@remember].value)

  defp requesting(conn) do
    parent = self()

    Task.async(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
        send(parent, {:requesting, backend})
        get(conn, "/admin")
      end)
    end)
  end

  defp hold_user(user) do
    parent = self()

    held =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Repo.transact(fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            Repo.one!(from u in User, where: u.id == ^user.id, lock: "FOR UPDATE")
            send(parent, {:held, backend})

            receive do
              :release ->
                {:ok, :released}

              {:revoke_password, target} ->
                {:ok, {_user, _expired}} =
                  Accounts.update_user_password(target, %{password: valid_user_password()})

                {:ok, :revoked}
            after
              10_000 -> raise "authorization gate timed out"
            end
          end)
        end)
      end)

    assert_receive {:held, backend}, 5_000
    {held, backend}
  end

  defp wait_for_block(writer, gate, deadline) do
    [[blocked]] =
      Repo.query!(
        """
        WITH RECURSIVE blockers(pid) AS (
          SELECT unnest(pg_blocking_pids($1::int))
          UNION
          SELECT unnest(pg_blocking_pids(b.pid)) FROM blockers b
        )
        SELECT EXISTS(SELECT 1 FROM blockers WHERE pid = $2::int)
        """,
        [writer, gate]
      ).rows

    cond do
      blocked ->
        true

      System.monotonic_time(:millisecond) >= deadline ->
        false

      true ->
        Process.sleep(10)
        wait_for_block(writer, gate, deadline)
    end
  end
end
