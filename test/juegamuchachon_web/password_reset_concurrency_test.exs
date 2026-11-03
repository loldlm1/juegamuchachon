defmodule JuegamuchachonWeb.PasswordResetConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  import Plug.Conn
  import Phoenix.ConnTest
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Accounts, Repo}
  alias Accounts.{User, UserToken}
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    user = user_fixture() |> set_password()

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn -> Repo.delete_all(from u in User, where: u.id == ^user.id) end)
    end)

    %{user: user}
  end

  test "a login that already checked the old password cannot mint a session after reset", %{
    user: user
  } do
    assert post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => user.email}}).status ==
             302

    assert_receive {:email, email}
    [_, token] = Regex.run(~r{/users/reset-password/([^\s]+)}, email.text_body)

    # Hold the account while an ordinary HTTP login checks the old password and
    # waits to issue its session. The writer then changes the password and commits.
    parent = self()

    held =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Repo.transact(fn ->
            Repo.one!(from u in User, where: u.id == ^user.id, lock: "FOR UPDATE")
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:held, backend})

            receive do
              :reset ->
                response =
                  post(build_conn(), "/users/reset-password", %{
                    "token" => token,
                    "user" => %{"password" => "my replacement password"}
                  })

                assert response.status == 302
                {:ok, :reset}

              :release ->
                {:ok, :release}
            after
              10_000 -> raise "reset gate timed out"
            end
          end)
        end)
      end)

    assert_receive {:held, gate}, 5_000

    try do
      login =
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:login, backend})

            post(build_conn(), "/users/log-in", %{
              "user" => %{"email" => user.email, "password" => valid_user_password()}
            })
          end)
        end)

      assert_receive {:login, writer}, 5_000
      assert wait_for_block(writer, gate, System.monotonic_time(:millisecond) + 4_000)
      send(held.pid, :reset)
      assert Task.await(held, 5_000) == {:ok, :reset}
      response = Task.await(login, 5_000)
      assert redirected_to(response) == "/users/log-in"
      refute response.assigns.flash["info"]
      refute get_session(response, :user_token)

      refute Repo.exists?(
               from t in UserToken, where: t.user_id == ^user.id and t.context == "session"
             )
    after
      send(held.pid, :release)
    end
  end

  test "independent reset requests consume one credential exactly once", %{user: user} do
    response =
      post(build_conn(), "/users/forgot-password", %{"user" => %{"identifier" => user.email}})

    assert response.status == 302
    assert_receive {:email, email}
    [_, token] = Regex.run(~r{/users/reset-password/([^\s]+)}, email.text_body)
    parent = self()

    workers =
      for _ <- 1..2 do
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go ->
                post(build_conn(), "/users/reset-password", %{
                  "token" => token,
                  "user" => %{"password" => "my replacement password"}
                })
            after
              5_000 -> raise "reset barrier timed out"
            end
          end)
        end)
      end

    ready =
      for _ <- workers do
        assert_receive {:ready, pid, backend}, 5_000
        {pid, backend}
      end

    assert length(Enum.uniq_by(ready, &elem(&1, 1))) == 2
    for {pid, _} <- ready, do: send(pid, :go)
    responses = Enum.map(workers, &Task.await(&1, 10_000))
    assert Enum.sort(Enum.map(responses, & &1.status)) == [302, 422]
    for conn <- responses, do: refute(get_session(conn, :user_token))
    assert User.valid_password?(Accounts.get_user!(user.id), "my replacement password")
  end

  test "concurrent username and email requests share one deliberate mail reservation", %{
    user: user
  } do
    parent = self()

    tasks =
      for identifier <- [user.email, user.username] do
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            send(parent, {:request_ready, self()})

            receive do
              :go ->
                response =
                  post(build_conn(), "/users/forgot-password", %{
                    "user" => %{"identifier" => identifier}
                  })

                delivered =
                  receive do
                    {:email, _} -> true
                  after
                    0 -> false
                  end

                {response.status, response.assigns.flash, delivered}
            after
              5_000 -> raise "request barrier timed out"
            end
          end)
        end)
      end

    ready =
      for _ <- tasks do
        assert_receive {:request_ready, pid}, 5_000
        pid
      end

    Enum.each(ready, &send(&1, :go))
    responses = Enum.map(tasks, &Task.await(&1, 10_000))

    assert length(Enum.uniq(Enum.map(responses, fn {status, flash, _} -> {status, flash} end))) ==
             1

    assert Enum.count(responses, fn {_, _, sent?} -> sent? end) == 1

    assert Repo.aggregate(
             from(t in UserToken, where: t.context == "reset_password" and t.user_id == ^user.id),
             :count
           ) == 1
  end

  defp wait_for_block(writer, gate, deadline) do
    [[blocked]] =
      Repo.query!(
        """
        WITH RECURSIVE blockers(pid) AS (
          SELECT unnest(pg_blocking_pids($1::int))
          UNION SELECT unnest(pg_blocking_pids(b.pid)) FROM blockers b
        ) SELECT EXISTS(SELECT 1 FROM blockers WHERE pid = $2::int)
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
