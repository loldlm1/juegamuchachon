#!/usr/bin/env bash
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo "Run on the authorized staging VPS as root." >&2; exit 1; }
source /etc/os-release
[[ $ID == ubuntu && $VERSION_CODENAME == noble ]] || { echo "Expected reviewed Ubuntu Noble host." >&2; exit 1; }
[[ -z $(ss -H -lnt '( sport = :80 or sport = :443 )') ]] || { echo "HTTP/TLS ports are already occupied; preserve the existing service." >&2; exit 1; }

# Official signed Docker repository; no convenience installer or system upgrade.
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y ca-certificates curl gnupg
install -m 0755 -d /etc/apt/keyrings
curl --fail --silent --show-error --location https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod 0644 /etc/apt/keyrings/docker.asc
fingerprint=$(gpg --show-keys --with-colons /etc/apt/keyrings/docker.asc | awk -F: '$1 == "fpr" { print $10; exit }')
[[ $fingerprint == 9DC858229FC7DD38854AE2D88D81803C0EBFCD88 ]] || { echo "Unexpected Docker signing key." >&2; exit 1; }
cat > /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: noble
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker

install -m 0700 -d /etc/juegamuchachon/staging /var/lib/juegamuchachon/staging /var/lib/juegamuchachon/staging/backups
install -m 0755 -d /opt/juegamuchachon/staging
# UIDs are verified against the pinned official images. Parent directories stay private.
install -o 70 -g 70 -m 0700 -d /var/lib/juegamuchachon/staging/postgres
install -o 10002 -g 10002 -m 0700 -d /var/lib/juegamuchachon/staging/incidents
install -o 10001 -g 10001 -m 0700 -d /var/lib/juegamuchachon/staging/caddy-data /var/lib/juegamuchachon/staging/caddy-config
ufw allow 80/tcp comment 'Juegamuchachon staging HTTP validation'
ufw allow 443/tcp comment 'Juegamuchachon staging HTTPS'
echo "Staging Docker and directories prepared; existing SSH/desktop rules preserved."
