defmodule JuegamuchachonWeb.UsernameConcurrencyTest do
  use ExUnit.Case, async: false
  import Phoenix.ConnTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  import JuegamuchachonWeb.ConnCase, only: [log_in_user: 2]
  alias Juegamuchachon.{Accounts, Repo}
  alias Ecto.Adapters.SQL.Sandbox
  @endpoint JuegamuchachonWeb.Endpoint

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)

    users =
      for _ <- 1..2,
          do: user_fixture() |> then(&Repo.update!(Ecto.Changeset.change(&1, username: nil)))

    ids = Enum.map(users, & &1.id)

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.delete_all(from u in Accounts.User, where: u.id in ^ids)
      end)
    end)

    %{users: users}
  end

  test "independent HTTP requests cannot claim the same case-insensitive public name", %{
    users: users
  } do
    name = "Race_#{System.unique_integer([:positive])}"
    connections = Enum.map(users, &log_in_user(build_conn(), &1))

    responses =
      race(
        Enum.zip(connections, [name, String.downcase(name)])
        |> Enum.map(fn {conn, username} ->
          fn -> post(conn, "/users/username", %{"user" => %{"username" => username}}) end
        end)
      )

    assert Enum.sort(Enum.map(responses, & &1.status)) == [302, 422]
    loser = Enum.find(responses, &(&1.status == 422))
    assert html_response(loser, 422) =~ "nombre de usuario ya está en uso"
    assert Repo.aggregate(from(u in Accounts.User, where: u.username == ^name), :count) == 1
  end

  test "one account racing different choices fixes exactly one name", %{users: [user | _]} do
    conn = log_in_user(build_conn(), user)

    names =
      for prefix <- ["First", "Second"], do: "#{prefix}_#{System.unique_integer([:positive])}"

    responses =
      race(
        Enum.map(names, fn username ->
          fn -> post(conn, "/users/username", %{"user" => %{"username" => username}}) end
        end)
      )

    assert Enum.sort(Enum.map(responses, & &1.status)) == [302, 422]
    assert Accounts.get_user!(user.id).username in names
    assert Enum.find(responses, &(&1.status == 422)).resp_body =~ "no se puede cambiar"
  end

  defp race(functions) do
    parent = self()

    tasks =
      Enum.map(functions, fn fun ->
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go -> fun.()
            after
              5000 -> raise "race barrier timed out"
            end
          end)
        end)
      end)

    ready =
      for _ <- functions do
        assert_receive {:ready, pid, backend}, 5000
        {pid, backend}
      end

    assert length(Enum.uniq_by(ready, &elem(&1, 1))) == length(functions)
    Enum.each(ready, fn {pid, _} -> send(pid, :go) end)
    Enum.map(tasks, &Task.await(&1, 15000))
  end
end
