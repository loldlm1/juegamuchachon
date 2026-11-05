defmodule Juegamuchachon.Release do
  @moduledoc """
  Used for executing DB release tasks when run in production without Mix
  installed.
  """
  @app :juegamuchachon

  @doc "Isolated release operator entrypoint. Credentials arrive only through bounded private stdin."
  def bootstrap_owner do
    result = bootstrap_owner_result(IO.binread(:stdio, 4097))

    value =
      case result do
        {:ok, status} -> %{ok: true, status: status}
        {:error, reason} -> %{ok: false, error: reason}
      end

    IO.puts("OWNER_BOOTSTRAP_JSON:" <> Jason.encode!(value))
    if match?({:error, _}, result), do: System.halt(1)
    :ok
  end

  @doc false
  def bootstrap_owner_result(input) when is_binary(input) and byte_size(input) in 1..4096 do
    with {:ok, %{"email" => email, "password" => password} = values} <- Jason.decode(input),
         true <-
           map_size(values) == 2 and is_binary(email) and byte_size(email) in 3..160 and
             is_binary(password) and byte_size(password) in 12..72 do
      if Process.whereis(Juegamuchachon.Supervisor) do
        {:error, :requires_isolated_vm}
      else
        Logger.configure(level: :error)
        load_app()
        {:ok, _} = Application.ensure_all_started(:bcrypt_elixir)
        config = Application.fetch_env!(@app, Juegamuchachon.Repo) |> Keyword.put(:log, false)
        Application.put_env(@app, Juegamuchachon.Repo, config)

        {:ok, result, _} =
          Ecto.Migrator.with_repo(Juegamuchachon.Repo, fn _ ->
            Juegamuchachon.Admin.bootstrap_owner(email, password)
          end)

        result
      end
    else
      _ -> {:error, :invalid_input}
    end
  rescue
    _ -> {:error, :bootstrap_failed}
  end

  def bootstrap_owner_result(_), do: {:error, :invalid_input}

  @doc "Private staging-only technical account provisioning using bounded stdin."
  def provision_staging_agent do
    result = provision_staging_agent_result(IO.binread(:stdio, 4097))

    value =
      case result do
        {:ok, status} -> %{ok: true, status: status}
        {:error, reason} -> %{ok: false, error: reason}
      end

    IO.puts("STAGING_AGENT_BOOTSTRAP_JSON:" <> Jason.encode!(value))
    if match?({:error, _}, result), do: System.halt(1)
    :ok
  end

  @doc false
  def provision_staging_agent_result(input)
      when is_binary(input) and byte_size(input) in 1..4096 do
    with {:ok, %{"email" => email, "password" => password} = values} <- Jason.decode(input),
         true <-
           map_size(values) == 2 and is_binary(email) and byte_size(email) in 3..160 and
             is_binary(password) and byte_size(password) in 12..72 do
      if Process.whereis(Juegamuchachon.Supervisor) do
        {:error, :requires_isolated_vm}
      else
        Logger.configure(level: :error)
        load_app()
        {:ok, _} = Application.ensure_all_started(:bcrypt_elixir)
        config = Application.fetch_env!(@app, Juegamuchachon.Repo) |> Keyword.put(:log, false)
        Application.put_env(@app, Juegamuchachon.Repo, config)

        {:ok, result, _} =
          Ecto.Migrator.with_repo(Juegamuchachon.Repo, fn _ ->
            Juegamuchachon.Admin.StagingAgent.provision(email, password)
          end)

        result
      end
    else
      _ -> {:error, :invalid_input}
    end
  rescue
    _ -> {:error, :bootstrap_failed}
  end

  def provision_staging_agent_result(_), do: {:error, :invalid_input}

  def migrate do
    load_app()

    for repo <- repos() do
      {:ok, _, _} = Ecto.Migrator.with_repo(repo, &Ecto.Migrator.run(&1, :up, all: true))
    end
  end

  def rollback(repo, version) do
    load_app()
    {:ok, _, _} = Ecto.Migrator.with_repo(repo, &Ecto.Migrator.run(&1, :down, to: version))
  end

  def seed do
    load_app()

    {:ok, _, _} =
      Ecto.Migrator.with_repo(Juegamuchachon.Repo, fn _repo ->
        Code.eval_file(Application.app_dir(@app, "priv/repo/seeds.exs"))
      end)
  end

  @doc "Promotes one existing confirmed owner using only the repository, without game/payment startup."
  def promote_owner(email) do
    load_app()

    {:ok, result, _} =
      Ecto.Migrator.with_repo(Juegamuchachon.Repo, fn _repo ->
        case Juegamuchachon.Admin.promote_owner(email) do
          {:ok, _owner} -> :ok
          {:error, reason} -> {:error, reason}
        end
      end)

    result
  end

  defp repos do
    Application.fetch_env!(@app, :ecto_repos)
  end

  defp load_app do
    # Many platforms require SSL when connecting to the database
    Application.ensure_all_started(:ssl)
    Application.ensure_loaded(@app)
  end
end
