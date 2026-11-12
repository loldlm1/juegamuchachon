# This file is responsible for configuring your application
# and its dependencies with the aid of the Config module.
#
# This configuration file is loaded before any dependency and
# is restricted to this project.

# General application configuration
import Config

config :juegamuchachon, :environment, config_env()

config :juegamuchachon, :scopes,
  user: [
    default: true,
    module: Juegamuchachon.Accounts.Scope,
    assign_key: :current_scope,
    access_path: [:user, :id],
    schema_key: :user_id,
    schema_type: :id,
    schema_table: :users,
    test_data_fixture: Juegamuchachon.AccountsFixtures,
    test_setup_helper: :register_and_log_in_user
  ]

config :juegamuchachon,
  ecto_repos: [Juegamuchachon.Repo],
  generators: [timestamp_type: :utc_datetime]

config :juegamuchachon, JuegamuchachonWeb.Gettext, default_locale: "es"

# Query parameters include raw authentication session tokens; retain query
# telemetry for timing, but never log SQL parameter values.
config :juegamuchachon, Juegamuchachon.Repo, log: false

# Configure the endpoint
config :juegamuchachon, JuegamuchachonWeb.Endpoint,
  url: [host: "localhost"],
  adapter: Bandit.PhoenixAdapter,
  # Aggregate fragment memory stays within the existing LiveView frame budget.
  http: [websocket_options: [max_fragmented_message_size: 65_536]],
  render_errors: [
    formats: [html: JuegamuchachonWeb.ErrorHTML, json: JuegamuchachonWeb.ErrorJSON],
    layout: false
  ],
  pubsub_server: Juegamuchachon.PubSub,
  live_view: [signing_salt: "lf0zJMa/"]

# Configure LiveView
config :phoenix_live_view,
  # the attribute set on all root tags. Used for Phoenix.LiveView.ColocatedCSS.
  root_tag_attribute: "phx-r"

# Configure the mailer
#
# By default it uses the "Local" adapter which stores the emails
# locally. You can see the emails in your browser, at "/dev/mailbox".
#
# For production it's recommended to configure a different adapter
# at the `config/runtime.exs`.
config :juegamuchachon, Juegamuchachon.Mailer, adapter: Swoosh.Adapters.Local

# Configure esbuild (the version is required)
config :esbuild,
  version: "0.25.4",
  snake_practice: [
    args:
      ~w(js/snake/practice_worker.ts --bundle --target=es2022 --outfile=../priv/practice/snake-worker.js),
    cd: Path.expand("../assets", __DIR__)
  ],
  juegamuchachon: [
    args:
      ~w(js/app.js --bundle --target=es2022 --outdir=../priv/static/assets/js --external:/fonts/* --external:/images/* --alias:@=.),
    cd: Path.expand("../assets", __DIR__),
    env: %{"NODE_PATH" => [Path.expand("../deps", __DIR__), Mix.Project.build_path()]}
  ]

# Configure tailwind (the version is required)
config :tailwind,
  version: "4.3.3",
  path: Path.expand("../node_modules/.bin/tailwindcss", __DIR__),
  player_design: [
    args: ~w(--input=assets/css/player.css --output=priv/static/assets/css/player.css),
    cd: Path.expand("..", __DIR__),
    env: %{"NODE_PATH" => [Path.expand("../deps", __DIR__), Mix.Project.build_path()]}
  ],
  juegamuchachon: [
    args: ~w(
      --input=assets/css/app.css
      --output=priv/static/assets/css/app.css
    ),
    cd: Path.expand("..", __DIR__),
    env: %{"NODE_PATH" => [Path.expand("../deps", __DIR__), Mix.Project.build_path()]}
  ]

# Configure Elixir's Logger
config :logger, :default_formatter,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

# Use Jason for JSON parsing in Phoenix
config :phoenix, :json_library, Jason

config :phoenix, :filter_parameters, [
  "password",
  "token",
  "secret",
  "code",
  "recovery",
  "session",
  "_csrf",
  "context"
]

# Import environment specific config. This must remain at the bottom
# of this file so it overrides the configuration defined above.
import_config "#{config_env()}.exs"
