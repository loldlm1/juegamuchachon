defmodule Juegamuchachon.OwnerBootstrapConcurrencyTest do
  use ExUnit.Case, async: false
  import Ecto.Query
  alias Ecto.Adapters.SQL.Sandbox
  alias Juegamuchachon.{Accounts, Admin, Repo}
  alias Accounts.User

  @email "concurrent-configured-owner@example.test"
  @password "synthetic concurrent owner password"

  setup do
    previous = Application.fetch_env(:juegamuchachon, :owner_email)
    Application.put_env(:juegamuchachon, :owner_email, @email)

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.delete_all(from u in User, where: u.email == @email)
      end)

      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :owner_email, value)
        :error -> Application.delete_env(:juegamuchachon, :owner_email)
      end
    end)

    :ok
  end

  test "independent PostgreSQL transactions create one owner and leave repeated setup unchanged" do
    results =
      1..2
      |> Task.async_stream(
        fn _ ->
          Sandbox.unboxed_run(Repo, fn -> Admin.bootstrap_owner(@email, @password) end)
        end,
        max_concurrency: 2
      )
      |> Enum.map(fn {:ok, result} -> result end)

    assert Enum.sort(results) == [{:ok, :created}, {:ok, :unchanged}]

    Sandbox.unboxed_run(Repo, fn ->
      assert Repo.aggregate(from(u in User, where: u.role == :admin), :count) == 1
      user = Accounts.get_user_by_email(@email)
      refute user.terms_accepted_at
      refute user.confirmed_at
    end)
  end
end
