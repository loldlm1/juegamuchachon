defmodule Juegamuchachon.Rooms.Settings do
  use Ecto.Schema
  import Ecto.Changeset
  @primary_key {:id, :integer, autogenerate: false}
  schema "room_settings" do
    field :max_active_rooms, :integer, default: 4
    field :practice_enabled, :boolean, default: true
    field :competition_enabled, :boolean, default: true
    field :min_players, :integer, default: 2
    field :max_players, :integer, default: 6
    field :entry_minor, :integer, default: 1000
    field :fee_basis_points, :integer, default: 1500
    field :fee_version, :string, default: "fixture-fee-v1"
    field :rules_version, :string, default: "fixture-rules-v1"
    timestamps(type: :utc_datetime)
  end

  def modes_changeset(settings, attrs) do
    settings
    |> cast(attrs, [:competition_enabled, :practice_enabled])
    |> validate_required([:competition_enabled, :practice_enabled])
  end

  # Saved/private legacy contracts retain twelve-seat precision. Only future
  # ordinary policy uses the selected six-seat ceiling.
  def future_changeset(settings, attrs),
    do: settings |> changeset(attrs) |> validate_number(:max_players, less_than_or_equal_to: 6)

  def admission_changeset(settings, attrs) do
    settings
    |> modes_changeset(attrs)
    |> cast(attrs, [:max_active_rooms])
    |> validate_required([:max_active_rooms])
    |> validate_count_input(attrs)
    |> validate_number(:max_active_rooms,
      greater_than: 0,
      less_than_or_equal_to: Juegamuchachon.Admin.RoomSettings.capacity_limit()
    )
  end

  def changeset(settings, attrs) do
    settings
    |> cast(attrs, [
      :max_active_rooms,
      :min_players,
      :max_players,
      :entry_minor,
      :fee_basis_points,
      :fee_version,
      :rules_version
    ])
    |> validate_required([
      :max_active_rooms,
      :min_players,
      :max_players,
      :entry_minor,
      :fee_basis_points,
      :fee_version,
      :rules_version
    ])
    |> validate_number(:max_active_rooms,
      greater_than: 0,
      less_than_or_equal_to: Juegamuchachon.Admin.RoomSettings.capacity_limit()
    )
    |> validate_inclusion(:min_players, [2])
    |> validate_number(:max_players,
      greater_than_or_equal_to:
        max(get_field(cast(settings, attrs, [:min_players]), :min_players) || 2, 2),
      less_than_or_equal_to: 12
    )
    |> validate_number(:entry_minor,
      greater_than: 0,
      less_than_or_equal_to:
        div(
          Juegamuchachon.Money.max_minor(),
          max(get_field(cast(settings, attrs, [:max_players]), :max_players) || 12, 1)
        )
    )
    |> validate_number(:fee_basis_points,
      greater_than_or_equal_to: 0,
      less_than_or_equal_to: 10000
    )
    |> validate_format(:fee_version, ~r/\A[a-zA-Z0-9._-]{1,64}\z/)
    |> validate_format(:rules_version, ~r/\A[a-zA-Z0-9._-]{1,64}\z/)
    |> validate_count_input(attrs)
  end

  defp validate_count_input(changeset, attrs) do
    # Ecto replaces empty values with schema defaults. An explicit empty
    # administrator count must be an error, never an implicit allocation edit.
    value = Map.get(attrs, "max_active_rooms", Map.get(attrs, :max_active_rooms, :omitted))

    if is_nil(value) or (is_binary(value) and String.trim(value) == ""),
      do: add_error(changeset, :max_active_rooms, "no puede estar vacío"),
      else: changeset
  end
end
