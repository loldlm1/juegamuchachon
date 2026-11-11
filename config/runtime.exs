import Config

# One release artifact selects its isolated configuration at boot.
environment =
  if config_env() == :prod do
    case System.fetch_env!("APP_ENV") do
      "staging" -> :staging
      "production" -> :production
      _ -> raise ArgumentError, "APP_ENV must be staging or production"
    end
  else
    config_env()
  end

config :juegamuchachon, :environment, environment
# Nonsecret operator ceiling, independent from administrator allocations.
# An explicit lower ceiling is preserved and reported, never raised to a default.
rooms_capacity_limit =
  case System.get_env("ROOMS_CAPACITY_LIMIT") do
    nil ->
      4

    value ->
      case Integer.parse(value) do
        {limit, ""} when limit in 1..100 -> limit
        _ -> raise ArgumentError, "ROOMS_CAPACITY_LIMIT must be an integer from 1 to 100"
      end
  end

config :juegamuchachon, :rooms_capacity_limit, rooms_capacity_limit

config :juegamuchachon, :release_revision, System.get_env("SOURCE_REVISION", "development")

# Diagnostics are independent of benchmark and game availability flags. A missing
# or unsafe directory disables recording safely; it must never prevent boot.
config :juegamuchachon,
       :game_incident_directory,
       System.get_env("GAME_INCIDENT_DIR") ||
         if(environment in [:staging, :production], do: "/var/lib/juegamuchachon/incidents")

# Ephemeral typed control files are separate from the capped durable reports.
config :juegamuchachon,
       :game_incident_control_directory,
       System.get_env("GAME_INCIDENT_CONTROL_DIR") ||
         if(environment in [:staging, :production], do: "/tmp/jm-game-incident-control")

# Public identity only; plaintext bootstrap passwords are transient operator stdin.
case System.get_env("OWNER_EMAIL") do
  nil ->
    :ok

  value when is_binary(value) ->
    if byte_size(value) in 3..160 and value =~ ~r/^[^@,;\s]+@[^@,;\s]+$/ do
      config :juegamuchachon, :owner_email, value
    else
      raise ArgumentError, "OWNER_EMAIL must be a valid account email"
    end
end

# A private technical identity is independent of SMTP and is never enabled by
# copied production flags. Runtime predicates repeat these exact environment guards.
config :juegamuchachon,
  staging_agent_enabled:
    environment == :staging and System.get_env("STAGING_AGENT_ENABLED") == "true",
  staging_agent_email: System.get_env("STAGING_AGENT_EMAIL")

# Only a pinned gateway address grants forwarding authority. Direct/local
# execution defaults to no trusted proxies; never trust a private range.
trusted_proxy_ips =
  case System.get_env("TRUSTED_PROXY_IP") do
    nil ->
      []

    value when byte_size(value) in 7..15 ->
      case :inet.parse_strict_address(:binary.bin_to_list(value)) do
        {:ok, {a, b, c, d} = address} when a != 0 and {a, b, c, d} != {255, 255, 255, 255} ->
          [address]

        _ ->
          raise ArgumentError, "TRUSTED_PROXY_IP must be one exact IPv4 gateway address"
      end

    _ ->
      raise ArgumentError, "TRUSTED_PROXY_IP must be one exact IPv4 gateway address"
  end

config :juegamuchachon, :trusted_proxy_ips, trusted_proxy_ips

if System.get_env("PHX_SERVER") in ["true", "1"] do
  config :juegamuchachon, JuegamuchachonWeb.Endpoint, server: true
end

config :juegamuchachon, JuegamuchachonWeb.Endpoint,
  http: [port: String.to_integer(System.get_env("PORT", "4000"))]

if config_env() == :dev do
  # Reload browser tabs when matching files change.
  config :juegamuchachon, JuegamuchachonWeb.Endpoint,
    live_reload: [
      web_console_logger: true,
      patterns: [
        # Static assets, except user uploads
        ~r"priv/static/(?!uploads/).*\.(js|css|png|jpeg|jpg|gif|svg)$"E,
        # Gettext translations
        ~r"priv/gettext/.*\.po$"E,
        # Router, Controllers, LiveViews and LiveComponents
        ~r"lib/juegamuchachon_web/router\.ex$"E,
        ~r"lib/juegamuchachon_web/(controllers|live|components)/.*\.(ex|heex)$"E
      ]
    ]
end

if config_env() == :prod do
  expected_host =
    case environment do
      :staging -> "juegamuchachon-staging.duckdns.org"
      :production -> "juegamuchachon.duckdns.org"
    end

  host = System.fetch_env!("PHX_HOST")

  unless host == expected_host do
    raise ArgumentError, "PHX_HOST must match the selected APP_ENV"
  end

  database_url = System.fetch_env!("DATABASE_URL")

  database_uri =
    case URI.new(database_url) do
      {:ok, uri} -> uri
      {:error, _} -> raise ArgumentError, "DATABASE_URL must be a valid URI for APP_ENV"
    end

  expected_database = "juegamuchachon_#{environment}"
  database_role = database_uri.userinfo && hd(String.split(database_uri.userinfo, ":", parts: 2))

  unless database_uri.scheme in ["ecto", "postgres", "postgresql"] and
           is_binary(database_uri.host) and database_uri.host != "" and is_nil(database_uri.query) and
           is_nil(database_uri.fragment) and database_uri.path == "/#{expected_database}" and
           database_role == expected_database do
    raise ArgumentError, "DATABASE_URL database and role must match the selected APP_ENV"
  end

  secret_key_base = System.fetch_env!("SECRET_KEY_BASE")

  if byte_size(secret_key_base) < 64 do
    raise ArgumentError, "SECRET_KEY_BASE must contain at least 64 bytes"
  end

  config :juegamuchachon, Juegamuchachon.Repo,
    url: database_url,
    pool_size: String.to_integer(System.get_env("POOL_SIZE", "5")),
    show_sensitive_data_on_connection_error: false

  config :juegamuchachon, :dns_cluster_query, nil

  config :juegamuchachon, JuegamuchachonWeb.Endpoint,
    url: [host: host, port: 443, scheme: "https"],
    check_origin: ["https://#{host}"],
    http: [ip: {0, 0, 0, 0}],
    secret_key_base: secret_key_base
end

# Real delivery is an explicit runtime opt-in. Tests always retain Test; private
# fixture/benchmark commands continue to require the direct Local/Test adapters.
mail = Juegamuchachon.Mail.Configuration.build(environment)
config :juegamuchachon, Juegamuchachon.Mailer, mail.mailer
config :juegamuchachon, :mail_from, mail.from
config :swoosh, local: mail.mailer[:adapter] == Swoosh.Adapters.Local, api_client: false

# MFA secret encryption is independent of session signing and requires a separate
# environment-specific 32-byte key. Never print the configured value on failure.
case System.get_env("MFA_ENCRYPTION_KEY") do
  nil ->
    if config_env() == :prod, do: raise("MFA_ENCRYPTION_KEY is required")

  encoded ->
    case Base.decode64(encoded) do
      {:ok, key} when byte_size(key) == 32 ->
        config :juegamuchachon, :mfa_encryption_key, key

      _ ->
        raise "MFA_ENCRYPTION_KEY must be a Base64-encoded 32-byte key"
    end
end

# Explicit server-only runtime opt-in; each game retains its environment gate.
config :juegamuchachon, :game_runtime_enabled, System.get_env("GAME_RUNTIME_ENABLED") == "true"

# Fixed assembled snake capability for isolated staging rehearsal. Ordinary
# admission still requires the existing master and selected-game mode decisions.
# Development test controls and production remain separate from this opt-in.
config :juegamuchachon,
       :snake_staging_enabled,
       environment == :staging and System.get_env("SNAKE_STAGING_ENABLED") == "true"

# Private bounded capture and offline fixture preparation are independent opt-ins.
# Production cannot enable either, even if copied environment flags are present.
config :juegamuchachon,
  benchmark_enabled:
    environment in [:test, :staging] and System.get_env("BENCHMARK_ENABLED") == "true",
  benchmark_fixture_enabled:
    environment in [:test, :staging] and System.get_env("BENCHMARK_FIXTURES_ENABLED") == "true",
  benchmark_run_id: System.get_env("BENCHMARK_RUN_ID")

# Independent Rebulú capability; ordinary admission also obeys platform/game modes.
config :juegamuchachon, :rebulu_enabled, System.get_env("REBULU_ENABLED") == "true"

# Independent ¡Qué Bolas! capability; admission also obeys platform/game modes.
config :juegamuchachon, :bolas_enabled, System.get_env("BOLAS_ENABLED") == "true"
