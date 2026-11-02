defmodule Juegamuchachon.AdminRecoveryConcurrencyTest do
  use ExUnit.Case, async: false
  import Plug.Conn
  import Phoenix.ConnTest
  import Ecto.Query
  import Juegamuchachon.AccountsFixtures
  alias Juegamuchachon.{Admin, Repo}
  alias Juegamuchachon.Accounts.{User, UserToken}
  alias Juegamuchachon.Admin.Credential
  alias Ecto.Adapters.SQL.Sandbox
  @endpoint JuegamuchachonWeb.Endpoint

  test "concurrent public requests consume a recovery code once on distinct PostgreSQL connections" do
    %{user: user, first: first, second: second, code: code, version: version} =
      Sandbox.unboxed_run(Repo, fn ->
        user = user_fixture()
        {:ok, user} = Admin.promote_owner(user.email)
        original = JuegamuchachonWeb.ConnCase.log_in_user(build_conn(), user)
        id = Admin.session_id(get_session(original, :user_token))
        {:ok, secret} = Admin.begin_enrollment(id)
        {:ok, codes} = Admin.confirm_enrollment(id, NimbleTOTP.verification_code(secret))
        first = JuegamuchachonWeb.ConnCase.log_in_user(build_conn(), user)
        second = JuegamuchachonWeb.ConnCase.log_in_user(build_conn(), user)

        %{
          user: user,
          first: first,
          second: second,
          code: hd(codes),
          version: Repo.get_by!(Credential, user_id: user.id).version
        }
      end)

    on_exit(fn -> Sandbox.unboxed_run(Repo, fn -> Repo.delete!(Repo.get!(User, user.id)) end) end)
    parent = self()

    tasks =
      for conn <- [first, second] do
        Task.async(fn ->
          Sandbox.unboxed_run(Repo, fn ->
            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:ready, self(), backend})

            receive do
              :go -> :ok
            after
              5_000 -> flunk("Concurrent recovery barrier timed out")
            end

            response = post(conn, "/admin/mfa/recovery", %{"recovery" => %{"code" => code}})
            {response.status, get_resp_header(response, "location")}
          end)
        end)
      end

    ready =
      for _ <- 1..2 do
        assert_receive {:ready, pid, backend}, 5_000
        {pid, backend}
      end

    assert length(Enum.uniq_by(ready, &elem(&1, 1))) == 2
    Enum.each(ready, fn {pid, _} -> send(pid, :go) end)
    responses = Enum.map(tasks, &Task.await(&1, 10_000))
    assert Enum.count(responses, &(&1 == {302, ["/admin/mfa/enroll"]})) == 1

    assert Enum.all?(
             responses,
             &(&1 in [{302, ["/admin/mfa/enroll"]}, {302, ["/users/log-in"]}, {422, []}])
           )

    Sandbox.unboxed_run(Repo, fn ->
      credential = Repo.get_by!(Credential, user_id: user.id)
      assert credential.version == version + 1
      assert length(credential.recovery_code_hashes) == 7
      assert Map.get(credential, :recovery_required)

      assert Enum.count(
               Repo.all(from t in UserToken, where: t.user_id == ^user.id),
               &(Map.get(&1, :mfa_recovery_version) == credential.version)
             ) == 1
    end)
  end
end
