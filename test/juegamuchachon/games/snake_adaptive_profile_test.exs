defmodule Juegamuchachon.Games.SnakeAdaptiveProfileTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.{Contracts, SnakeAdaptiveProfile, SnakePreview, SnakeProfile}

  @schedules %{
    2 => [120, 50],
    3 => [121, 86, 48],
    4 => [122, 98, 75, 45],
    5 => [123, 103, 89, 67, 43],
    6 => [124, 109, 96, 81, 60, 40],
    7 => [125, 112, 101, 90, 73, 56, 38],
    8 => [126, 115, 106, 95, 84, 68, 51, 35],
    9 => [127, 117, 109, 100, 90, 78, 63, 48, 33],
    10 => [128, 120, 113, 104, 95, 86, 72, 58, 44, 30],
    11 => [129, 122, 116, 108, 99, 91, 80, 67, 54, 41, 28],
    12 => [130, 124, 119, 111, 103, 95, 88, 75, 63, 50, 37, 25]
  }

  test "every published and intervening whole schedule is exact and frozen separately from legacy" do
    {:ok, quote} = SnakeAdaptiveProfile.quote(%{})
    {:ok, contract} = Contracts.freeze(quote)
    assert contract["precision_minor"] == 100

    for {n, prizes} <- @schedules do
      assert SnakeAdaptiveProfile.schedule(contract, n) == Enum.map(prizes, &(&1 * 100))
      assert Enum.sum(SnakeAdaptiveProfile.schedule(contract, n)) + n * 1500 == n * 10_000
    end

    {:ok, legacy} = SnakeProfile.freeze(SnakePreview.quote())
    assert legacy["payout_version"] == "snake-duel-v1"
    assert Contracts.valid?(legacy, SnakePreview.quote())
    refute Contracts.valid?(Map.put(contract, "precision_minor", 1), quote)
    refute SnakeAdaptiveProfile.valid_contract?(Map.put(contract, "boost_cost_mass", 0))
  end

  test "one precision is selected by feasibility over all counts, including whole inversions" do
    for {attrs, precision, n, prizes} <- [
          {%{fee_basis_points: 1550}, 1, 2, [11929, 4971]},
          {%{fee_basis_points: 1550}, 1, 3, [12028, 8599, 4723]},
          {%{fee_basis_points: 1550}, 1, 6, [12327, 10803, 9530, 8050, 6013, 3977]},
          {%{entry_minor: 200, fee_basis_points: 0}, 1, 5, [289, 245, 209, 157, 100]},
          {%{fee_basis_points: 9800}, 1, 5, [289, 245, 209, 157, 100]},
          {%{entry_minor: 100}, 1, 3, [121, 86, 48]},
          {%{entry_minor: 100, fee_basis_points: 8350}, 1, 3, [23, 17, 10]},
          {%{entry_minor: 100, fee_basis_points: 8350}, 1, 12,
           [25, 24, 23, 22, 20, 18, 17, 15, 12, 10, 7, 5]}
        ] do
      {:ok, quote} = SnakeAdaptiveProfile.quote(attrs)
      {:ok, c} = Contracts.freeze(quote)
      assert c["precision_minor"] == precision
      assert SnakeAdaptiveProfile.schedule(c, n) == prizes

      for count <- 2..12 do
        awards = SnakeAdaptiveProfile.schedule(c, count)
        assert Enum.all?(awards, &(&1 > 0))
        assert awards == Enum.sort(awards, :desc)

        assert Enum.sum(awards) ==
                 count * quote.entry_minor -
                   div(count * quote.entry_minor * quote.fee_basis_points, 10_000)
      end
    end
  end

  test "reject infeasible full profiles and malformed conditions before offer construction" do
    for attrs <- [
          %{entry_minor: 100, fee_basis_points: 9910},
          %{fee_basis_points: 10000},
          %{entry_minor: 101},
          %{max_players: 13},
          %{fee_basis_points: -1},
          %{unknown: 1}
        ] do
      assert {:error, :infeasible_profile} = SnakeAdaptiveProfile.quote(attrs)
    end

    for attrs <- [%{entry_minor: 100, fee_basis_points: 9900}, %{fee_basis_points: 9999}] do
      {:ok, quote} = SnakeAdaptiveProfile.quote(attrs)
      {:ok, c} = Contracts.freeze(quote)
      for n <- 2..12, do: assert(SnakeAdaptiveProfile.schedule(c, n) == List.duplicate(1, n))
    end
  end

  test "every occupied tied block shares only its own prizes in saved order" do
    {:ok, q} = SnakeAdaptiveProfile.quote(%{})
    {:ok, c} = Contracts.freeze(q)

    for n <- 2..12, size <- 2..n, offset <- 0..(n - size) do
      # Saved order intentionally differs from score order.
      ps = for id <- 1..n, do: %{user_id: id}

      scores =
        Enum.with_index(Enum.reverse(1..n), fn id, i ->
          {id, if(i in offset..(offset + size - 1), do: n - offset, else: n - i)}
        end)

      outcome = %{"players" => SnakeProfile.ranked(scores)}
      pool = n * 8500
      {awards, fees} = SnakeAdaptiveProfile.distribution(c, outcome, ps, pool, n * 1500, 10_000)
      ordinary = SnakeAdaptiveProfile.schedule(c, n)
      block = Enum.slice(outcome["players"], offset, size)
      tied_ids = Enum.map(block, & &1["user_id"]) |> Enum.sort()
      total = Enum.slice(ordinary, offset, size) |> Enum.sum()
      prizes = Map.new(awards, fn {p, amount} -> {p.user_id, amount} end)

      for {id, i} <- Enum.with_index(tied_ids),
          do: assert(prizes[id] == div(total, size) + if(i < rem(total, size), do: 1, else: 0))

      for {row, i} <- Enum.with_index(outcome["players"]),
          row["user_id"] not in tied_ids,
          do: assert(prizes[row["user_id"]] == Enum.at(ordinary, i))

      assert Enum.sum(Map.values(prizes)) + Enum.sum(Map.values(fees)) == n * 10_000
    end
  end

  test "a smaller offered ceiling never weakens the legacy two-through-twelve precision policy" do
    {:ok, q} =
      SnakeAdaptiveProfile.quote(%{entry_minor: 200, fee_basis_points: 0, max_players: 2})

    {:ok, c} = Contracts.freeze(q)
    assert c["max_players"] == 2
    assert c["precision_minor"] == 1
    assert SnakeAdaptiveProfile.schedule(c, 5) == [289, 245, 209, 157, 100]

    assert {:error, :infeasible_profile} =
             SnakeAdaptiveProfile.quote(%{entry_minor: 750_000_000_100})

    assert {:error, :infeasible_profile} = SnakeAdaptiveProfile.quote(nil)
    assert {:error, :unsupported_contract} = SnakeAdaptiveProfile.freeze(%{})
    refute SnakeAdaptiveProfile.valid_contract?(nil)
  end

  test "legacy outcome validation remains separate from payout calculation" do
    {:ok, q} = SnakeAdaptiveProfile.quote(%{})
    {:ok, c} = Contracts.freeze(q)

    outcome = %{
      "version" => 1,
      "rules_version" => "snake-adaptive-boost-rules-v1",
      "payout_version" => "snake-adaptive-v1",
      "elapsed_ms" => c["duration_ms"],
      "players" => [
        %{"user_id" => 1, "rank" => 1, "score" => 0},
        %{"user_id" => 2, "rank" => 1, "score" => 0}
      ]
    }

    assert :ok = SnakeAdaptiveProfile.validate_outcome(outcome, c, [1, 2])

    assert {:error, :invalid_outcome} =
             SnakeAdaptiveProfile.validate_outcome(Map.put(outcome, "version", 2), c, [1, 2])

    assert {:error, :invalid_outcome} = SnakeAdaptiveProfile.validate_outcome(nil, c, [1, 2])
  end

  test "all saved adaptive readers retain their complete frozen contracts and two-through-twelve prizes" do
    alias Juegamuchachon.Games, as: G

    # Captured from sorted full contracts at fb9202f before the extraction.
    readers = [
      {G.SnakeAdaptiveProfile, :quote, nil,
       "7b0144652845c9e9dd07ead23ccf86dcfef61f3d34f12655780f03db78163aa7"},
      {G.SnakeComebackProfile, :quote, nil,
       "2daf44498f76689d009a44109b5e0ddd69f5927e662e04c8788be3618cf60cab"},
      {G.SnakeContactProfile, :quote, nil,
       "f18e46fbd2f622e63b5957d074f112d5fb7277d4f734388bdc8d5e4b2be7eb0f"},
      {G.SnakeConfiguredProfile, :legacy_quote, nil,
       "ef3e729f3b4cb6750c12a6fe96a80d7663ce01059d10bc2157e92da0e8c23b96"},
      {G.SnakeConfiguredProfile, :quote, "snake-configured-comeback-rules-v1",
       "a1a30a7499f8ab9bd7d0fb5a79c261315db7a31991509c8fdd158bec14b8cfc1"},
      {G.SnakeConfiguredProfile, :quote, nil,
       "2908d041a4a4818e3b7ded4bfad2837d0f0991a5b93fd6d9eaf5b4d16287e8c0"},
      {G.SnakeSteeringProfile, :quote, nil,
       "dc70359be23fc2a1fc487e4bd5dcbd577892911c0cac9179c8786032c5f6e604"},
      {G.SnakeImpulsoProfile, :quote, nil,
       "d8d3e9b0931ad36dd94d6e1cff779bbc37e0e75f46a393065296ac6bc3af059e"},
      {G.SnakeCoilingProfile, :quote, nil,
       "975cec66effff5572e187101be5794a5a0c07c70b6fda7635c0ed983bf5004e7"},
      {G.SnakeFeedbackProfile, :quote, nil,
       "c6645a11333bfbb2596c6c56b5a86b2f1bf189d4126a39ea39857ee8f628fd7e"},
      {G.SnakeCameraProfile, :quote, nil,
       "6ec51b05cd9806b7ed658dcee1bbb26c32763027ca1dd5be64546d35e0389abb"},
      {G.SnakeDisplayProfile, :quote, nil,
       "02009e16f73987949a152d4ad2f6883a602d998ca5ce833bda17cd969b313d8a"}
    ]

    for {reader, quote_function, rules, expected_hash} <- readers do
      {:ok, q} = apply(reader, quote_function, [%{}])
      q = if rules, do: Map.put(q, :rules_version, rules), else: q
      {:ok, c} = Contracts.freeze(q)

      assert Base.encode16(:crypto.hash(:sha256, :erlang.term_to_binary(Enum.sort(c))),
               case: :lower
             ) == expected_hash

      assert Contracts.valid?(c, q)
      assert reader.valid_contract?(c)
      assert Contracts.receipt_version(c) == 2

      for {n, prizes} <- @schedules do
        expected = Enum.map(prizes, &(&1 * 100))
        assert reader.schedule(c, n) == expected
        ps = Enum.map(1..n, &%{user_id: &1})

        outcome = %{
          "version" => 1,
          "rules_version" => c["rules_version"],
          "payout_version" => "snake-adaptive-v1",
          "elapsed_ms" => c["duration_ms"],
          "players" => SnakeProfile.ranked(Enum.map(1..n, &{&1, n - &1}))
        }

        assert :ok = Contracts.validate_outcome(outcome, c, Enum.to_list(1..n))

        assert {:ok, {awards, fees}} =
                 Contracts.distribution(c, outcome, ps, n * 8500, n * 1500, 10_000)

        assert Enum.map(awards, &elem(&1, 1)) == expected
        assert fees == Map.new(ps, &{&1.user_id, 1500})
      end
    end
  end
end
