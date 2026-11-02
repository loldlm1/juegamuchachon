defmodule Juegamuchachon.MoneyTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Money

  test "two-decimal amounts parse exactly without floats or implicit rounding" do
    for {value, minor} <- [
          {"1", 100},
          {"0,01", 1},
          {"1.1", 110},
          {"1,10", 110},
          {"0001,2", 120},
          {"90000000000,00", 9_000_000_000_000}
        ] do
      assert Money.parse(value) == {:ok, minor}
    end

    for value <- [
          nil,
          1.5,
          %{},
          "",
          "0",
          "-1",
          "1,001",
          "1e3",
          "90000000000,01",
          "1.000,00",
          " 1,00",
          <<255>>
        ] do
      assert Money.parse(value) == {:error, :invalid_amount}
    end
  end

  test "Spanish Bs presentation preserves cents and signed movement amounts" do
    assert Money.format(0) == "Bs 0,00"
    assert Money.format(1) == "Bs 0,01"
    assert Money.format(125_055) == "Bs 1.250,55"
    assert Money.format(-9_999) == "Bs -99,99"
  end
end
