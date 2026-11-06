defmodule JuegamuchachonWeb.WalletActivityConcurrencyTest do
  use ExUnit.Case, async: false
  import Phoenix.ConnTest
  import JuegamuchachonWeb.ConnCase, only: [log_in_user: 2]
  import Juegamuchachon.AccountsFixtures
  import Ecto.Query
  alias Juegamuchachon.{Accounts, Repo, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Wallet, Operation}
  alias Ecto.Adapters.SQL.Sandbox

  setup do
    :ok = Sandbox.checkout(Repo, sandbox: false)
    user = user_fixture()
    conn = log_in_user(build_conn(), user)
    scope = Scope.for_user(user)
    {:ok, _} = Wallets.recharge(scope, %{"amount" => "1", "operation_id" => Ecto.UUID.generate()})

    on_exit(fn ->
      Sandbox.unboxed_run(Repo, fn ->
        Repo.transact(fn ->
          Repo.delete_all(from o in Operation, where: o.user_id == ^user.id)
          Repo.delete_all(from w in Wallet, where: w.user_id == ^user.id)
          Repo.delete!(Repo.get!(Accounts.User, user.id))
          {:ok, :cleaned}
        end)
      end)
    end)

    %{user: user, conn: conn, scope: scope, token: Plug.Conn.get_session(conn, :user_token)}
  end

  test "first read waits for a prior writer then excludes later independent committed arrivals",
       c do
    parent = self()

    writer =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Repo.transact(fn ->
            {:ok, _} =
              Wallets.recharge(c.scope, %{"amount" => "1", "operation_id" => Ecto.UUID.generate()})

            [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
            send(parent, {:writer_locked, self(), backend})
            receive do: (:commit -> {:ok, :committed})
          end)
        end)
      end)

    assert_receive {:writer_locked, writer_pid, writer_backend}, 5_000

    reader =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
          send(parent, {:reader_ready, backend})
          Wallets.activity(c.token)
        end)
      end)

    assert_receive {:reader_ready, reader_backend}, 5_000
    assert reader_backend != writer_backend
    wait_until_blocked(reader_backend, writer_backend)
    send(writer_pid, :commit)
    assert {:ok, :committed} = Task.await(writer, 10_000)
    assert {:ok, %{history: first, current: current}} = Task.await(reader, 10_000)
    assert first.total == 2
    assert current.wallet.available_minor == 200

    later =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Wallets.recharge(c.scope, %{
            "amount" => "1",
            "operation_id" => "00000000-0000-4000-8000-000000000002"
          })
        end)
      end)

    assert {:ok, _} = Task.await(later)
    assert {:ok, now} = Wallets.current_activity(c.token, first.context, [])
    assert now.new_count == 1
    assert now.wallet.available_minor == 300
    assert {:ok, %{history: repeated}} = Wallets.activity(c.token, first.cursor)
    assert Enum.map(repeated.operations, & &1.id) == Enum.map(first.operations, & &1.id)
    assert repeated.total == 2
    assert {:ok, %{history: latest}} = Wallets.activity(c.token)
    assert latest.total == 3
  end

  test "a later writer cannot allocate an owner sequence while the first read fence is held", c do
    parent = self()
    handler = "wallet-read-fence-#{Ecto.UUID.generate()}"

    :telemetry.attach(
      handler,
      [:juegamuchachon, :repo, :query],
      fn _, _, metadata, _ ->
        if Process.get(:wallet_fence_reader) && String.contains?(metadata.query, "max(") &&
             String.contains?(metadata.query, "history_sequence") do
          send(parent, {:read_fenced, self()})

          receive do
            :finish_read -> :ok
          after
            5_000 -> raise "wallet read fence test barrier timed out"
          end
        end
      end,
      nil
    )

    on_exit(fn -> :telemetry.detach(handler) end)

    reader =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          Process.put(:wallet_fence_reader, true)
          [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
          send(parent, {:read_backend, backend})
          Wallets.activity(c.token)
        end)
      end)

    assert_receive {:read_backend, reader_backend}, 5_000
    assert_receive {:read_fenced, reader_pid}, 5_000

    writer =
      Task.async(fn ->
        Sandbox.unboxed_run(Repo, fn ->
          [[backend]] = Repo.query!("SELECT pg_backend_pid()").rows
          send(parent, {:later_backend, backend})
          Wallets.recharge(c.scope, %{"amount" => "1", "operation_id" => Ecto.UUID.generate()})
        end)
      end)

    assert_receive {:later_backend, writer_backend}, 5_000
    assert reader_backend != writer_backend
    wait_until_blocked(writer_backend, reader_backend)
    send(reader_pid, :finish_read)
    assert {:ok, %{history: first}} = Task.await(reader, 10_000)
    assert first.total == 1
    assert {:ok, _} = Task.await(writer, 10_000)

    assert {:ok, %{new_count: 1, wallet: %{available_minor: 200}}} =
             Wallets.current_activity(c.token, first.context, [])
  end

  defp wait_until_blocked(reader, writer, attempts \\ 100)

  defp wait_until_blocked(_, _, 0),
    do: flunk("reader did not wait for the existing wallet writer")

  defp wait_until_blocked(reader, writer, attempts) do
    [[blocked]] =
      Repo.query!("SELECT $1::integer = ANY(pg_blocking_pids($2::integer))", [writer, reader]).rows

    if blocked do
      :ok
    else
      Process.sleep(10)
      wait_until_blocked(reader, writer, attempts - 1)
    end
  end
end
