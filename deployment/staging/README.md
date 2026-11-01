# Staging operations

This workflow deploys only `juegamuchachon-staging.duckdns.org`. Production is dormant; approval of an identifiable tested staging image and authorization to promote it are separate requirements. The same release reads `APP_ENV` at boot and refuses a mismatched hostname, database role or database name. Staging and production cookies have different host-only names and signing salts; signing/MFA/database secrets must also be independent.

Build the committed source on the development machine:

```sh
deployment/build-release.sh /tmp/juegamuchachon-release
python3 deployment/staging/generate-secrets.py .env.staging.d
```

The ignored private directory is mode 0700 and its files are mode 0600. `access.json` contains the staging URL and gateway credentials for the owner; never paste its contents into logs, issues or commits. The app file contains a random signing secret, database credentials and a Base64-encoded 32-byte `MFA_ENCRYPTION_KEY` for the subsequent admin integration. It seeds no owner account or MFA secret. External email/provider/inbox verification was explicitly deferred: releases use isolated Swoosh memory delivery, with no public development mailbox or external-delivery claim.

The build records the exact source revision, BuildKit export descriptor (including media type), verified OCI config digest/media type, Docker image identity/descriptor, Docker-reported RepoDigests and the compressed archive SHA256 in `manifest.json`. Docker29 can assign RepoDigests to a local build/load; these are reported local metadata, not proof that an image exists in a registry. No registry is published or queried for the app image. The archive is transferred over strict-host-key SSH, its SHA256 is checked, then loaded; compare the loaded Docker image identity and source label with that manifest. No registry publication, CI account, paid service or GitHub push is needed.

On the inspected Ubuntu 24.04 staging VPS, run the reviewed `provision-host.sh` as root after local artifact checks. It installs Docker from Docker's signed official stable repository, creates only staging directories, and adds only TCP 80/443 while preserving SSH/desktop rules. It does not upgrade the OS or stop XRDP/RustDesk. Docker-published ports bypass UFW; this Compose file intentionally publishes only gateway 80/443, with no app, database or Docker daemon port published.

Install `compose.yml`, `Caddyfile`, `init-db.sh` and `manage.sh` in `/opt/juegamuchachon/staging`, and private `app.env`, `database.env` and `gateway.env` in `/etc/juegamuchachon/staging` (root-owned 0600). Set nonsecret `APP_IMAGE` in `/opt/juegamuchachon/staging/release.env` to the loaded tested image reference. Keep data below `/var/lib/juegamuchachon/staging`; backups have their own private directory, with no backup job activated in T16. The production backup path remains only a future configuration choice.

```sh
/opt/juegamuchachon/staging/manage.sh start
python3 deployment/staging/verify.py .env.staging.d/access.json EXPECTED_SOURCE_REVISION
/opt/juegamuchachon/staging/manage.sh stop
```

The verifier requires real trusted TLS, gateway 401 without credentials, healthy PostgreSQL-backed catalog/account screens on the expected revision, local assets, secure host-only cookies, private settings, no release mailbox and private app/database ports. It prints no credentials. It also uses strict-host-key batch SSH to inspect target app/database port mappings and host listeners. External TCP handshakes are recorded alongside an unused control port: some network paths acknowledge all SYNs, so a connected control makes handshake-only inference inconclusive; the verifier still requires no app/database publications or host listeners. Caddy obtains/renews the certificate using public ACME and persists certificate/account state outside container writable layers. Successful initial issuance, valid certificate dates, active maintenance and durable storage demonstrate renewal readiness; they do not claim a renewal already occurred. DNS/CAA and TCP 80/443 must stay usable. No DuckDNS change or API token is required for ordinary hostname validation.

`manage.sh stop` stops the application and database when staging is unused. The small gateway remains running for access protection and automatic certificate maintenance. Its upstream can be unavailable behind authentication during this period. Starting applies migrations and the nonsecret catalog seed before application launch. Already-running apps must be stopped/drained before release changes; full deployment/rollback/draining drills belong to T17. Image rollback does not reverse database changes.

Initial caps are app 512 MiB / 1 CPU, PostgreSQL 384 MiB / 0.5 CPU and gateway 96 MiB / 0.25 CPU. App/database root filesystems are read-only except explicit data/tmp mounts; app and gateway use unprivileged users. All services drop capabilities; the gateway adds only `NET_BIND_SERVICE`, required by the official Caddy binary’s file capability. Its HTTP health check verifies that the gateway is listening; the separate external verifier requires trusted TLS. Logs rotate with fixed limits (50 MB nominal across these services). A dedicated local BuildKit builder has a 2 GB cache GC policy and 2 GB RAM / 2 CPU limits, and stops after each build. It does not prune another project’s cache. No builds run on the VPS, so deployment adds no VPS build cache. Retain the current and at most two previous known-good app images as available, plus one bounded temporary candidate/archive; never prune unrelated images, database/certificate volumes or backups. T16 initially installs one app image; later retention/drain/rollback evidence belongs to T17. These budgets are a measured staging starting point, not a real-game capacity result.

Primary sources checked for this implementation: [Phoenix releases](https://phoenix.hexdocs.pm/releases.html), [Docker's Ubuntu installation](https://docs.docker.com/engine/install/ubuntu/), [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https), [Caddy access protection](https://caddyserver.com/docs/caddyfile/directives/basic_auth), [Caddy CLI password input](https://caddyserver.com/docs/command-line#caddy-hash-password).
