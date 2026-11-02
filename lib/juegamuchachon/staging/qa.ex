defmodule Juegamuchachon.Staging.QA do
  @moduledoc """
  Private staging-only handoff of an ordinary account link to the approved owner.

  This temporary access link never supplies mailbox proof. Genuine verification
  is required separately before financial/competitive/admin admission.
  This proves the staging workflow, never ownership of the external mailbox.
  """
  alias Juegamuchachon.{Accounts, Mailer, Payments, Repo}

  @origin "https://juegamuchachon-staging.duckdns.org"

  @doc "Release eval entrypoint. Prints only a redacted result and a nonsecret artifact path."
  def run do
    case execute(System.get_env("STAGING_QA_EMAIL"), System.get_env("STAGING_QA_RUN_ID")) do
      {:ok, %{path: path}} ->
        IO.puts("STAGING_QA_JSON:" <> Jason.encode!(%{ok: true, path: path}))

      {:error, reason} ->
        IO.puts("STAGING_QA_JSON:" <> Jason.encode!(%{ok: false, error: reason}))
        System.halt(1)
    end
  end

  @doc "Starts dependency applications and Repo only, never the application supervisor."
  def execute(email, run_id) do
    # Deny before starting dependencies, opening Repo or touching the filesystem.
    with :ok <- guard(),
         :ok <- recipient(email),
         {:ok, _id} <- uuid(run_id),
         nil <- Process.whereis(Juegamuchachon.Supervisor) do
      with_repo(fn -> handoff(email, run_id) end)
    else
      pid when is_pid(pid) -> {:error, :requires_isolated_vm}
      error -> error
    end
  rescue
    _ -> {:error, :handoff_failed}
  end

  @doc "Issues a normal link for an existing, consenting account into a new private artifact."
  def handoff(email, run_id) do
    with :ok <- guard(),
         :ok <- recipient(email),
         {:ok, id} <- uuid(run_id),
         {:ok, user} <- registered_user(email),
         {:ok, output} <- open_output(id) do
      try do
        result =
          Repo.transact(fn ->
            case Accounts.deliver_login_instructions(user, &write_link(output, user, &1)) do
              {:ok, _email} -> {:ok, %{path: output.path}}
              _ -> {:error, :handoff_failed}
            end
          end)

        case result do
          {:ok, _} -> result
          _ -> remove_output(output)
        end
      rescue
        _ -> remove_output(output)
      after
        File.close(output.file)
      end
    end
  rescue
    _ -> {:error, :handoff_failed}
  end

  defp guard do
    if Application.get_env(:juegamuchachon, :environment) == :staging and
         Application.get_env(:juegamuchachon, Mailer)[:adapter] == Swoosh.Adapters.Local and
         Application.get_env(:juegamuchachon, :payment_adapter, Payments.Mock) == Payments.Mock and
         Application.get_env(:swoosh, :serve_mailbox) in [nil, false],
       do: :ok,
       else: {:error, :handoff_disabled}
  end

  defp recipient(email) do
    configured = Application.get_env(:juegamuchachon, :owner_email)

    if is_binary(configured) and is_binary(email) and email == configured,
      do: :ok,
      else: {:error, :recipient_not_approved}
  end

  defp uuid(id) do
    case Ecto.UUID.cast(id) do
      {:ok, value} -> {:ok, value}
      _ -> {:error, :invalid_run}
    end
  end

  defp registered_user(email) do
    case Accounts.get_user_by_email(email) do
      nil ->
        {:error, :registration_required}

      %Accounts.User{} = user ->
        if user.terms_version == Accounts.User.terms_version() and
             not is_nil(user.terms_accepted_at) and not is_nil(user.adult_declared_at),
           do: {:ok, user},
           else: {:error, :registration_consent_required}
    end
  end

  defp open_output(id) do
    directory = "/tmp/jm-staging-qa-#{id}"
    path = Path.join(directory, "link.json")

    # mkdir refuses every existing path, including symlinks. Nothing is written
    # until the newly owned directory and exclusive empty file are private.
    case File.mkdir(directory) do
      :ok ->
        case File.chmod(directory, 0o700) do
          :ok ->
            open_file(directory, path)

          _ ->
            File.rmdir(directory)
            {:error, :output_unavailable}
        end

      _ ->
        {:error, :output_unavailable}
    end
  end

  defp open_file(directory, path) do
    case File.open(path, [:write, :binary, :exclusive]) do
      {:ok, file} ->
        case File.chmod(path, 0o600) do
          :ok ->
            {:ok, %{directory: directory, path: path, file: file}}

          _ ->
            File.close(file)
            File.rm(path)
            File.rmdir(directory)
            {:error, :output_unavailable}
        end

      _ ->
        File.rmdir(directory)
        {:error, :output_unavailable}
    end
  end

  defp write_link(output, user, token) do
    url = @origin <> "/users/log-in/" <> token

    data = %{
      schema: "jm-staging-qa-link-v1",
      email: user.email,
      purpose: "access",
      url: url,
      expires_in_seconds: 900,
      issued_at: DateTime.utc_now(:second)
    }

    # Raising rolls back this issuance alone. Earlier valid tokens are untouched.
    :ok = IO.binwrite(output.file, Jason.encode!(data))
    :ok = :file.sync(output.file)
    url
  end

  defp remove_output(output) do
    File.rm(output.path)
    File.rmdir(output.directory)
    {:error, :handoff_failed}
  end

  defp with_repo(fun) do
    Logger.configure(level: :error)
    Application.ensure_loaded(:juegamuchachon)

    for app <- [:ssl, :ecto_sql, :postgrex, :swoosh],
        do: {:ok, _} = Application.ensure_all_started(app)

    config = Application.fetch_env!(:juegamuchachon, Repo) |> Keyword.put(:log, false)
    Application.put_env(:juegamuchachon, Repo, config)
    {:ok, result, _} = Ecto.Migrator.with_repo(Repo, fn _ -> fun.() end)
    result
  end
end
