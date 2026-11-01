#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
[[ -f .env.dev ]] && { set -a; source .env.dev; set +a; }
export MIX_ENV=dev PGDATABASE="${E2E_DATABASE:-juegamuchachon_e2e_t19}" PORT="${E2E_PORT:-4012}" PHX_SERVER=true
[[ $PGDATABASE =~ ^juegamuchachon_e2e[A-Za-z0-9_]*$ && ${BENCHMARK_RUN_ID:-} =~ ^[a-f0-9-]{36}$ ]] || exit 1
# This launcher is loopback-only and never part of the staging release entrypoint.
exec mix run --no-start --no-halt -e 'Application.put_env(:juegamuchachon, :environment, :test); Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true); Application.put_env(:juegamuchachon, :rooms_runtime_enabled, true); Application.put_env(:juegamuchachon, :game_runtime_enabled, true); Application.put_env(:juegamuchachon, :settlement_worker_enabled, true); Application.put_env(:juegamuchachon, :payment_worker_enabled, true); Application.put_env(:juegamuchachon, :benchmark_enabled, true); Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true); config=Application.fetch_env!(:juegamuchachon,JuegamuchachonWeb.Endpoint); Application.put_env(:juegamuchachon,JuegamuchachonWeb.Endpoint,Keyword.merge(config,watchers: [],code_reloader: false)); {:ok,_}=Application.ensure_all_started(:juegamuchachon)'
