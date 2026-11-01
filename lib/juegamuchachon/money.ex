defmodule Juegamuchachon.Money do
  @moduledoc "Exact two-decimal simulation amounts. Values are integer céntimos, never floats."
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

    "Bs #{if minor < 0, do: "-", else: ""}#{major},#{amount |> rem(100) |> Integer.to_string() |> String.pad_leading(2, "0")}"
  end
end
