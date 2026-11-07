#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
selected_database=${E2E_DATABASE:-}
selected_port=${E2E_PORT:-}
selected_run=${BENCHMARK_RUN_ID:-}
selected_profile=${CULEBREO_LOCAL_PROFILE:-feedback-0.5.0}
[[ $selected_profile == feedback-0.5.0 || $selected_profile == feedback-0.5.1 || $selected_profile == feedback-0.5.2 ]] || { echo 'Exact saved feedback0.5, camera0.5.1 or display0.5.2 measurement policy required.' >&2; exit 1; }
[[ ${E2E_SNAKE_PREVIEW:-0} == 0 && ${E2E_INTERNAL_FIXTURE:-0} == 0 ]] || { echo 'Ordinary real-time candidate requires both alternate harnesses disabled.' >&2; exit 1; }
# Resolve the same private development defaults as bin/e2e-mix before checking
# the effective target. A saved default may not redirect the selected replay.
if [[ -f .env.dev ]]; then
  set -a
  source .env.dev
  set +a
fi
[[ ${E2E_DATABASE:-} == "$selected_database" && ${E2E_PORT:-} == "$selected_port" ]] || { echo 'Development defaults conflict with the selected local candidate target.' >&2; exit 1; }
[[ ${CULEBREO_LOCAL_PROFILE:-feedback-0.5.0} == "$selected_profile" ]] || { echo 'Development defaults conflict with the selected candidate policy.' >&2; exit 1; }
export CULEBREO_LOCAL_PROFILE="$selected_profile"
[[ ${BENCHMARK_RUN_ID:-} == "$selected_run" ]] || { echo 'Development defaults conflict with the selected ownership cohort.' >&2; exit 1; }
[[ ${E2E_SNAKE_PREVIEW:-0} == 0 && ${E2E_INTERNAL_FIXTURE:-0} == 0 ]] || { echo 'Ordinary real-time candidate requires both alternate harnesses disabled.' >&2; exit 1; }
[[ ${E2E_DATABASE:-} =~ ^juegamuchachon_e2e_spec97_i107(_[a-z0-9]+)?$ && ${E2E_PORT:-} =~ ^[1-9][0-9]{3,4}$ && ${E2E_PORT:-0} -le 65535 ]] || { echo 'Owned local candidate database and port required.' >&2; exit 1; }
[[ ${BENCHMARK_RUN_ID:-} =~ ^[a-f0-9-]{36}$ ]] || { echo 'Fresh candidate UUID required.' >&2; exit 1; }
setup='Application.put_env(:juegamuchachon, :environment, :test); Application.put_env(:juegamuchachon, :snake_preview_enabled, true); Application.put_env(:juegamuchachon, :rooms_fixture_enabled, true); Application.put_env(:juegamuchachon, :benchmark_fixture_enabled, true); Application.put_env(:juegamuchachon, Juegamuchachon.Mailer, adapter: Swoosh.Adapters.Local); Logger.configure(level: :error)'
case ${1:-} in
  server)
    export PHX_SERVER=true
    exec bin/e2e-mix run --no-start --no-halt -e "$setup; Application.put_env(:juegamuchachon, :rooms_runtime_enabled, true); Application.put_env(:juegamuchachon, :game_runtime_enabled, true); Application.put_env(:juegamuchachon, :settlement_worker_enabled, true); Application.put_env(:juegamuchachon, :benchmark_enabled, true); config=Application.fetch_env!(:juegamuchachon,JuegamuchachonWeb.Endpoint); Application.put_env(:juegamuchachon,JuegamuchachonWeb.Endpoint,Keyword.merge(config,watchers: [],code_reloader: false)); {:ok,_}=Application.ensure_all_started(:juegamuchachon)"
    ;;
  snake_prepare|snake_open|snake_invariants|snake_cleanup|metrics)
    export PHX_SERVER=false
    operator_action=$1
    if [[ $selected_profile == feedback-0.5.2 ]]; then
      case $1 in
        snake_prepare) operator_action=snake_display_prepare ;;
        snake_open) operator_action=snake_display_open ;;
        snake_invariants) operator_action=snake_display_invariants ;;
      esac
    elif [[ $selected_profile == feedback-0.5.1 ]]; then
      case $1 in
        snake_prepare) operator_action=snake_camera_prepare ;;
        snake_open) operator_action=snake_camera_open ;;
        snake_invariants) operator_action=snake_camera_invariants ;;
      esac
    else
    case $1 in
      snake_prepare) operator_action=snake_candidate_prepare ;;
      snake_open) operator_action=snake_candidate_open ;;
      snake_invariants) operator_action=snake_candidate_invariants ;;
    esac
    fi
    if [[ $1 == snake_prepare ]]; then
      # Twelve normal bcrypt registrations/verifications share the existing
      # atomic ownership transaction. Only offline cohort preparation gets a
      # longer checkout; the running game retains its ordinary Repo timeout.
      setup="$setup; repo=Application.fetch_env!(:juegamuchachon,Juegamuchachon.Repo); Application.put_env(:juegamuchachon,Juegamuchachon.Repo,Keyword.put(repo,:timeout,120_000))"
    fi
    exec bin/e2e-mix run --no-start -e "$setup; Juegamuchachon.Benchmarks.Operator.run(:$operator_action, System.fetch_env!(\"BENCHMARK_RUN_ID\"))"
    ;;
  growth_verify)
    export PHX_SERVER=false
    exec bin/e2e-mix run --no-start -e "$setup; Code.require_file(\"deployment/benchmark/culebreo-candidate-growth-verify.exs\")"
    ;;
  *) echo 'Expected server, snake_prepare, snake_open, snake_invariants, snake_cleanup, growth_verify or metrics.' >&2; exit 1 ;;
esac
