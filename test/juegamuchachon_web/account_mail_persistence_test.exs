defmodule JuegamuchachonWeb.AccountMailPersistenceTest do
  use ExUnit.Case, async: false

  import Phoenix.ConnTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Accounts, Repo}
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    id = rem(System.unique_integer([:positive, :monotonic]), 65_536)
    %{request: %{build_conn() | remote_ip: {198, 20, div(id, 256), rem(id, 256)}}}
  end

  test "concurrent public requests on separate PostgreSQL connections admit one message", %{
    request: request
  } do
    user = Sandbox.unboxed_run(Repo, fn -> unconfirmed_user_fixture() end)
    on_exit(fn -> clean_user(user) end)
    parent = self()

    tasks =
      for _ <- 1..4 do
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go -> :ok
            after
              5_000 -> flunk("Concurrent account-mail barrier timed out")
            end

            post(request, "/users/verification", %{"user" => %{"identifier" => user.email}})
          end)
        end)
      end

    ready =
      for _ <- 1..4 do
        assert_receive {:ready, pid, backend}, 5_000
        {pid, backend}
      end

    assert length(Enum.uniq_by(ready, &elem(&1, 1))) == 4
    Enum.each(ready, fn {pid, _} -> send(pid, :go) end)
    Enum.each(tasks, &Task.await(&1, 10_000))
    assert Sandbox.unboxed_run(Repo, fn -> token_count(user) end) == 1
    assert_receive {:email, _}
    refute_received {:email, _}
  end

  @tag capture_log: true
  test "a complete application restart preserves duplicate admission", %{request: request} do
    user = Sandbox.unboxed_run(Repo, fn -> unconfirmed_user_fixture() end)
    on_exit(fn -> clean_user(user) end)
    request_link(user, request)
    previous_repo = Process.whereis(Repo)

    assert :ok = Application.stop(:juegamuchachon)
    assert {:ok, _} = Application.ensure_all_started(:juegamuchachon)
    Sandbox.mode(Repo, :manual)
    refute previous_repo == Process.whereis(Repo)

    request_link(user, request)
    assert Sandbox.unboxed_run(Repo, fn -> token_count(user) end) == 1
    assert_receive {:email, _}
    refute_received {:email, _}
  end

  defp request_link(user, request) do
    Sandbox.unboxed_run(Repo, fn ->
      post(request, "/users/verification", %{"user" => %{"identifier" => user.email}})
    end)
  end

  defp token_count(user),
    do: Repo.aggregate(from(t in Accounts.UserToken, where: t.user_id == ^user.id), :count)

  defp clean_user(user) do
    Sandbox.unboxed_run(Repo, fn ->
      Repo.delete!(Repo.get!(Accounts.User, user.id))
      key = :crypto.hash(:sha256, String.downcase(user.email))
      Repo.delete_all(from b in "account_mail_budgets", where: b.key == ^key)
    end)
  end
end
