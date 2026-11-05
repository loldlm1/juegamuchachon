defmodule Mix.Tasks.Admin.Promote do
  @shortdoc "Habilita explícitamente un administrador con correo verificado"
  @moduledoc "Operator-only usage: mix admin.promote owner@example.com. Never run automatically."
  use Mix.Task

  @impl true
  def run([email]) do
    Mix.Task.run("app.start")

    case Juegamuchachon.Admin.promote_owner(email) do
      {:ok, _user} -> Mix.shell().info("Administrador habilitado. Inicia sesión y configura MFA.")
      {:error, :unconfirmed} -> Mix.raise("La cuenta debe confirmar su correo primero.")
      {:error, :promotion_failed} -> Mix.raise("No se pudo habilitar al administrador.")
      _ -> Mix.raise("No se encontró una cuenta válida con ese correo.")
    end
  end

  def run(_args), do: Mix.raise("Uso: mix admin.promote correo-del-propietario")
end
