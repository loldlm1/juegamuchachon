#!/usr/bin/env bash
set -euo pipefail
cd /opt/juegamuchachon/staging

# This operator entry point supports staging only and never loads production files.
export STAGING_CONFIG_DIR=/etc/juegamuchachon/staging
export STAGING_DATA_DIR=/var/lib/juegamuchachon/staging
[[ $(sed -n 's/^APP_ENV=//p' /etc/juegamuchachon/staging/app.env) == staging ]] || { echo "Expected staging configuration." >&2; exit 1; }
compose() { env -u APP_IMAGE -u STAGING_GATEWAY_IP -u STAGING_PROXY_SUBNET docker compose -p juegamuchachon-staging --env-file release.env --env-file proxy.env -f compose.yml "$@"; }

case "${1:-}" in
  start)
    python3 proxy_context.py proxy.env
    [[ -z $(compose ps --status running -q app) ]] || { echo "Application already running; stop/drain before release changes." >&2; exit 1; }
    # Reserve the pinned gateway address before any ephemeral migration app.
    compose up -d --wait gateway
    compose up -d --wait db
    compose run --rm --no-deps app /app/bin/migrate
    compose up -d --wait app gateway
    ;;
  stop)
    # The small gateway remains active for certificate renewal and access protection.
    compose stop app db
    ;;
  status) compose ps -a ;;
  *) echo "Usage: manage.sh start|stop|status" >&2; exit 1 ;;
esac
