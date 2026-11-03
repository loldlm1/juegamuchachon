import Config

config :juegamuchachon, :game_recovery_enabled, false
config :juegamuchachon, :payment_worker_enabled, false
config :juegamuchachon, :settlement_worker_enabled, false

# Only in tests, remove the complexity from the password hashing algorithm
config :bcrypt_elixir, :log_rounds, 1

# Configure your database
#
# The MIX_TEST_PARTITION environment variable can be used
# to provide built-in test partitioning in CI environment.
# Run `mix help test` for more information.
config :juegamuchachon, Juegamuchachon.Repo,
  username: System.get_env("POSTGRES_USER", "juegamuchachon_local"),
  password: System.get_env("POSTGRES_PASSWORD"),
  hostname: System.get_env("PGHOST", "127.0.0.1"),
  port: String.to_integer(System.get_env("PGPORT", "55476")),
  database: "juegamuchachon_test#{System.get_env("MIX_TEST_PARTITION")}",
  # Shared sandbox clients serialize on one connection. Real twelve-player
  # admission locks twelve wallets while LiveView observers also read; allow
  # that finite transaction to finish under coverage/concurrent local builds.
  queue_target: 1000,
  queue_interval: 1000,
  pool: Ecto.Adapters.SQL.Sandbox,
  pool_size: System.schedulers_online() * 2

# We don't run a server during test. If one is required,
# you can enable the server option below.
config :juegamuchachon, JuegamuchachonWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 4002],
  secret_key_base: "9JvfL1X34rmHOT6QR8khhRQPqcU0f7l3/xGgZOIxWARwr7Nqu/eRcK4MO0+bCk9+",
  server: false

# In test we don't send emails
config :juegamuchachon, Juegamuchachon.Mailer, adapter: Swoosh.Adapters.Test

# Disable swoosh api client as it is only required for production adapters
config :swoosh, :api_client, false

# Print only warnings and errors during test
config :logger, level: :warning

# Initialize plugs at runtime for faster test compilation
config :phoenix, :plug_init_mode, :runtime

# Enable helpful, but potentially expensive runtime checks
config :phoenix_live_view,
  enable_expensive_runtime_checks: true

# Sort query params output of verified routes for robust url comparisons
config :phoenix,
  sort_verified_routes_query_params: true
