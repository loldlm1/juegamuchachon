defmodule Juegamuchachon.Games.BolasRulesTest do
  use ExUnit.Case, async: true
  import Bitwise
  alias Juegamuchachon.Games.Bolas.Rules
  @f "test/fixtures/bolas-rules.json" |> File.read!() |> Jason.decode!()

  # Independent local xorshift fixtures exercise draw sites, never competitive RNG.
  defp draw(seed) do
    n = bxor(seed, seed <<< 13) |> band(0xFFFFFFFF)
    n = bxor(n, n >>> 17)
    n = bxor(n, n <<< 5) |> band(0xFFFFFFFF)
    {n / 4_294_967_296, n}
  end

  defp empty do
    %{Rules.new(17, &draw/1) | balls: [], type_counts: %{}, top_parity: 0, pressure_started: true}
  end

  defp cells(cells) do
    s = empty()

    balls =
      for {[i, j, key], id} <- Enum.with_index(cells, 1),
          do: Map.merge(%{id: id, i: i, j: j, key: key}, Rules.position(s, i, j))

    %{s | balls: balls, next_id: length(balls) + 1}
  end

  test "source geometry and common ten-row opening retain four identities" do
    s = Rules.new(17, &draw/1)
    assert length(s.balls) == @f["geometry"]["openingCount"]

    assert for(j <- 0..9, do: Enum.count(s.balls, &(&1.j == j))) ==
             @f["geometry"]["openingLineCounts"]

    assert length(s.queue) == 3 and Enum.all?(s.queue, &(&1 in @f["geometry"]["ordinaryKeys"]))
    assert Rules.phase_at(59_999) == 1 and Rules.phase_at(60_000) == 2
    assert Rules.phase_at(120_000) == 3
  end

  for f <- @f["attachments"] do
    @case f
    test "independent graph/power scoring: #{@case["name"]}" do
      f = @case
      pre = f["precondition"]
      groups = Map.new(pre["groupCounts"], fn {k, v} -> {String.to_integer(k), v} end)

      s = %{
        cells(f["cells"])
        | score: pre["score"],
          drop_group: pre["dropGroup"],
          group_counts: groups
      }

      [i, j, key] = f["shot"]
      assert {:ok, after_, action} = Rules.attach(s, i, j, key, &draw/1)
      e = f["expected"]
      assert after_.score == e["score"] and action.score_delta == e["scoreDelta"]

      assert after_.drop_group == e["dropGroup"] and
               Map.get(after_.group_counts, after_.drop_group, 0) == e["groupCount"]

      assert length(action.matched) == e["matchedCount"] and action.powers == e["powers"]
      assert Enum.map(action.destroyed, & &1.key) == e["destroyedKeys"]
      assert after_.freeze_ms == e["freezeMs"]

      if e["detachedCells"],
        do: assert(Enum.map(action.detached, &[&1.i, &1.j, &1.key]) == e["detachedCells"])

      if e["detachedCount"], do: assert(length(action.detached) == e["detachedCount"])
    end
  end

  test "source generation every-third/chance/choice consumption uses independent draws" do
    for f <- @f["generation"]["cases"] do
      s = %{empty() | pressure_started: false, rng: f["seed"], spawn_count: f["spawnCountBefore"]}
      s = Rules.schedule_row(s, &draw/1)
      assert hd(s.balls).key == f["expectedFirstKey"]
    end
  end

  test "minute/expiry bounds, captured rows, urgency and board-only freeze" do
    for f <- @f["boundaries"] do
      s = %{empty() | pressure_started: false} |> Rules.advance(f["elapsedMs"], &draw/1)
      assert s.phase == f["phase"] and s.remaining_ms == f["remainingMs"]
      result = Rules.begin_shot(s, -:math.pi() / 2, &draw/1)
      assert match?({:ok, _}, result) == f["accept"]
    end

    for {lines, phase, expected} <- [
          {7, 1, 150},
          {7, 2, 150},
          {7, 3, 150},
          {8, 1, 3000},
          {8, 2, 2500},
          {8, 3, 2000}
        ] do
      s = cells(for j <- 0..(lines - 1), do: [rem(j, 2), j, "red"])
      s = %{s | elapsed_ms: (phase - 1) * 60_000} |> Rules.schedule_row(&draw/1)
      assert s.row_duration_ms == expected
    end

    for f <- Enum.take(@f["capturedRows"], 2) do
      s = cells(for j <- 0..7, do: [rem(j, 2), j, "red"])

      s =
        %{s | elapsed_ms: f["scheduledAtMs"], remaining_ms: 180_000 - f["scheduledAtMs"]}
        |> Rules.schedule_row(&draw/1)

      assert s.row_phase == f["capturedPhase"] and s.row_duration_ms == f["capturedRowMs"]
      s = Rules.advance(s, f["observeAtMs"] - s.elapsed_ms, &draw/1)

      assert s.row_phase == f["expectedNextPhase"] and s.row_duration_ms == f["expectedNextRowMs"] and
               s.row_elapsed_ms == 100
    end

    s = %{
      empty()
      | elapsed_ms: 59_000,
        remaining_ms: 121_000,
        freeze_ms: 5000,
        row_elapsed_ms: 1000
    }

    s = Rules.advance(s, 5000, &draw/1)

    assert s.elapsed_ms == 64_000 and s.freeze_ms == 0 and s.phase == 2 and
             s.row_elapsed_ms == 1000
  end

  test "strict attached danger; early loss freezes points and never shortens common clock" do
    s = empty()
    b = %{id: 1, i: 0, j: 0, key: "red", x: 0, y: -145 - 428 / 26}
    assert Rules.advance(%{s | balls: [b]}, 0, &draw/1).status == :playing
    lost = Rules.advance(%{s | balls: [%{b | y: b.y + 0.001}], score: 150}, 0, &draw/1)
    assert lost.status == :lost and lost.lost_at == 0

    for elapsed <- [60_000, 120_000, 179_999, 180_000, 180_001] do
      after_ = Rules.advance(lost, elapsed, &draw/1)
      assert after_.score == 150 and after_.remaining_ms == max(180_000 - elapsed, 0)
      assert after_.balls == lost.balls
    end
  end

  test "remaining independent captured-shot, sparse-row and cutoff continuations" do
    for f <- @f["capturedShots"] do
      s = %{empty() | elapsed_ms: f["acceptedAtMs"], remaining_ms: 180_000 - f["acceptedAtMs"]}
      {:ok, s} = Rules.begin_shot(s, -:math.pi() / 2, &draw/1)
      assert s.pending_shot.phase == f["capturedPhase"]
      assert s.pending_shot.ordinary_row_ms == Rules.ordinary_ms(f["capturedPhase"])
      done = Rules.tick(s, s.pending_shot.due_at, &draw/1)
      assert done.last_action.phase == f["capturedPhase"]
      {:ok, next} = Rules.begin_shot(done, -:math.pi() / 2, &draw/1)
      assert next.pending_shot.phase == f["nextAcceptedPhase"]
    end

    # Interior holes count; empty bottom lines do not.
    for {rows, expected} <- [{[0, 1, 3, 4, 5, 6, 7], 2500}, {[0, 1, 3, 4, 5, 6], 150}] do
      s = cells(for j <- rows, do: [rem(j, 2), j, "green"])
      s = Rules.schedule_row(%{s | elapsed_ms: 60_000}, &draw/1)
      assert s.row_duration_ms == expected
    end

    s = cells(for j <- 0..7, do: [rem(j, 2), j, "green"])
    s = Rules.schedule_row(%{s | elapsed_ms: 1000, remaining_ms: 179_000}, &draw/1)
    s = Rules.advance(s, 1000, &draw/1)
    sparse = %{s | balls: Enum.filter(s.balls, &(&1.j < 7))}
    assert sparse.row_duration_ms == 3000
    next = Rules.advance(sparse, 2000, &draw/1)
    assert next.row_duration_ms == 150 and next.elapsed_ms == 4000

    s = %{
      empty()
      | elapsed_ms: 179_999,
        remaining_ms: 1,
        row_elapsed_ms: 1999,
        row_duration_ms: 2000,
        row_phase: 3
    }

    before_id = s.next_id
    done = Rules.advance(s, 1, &draw/1)

    assert done.elapsed_ms == 180_000 and done.next_id == before_id and
             done.row_elapsed_ms == 2000

    assert Rules.advance(done, 1, &draw/1) == done

    s = %{
      empty()
      | elapsed_ms: 175_000,
        remaining_ms: 5000,
        freeze_ms: 5000,
        row_elapsed_ms: 1000,
        row_duration_ms: 2000
    }

    done = Rules.advance(s, 5000, &draw/1)
    assert done.elapsed_ms == 180_000 and done.row_elapsed_ms == 1000 and done.freeze_ms == 0

    s = %{
      cells([[2, 0, "green"], [2, 24, "red"]])
      | elapsed_ms: 179_000,
        remaining_ms: 1000,
        row_duration_ms: 2000,
        row_elapsed_ms: 250,
        score: 150
    }

    s = %{s | balls: Enum.map(s.balls, &Map.merge(&1, Rules.position(s, &1.i, &1.j)))}
    {:ok, s} = Rules.begin_shot(s, -:math.pi() / 2, &draw/1)
    lost = Rules.tick(s, 179_500, &draw/1)
    assert lost.status == :lost and lost.score == 150
    done = Rules.tick(lost, 180_000, &draw/1)
    assert done.pending_shot == nil and done.score == 150 and done.last_action == nil
  end

  test "independent finite flight/no-slot fallbacks consume no second reserve or score" do
    # Same deliberate malformed internal geometry as the independent source oracle:
    # an unreachable roof and a stored stagger with no legal nearest-three slot.
    outside = %{empty() | elapsed_ms: 179_999, remaining_ms: 1, row_elapsed_ms: -1_000_000}
    {:ok, pending} = Rules.begin_shot(outside, -:math.pi() / 2, &draw/1)
    {failed, nil} = pending |> Rules.advance(1, &draw/1) |> Rules.continue_shot(&draw/1)
    assert failed.pending_shot == nil and failed.elapsed_ms == 180_000 and failed.score == 0
    assert failed.queue == pending.queue and failed.rng == pending.rng
    {:ok, pending} = Rules.begin_shot(cells([[13, 0, "green"]]), -:math.pi() / 2, &draw/1)
    assert {failed, nil} = Rules.continue_shot(pending, &draw/1)

    assert failed.pending_shot == nil and failed.queue == pending.queue and
             failed.rng == pending.rng and failed.score == 0

    assert {:error, :no_slot} = Rules.attach(empty(), -1, 0, "red", &draw/1)
    assert {:error, :invalid_input} = Rules.begin_shot(empty(), 0, &draw/1)
  end

  test "captured shot consumes reserve before pressure, completes once at exactly fixed deadline" do
    s = %{
      cells([[0, 0, "red"], [2, 0, "red"]])
      | pressure_started: false,
        queue: ["red", "green", "blue"],
        elapsed_ms: 179_999,
        remaining_ms: 1
    }

    assert {:ok, s} = Rules.begin_shot(s, -:math.pi() / 2, &draw/1)
    rng = s.rng
    assert s.pending_shot.phase == 3 and s.queue |> Enum.take(2) == ["green", "blue"]
    s = Rules.advance(s, 1, &draw/1)
    {done, action} = Rules.continue_shot(s, &draw/1)
    assert done.elapsed_ms == 180_000 and done.remaining_ms == 0 and done.pending_shot == nil
    assert done.rng == rng
    assert action.phase == 3 and action.accepted_at == 179_999
    assert {done, nil} == Rules.continue_shot(done, &draw/1)
    assert {:error, :finished} = Rules.begin_shot(done, -:math.pi() / 2, &draw/1)
  end
end
