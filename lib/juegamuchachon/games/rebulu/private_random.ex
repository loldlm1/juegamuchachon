defmodule Juegamuchachon.Games.Rebulu.PrivateRandom do
  @moduledoc "Runtime-only versioned HMAC stream. Never persisted or projected to a player."
  @derive {Inspect, except: [:key, :counter]}
  defstruct [:key, counter: 0]
  @space 18_446_744_073_709_551_616
  @domain "rebulu-generation-v1\0"

  def new(key \\ :crypto.strong_rand_bytes(32))
  def new(key) when is_binary(key) and byte_size(key) == 32, do: %__MODULE__{key: key}
  def new(_), do: raise(ArgumentError, "Rebulú requires a private 256-bit key")

  def next(%__MODULE__{key: key, counter: c} = rng) when c >= 0 and c < @space do
    <<value::unsigned-big-64, _::binary>> =
      :crypto.mac(:hmac, :sha256, key, <<@domain, c::unsigned-big-64>>)

    {value, %{rng | counter: c + 1}}
  end

  def next(_), do: exhausted()

  def pick(types, rng, next \\ &next/1) when is_list(types) and length(types) in 1..63,
    do: choose(types, rng, next, 4)

  defp choose(_, _, _, 0), do: exhausted()

  defp choose(types, rng, next, left) do
    {value, rng} = next.(rng)
    size = length(types)
    limit = @space - rem(@space, size)

    if value < limit,
      do: {Enum.at(types, rem(value, size)), rng},
      else: choose(types, rng, next, left - 1)
  end

  defp exhausted, do: raise("Rebulú private generation exhausted")
end
