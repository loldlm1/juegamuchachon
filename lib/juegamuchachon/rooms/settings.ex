defmodule Juegamuchachon.Rooms.Settings do
  use Ecto.Schema
  import Ecto.Changeset
  @primary_key {:id, :integer, autogenerate: false}
  schema "room_settings" do
    field :max_active_rooms, :integer, default: 2
    field :practice_enabled, :boolean, default: true
    field :competition_enabled, :boolean, default: true
    field :min_players, :integer, default: 2
    field :max_players, :integer, default: 12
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
      less_than_or_equal_to:
        min(Application.get_env(:juegamuchachon, :rooms_capacity_limit, 2), 100)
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
  end
end
