defmodule Juegamuchachon.Accounts.EmailProof do
  @moduledoc "Mailbox ownership and explicitly isolated synthetic protocol evidence have distinct provenance."
  alias Juegamuchachon.{Benchmarks, Mailer}

  @local_pattern "^[^@]+@(example\\.(com|net|org|test)|[^@]+\\.(test|invalid))$"
  @benchmark_pattern "^(bench-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[0-9]+|acceptance-(owner|one|two)-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})@example\\.test$"

  def delivery_source(email) do
    case Application.get_env(:juegamuchachon, Mailer)[:adapter] do
      Juegamuchachon.Mail.SMTP ->
        "smtp"

      adapter when adapter in [Swoosh.Adapters.Test, Swoosh.Adapters.Local] ->
        if valid_source?("test_protocol", email), do: "test_protocol", else: "local_unproven"

      _ ->
        "local_unproven"
    end
  end

  def valid_source?("smtp", _email), do: true

  def valid_source?("test_protocol", email) when is_binary(email) do
    case isolated_recipient_pattern() do
      nil -> false
      pattern -> Regex.match?(Regex.compile!(pattern, "i"), email)
    end
  end

  def valid_source?(_, _), do: false

  # Runtime environment is part of the predicate, including direct SQL admission.
  # Staging only permits the existing explicitly enabled, owned benchmark identities.
  def isolated_recipient_pattern do
    case Application.get_env(:juegamuchachon, :environment) do
      environment when environment in [:test, :dev] ->
        @local_pattern

      :staging ->
        if Benchmarks.fixtures_enabled?() and
             Application.get_env(:juegamuchachon, Mailer)[:adapter] in [
               Swoosh.Adapters.Local,
               Swoosh.Adapters.Test
             ],
           do: @benchmark_pattern

      _ ->
        nil
    end
  end
end
