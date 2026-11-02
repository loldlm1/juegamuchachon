defmodule Juegamuchachon.Mail.AccountDelivery.Budget do
  @moduledoc false
  use Ecto.Schema

  @primary_key {:key, :binary, autogenerate: false}
  schema "account_mail_budgets" do
    field :kind, :string
    field :attempts, {:array, :utc_datetime}
    field :expires_at, :utc_datetime
  end
end

defmodule Juegamuchachon.Mail.AccountDelivery do
  @moduledoc """
  Durable admission for deliberate account mail, shared across purposes.

  Recipient attempts use rolling 60-second and 3600-second windows; an attempt
  exactly on the oldest boundary is outside the window. Real staging SMTP has
  a shared 100-attempt UTC calendar-day budget. Failures and uncertain delivery
  consume attempts too. Fake delivery shares recipient limits only.

  Admission commits before tokens or transport, with no retry worker. At most
  10,000 recipient digests plus one staging bucket are retained. Expired buckets
  are pruned during admission, and full state fails closed. No plaintext email,
  token or transport receipt is stored here.
  """

  import Ecto.Query
  alias Juegamuchachon.{Clock, Mailer, Repo}
  alias Juegamuchachon.Mail.{AccountDelivery.Budget, SMTP}

  @max_recipients 10_000
  @staging_key :crypto.hash(:sha256, "staging-account-mail")

  @doc "Reserves a durable attempt before running the token/transport callback."
  def deliver(recipient, callback) when is_binary(recipient) and is_function(callback, 0) do
    case reserve(recipient) do
      {:ok, :reserved} -> callback.()
      {:error, :rate_limited} = error -> error
    end
  end

  defp reserve(recipient) do
    key = :crypto.hash(:sha256, String.downcase(String.trim(recipient)))
    config = Application.get_env(:juegamuchachon, Mailer, [])
    staging? = config[:adapter] == SMTP and config[:environment] == :staging

    Repo.transact(fn ->
      # A single short database lock makes both budgets and capacity atomic,
      # including the first insertion for a recipient. It never covers SMTP.
      Repo.query!("SELECT pg_advisory_xact_lock($1::bigint)", [27_028])
      now = Clock.utc_now()
      Repo.delete_all(from b in Budget, where: b.expires_at <= ^now)
      recipient = Repo.get(Budget, key)
      attempts = recent_attempts(recipient, DateTime.add(now, -3600, :second))
      staging = if staging?, do: Repo.get(Budget, @staging_key)

      cond do
        length(attempts) >= 5 or Enum.any?(attempts, &(DateTime.diff(now, &1) < 60)) ->
          {:error, :rate_limited}

        staging && length(staging.attempts) >= 100 ->
          {:error, :rate_limited}

        is_nil(recipient) and
            Repo.aggregate(from(b in Budget, where: b.kind == "recipient"), :count) >=
              @max_recipients ->
          {:error, :rate_limited}

        true ->
          put_budget(key, "recipient", [now | attempts], DateTime.add(now, 3600, :second))

          if staging? do
            midnight = now |> DateTime.to_date() |> Date.add(1) |> DateTime.new!(~T[00:00:00])

            put_budget(
              @staging_key,
              "staging",
              [now | if(staging, do: staging.attempts, else: [])],
              midnight
            )
          end

          {:ok, :reserved}
      end
    end)
  end

  defp recent_attempts(nil, _cutoff), do: []

  defp recent_attempts(budget, cutoff),
    do: Enum.filter(budget.attempts, &DateTime.after?(&1, cutoff))

  defp put_budget(key, kind, attempts, expires_at) do
    Repo.insert!(
      %Budget{key: key, kind: kind, attempts: attempts, expires_at: expires_at},
      on_conflict: {:replace, [:attempts, :expires_at]},
      conflict_target: :key
    )
  end
end
