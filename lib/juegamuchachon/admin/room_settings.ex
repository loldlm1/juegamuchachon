defmodule Juegamuchachon.Admin.RoomSettings do
  @moduledoc "Owner-authorized future offers and admission availability; no publication or outcome controls."
  import Ecto.Query
  alias Juegamuchachon.{Admin, Money, Repo, Rooms}
  alias Juegamuchachon.Rooms.{Settings, GameSettings}
  @fee_version "fixture-fee-v1"
  @fields ~w(max_active_rooms min_players max_players entry_amount fee_percent fee_version rules_version)

  def fields, do: @fields
  def fee_version, do: @fee_version

  def capacity_limit do
    case Application.get_env(:juegamuchachon, :rooms_capacity_limit, 4) do
      limit when is_integer(limit) and limit in 1..100 -> limit
      _ -> 4
    end
  end

  def fetch(session_id, key \\ "internal-integration"),
    do: authorized(session_id, key, &{:ok, &1})

  def update(session_id, attrs, key \\ "internal-integration") do
    authorized(session_id, key, fn settings ->
      with :ok <- shape(attrs, key) do
        params =
          Map.take(
            attrs,
            ~w(max_active_rooms min_players max_players fee_version rules_version duration_seconds)
          )

        {entry, entry_error} = amount(attrs["entry_amount"])
        {fee, fee_error} = fee(attrs["fee_percent"])

        changeset =
          settings
          |> GameSettings.changeset(
            Map.merge(params, %{"entry_minor" => entry, "fee_basis_points" => fee})
          )
          |> Ecto.Changeset.validate_number(:max_active_rooms,
            less_than_or_equal_to: capacity_limit()
          )
          |> coherent_allocation(settings.game_key, Repo.get!(Settings, 1))
          |> add_amount_error(:entry_minor, entry_error)
          |> add_amount_error(:fee_basis_points, fee_error)

        save_policy(changeset)
      end
    end)
    |> finish_policy()
  end

  def update_modes(session_id, attrs, key \\ "internal-integration") do
    authorized(session_id, key, fn settings ->
      if is_map(attrs) and Enum.sort(Map.keys(attrs)) == ~w(competition_enabled practice_enabled) and
           Enum.all?(Map.values(attrs), &(&1 in ["true", "false"])) do
        settings |> Settings.modes_changeset(attrs) |> save_policy()
      else
        {:error, :invalid_request}
      end
    end)
    |> finish_policy()
  end

  def fetch_admission(session_id), do: authorized_gate(session_id, &{:ok, &1})

  def update_admission(session_id, attrs) do
    authorized_gate(session_id, fn gate ->
      fields = if is_map(attrs), do: Enum.sort(Map.keys(attrs)), else: []

      if fields in [
           ~w(competition_enabled practice_enabled),
           ~w(competition_enabled max_active_rooms practice_enabled)
         ] and
           Enum.all?(
             Map.take(attrs, ~w(competition_enabled practice_enabled)) |> Map.values(),
             &(&1 in ["true", "false"])
           ) and
           (not Map.has_key?(attrs, "max_active_rooms") or
              (is_binary(attrs["max_active_rooms"]) and byte_size(attrs["max_active_rooms"]) <= 3)) do
        Enum.each(GameSettings.keys(), &GameSettings.ensure!(&1, gate))

        changeset =
          gate
          |> Settings.admission_changeset(attrs)
          |> coherent_aggregate(gate)

        with {:ok, gate} <- Repo.update(changeset) do
          {:ok, {gate, Rooms.enforce_policy!(gate)}}
        end
      else
        {:error, :invalid_request}
      end
    end)
    |> finish_policy()
  end

  defp allocation_total(gate, selected \\ nil, proposed \\ nil) do
    Enum.sum(
      for key <- GameSettings.public_keys() do
        if key == selected, do: proposed, else: GameSettings.get(key, gate).max_active_rooms
      end
    )
  end

  def capacity_status(gate) do
    allocated = allocation_total(gate)
    operator = capacity_limit()

    %{
      allocated: allocated,
      aggregate: gate.max_active_rooms,
      operator: operator,
      conflict:
        allocated > gate.max_active_rooms or gate.max_active_rooms > operator or
          allocated > operator
    }
  end

  defp coherent_allocation(%{valid?: false} = changeset, _key, _gate), do: changeset

  defp coherent_allocation(changeset, key, gate) do
    # Price/fee edits remain possible when an older explicit deployment policy
    # conflicts; a changed allocation must explain and resolve the conflict.
    if key in GameSettings.public_keys() and Map.has_key?(changeset.changes, :max_active_rooms) and
         allocation_total(gate, key, Ecto.Changeset.get_field(changeset, :max_active_rooms)) >
           min(gate.max_active_rooms, capacity_limit()) do
      Ecto.Changeset.add_error(
        changeset,
        :max_active_rooms,
        "la suma de asignaciones públicas supera el total; aumenta primero el límite agregado dentro del techo del operador"
      )
    else
      changeset
    end
  end

  defp coherent_aggregate(%{valid?: false} = changeset, _gate), do: changeset

  defp coherent_aggregate(changeset, gate) do
    if Map.has_key?(changeset.changes, :max_active_rooms) and
         allocation_total(gate) > Ecto.Changeset.get_field(changeset, :max_active_rooms) do
      Ecto.Changeset.add_error(
        changeset,
        :max_active_rooms,
        "no puede ser menor que la suma de asignaciones de los juegos públicos; reduce primero sus asignaciones"
      )
    else
      changeset
    end
  end

  defp save_policy(changeset) do
    with {:ok, settings} <- Repo.insert_or_update(changeset) do
      {:ok, {settings, Rooms.enforce_policy!(Repo.get!(Settings, 1), settings)}}
    end
  end

  defp finish_policy({:ok, {settings, users}}) do
    Rooms.notify_policy(users)
    {:ok, settings}
  end

  defp finish_policy(error), do: error

  defp authorized(session_id, key, fun) do
    authorized_gate(session_id, fn gate ->
      if GameSettings.supported?(key),
        do: fun.(GameSettings.get(key, gate)),
        else: {:error, :invalid_request}
    end)
  end

  defp authorized_gate(session_id, fun) do
    Repo.transact(fn ->
      # Preserve gate -> owner/User/session -> wallets ordering even on rejected writes.
      Repo.insert!(%Settings{id: 1}, on_conflict: :nothing, conflict_target: :id)
      gate = Repo.one!(from s in Settings, where: s.id == 1, lock: "FOR UPDATE")
      Admin.with_verified_session(session_id, fn _session -> fun.(gate) end)
    end)
  end

  def values(settings, attrs \\ %{}) do
    defaults = %{
      "max_active_rooms" => Integer.to_string(settings.max_active_rooms),
      "min_players" => "2",
      "max_players" => Integer.to_string(settings.max_players),
      "entry_amount" => decimal(settings.entry_minor),
      "fee_percent" => decimal(settings.fee_basis_points),
      "fee_version" => settings.fee_version,
      "duration_seconds" => Integer.to_string(settings.duration_seconds),
      "rules_version" =>
        if(settings.game_key == "snake-primitive",
          do: hd(GameSettings.rules("snake-primitive")),
          else: settings.rules_version
        )
    }

    if is_map(attrs) do
      Enum.reduce(
        (@fields ++ ["duration_seconds"]) -- ~w(min_players fee_version),
        defaults,
        fn field, values ->
          case Map.fetch(attrs, field) do
            {:ok, value} when is_binary(value) and byte_size(value) <= 64 ->
              Map.put(values, field, if(String.valid?(value), do: value, else: ""))

            {:ok, _} ->
              Map.put(values, field, "")

            :error ->
              values
          end
        end
      )
    else
      defaults
    end
  end

  defp decimal(value),
    do:
      "#{div(value, 100)},#{value |> rem(100) |> Integer.to_string() |> String.pad_leading(2, "0")}"

  defp shape(attrs, key) when is_map(attrs) do
    fields =
      if key == "snake-primitive",
        do: @fields ++ ["duration_seconds"],
        else: @fields

    if Enum.sort(Map.keys(attrs)) == Enum.sort(fields) and
         Enum.all?(
           Map.values(attrs),
           &(is_binary(&1) and byte_size(&1) <= 64 and String.valid?(&1))
         ),
       do: :ok,
       else: {:error, :invalid_request}
  end

  defp shape(_, _), do: {:error, :invalid_request}

  defp amount(value) do
    case Money.parse_whole(value) do
      {:ok, minor} -> {minor, nil}
      _ -> {nil, "debe ser un importe positivo de chapitas enteras, sin fracciones"}
    end
  end

  defp fee(value) when byte_size(value) <= 8 do
    result =
      case Regex.run(~r/\A([0-9]{1,3})(?:[.,]([0-9]{1,2}))?\z/, value) do
        [_, whole] ->
          String.to_integer(whole) * 100

        [_, whole, fraction] ->
          String.to_integer(whole) * 100 +
            String.to_integer(String.pad_trailing(fraction, 2, "0"))

        _ ->
          nil
      end

    if is_integer(result) and result in 0..10_000,
      do: {result, nil},
      else: {nil, "debe estar entre 0 y 100, con un máximo de dos decimales"}
  end

  defp fee(_), do: {nil, "debe estar entre 0 y 100, con un máximo de dos decimales"}
  defp add_amount_error(changeset, _field, nil), do: changeset

  defp add_amount_error(changeset, field, message),
    do: Ecto.Changeset.add_error(changeset, field, message)
end
