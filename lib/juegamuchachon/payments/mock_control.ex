defmodule Juegamuchachon.Payments.MockControl do
  @moduledoc "Backend-only test/staging provider receipts. No HTTP/admin control or production execution."
  import Ecto.Query
  alias Juegamuchachon.{Repo, Games.InternalFixture}
  alias Juegamuchachon.Payments.MockTransfer

  def configure(id, attrs) do
    with :ok <- enabled(), {:ok, id} <- uuid(id), :ok <- shape(attrs) do
      changeset = MockTransfer.changeset(%MockTransfer{id: id}, attrs)

      with {:ok, candidate} <- Ecto.Changeset.apply_action(changeset, :insert) do
        Repo.transact(fn ->
          case Repo.one(from r in MockTransfer, where: r.id == ^id, lock: "FOR UPDATE") do
            nil ->
              Repo.insert(changeset)

            existing ->
              if {existing.user_id, existing.kind, existing.amount_minor} ==
                   {candidate.user_id, candidate.kind, candidate.amount_minor},
                 do:
                   existing
                   |> MockTransfer.changeset(%{outcome: candidate.outcome})
                   |> Repo.update(),
                 else: {:error, :fixture_conflict}
          end
        end)
      end
    end
  end

  def set_outcome(id, outcome) do
    with :ok <- enabled(), {:ok, id} <- uuid(id) do
      Repo.transact(fn ->
        case Repo.one(from r in MockTransfer, where: r.id == ^id, lock: "FOR UPDATE") do
          nil -> {:error, :not_found}
          record -> record |> MockTransfer.changeset(%{outcome: outcome}) |> Repo.update()
        end
      end)
    end
  end

  def enabled?, do: InternalFixture.enabled?()
  defp enabled, do: if(enabled?(), do: :ok, else: {:error, :fixture_disabled})

  defp uuid(id) do
    case Ecto.UUID.cast(id) do
      {:ok, id} -> {:ok, id}
      _ -> {:error, :invalid_fixture}
    end
  end

  defp shape(attrs) when is_map(attrs) do
    keys = Map.keys(attrs)

    valid =
      (Enum.all?(keys, &is_atom/1) or Enum.all?(keys, &is_binary/1)) and
        Enum.sort(Enum.map(keys, &to_string/1)) == ~w(amount_minor kind outcome user_id)

    if valid, do: :ok, else: {:error, :invalid_fixture}
  end

  defp shape(_), do: {:error, :invalid_fixture}
end
