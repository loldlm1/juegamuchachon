#!/usr/bin/env bash
set -euo pipefail
cd /opt/juegamuchachon/staging

# The JSON selection is authoritative; caller APP_IMAGE/release.env cannot select
# an unverified image. The gateway remains running throughout app/DB maintenance.
exec python3 ./release.py "$@"
