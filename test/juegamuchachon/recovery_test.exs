defmodule Juegamuchachon.RecoveryTest do
  use Juegamuchachon.DataCase, async: false

  alias Juegamuchachon.{
    GameFixtures,
    GameRuntime,
    Repo,
    Rooms,
    Settlements,
    Recovery,
    Games,
    Payments,
    Wallets
  }

  alias Rooms.{Match, Participation, Room}
  alias Juegamuchachon.Wallets.{Wallet, Entry, Operation}

  setup do
    previous = Application.fetch_env(:juegamuchachon, :game_recovery_enabled)

    on_exit(fn ->
      case previous do
        {:ok, value} -> Application.put_env(:juegamuchachon, :game_recovery_enabled, value)
        :error -> Application.delete_env(:juegamuchachon, :game_recovery_enabled)
      end
    end)

    GameFixtures.runtime_setup()
    GameFixtures.game_fixture()
  end

  test "runtime restart voids unfinished play and restores every committed entry without a fee",
       %{match: match, room: room, actors: actors} do
    previous_boot = GameRuntime.boot_id()
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    assert GameRuntime.boot_id() != previous_boot
    recovered = Repo.get!(Match, match.id)
    assert recovered.status == "refunded"
    assert recovered.outcome == nil
    assert recovered.financial_receipt["decision"] == "refunded"
    assert recovered.financial_receipt["refund_minor"] == 2000
    assert recovered.financial_receipt["fee_minor"] == 0
    assert Repo.get!(Room, room.id).status == "finished"
    assert GameRuntime.pid(match.id) == nil

    for actor <- actors do
      assert %{available_minor: 10_000, reserved_minor: 0, incoming_capacity_minor: 0} =
               Repo.get!(Wallet, actor.user.id)

      assert %{status: "refunded", prize_minor: 0, net_minor: 0} =
               Repo.get_by!(Participation, match_id: match.id, user_id: actor.user.id)
    end

    assert_receipt_once(match, "match_refund")
  end

  test "a valid saved outcome survives restart and settles once instead of becoming a refund",
       %{match: match, actors: actors} do
    saved(match)
    outcome = Repo.get!(Match, match.id).outcome
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    recovered = Repo.get!(Match, match.id)
    assert recovered.status == "settled"
    assert recovered.outcome == outcome
    assert recovered.financial_receipt["decision"] == "settled"
    assert recovered.financial_receipt["fee_minor"] == 300
    assert_receipt_once(match, "match_settlement")
    before = Repo.all(from e in Entry, order_by: e.id)
    GameFixtures.restart()
    assert Repo.get!(Match, match.id).financial_receipt == recovered.financial_receipt
    assert Repo.all(from e in Entry, order_by: e.id) == before

    for actor <- actors do
      assert %{available_minor: 9850, reserved_minor: 0, incoming_capacity_minor: 0} =
               Repo.get!(Wallet, actor.user.id)
    end
  end

  test "an already completed settlement is preserved across repeated recovery", %{match: match} do
    saved(match)
    {:ok, settled} = Settlements.settle(match.id)
    before = Repo.all(from e in Entry, order_by: e.id)
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()
    GameFixtures.restart()
    assert Repo.get!(Match, match.id) == settled
    assert Repo.all(from e in Entry, order_by: e.id) == before
    assert_receipt_once(match, "match_settlement")
  end

  test "a crashed game session is refunded automatically while a sibling match keeps its original session",
       %{match: match} do
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    sibling = GameFixtures.game_fixture()
    sibling_pid = GameRuntime.pid(sibling.match.id)
    boot = GameRuntime.boot_id()
    pid = GameRuntime.pid(match.id)
    ref = Process.monitor(pid)
    Process.exit(pid, :kill)
    assert_receive {:DOWN, ^ref, :process, ^pid, :killed}, 1000
    assert eventually(fn -> Repo.get!(Match, match.id).status == "refunded" end)
    assert GameRuntime.boot_id() == boot
    assert GameRuntime.pid(match.id) == nil
    assert GameRuntime.pid(sibling.match.id) == sibling_pid
    assert Process.alive?(sibling_pid)
    assert Repo.get!(Match, sibling.match.id).status == "running"

    assert {:ok, %{"status" => "running"}} =
             GameRuntime.view(hd(sibling.actors).identity, sibling.match.id)

    assert_receipt_once(match, "match_refund")
  end

  test "recovery is not a command to refund a live current-boot match", %{match: match} do
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    assert {:ok, unchanged} = Recovery.recover(match.id)
    assert unchanged.status == "running"
    assert GameRuntime.pid(match.id)
    assert Repo.all(from o in Operation, where: o.kind == "match_refund") == []
  end

  test "invalid saved payout or missing authoritative instance is voided without a prize",
       fixture do
    for change <- [:payout, :instance] do
      current = if change == :payout, do: fixture, else: GameFixtures.game_fixture()
      saved(current.match)
      match = Repo.get!(Match, current.match.id)

      attrs =
        if change == :payout,
          do: [outcome: Map.put(match.outcome, "payout_version", "forged")],
          else: [runtime_instance_id: nil]

      Repo.update!(Ecto.Changeset.change(match, attrs))
      Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
      GameFixtures.restart()
      assert Repo.get!(Match, match.id).status == "refunded"
      assert_receipt_once(match, "match_refund")
    end
  end

  test "refund restores only this match while pending debit and credit retain their independent holds",
       %{match: match, actors: [actor | _]} do
    scope = Juegamuchachon.Accounts.Scope.for_user(actor.user)
    credit = Ecto.UUID.generate()

    {:ok, _} =
      Payments.MockControl.configure(credit, %{
        user_id: actor.user.id,
        kind: "recharge",
        amount_minor: 1234,
        outcome: "pending"
      })

    Juegamuchachon.WalletsFixtures.historical_recharge_fixture(scope, 1234, credit)
    {:ok, _} = Wallets.recharge(scope, %{"amount" => "12,34", "operation_id" => credit})
    debit = Ecto.UUID.generate()
    {:ok, _} = Payments.request_withdrawal(scope, %{"amount" => "2,34", "operation_id" => debit})
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    GameFixtures.restart()

    assert %{available_minor: 9766, reserved_minor: 234, incoming_capacity_minor: 1234} =
             Repo.get!(Wallet, actor.user.id)

    assert {:ok, refunded} = Recovery.recover(match.id)
    assert refunded.status == "refunded"
    assert {:error, :not_settleable} = Settlements.settle(match.id)

    assert {:error, :not_running} =
             Games.save_outcome(match.id, match.runtime_instance_id, outcome(match))

    assert_receipt_once(match, "match_refund")
    {:ok, _} = Payments.MockControl.set_outcome(credit, "completed")
    {:ok, _} = Payments.process(credit)

    assert %{available_minor: 11_000, reserved_minor: 234, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, actor.user.id)
  end

  test "a timed-out launch before an actor exists refunds instead of starting late" do
    Application.put_env(:juegamuchachon, :game_recovery_enabled, true)
    manager = Process.whereis(GameRuntime.Manager)
    :ok = :sys.suspend(manager)

    try do
      stalled = GameFixtures.game_fixture()
      assert eventually(fn -> Repo.get!(Match, stalled.match.id).status == "refunded" end)
      :ok = :sys.resume(manager)
      :sys.get_state(manager)
      assert GameRuntime.pid(stalled.match.id) == nil
      assert_receipt_once(stalled.match, "match_refund")
    after
      :sys.resume(manager)
    end
  end

  defp outcome(match) do
    ids = Games.roster(match.id)

    %{
      "version" => 1,
      "rules_version" => match.contract["rules_version"],
      "payout_version" => match.contract["payout_version"],
      "elapsed_ms" => match.contract["duration_ms"],
      "players" =>
        Enum.with_index(ids, 1)
        |> Enum.map(fn {id, rank} -> %{"user_id" => id, "score" => 0, "rank" => rank} end)
    }
  end

  defp eventually(fun),
    do:
      Enum.reduce_while(1..150, false, fn _, _ ->
        if fun.(),
          do: {:halt, true},
          else:
            (
              Process.sleep(10)
              {:cont, false}
            )
      end)

  defp saved(match) do
    GameFixtures.Clock.advance(10_000)
    assert {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(match.id)
  end

  defp assert_receipt_once(match, kind) do
    for p <- Repo.all(from p in Participation, where: p.match_id == ^match.id) do
      assert [child] = Repo.all(from o in Operation, where: o.parent_id == ^p.commit_operation_id)
      assert child.kind == kind
      assert child.amount_minor == 1000
      assert child.id == p.settlement_operation_id

      assert [[0]] =
               Repo.query!(
                 "SELECT SUM(delta_minor)::bigint FROM ledger_entries WHERE operation_id=$1",
                 [Ecto.UUID.dump!(child.id)]
               ).rows
    end

    assert [[0]] =
             Repo.query!(
               "SELECT COALESCE(SUM(delta_minor),0)::bigint FROM ledger_entries WHERE account=$1",
               ["match:#{match.id}:pot"]
             ).rows
  end
end
