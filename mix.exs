defmodule Juegamuchachon.MixProject do
  use Mix.Project

  def project do
    [
      app: :juegamuchachon,
      version: "0.2.0",
      elixir: "~> 1.20.5",
      elixirc_paths: elixirc_paths(Mix.env()),
      start_permanent: Mix.env() == :prod,
      aliases: aliases(),
      deps: deps(),
      compilers: [:phoenix_live_view] ++ Mix.compilers(),
      listeners: [Phoenix.CodeReloader],
      test_coverage: [summary: [threshold: 80]]
    ]
  end

  # Configuration for the OTP application.
  #
  # Type `mix help compile.app` for more information.
  def application do
    [
      mod: {Juegamuchachon.Application, []},
      extra_applications: [:logger, :runtime_tools]
    ]
  end

  def cli do
    [
      preferred_envs: [precommit: :test]
    ]
  end

  # Specifies which paths to compile per environment.
  defp elixirc_paths(:test), do: ["lib", "vendor/juegamuchachon_design/lib", "test/support"]
  defp elixirc_paths(_), do: ["lib", "vendor/juegamuchachon_design/lib"]

  # Specifies your project dependencies.
  #
  # Type `mix help deps` for examples and options.
  defp deps do
    [
      {:nimble_totp, "~> 1.0.0"},
      {:eqrcode, "~> 0.2.1"},
      {:bcrypt_elixir, "~> 3.0"},
      {:phoenix, "~> 1.8.16"},
      {:phoenix_ecto, "~> 4.5"},
      {:ecto_sql, "~> 3.13"},
      {:postgrex, ">= 0.0.0"},
      {:phoenix_html, "~> 4.1"},
      {:phoenix_live_reload, "~> 1.2", only: :dev},
      {:phoenix_live_view, "~> 1.2.13"},
      {:lazy_html, ">= 0.1.0", only: :test},
      {:phoenix_live_dashboard, "~> 0.8.3"},
      {:esbuild, "~> 0.10", runtime: Mix.env() == :dev},
      {:tailwind, "~> 0.5", runtime: Mix.env() == :dev},
      {:heroicons,
       github: "tailwindlabs/heroicons",
       tag: "v2.2.0",
       sparse: "optimized",
       app: false,
       compile: false,
       depth: 1},
      {:swoosh, "~> 1.16"},
      {:gen_smtp, "~> 1.3.0"},
      {:req, "~> 0.5"},
      {:telemetry_metrics, "~> 1.0"},
      {:telemetry_poller, "~> 1.0"},
      {:gettext, "~> 1.0"},
      {:jason, "~> 1.2"},
      {:dns_cluster, "~> 0.2.0"},
      {:bandit, "~> 1.5"}
    ]
  end

  # Aliases are shortcuts or tasks specific to the current project.
  # For example, to install project dependencies and perform other setup tasks, run:
  #
  #     $ mix setup
  #
  # See the documentation for `Mix` for more info on aliases.
  defp aliases do
    [
      setup: ["deps.get", "ecto.setup", "assets.setup", "assets.build"],
      "ecto.setup": ["ecto.create", "ecto.migrate", "run priv/repo/seeds.exs"],
      "ecto.reset": ["ecto.drop", "ecto.setup"],
      test: ["esbuild snake_practice", "ecto.create --quiet", "ecto.migrate --quiet", "test"],
      "assets.setup": ["cmd npm ci --ignore-scripts --no-fund", "esbuild.install --if-missing"],
      "assets.build": [
        "cmd node scripts/verify-rebulu.mjs",
        "cmd node scripts/verify-bolas.mjs",
        "compile",
        "tailwind juegamuchachon",
        "tailwind player_design",
        "esbuild juegamuchachon",
        "esbuild snake_practice"
      ],
      "assets.deploy": [
        "cmd node scripts/verify-rebulu.mjs",
        "cmd node scripts/verify-bolas.mjs",
        "tailwind juegamuchachon --minify",
        "tailwind player_design --minify",
        "esbuild juegamuchachon --minify",
        "esbuild snake_practice --minify",
        "phx.digest"
      ],
      precommit: ["compile --warnings-as-errors", "deps.unlock --unused", "format", "test"]
    ]
  end
end
