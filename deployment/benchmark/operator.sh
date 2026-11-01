#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
command=${1:-}
run_id=${2:-}
[[ $command =~ ^(prepare|open|complete_mixed|invariants|cleanup|metrics)$ && $run_id =~ ^[a-f0-9-]{36}$ ]] || { echo 'Invalid benchmark command.' >&2; exit 1; }
case ${BENCHMARK_MODE:-local} in
  local)
    [[ -f .env.dev ]] && { set -a; source .env.dev; set +a; }
    export MIX_ENV=dev PGDATABASE="${E2E_DATABASE:-juegamuchachon_e2e_t19}" PORT="${E2E_PORT:-4012}" PHX_SERVER=false
    [[ $PGDATABASE =~ ^juegamuchachon_e2e[A-Za-z0-9_]*$ ]] || exit 1
    export BENCHMARK_PROFILE=local-smoke
    exec mix run --no-start -e "Application.put_env(:juegamuchachon, :environment, :test); Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true); Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true); Juegamuchachon.Benchmarks.Operator.run(:$command, \"$run_id\")"
    ;;
  staging)
    # Fixed authorized host/service. No shell supplied by a manifest or player.
    container=$(ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ForwardAgent=no root@82.39.186.45 'docker ps -q --filter label=com.docker.compose.project=juegamuchachon-staging --filter label=com.docker.compose.service=app')
    [[ $container =~ ^[a-f0-9]{12}$ ]] || { echo 'Expected one staging application.' >&2; exit 1; }
    exec ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ForwardAgent=no root@82.39.186.45 "docker exec $container /app/bin/juegamuchachon eval 'Juegamuchachon.Benchmarks.Operator.run(:$command, \"$run_id\")'"
    ;;
  *) echo 'Invalid benchmark mode.' >&2; exit 1 ;;
esac
