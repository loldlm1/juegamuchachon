defmodule JuegamuchachonWeb.WalletForm do
  @moduledoc false

  def amount_error, do: "Importe inválido. Usa un importe positivo con hasta dos decimales."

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
