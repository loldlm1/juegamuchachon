defmodule Juegamuchachon.Games.BolasTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.{Bolas, BolasProfile}
  alias Juegamuchachon.Games.Bolas.{PrivateRandom, Rules}

  defp contract do
    {:ok, q} = BolasProfile.quote()
    {:ok, c} = BolasProfile.freeze(q)
    c
  end

  test "independent exact saved Bolas profile, bounded schema and ranked outcome" do
    c = contract()
    assert c["game_key"] == "que-bolas" and c["game_release"] == "0.1.0"

    assert c["duration_ms"] == 180_000 and c["max_players"] == 6 and
             c["start_after_seconds"] == 60

    assert c["ordinary_row_ms"] == [3000, 2500, 2000] and
             c["colours"] == ~w(yellow green red blue)

    assert c["max_actions"] * c["max_score_per_action"] <= 5_760_000_000
    assert BolasProfile.valid_contract?(c)

    for {k, v} <- [
          {"rows", 9},
          {"duration_ms", 180_001},
          {"max_players", 7},
          {"seed", 1},
          {"entry_minor", 10_000.0},
          {"payout_version", "rebulu-adaptive-v1"}
        ],
        do: refute(BolasProfile.valid_contract?(Map.put(c, k, v)))

    for attrs <- [
          %{entry_minor: 10001},
          %{max_players: 1},
          %{max_players: 7},
          %{duration_seconds: 179},
          %{fee_basis_points: 10000},
          %{seed: 1}
        ],
        do: assert({:error, _} = BolasProfile.quote(attrs))

    assert {:ok, {:shoot, -1.5}} =
             Bolas.validate_input(%{
               "seq" => 1,
               "action" => %{"kind" => "shoot", "angle" => -1.5}
             })

    for bad <- [
          nil,
          %{},
          %{"seq" => 0, "action" => %{"kind" => "shoot", "angle" => -1.5}},
          %{"seq" => 1, "user_id" => 2, "action" => %{"kind" => "shoot", "angle" => -1.5}},
          %{"seq" => 1, "action" => %{"kind" => "shoot", "angle" => 0}},
          %{"seq" => 1, "action" => %{"kind" => "shoot", "angle" => -4}},
          %{"seq" => 1, "action" => %{"kind" => "shoot", "angle" => -1.5, "score" => 9}}
        ],
        do: assert({:error, :invalid_input} = Bolas.validate_input(bad))

    s = Bolas.init([1, 2], c, 100)
    assert {:error, :unauthorized} = Bolas.accept_input(s, 3, {:shoot, -1.5}, 100)
    assert {:error, :not_started} = Bolas.accept_input(s, 1, {:shoot, -1.5}, 99)
    assert {:error, :finished} = Bolas.accept_input(s, 1, {:shoot, -1.5}, 180_100)
    assert {:ok, next, _} = Bolas.accept_input(s, 1, {:shoot, -1.5}, 100)
    assert {:error, :cadence} = Bolas.accept_input(next, 1, {:shoot, -1.5}, 101)
    assert Bolas.snapshot(next) == %{"elapsed_ms" => 0, "duration_ms" => 180_000}
    own = Bolas.own_snapshot(next, 1)

    assert Enum.sort(Map.keys(own)) ==
             ~w(angle balls elapsedMs freezeMs lastAction lostAt pendingShot phase queue remainingMs rowDurationMs rowElapsedMs rowPhase rowUrgent runStatus score)

    refute Map.has_key?(own, "rng")
    ended = Bolas.tick(next, 180_100)
    assert Bolas.finished?(ended)
    out = Bolas.outcome(ended)
    assert :ok = BolasProfile.validate_outcome(out, c, [1, 2])

    for {k, v} <- [{"version", 1.0}, {"elapsed_ms", 180_000.0}, {"seed", 2}],
        do:
          assert(
            {:error, :invalid_outcome} =
              BolasProfile.validate_outcome(Map.put(out, k, v), c, [1, 2])
          )

    assert {:error, :invalid_outcome} =
             BolasProfile.validate_outcome(
               put_in(out, ["players", Access.at(0), "rank"], 1.0),
               c,
               [1, 2]
             )

    assert {:error, :invalid_outcome} = BolasProfile.validate_outcome(%{}, c, [1, 2])
    refute BolasProfile.valid_contract?(nil)
  end

  test "common opening/revealed reserves with unique private domain-separated future streams" do
    c = contract()

    for n <- 2..6 do
      roster = Enum.to_list(1..n)

      keys = %{
        opening: :binary.copy(<<0>>, 32),
        future: Map.new(roster, &{&1, :binary.copy(<<&1>>, 32)})
      }

      s = Bolas.init_with_keys(roster, c, 0, keys)
      assert s == Bolas.init_with_keys(roster, c, 0, keys)
      assert s.players |> Map.values() |> Enum.map(& &1.balls) |> Enum.uniq() |> length() == 1
      assert s.players |> Map.values() |> Enum.map(& &1.queue) |> Enum.uniq() |> length() == 1
      assert s.players |> Map.values() |> Enum.map(& &1.rng.key) |> Enum.uniq() |> length() == n

      assert_raise ArgumentError, fn ->
        Bolas.init_with_keys(roster, c, 0, %{keys | future: %{}})
      end

      assert_raise ArgumentError, fn ->
        Bolas.init_with_keys(roster, c, 0, %{keys | future: Map.new(roster, &{&1, keys.opening})})
      end

      assert_raise ArgumentError, fn ->
        Bolas.init_with_keys(roster, c, 0, %{keys | future: Map.put(keys.future, 1, keys.opening)})
      end
    end

    key = :binary.copy(<<7>>, 32)
    {a, _} = PrivateRandom.draw(PrivateRandom.new(key))
    # Independently calculated with Python hashlib/HMAC, fixed domain/counter bytes.
    assert a == 837_116_362_632_350_431 / 18_446_744_073_709_551_616

    {last, next} =
      PrivateRandom.draw(%PrivateRandom{key: key, counter: 18_446_744_073_709_551_615})

    assert last == 6_827_873_444_520_345_374 / 18_446_744_073_709_551_616
    assert next.counter == 18_446_744_073_709_551_616

    {b, _} =
      Juegamuchachon.Games.Rebulu.PrivateRandom.next(
        Juegamuchachon.Games.Rebulu.PrivateRandom.new(key)
      )

    refute a == b / 18_446_744_073_709_551_616
    assert_raise ArgumentError, fn -> PrivateRandom.new(<<1>>) end

    assert_raise RuntimeError, fn ->
      PrivateRandom.draw(%PrivateRandom{key: key, counter: 18_446_744_073_709_551_616})
    end
  end

  test "fixed deadline drains accepted flight with no extra clock delta; all lost stays running" do
    c = contract()
    s = Bolas.init([1, 2], c, 0)
    s = Bolas.tick(s, 179_999)
    assert {:ok, s, _} = Bolas.accept_input(s, 1, {:shoot, -1.5}, 179_999)
    s = Bolas.tick(s, 180_000)
    assert s.players[1].pending_shot == nil and Bolas.finished?(s)
    assert Bolas.tick(s, 180_000) == s
    s = Bolas.init([1, 2], c, 0)

    s = %{
      s
      | players:
          Map.new(s.players, fn {id, p} ->
            {id, %{p | status: :lost, lost_at: 0, score: id * 10}}
          end)
    }

    refute Bolas.finished?(Bolas.tick(s, 179_999))
    done = Bolas.tick(s, 180_000)
    assert Bolas.finished?(done)
    assert Enum.map(Bolas.outcome(done)["players"], & &1["score"]) == [20, 10]
    assert {:error, :finished} = Rules.begin_shot(done.players[1], -1.5)
  end

  test "outstanding and total work guards reject without replacing the other private board" do
    c = contract()
    s = Bolas.init([1, 2], c, 0)
    {:ok, p} = Rules.begin_shot(s.players[1], -1.5)
    busy = put_in(s, [:players, 1], p)
    assert {:error, :outstanding} = Bolas.accept_input(busy, 1, {:shoot, -1.5}, 0)
    bounded = put_in(s, [:actions, 1], c["max_actions"])
    assert {:error, :work_limit} = Bolas.accept_input(bounded, 1, {:shoot, -1.5}, 0)
    assert Bolas.input(s, 1, {:shoot, 0}, 0) == s
    assert Bolas.input(s, 1, {:invented, 0}, 0) == s
    next = Bolas.input(s, 1, {:shoot, -1.5}, 0)
    assert next.players[2] == s.players[2]
    assert next.players[1].rng.counter == s.players[1].rng.counter + 1
    assert next.actions[1] == 1 and next.actions[2] == 0
  end
end
