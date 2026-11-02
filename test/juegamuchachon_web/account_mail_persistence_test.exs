defmodule JuegamuchachonWeb.AccountMailPersistenceTest do
  use ExUnit.Case, async: false

  import Phoenix.ConnTest
  import Phoenix.LiveViewTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Accounts, Repo}
  @endpoint JuegamuchachonWeb.Endpoint

  test "concurrent public requests on separate PostgreSQL connections admit one message" do
    user = Sandbox.unboxed_run(Repo, fn -> unconfirmed_user_fixture() end)
    on_exit(fn -> clean_user(user) end)
    parent = self()

    views =
      Sandbox.unboxed_run(Repo, fn ->
        for _ <- 1..4 do
          {:ok, view, _} = live(build_conn(), "/users/log-in")
          view
        end
      end)

    tasks =
      for view <- views do
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            Sandbox.allow(Repo, self(), view.pid)
            send(parent, {:ready, self(), backend})

            receive do
              :go -> :ok
            after
              5_000 -> flunk("Concurrent account-mail barrier timed out")
            end

            view |> form("#login_form_magic", user: %{email: user.email}) |> render_submit()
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
  test "a complete application restart preserves duplicate admission" do
    user = Sandbox.unboxed_run(Repo, fn -> unconfirmed_user_fixture() end)
    on_exit(fn -> clean_user(user) end)
    request_link(user)
    previous_repo = Process.whereis(Repo)

    assert :ok = Application.stop(:juegamuchachon)
    assert {:ok, _} = Application.ensure_all_started(:juegamuchachon)
    Sandbox.mode(Repo, :manual)
    refute previous_repo == Process.whereis(Repo)

    request_link(user)
    assert Sandbox.unboxed_run(Repo, fn -> token_count(user) end) == 1
    assert_receive {:email, _}
    refute_received {:email, _}
  end

  defp request_link(user) do
    Sandbox.unboxed_run(Repo, fn ->
      {:ok, view, _} = live(build_conn(), "/users/log-in")
      view |> form("#login_form_magic", user: %{email: user.email}) |> render_submit()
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
