defmodule Juegamuchachon.Diagnostics.Envelope do
  @moduledoc false
  @phases ~w(page_served channel_closed mount missing_mount join_start auth_start auth_ok auth_rejected authorize_start authorized authorization_rejected subscribe_start subscribed subscribe_failed reply_queued reply_received valid_state first_draw invalid_state render_failed worker_failed worker_timeout disconnected recovery_start recovered join_timeout join_rejected runtime_started runtime_stopped runtime_failed runtime_slow snapshot_queued channel_queue_slow)
  @browser_phases ~w(mount missing_mount join_start reply_received valid_state first_draw invalid_state render_failed worker_failed worker_timeout disconnected recovery_start recovered join_timeout join_rejected)
  @reasons ~w(none missing_element missing_context unsupported invalid_schema timeout rejected closed error unavailable slow exception)
  @context_keys ~w(game game_release mode run_id match_id rules_version connection_id socket_id)a
  @attributes ~w(duration_ms queue_ms count reason connection_id socket_id)a
  @keys ~w(schema event_id observed_at_ms time_basis environment deployment_release source trust causality component phase game game_release mode run_id match_id rules_version connection_id socket_id duration_ms queue_ms count reason)

  def browser_phase?(phase), do: phase in @browser_phases

  def id?(value),
    do: is_binary(value) and byte_size(value) in 20..64 and value =~ ~r/^[A-Za-z0-9_-]+$/

  def label?(value),
    do: is_binary(value) and byte_size(value) in 1..96 and value =~ ~r/^[A-Za-z0-9_.-]+$/

  def build(context, phase, attrs, source) when is_map(context) and is_map(attrs) do
    with true <- phase in @phases and source in ["browser", "server"],
         true <- source == "server" or browser_phase?(phase),
         true <- Map.keys(context) -- @context_keys == [],
         true <- Map.keys(attrs) -- @attributes == [],
         true <- valid_context?(context),
         true <- valid_attributes?(attrs) do
      event = %{
        "schema" => "game-incident-v1",
        "event_id" => Juegamuchachon.Diagnostics.id(),
        "observed_at_ms" => System.system_time(:millisecond),
        "time_basis" => time_basis(source),
        "environment" => environment(),
        "deployment_release" => deployment(),
        "source" => source,
        "trust" => if(source == "browser", do: "client_observation", else: "server_observation"),
        "causality" => "observation_only",
        "component" => component(phase),
        "phase" => phase,
        "reason" => reason(phase)
      }

      {:ok,
       Map.merge(
         event,
         Map.new(Map.merge(context, attrs), fn {k, v} -> {Atom.to_string(k), v} end)
       )}
    else
      _ -> :dropped
    end
  end

  def build(_, _, _, _), do: :dropped

  def valid?(event) when is_map(event) do
    Map.keys(event) -- @keys == [] and event["schema"] == "game-incident-v1" and
      id?(event["event_id"]) and is_integer(event["observed_at_ms"]) and
      event["time_basis"] == time_basis(event["source"]) and
      event["phase"] in @phases and event["source"] in ["server", "browser"] and
      (event["source"] == "server" or browser_phase?(event["phase"])) and
      event["causality"] == "observation_only" and
      event["component"] == component(event["phase"]) and
      event["trust"] ==
        if(event["source"] == "browser", do: "client_observation", else: "server_observation") and
      label?(event["environment"]) and label?(event["deployment_release"]) and
      valid_context?(take_atoms(event, @context_keys)) and
      valid_attributes?(take_atoms(event, @attributes))
  end

  def valid?(_), do: false

  defp take_atoms(event, keys),
    do:
      Map.new(
        for key <- keys,
            Map.has_key?(event, Atom.to_string(key)),
            do: {key, event[Atom.to_string(key)]}
      )

  defp valid_context?(context) do
    context[:mode] in ["match", "practice", "socket"] and id?(context[:run_id]) and
      label?(context[:game]) and label?(context[:game_release]) and
      Enum.all?(
        [:connection_id, :socket_id],
        &(not Map.has_key?(context, &1) or id?(context[&1]))
      ) and
      (not Map.has_key?(context, :rules_version) or label?(context.rules_version)) and
      (not Map.has_key?(context, :match_id) or match?({:ok, _}, Ecto.UUID.cast(context.match_id)))
  end

  defp valid_attributes?(attrs) do
    Enum.all?(attrs, fn
      {key, value} when key in [:duration_ms, :queue_ms] ->
        is_integer(value) and value in 0..3_600_000

      {:count, value} ->
        is_integer(value) and value in 0..1_000_000

      {:reason, value} ->
        value in @reasons

      {key, value} when key in [:connection_id, :socket_id] ->
        id?(value)

      _ ->
        false
    end)
  end

  defp component(phase)
       when phase in ~w(runtime_started runtime_stopped runtime_failed runtime_slow snapshot_queued),
       do: "runtime"

  defp component(phase) when phase in ~w(auth_start auth_ok auth_rejected), do: "socket"

  defp component(phase)
       when phase in ~w(authorize_start authorized authorization_rejected subscribe_start subscribed subscribe_failed reply_queued channel_queue_slow channel_closed),
       do: "channel"

  defp component(phase) when phase in ~w(worker_failed worker_timeout), do: "practice_worker"
  defp component(_), do: "browser"

  defp reason(phase) when phase in ~w(invalid_state), do: "invalid_schema"
  defp reason(phase) when phase in ~w(join_timeout worker_timeout), do: "timeout"

  defp reason(phase)
       when phase in ~w(join_rejected auth_rejected authorization_rejected subscribe_failed),
       do: "rejected"

  defp reason(phase) when phase in ~w(render_failed worker_failed runtime_failed), do: "exception"
  defp reason(phase) when phase in ~w(disconnected channel_closed), do: "closed"
  defp reason("missing_mount"), do: "missing_element"
  defp reason(_), do: "none"

  defp time_basis("browser"), do: "server_ingest_with_client_elapsed"
  defp time_basis(_), do: "server_observed"

  defp environment do
    case Application.get_env(:juegamuchachon, :environment, :dev) do
      value when value in [:test, :dev, :staging, :production] -> Atom.to_string(value)
      _ -> "unknown"
    end
  end

  defp deployment do
    value = Application.get_env(:juegamuchachon, :release_revision, "development")
    if label?(value), do: value, else: "unknown"
  end
end
