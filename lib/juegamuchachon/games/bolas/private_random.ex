defmodule Juegamuchachon.Games.Bolas.PrivateRandom do
  @moduledoc "Runtime-only domain-separated private Bolas draws. Never saved or projected."
  @derive {Inspect, except: [:key, :counter]}
  defstruct [:key, counter: 0]
  @space 18_446_744_073_709_551_616
  @domain "bolas-generation-v1\0"

  def new(key \\ :crypto.strong_rand_bytes(32))
  def new(key) when is_binary(key) and byte_size(key) == 32, do: %__MODULE__{key: key}
  def new(_), do: raise(ArgumentError, "Bolas requires a private 256-bit key")

  def draw(%__MODULE__{key: key, counter: counter} = rng)
      when counter >= 0 and counter < @space do
    <<value::unsigned-big-64, _::binary>> =
      :crypto.mac(:hmac, :sha256, key, <<@domain, counter::unsigned-big-64>>)

    {value / @space, %{rng | counter: counter + 1}}
  end

  def draw(_), do: raise("Bolas private generation exhausted")
end
