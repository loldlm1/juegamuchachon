defmodule JuegamuchachonWeb.EmailVerificationConcurrencyTest do
  use ExUnit.Case, async: false
  import Phoenix.ConnTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Accounts, Repo}
  alias Ecto.Adapters.SQL.Sandbox
  @endpoint JuegamuchachonWeb.Endpoint

  test "independent confirmation POSTs consume the proof once without creating a session" do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    user = passwordless_user_fixture()
    token = extract_user_token(&Accounts.deliver_verification_instructions(user, &1))

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.delete_all(from u in Accounts.User, where: u.id == ^user.id)
      end)
    end)

    parent = self()

    tasks =
      for _ <- 1..2 do
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go -> post(build_conn(), "/users/verify-email", %{"token" => token})
            after
              5_000 -> raise "verification barrier timed out"
            end
          end)
        end)
      end

    ready =
      for _ <- tasks do
        assert_receive {:ready, pid, backend}, 5_000
        {pid, backend}
      end

    assert length(Enum.uniq_by(ready, &elem(&1, 1))) == 2
    Enum.each(ready, fn {pid, _} -> send(pid, :go) end)
    responses = Enum.map(tasks, &Task.await(&1, 15_000))
    assert Enum.sort(Enum.map(responses, & &1.status)) == [302, 422]
    assert Accounts.User.email_verified?(Accounts.get_user!(user.id))
    refute Repo.exists?(from t in Accounts.UserToken, where: t.user_id == ^user.id)
    for conn <- responses, do: refute(Plug.Conn.get_session(conn, :user_token))
  end
end
