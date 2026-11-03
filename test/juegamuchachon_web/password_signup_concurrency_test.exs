defmodule JuegamuchachonWeb.PasswordSignupConcurrencyTest do
  use ExUnit.Case, async: false

  import Phoenix.ConnTest
  import Phoenix.LiveViewTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Accounts, Repo}
  @endpoint JuegamuchachonWeb.Endpoint

  for identifier <- [:email, :username] do
    @identifier identifier
    test "concurrent duplicate #{@identifier} registrations create one password account and one proof",
         _ do
      first = valid_user_attributes()

      second =
        Map.put(
          valid_user_attributes(),
          @identifier,
          String.upcase(Map.fetch!(first, @identifier))
        )

      emails = Enum.map([first, second], & &1.email)
      id = rem(System.unique_integer([:positive, :monotonic]), 65_536)
      ip = {198, 21, div(id, 256), rem(id, 256)}

      conn =
        build_conn()
        |> Map.put(:remote_ip, ip)
        |> Plug.Test.put_peer_data(%{address: ip, port: 40_000, ssl_cert: nil})

      on_exit(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Repo.delete_all(from u in Accounts.User, where: u.email in ^emails)
          keys = Enum.map(emails, &:crypto.hash(:sha256, String.downcase(&1)))
          Repo.delete_all(from b in "account_mail_budgets", where: b.key in ^keys)
        end)
      end)

      views =
        Sandbox.unboxed_run(Repo, fn ->
          for attrs <- [first, second] do
            {:ok, view, _} = live(conn, "/users/register")
            {view, attrs}
          end
        end)

      parent = self()

      tasks =
        for {view, attrs} <- views do
          Task.async(fn ->
            Sandbox.unboxed_run(Repo, fn ->
              [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
              Sandbox.allow(Repo, self(), view.pid)
              send(parent, {:ready, self(), backend})

              receive do
                :go -> view |> form("#registration_form", user: attrs) |> render_submit()
              after
                5_000 -> flunk("Registration barrier timed out")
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
      results = Enum.map(tasks, &Task.await(&1, 10_000))

      assert Enum.count(results, &match?({:error, {:live_redirect, %{to: "/users/log-in"}}}, &1)) ==
               1

      assert Enum.count(results, &is_binary/1) == 1
      error = Enum.find(results, &is_binary/1)

      assert error =~
               if(@identifier == :email,
                 do: "ya está registrado",
                 else: "nombre de usuario ya está en uso"
               )

      Sandbox.unboxed_run(Repo, fn ->
        assert [user] = Repo.all(from u in Accounts.User, where: u.email in ^emails)
        assert Accounts.User.valid_password?(user, valid_user_password())
        assert user.role == :player

        assert Repo.all(
                 from t in Accounts.UserToken, where: t.user_id == ^user.id, select: t.context
               ) == ["verify_email"]
      end)

      assert_receive {:email, mail}
      refute mail.text_body =~ "/users/log-in/"
      refute_received {:email, _}
    end
  end
end
