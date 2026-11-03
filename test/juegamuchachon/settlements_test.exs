defmodule Juegamuchachon.SettlementsTest do
  use Juegamuchachon.DataCase, async: false
  alias Juegamuchachon.{GameFixtures, GameRuntime, Games, Payments, Rooms, Settlements, Wallets}
  alias Juegamuchachon.Accounts.Scope
  alias Juegamuchachon.Wallets.{Entry, Operation, Wallet}
  alias Rooms.{Match, Participation, Room}
  alias Payments.MockControl

  setup do
    GameFixtures.runtime_setup()
    saved(GameFixtures.game_fixture())
  end

  test "fee is computed on the whole Bote once; exact equal remainder and zero prizes conserve cents" do
    fixture = saved(GameFixtures.game_fixture(count: 7, max: 7, entry_minor: 1))
    assert {:ok, match} = Settlements.settle(fixture.match.id)
    receipt = match.financial_receipt
    assert {receipt["gross_minor"], receipt["fee_minor"], receipt["pool_minor"]} == {7, 1, 6}
    assert Enum.map(receipt["players"], & &1["prize_minor"]) == [1, 1, 1, 1, 1, 1, 0]
    assert Enum.map(receipt["players"], & &1["net_minor"]) == [0, 0, 0, 0, 0, 0, -1]
    assert Enum.sum(Enum.map(receipt["players"], & &1["house_fee_minor"])) == 1
    assert financial_sum(match.id, "pot") == 0
    assert_house(match, 1)
    assert_ledger_balanced(match)
    assert Enum.all?(settlement_operations(match), &(&1.amount_minor == 1))
    assert {:ok, ^match} = Settlements.settle(match.id)
    assert length(settlement_operations(match)) == 7
  end

  test "quoted zero and one hundred percent fees remain exact without zero ledger legs" do
    for {bps, prize, fee} <- [{0, 1000, 0}, {10_000, 0, 2000}] do
      fixture = saved(GameFixtures.game_fixture(fee_basis_points: bps))
      assert {:ok, match} = Settlements.settle(fixture.match.id)
      assert match.financial_receipt["fee_minor"] == fee
      assert Enum.all?(match.financial_receipt["players"], &(&1["prize_minor"] == prize))
      assert Enum.all?(settlement_operations(match), &(&1.amount_minor == 1000))
      assert_house(match, fee)
      assert_ledger_balanced(match)
    end
  end

  test "later room settings cannot replace the frozen entry fee or rule quote", %{match: match} do
    {:ok, _} =
      Rooms.configure_fixture(%{
        "entry_minor" => 1,
        "fee_basis_points" => 0,
        "rules_version" => "operator-metadata-only"
      })

    assert {:ok, settled} = Settlements.settle(match.id)
    assert settled.financial_receipt["entry_minor"] == 1000
    assert settled.financial_receipt["fee_basis_points"] == 1500
    assert settled.financial_receipt["rules_version"] == "fixture-rules-short-v1"
    assert settled.financial_receipt["fee_minor"] == 300
  end

  test "invalid saved outcome contract applies no fee prize or terminal decision", %{match: match} do
    before = Repo.all(Wallet)
    current = Repo.get!(Match, match.id)

    assert {:error, :invalid_outcome} =
             Games.save_outcome(match.id, current.runtime_instance_id, current)

    Repo.update!(
      Ecto.Changeset.change(current,
        outcome: Map.put(current.outcome, "payout_version", "browser-award")
      )
    )

    assert {:error, :invalid_outcome} = Settlements.settle(match.id)
    assert Repo.all(Wallet) == before
    assert settlement_operations(match) == []

    assert %{status: "pending_settlement", settlement_error: "invalid_outcome"} =
             Repo.get!(Match, match.id)

    assert Repo.get!(Match, match.id).settlement_last_attempt_at
  end

  test "a valid-looking outcome without a claimed authoritative instance cannot pay", %{
    match: match
  } do
    Repo.update!(Ecto.Changeset.change(Repo.get!(Match, match.id), runtime_instance_id: nil))
    assert {:error, :invalid_outcome} = Settlements.settle(match.id)
    assert settlement_operations(match) == []
  end

  test "running or interrupted play is not a settlement trigger" do
    fixture = GameFixtures.game_fixture()
    assert {:error, :not_settleable} = Settlements.settle(fixture.match.id)
    Games.interrupted(fixture.match.id, fixture.match.runtime_instance_id)
    assert {:error, :not_settleable} = Settlements.settle(fixture.match.id)
    assert settlement_operations(fixture.match) == []
  end

  test "settlement preserves delayed recharge capacity and withdrawal reservations", %{
    actors: [actor | _],
    match: match
  } do
    scope = Scope.for_user(actor.user)
    credit = Ecto.UUID.generate()

    {:ok, _} =
      MockControl.configure(credit, %{
        user_id: actor.user.id,
        kind: "recharge",
        amount_minor: 1234,
        outcome: "pending"
      })

    Juegamuchachon.WalletsFixtures.historical_recharge_fixture(scope, 1234, credit)
    {:ok, _} = Wallets.recharge(scope, %{"amount" => "12,34", "operation_id" => credit})
    debit = Ecto.UUID.generate()
    {:ok, _} = Payments.request_withdrawal(scope, %{"amount" => "2,34", "operation_id" => debit})

    assert %{reserved_minor: 234, incoming_capacity_minor: 3234} =
             Repo.get!(Wallet, actor.user.id)

    assert {:ok, _} = Settlements.settle(match.id)

    assert %{available_minor: 9616, reserved_minor: 234, incoming_capacity_minor: 1234} =
             Repo.get!(Wallet, actor.user.id)

    {:ok, _} = MockControl.set_outcome(credit, "completed")
    {:ok, _} = Payments.process(credit)

    assert %{available_minor: 10850, reserved_minor: 234, incoming_capacity_minor: 0} =
             Repo.get!(Wallet, actor.user.id)
  end

  test "capacity released is the frozen max-room headroom, not the smaller actual Bote" do
    fixture = saved(GameFixtures.game_fixture(count: 2, max: 12, ready_all: true))
    assert fixture.match.capacity_minor == 12000
    assert {:ok, match} = Settlements.settle(fixture.match.id)
    assert match.financial_receipt["gross_minor"] == 2000

    for actor <- fixture.actors,
        do: assert(Repo.get!(Wallet, actor.user.id).incoming_capacity_minor == 0)
  end

  test "replayed saved outcome and result reads cannot pay twice or change the terminal receipt",
       %{actors: [actor | _], match: match} do
    assert {:ok, settled} = Settlements.settle(match.id)

    assert {:ok, ^settled} =
             Games.save_outcome(match.id, settled.runtime_instance_id, settled.outcome)

    changed =
      Map.update!(settled.outcome, "players", fn [first | rest] ->
        [Map.put(first, "score", 1) | rest]
      end)

    assert {:error, :outcome_conflict} =
             Games.save_outcome(match.id, settled.runtime_instance_id, changed)

    for _ <- 1..3 do
      assert {:ok, %{receipt: receipt}} = Settlements.result(Scope.for_user(actor.user), match.id)
      assert receipt["prize_minor"] == 850
      refute Map.has_key?(receipt, "players")
    end

    assert length(settlement_operations(match)) == 2
    assert Repo.get!(Match, match.id).financial_receipt == settled.financial_receipt
  end

  test "a new leave identity after settlement cannot release or refund the committed Entrada", %{
    actors: [actor | _],
    match: match,
    room: room
  } do
    {:ok, _} = Settlements.settle(match.id)
    before = Repo.get!(Wallet, actor.user.id)

    assert {:error, :already_started} =
             Rooms.leave(Scope.for_user(actor.user), room.id, %{
               "operation_id" => Ecto.UUID.generate()
             })

    assert Repo.get!(Wallet, actor.user.id) == before
    assert Repo.get!(Room, room.id).status == "finished"

    assert Repo.get_by!(Participation, match_id: match.id, user_id: actor.user.id).status ==
             "finished"

    assert {:error, :not_participant} = Rooms.connect(actor.token, room.id)
  end

  test "the unique original-commit child prevents a competing financial effect", %{
    match: match,
    actors: [actor | _]
  } do
    {:ok, _} = Settlements.settle(match.id)
    p = Repo.get_by!(Participation, match_id: match.id, user_id: actor.user.id)

    candidate = %Operation{
      id: Ecto.UUID.generate(),
      user_id: actor.user.id,
      parent_id: p.commit_operation_id,
      kind: "future_refund_probe",
      status: "completed",
      amount_minor: 1000
    }

    changeset = Ecto.Changeset.change(candidate) |> Ecto.Changeset.unique_constraint(:parent_id)
    assert {:error, changeset} = Repo.insert(changeset, mode: :savepoint)
    assert changeset.errors[:parent_id]
    assert Repo.get!(Match, match.id).status == "settled"
  end

  test "nonowners cannot inspect receipts and production has no admin fixture bypass", %{
    match: match,
    actors: [actor | _]
  } do
    outsider = Juegamuchachon.AccountsFixtures.user_fixture()
    assert {:error, :not_found} = Settlements.result(Scope.for_user(outsider), match.id)
    admin = Repo.update!(Ecto.Changeset.change(actor.user, role: :admin))
    Application.put_env(:juegamuchachon, :environment, :production)

    try do
      assert {:error, :fixture_disabled} = Settlements.settle(match.id)
      assert {:error, :not_found} = Settlements.result(Scope.for_user(admin), match.id)
    after
      Application.put_env(:juegamuchachon, :environment, :test)
    end

    assert Repo.get!(Match, match.id).status == "pending_settlement"
  end

  test "a bounded worker batch cannot let invalid saved results starve later valid ones" do
    previous = Application.get_env(:juegamuchachon, :rooms_capacity_limit)
    Application.put_env(:juegamuchachon, :rooms_capacity_limit, 20)

    on_exit(fn ->
      if previous,
        do: Application.put_env(:juegamuchachon, :rooms_capacity_limit, previous),
        else: Application.delete_env(:juegamuchachon, :rooms_capacity_limit)
    end)

    {:ok, _} = Rooms.configure_fixture(%{"max_active_rooms" => 20})
    origin = DateTime.add(DateTime.utc_now(:second), -100, :second)

    fixtures =
      for index <- 0..10 do
        fixture = saved(GameFixtures.game_fixture())
        match = Repo.get!(Match, fixture.match.id)
        attrs = [started_at: DateTime.add(origin, index, :second)]

        attrs =
          if index < 10,
            do: Keyword.put(attrs, :outcome, Map.put(match.outcome, "rules_version", "invalid")),
            else: attrs

        Repo.update!(Ecto.Changeset.change(match, attrs))
        fixture
      end

    :ok = Settlements.process_pending()

    assert Enum.all?(Enum.take(fixtures, 10), fn fixture ->
             Repo.get!(Match, fixture.match.id).settlement_error == "invalid_outcome"
           end)

    valid = List.last(fixtures)
    assert Repo.get!(Match, valid.match.id).status == "pending_settlement"
    :ok = Settlements.process_pending()
    assert Repo.get!(Match, valid.match.id).status == "settled"
    assert length(settlement_operations(valid.match)) == 2
  end

  defp saved(fixture) do
    GameFixtures.Clock.advance(10_000)
    {:ok, %{"status" => "pending_settlement"}} = GameRuntime.advance(fixture.match.id)
    fixture
  end

  defp settlement_operations(match) do
    ids =
      Repo.all(
        from p in Participation, where: p.match_id == ^match.id, select: p.settlement_operation_id
      )

    Repo.all(from o in Operation, where: o.id in ^Enum.reject(ids, &is_nil/1))
  end

  defp assert_house(match, total) do
    ids = Enum.map(settlement_operations(match), & &1.id)

    sum =
      Repo.all(
        from e in Entry,
          where: e.operation_id in ^ids and e.account == "system:test_house_fee",
          select: e.delta_minor
      )
      |> Enum.sum()

    assert sum == total
  end

  defp assert_ledger_balanced(match) do
    for op <- settlement_operations(match) do
      rows = Repo.all(from e in Entry, where: e.operation_id == ^op.id)
      assert Enum.all?(rows, &(&1.delta_minor != 0))
      assert Enum.sum(Enum.map(rows, & &1.delta_minor)) == 0
    end
  end

  defp financial_sum(id, account),
    do:
      Repo.all(
        from e in Entry, where: e.account == ^"match:#{id}:#{account}", select: e.delta_minor
      )
      |> Enum.sum()
end
