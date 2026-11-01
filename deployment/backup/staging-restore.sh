#!/usr/bin/env bash
set -euo pipefail
cd /opt/juegamuchachon/backup
# Exact staging paths/project. Never inherit alternate Compose or image scope.
compose() { env -u APP_IMAGE docker compose -p juegamuchachon-staging-restore --env-file /opt/juegamuchachon/staging/release.env -f restore.compose.yml "$@"; }
[[ $(sed -n 's/^APP_ENV=//p' /etc/juegamuchachon/staging/app.env) == staging ]] || { echo 'Expected staging configuration.' >&2; exit 1; }
case "${1:-}" in
  prepare)
    [[ ! -e /var/lib/juegamuchachon/staging-restore ]] || { echo 'Existing restore storage must be reviewed/removed before another drill.' >&2; exit 1; }
    install -d -m 700 /var/lib/juegamuchachon/staging-restore
    install -d -m 700 -o 70 -g 70 /var/lib/juegamuchachon/staging-restore/postgres
    compose up -d --wait db
    ;;
  restore)
    python3 backup.py --environment staging --restore-staging
    ;;
  start)
    compose run --rm --no-deps app /app/bin/migrate
    compose up -d --wait app
    ;;
  stop) compose stop app db ;;
  status) compose ps -a ;;
  remove)
    # Removes only this isolated project's containers/network. Persistent restored
    # data is deliberately left for explicit operator review/removal.
    compose down
    ;;
  *) echo 'Usage: staging-restore.sh prepare|restore|start|stop|status|remove' >&2; exit 1 ;;
esac
