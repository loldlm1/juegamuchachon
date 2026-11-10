defmodule Juegamuchachon.Games.RebuluRandomTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Games.Rebulu.PrivateRandom
  @size 18_446_744_073_709_551_616
  test "independent Python stdlib HMAC vectors pin domain, counter and unsigned endianness" do
    rng = PrivateRandom.new(:binary.list_to_bin(Enum.to_list(0..31)))
    {a, rng} = PrivateRandom.next(rng)
    assert a == 4_876_417_797_211_944_054
    {b, rng} = PrivateRandom.next(rng)
    assert b == 16_931_743_335_263_842_367
    assert rng.counter == 2
    {last, exhausted} = PrivateRandom.next(%{rng | counter: @size - 1})
    assert last == 18_206_602_528_807_074_733

    assert_raise RuntimeError, "Rebulú private generation exhausted", fn ->
      PrivateRandom.next(exhausted)
    end

    refute inspect(rng) =~ "counter"
    assert_raise ArgumentError, fn -> PrivateRandom.new(<<0>>) end
  end

  test "unbiased ordered choice consumes singleton and bounds rejected candidates" do
    next = fn [x | xs] -> {x, xs} end
    assert {1, []} = PrivateRandom.pick([1], [42], next)

    for n <- 2..6 do
      limit = @size - rem(@size, n)

      assert {rem(limit - 1, n) + 1, []} ==
               PrivateRandom.pick(Enum.to_list(1..n), [limit - 1], next)

      if limit < @size,
        do: assert({2, []} == PrivateRandom.pick(Enum.to_list(1..n), [limit, 1], next))
    end

    assert_raise RuntimeError, "Rebulú private generation exhausted", fn ->
      PrivateRandom.pick([1, 2, 3], List.duplicate(@size - 1, 4), next)
    end
  end
end
