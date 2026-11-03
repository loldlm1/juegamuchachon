defmodule JuegamuchachonWeb.WalletForm do
  @moduledoc false

  def amount_error("recharge"),
    do: "Importe inválido. Usa un importe positivo de chapitas enteras, sin fracciones."

  def amount_error("withdrawal"),
    do: "Importe inválido. Usa un importe positivo con hasta dos decimales."

  def parse_amount("recharge", value), do: Juegamuchachon.Money.parse_whole(value)
  def parse_amount("withdrawal", value), do: Juegamuchachon.Money.parse(value)

  # Preserve correctable numeric text, but never truncate a rejected amount into
  # a different valid amount or store arbitrary request structures in the flash.
  def amount_value(value) when is_binary(value) and byte_size(value) <= 16 do
    if Regex.match?(~r/\A[0-9.,+-]*\z/, value), do: value, else: ""
  end

  def amount_value(_), do: ""

  def operation_id(value) do
    case Ecto.UUID.cast(value) do
      {:ok, id} -> id
      :error -> Ecto.UUID.generate()
    end
  end
end
