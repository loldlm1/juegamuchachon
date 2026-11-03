#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /opt/juegamuchachon/backup
# Exact staging paths/project. Never inherit alternate Compose or image scope.
selection=/var/lib/juegamuchachon/staging-restore/selection.env
selected_image=
compose() {
  env -u APP_IMAGE -u COMPOSE_PROJECT_NAME -u COMPOSE_FILE -u COMPOSE_PROFILES -u COMPOSE_ENV_FILES -u DOCKER_CONTEXT -u DOCKER_TLS_VERIFY -u DOCKER_CERT_PATH \
    APP_IMAGE="$selected_image" DOCKER_HOST=unix:///var/run/docker.sock \
    docker compose -p juegamuchachon-staging-restore --project-directory /opt/juegamuchachon/backup --env-file /dev/null -f restore.compose.yml "$@"
}
[[ $(sed -n 's/^APP_ENV=//p' /etc/juegamuchachon/staging/app.env) == staging ]] || { echo 'Expected staging configuration.' >&2; exit 1; }
if [[ ${1:-} != prepare ]]; then
  [[ -f $selection && ! -L $selection && $(stat -c %u "$selection") == 0 && $(stat -c %a "$selection") == 600 && $(stat -c %s "$selection") -le 100 ]] || { echo 'Expected the private pinned restore selection.' >&2; exit 1; }
  mapfile -t lines < "$selection"
  [[ ${#lines[@]} == 1 && ${lines[0]} =~ ^APP_IMAGE=(sha256:[a-f0-9]{64})$ ]] || { echo 'Invalid pinned restore selection.' >&2; exit 1; }
  selected_image=${BASH_REMATCH[1]}
fi
case "${1:-}" in
  prepare)
    # Capture exact verified current image, then keep that identity for this clone.
    selected_image=$(python3 /opt/juegamuchachon/staging/release.py image)
    [[ $selected_image =~ ^sha256:[a-f0-9]{64}$ ]] || { echo 'Expected one verified image identity.' >&2; exit 1; }
    [[ ! -e /var/lib/juegamuchachon/staging-restore && ! -L /var/lib/juegamuchachon/staging-restore ]] || { echo 'Existing restore storage must be reviewed/removed before another drill.' >&2; exit 1; }
    install -d -m 700 /var/lib/juegamuchachon/staging-restore
    install -d -m 700 -o 70 -g 70 /var/lib/juegamuchachon/staging-restore/postgres
    printf 'APP_IMAGE=%s\n' "$selected_image" > "$selection"
    compose up -d --wait db
    ;;
  restore)
    python3 backup.py --environment staging --restore-staging
    ;;
  start)
    # A later stage switch may leave this image in verified history. Unknown,
    # evicted or forward-excluded historical images fail before migrate/up, even
    # when the clone was pinned before the transition.
    [[ $(python3 /opt/juegamuchachon/staging/release.py image "$selected_image") == "$selected_image" ]]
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
