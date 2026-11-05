defmodule Juegamuchachon.MoneyTest do
  use ExUnit.Case, async: true
  alias Juegamuchachon.Money

  test "whole input policy uses exact value and never changes the shared money precision" do
    for {value, minor} <- [
          {"1", 100},
          {"01,0", 100},
          {"12.00", 1200},
          {"90000000000", Money.max_minor()}
        ] do
      assert Money.parse_whole(value) == {:ok, minor}
    end

    for value <- ["0", "0,01", "1.10", "12,34", "1.001", "-1", "1e2", %{}, nil] do
      assert Money.parse_whole(value) == {:error, :invalid_amount}
    end

    assert Money.parse("12,34") == {:ok, 1234}
  end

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

  test "Spanish chapita presentation preserves hundredths and compacts only whole amounts" do
    assert Money.format(0) == "0 chapitas"
    assert Money.format(1) == "0,01 chapitas"
    assert Money.format(100) == "1 chapita"
    assert Money.format(-100) == "-1 chapita"
    assert Money.format(110) == "1,10 chapitas"
    assert Money.format(1000) == "10 chapitas"
    assert Money.format(125_055) == "1.250,55 chapitas"
    assert Money.format(-9_999) == "-99,99 chapitas"
    assert Money.format(Money.max_minor()) == "90.000.000.000 chapitas"
    assert Money.format(-Money.max_minor()) == "-90.000.000.000 chapitas"
  end
end
