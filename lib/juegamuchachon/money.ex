defmodule Juegamuchachon.Money do
  @moduledoc "Exact chapita amounts. Stored values are integer hundredths, never floats."
  @max_minor 9_000_000_000_000
  def max_minor, do: @max_minor

  def parse(value) when is_binary(value) and byte_size(value) <= 16 do
    with [_, whole, fraction] <-
           Regex.run(~r/\A([0-9]{1,11})(?:[.,]([0-9]{1,2}))?\z/, value, capture: :all),
         amount =
           String.to_integer(whole) * 100 +
             String.to_integer(String.pad_trailing(fraction, 2, "0")),
         true <- amount in 1..@max_minor do
      {:ok, amount}
    else
      [_, whole] -> parse(whole <> ",00")
      _ -> {:error, :invalid_amount}
    end
  end

  def parse(_), do: {:error, :invalid_amount}

  @doc "Positive whole-chapita input policy; exact fractional money remains supported by parse/1."
  def parse_whole(value) do
    with {:ok, amount} <- parse(value),
         true <- whole?(amount) do
      {:ok, amount}
    else
      _ -> {:error, :invalid_amount}
    end
  end

  def whole?(minor), do: is_integer(minor) and minor > 0 and rem(minor, 100) == 0

  @doc "Spanish display with exact fractional hundredths and compact whole chapitas; not an input value."
  def format(minor) when is_integer(minor) do
    amount = abs(minor)

    major =
      div(amount, 100)
      |> Integer.to_string()
      |> String.reverse()
      |> String.graphemes()
      |> Enum.chunk_every(3)
      |> Enum.map_join(".", &Enum.join/1)
      |> String.reverse()

    fraction =
      case rem(amount, 100) do
        0 -> ""
        hundredths -> "," <> String.pad_leading(Integer.to_string(hundredths), 2, "0")
      end

    sign = if minor < 0, do: "-", else: ""
    unit = if amount == 100, do: "chapita", else: "chapitas"
    "#{sign}#{major}#{fraction} #{unit}"
  end
end
