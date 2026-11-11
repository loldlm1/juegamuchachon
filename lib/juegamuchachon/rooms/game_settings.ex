defmodule Juegamuchachon.Rooms.GameSettings do
  @moduledoc "Future conditions per supported game. Row 1 remains the sole aggregate correctness gate."
  use Ecto.Schema
  import Ecto.Changeset
  alias Juegamuchachon.{Repo, Rooms.Settings}
  @primary_key {:game_key, :string, autogenerate: false}
  schema "game_room_settings" do
    field :gate_id, :integer, default: 1
    field :max_active_rooms, :integer, default: 2
    field :practice_enabled, :boolean, default: true
    field :competition_enabled, :boolean, default: true
    field :min_players, :integer, default: 2
    field :max_players, :integer, default: 6
    field :entry_minor, :integer
    field :fee_basis_points, :integer, default: 1500
    field :fee_version, :string
    field :rules_version, :string
    field :duration_seconds, :integer
    timestamps(type: :utc_datetime)
  end

  def keys, do: ["internal-integration", "snake-primitive", "rebulu", "que-bolas"]
  # Extend only when another actual public competition is integrated. Private
  # fixtures and retired games consume occupancy, not advertised allocations.
  def public_keys, do: ["rebulu", "que-bolas"]
  def supported?(key), do: key in keys()
  def title("internal-integration"), do: "Ejemplo de staging"
  def title("snake-primitive"), do: "Culebreo · En proyecto"
  def title("rebulu"), do: "Rebulú"
  def title("que-bolas"), do: "¡Qué Bolas!"
  def rules("internal-integration"), do: Juegamuchachon.Games.InternalFixture.supported_rules()
  def rules("snake-primitive"), do: ["snake-configured-feedback-rules-v1"]
  def rules("rebulu"), do: ["rebulu-source-batches-fifo-v1"]
  def rules("que-bolas"), do: ["bolas-source-logical-drop-groups-finite-pressure-v1"]
  def fee_version("internal-integration"), do: "fixture-fee-v1"
  def fee_version("snake-primitive"), do: "snake-adaptive-fee-v1"
  def fee_version("rebulu"), do: "rebulu-adaptive-fee-v1"
  def fee_version("que-bolas"), do: "bolas-adaptive-fee-v1"

  # Read fallbacks never initialize configuration while rendering discovery/history.
  def get(key, gate \\ nil) do
    Repo.get(__MODULE__, key) || defaults(key, gate || Repo.get(Settings, 1) || %Settings{})
  end

  def ensure!(key, gate) do
    unless Repo.in_transaction?(), do: raise("Game settings require the aggregate gate")
    Repo.insert!(defaults(key, gate), on_conflict: :nothing, conflict_target: :game_key)
    Repo.get!(__MODULE__, key)
  end

  defp defaults("internal-integration", gate) do
    attrs =
      gate
      |> Map.from_struct()
      |> Map.take(
        ~w(max_active_rooms practice_enabled competition_enabled min_players max_players entry_minor fee_basis_points fee_version rules_version)a
      )

    struct(
      __MODULE__,
      Map.merge(attrs, %{
        game_key: "internal-integration",
        max_active_rooms: 2,
        duration_seconds: fixture_duration(gate.rules_version)
      })
    )
  end

  defp defaults("snake-primitive", _gate),
    do: %__MODULE__{
      game_key: "snake-primitive",
      entry_minor: 10_000,
      fee_version: "snake-adaptive-fee-v1",
      rules_version: "snake-configured-feedback-rules-v1",
      duration_seconds: 300
    }

  defp defaults("rebulu", _gate),
    do: %__MODULE__{
      game_key: "rebulu",
      max_players: 6,
      entry_minor: 10_000,
      fee_version: "rebulu-adaptive-fee-v1",
      rules_version: "rebulu-source-batches-fifo-v1",
      duration_seconds: 180
    }

  defp defaults("que-bolas", _gate),
    do: %__MODULE__{
      game_key: "que-bolas",
      max_players: 6,
      entry_minor: 10_000,
      fee_version: "bolas-adaptive-fee-v1",
      rules_version: "bolas-source-logical-drop-groups-finite-pressure-v1",
      duration_seconds: 180
    }

  def fixture_duration("fixture-rules-short-v1"), do: 10
  def fixture_duration(_), do: 90

  def changeset(settings, attrs) do
    settings
    |> Settings.future_changeset(attrs)
    |> cast(attrs, [:duration_seconds])
    |> validate_required([:duration_seconds])
    |> validate_inclusion(:rules_version, rules(settings.game_key),
      message: "no tiene una integración de reglas y premios compatible"
    )
    |> validate_inclusion(:fee_version, [fee_version(settings.game_key)],
      message: "no corresponde al cálculo de comisión disponible"
    )
    |> duration(settings.game_key)
    |> feasible(settings.game_key)
  end

  defp duration(cs, "snake-primitive"),
    do:
      validate_number(cs, :duration_seconds,
        greater_than_or_equal_to: 30,
        less_than_or_equal_to: 300
      )

  defp duration(cs, "internal-integration"),
    do: put_change(cs, :duration_seconds, fixture_duration(get_field(cs, :rules_version)))

  defp duration(cs, key) when key in ["rebulu", "que-bolas"],
    do:
      cs
      |> validate_inclusion(:duration_seconds, [180])
      |> validate_number(:max_players, less_than_or_equal_to: 6)

  defp feasible(%{valid?: false} = cs, _), do: cs
  defp feasible(cs, "internal-integration"), do: cs

  defp feasible(cs, "rebulu") do
    case Juegamuchachon.Games.RebuluProfile.quote(
           Map.take(apply_changes(cs), [
             :entry_minor,
             :fee_basis_points,
             :max_players,
             :duration_seconds
           ])
         ) do
      {:ok, _} ->
        cs

      _ ->
        add_error(
          cs,
          :fee_basis_points,
          "no permite los premios positivos guardados para planteles de 2 a 6"
        )
    end
  end

  defp feasible(cs, "que-bolas") do
    case Juegamuchachon.Games.BolasProfile.quote(
           Map.take(apply_changes(cs), [
             :entry_minor,
             :fee_basis_points,
             :max_players,
             :duration_seconds
           ])
         ) do
      {:ok, _} ->
        cs

      _ ->
        add_error(
          cs,
          :fee_basis_points,
          "no permite los premios positivos guardados para planteles de 2 a 6"
        )
    end
  end

  defp feasible(cs, "snake-primitive") do
    attrs =
      Map.take(apply_changes(cs), [
        :entry_minor,
        :fee_basis_points,
        :max_players,
        :duration_seconds
      ])

    case Juegamuchachon.Games.SnakeDisplayProfile.quote(attrs) do
      {:ok, _} ->
        cs

      _ ->
        add_error(
          cs,
          :fee_basis_points,
          "no permite premios positivos y ordenados para todos los planteles de 2 a 12; reduce la comisión o aumenta la Entrada"
        )
    end
  end
end
