defmodule Juegamuchachon.AdminConcurrencyTest do
  use ExUnit.Case, async: false
  import Phoenix.ConnTest
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Admin, Repo}
  alias Juegamuchachon.Accounts.User
  alias Ecto.Adapters.SQL.Sandbox
  @endpoint JuegamuchachonWeb.Endpoint

  defmodule TestClock do
    @behaviour Juegamuchachon.Clock
    def utc_now, do: Agent.get(__MODULE__, & &1)
  end

  setup do
    now = DateTime.utc_now(:second)

    start_supervised!(%{
      id: TestClock,
      start: {Agent, :start_link, [fn -> now end, [name: TestClock]]}
    })

    Application.put_env(:juegamuchachon, :clock, TestClock)
    on_exit(fn -> Application.delete_env(:juegamuchachon, :clock) end)
    :ok
  end

  test "separate PostgreSQL transactions cannot consume one TOTP period twice" do
    %{user: user, secret: secret, first: first, second: second} =
      Sandbox.unboxed_run(Repo, fn ->
        user = user_fixture()
        {:ok, user} = Admin.promote_owner(user.email)
        first = JuegamuchachonWeb.ConnCase.log_in_user(build_conn(), user)
        id = Admin.session_id(Plug.Conn.get_session(first, :user_token))
        {:ok, secret} = Admin.begin_enrollment(id)
        code = NimbleTOTP.verification_code(secret, time: TestClock.utc_now())
        {:ok, _codes} = Admin.confirm_enrollment(id, code)
        second = JuegamuchachonWeb.ConnCase.log_in_user(build_conn(), user)
        third = JuegamuchachonWeb.ConnCase.log_in_user(build_conn(), user)
        %{user: user, secret: secret, first: second, second: third}
      end)

    on_exit(fn -> Sandbox.unboxed_run(Repo, fn -> Repo.delete!(Repo.get!(User, user.id)) end) end)
    Agent.update(TestClock, &DateTime.add(&1, 30, :second))
    code = NimbleTOTP.verification_code(secret, time: TestClock.utc_now())

    statuses =
      [first, second]
      |> Task.async_stream(
        fn conn ->
          Sandbox.unboxed_run(Repo, fn ->
            post(conn, "/admin/mfa/challenge", %{"mfa" => %{"code" => code}}).status
          end)
        end,
        max_concurrency: 2
      )
      |> Enum.map(fn {:ok, status} -> status end)

    assert Enum.sort(statuses) == [302, 422]
  end

  test "the single-owner database constraint survives simultaneous operator promotions" do
    users = Sandbox.unboxed_run(Repo, fn -> [user_fixture(), user_fixture()] end)

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn -> Enum.each(users, &Repo.delete!(Repo.get!(User, &1.id))) end)
    end)

    results =
      users
      |> Task.async_stream(
        fn user ->
          Sandbox.unboxed_run(Repo, fn ->
            case Admin.promote_owner(user.email) do
              {:ok, _} -> :promoted
              {:error, reason} -> reason
            end
          end)
        end,
        max_concurrency: 2
      )
      |> Enum.map(fn {:ok, result} -> result end)

    assert Enum.sort(results) == [:owner_already_assigned, :promoted]
  end
end
