defmodule Juegamuchachon.Diagnostics do
  @moduledoc "Bounded observations, independent of gameplay authority and financial records."
  alias Juegamuchachon.Diagnostics.{Envelope, Journal}

  def id, do: Base.url_encode64(:crypto.strong_rand_bytes(18), padding: false)

  def record(context, phase, attributes \\ %{}, journal \\ Journal),
    do: emit(context, phase, attributes, "server", false, journal)

  def trace(context, phase, attributes \\ %{}, journal \\ Journal) do
    if is_map(context) and Journal.trace_enabled?(journal, context[:run_id]),
      do: emit(context, phase, attributes, "server", true, journal),
      else: :dropped
  end

  def browser_record(context, phase, attributes),
    do: emit(context, phase, attributes, "browser", false, Journal)

  defp emit(context, phase, attributes, source, trace?, journal) do
    with {:ok, event} <- Envelope.build(context, phase, attributes, source),
         do: Journal.record(journal, event, trace?)
  rescue
    _ -> :dropped
  catch
    _, _ -> :dropped
  end

  def match_context(match, run_id \\ nil) do
    %{
      mode: "match",
      run_id: run_id || match.id,
      match_id: match.id,
      game: match.contract["game_key"] || "internal-integration",
      game_release: match.contract["game_release"] || "0.1.0",
      rules_version: match.contract["rules_version"]
    }
  end

  def socket_context(socket_id),
    do: %{
      mode: "socket",
      run_id: socket_id,
      socket_id: socket_id,
      game: "pending",
      game_release: "pending"
    }

  @doc "A purpose-specific diagnostic capability, bound to the owner and saved match. Never journal it."
  def browser_context(user_id, match) do
    sign(Map.merge(match_context(match, id()), %{user_id: user_id}))
  end

  def practice_context(user_id, profile) do
    sign(%{
      user_id: user_id,
      mode: "practice",
      run_id: id(),
      game: "snake-primitive",
      game_release: profile["game_release"] || "0.2.0"
    })
  end

  defp sign(context) do
    record(Map.delete(context, :user_id), "page_served")

    %{
      token: Phoenix.Token.sign(JuegamuchachonWeb.Endpoint, "game-diagnostic-v1", context),
      run_id: context.run_id
    }
  rescue
    _ -> %{token: nil, run_id: nil}
  end

  def verify_context(token, user_id, match_id \\ nil) do
    with true <- is_binary(token) and byte_size(token) <= 2048,
         {:ok, %{user_id: ^user_id, run_id: run_id} = context} <-
           Phoenix.Token.verify(JuegamuchachonWeb.Endpoint, "game-diagnostic-v1", token,
             max_age: 3600
           ),
         true <- Envelope.id?(run_id),
         true <- is_nil(match_id) or context[:match_id] == match_id do
      {:ok, Map.delete(context, :user_id)}
    else
      _ -> :error
    end
  rescue
    _ -> :error
  end
end
