# Staging operations

This workflow deploys only `juegamuchachon-staging.duckdns.org`. Production is dormant; approval of an identifiable tested staging image and authorization to promote it are separate requirements. The same release reads `APP_ENV` at boot and refuses a mismatched hostname, database role or database name. Staging and production cookies have different host-only names and signing salts; signing/MFA/database secrets must also be independent.

Build the committed source on the development machine:

```sh
deployment/build-release.sh /tmp/juegamuchachon-release
python3 deployment/staging/generate-secrets.py .env.staging.d
```

The ignored private directory is mode 0700 and its files are mode 0600. `access.json` contains the staging URL and gateway credentials for the owner; never paste its contents into logs, issues or commits. The app file contains a random signing secret, database credentials and a Base64-encoded 32-byte `MFA_ENCRYPTION_KEY` for the subsequent admin integration. It seeds no owner account or MFA secret. New staging configuration explicitly uses `MAIL_DELIVERY_MODE=fake` and the dedicated sender `MAIL_FROM=juegamuchachon@gmail.com`. Fake delivery stays inside the application; there is no release mailbox UI. The same image also supports the explicitly selected Gmail SMTP mode described below. Earlier foundation receipts that deferred real email remain historical evidence.

The build records the exact source revision, BuildKit export descriptor (including media type), verified OCI config digest/media type, Docker image identity/descriptor, Docker-reported RepoDigests and the compressed archive SHA256 in `manifest.json`. Docker29 can assign RepoDigests to a local build/load; these are reported local metadata, not proof that an image exists in a registry. No registry is published or queried for the app image. The archive is transferred over strict-host-key SSH, its SHA256 is checked, then loaded; compare the loaded Docker image identity and source label with that manifest. No registry publication, CI account, paid service or GitHub push is needed.

On the inspected Ubuntu 24.04 staging VPS, run the reviewed `provision-host.sh` as root after local artifact checks. It installs Docker from Docker's signed official stable repository, creates only staging directories, and adds only TCP 80/443 while preserving SSH/desktop rules. It does not upgrade the OS or stop XRDP/RustDesk. Docker-published ports bypass UFW; this Compose file intentionally publishes only gateway 80/443, with no app, database or Docker daemon port published.

Install `compose.yml`, `Caddyfile`, `init-db.sh` and `manage.sh` in `/opt/juegamuchachon/staging`, and private `app.env`, `database.env` and `gateway.env` in `/etc/juegamuchachon/staging` (root-owned 0600). For T17, use the admitted immutable selection and compatibility procedure in [RELEASES.md](RELEASES.md); `release.env` is legacy metadata and no longer selects an image. Keep data below `/var/lib/juegamuchachon/staging`; backups have their own private directory, with no backup job activated in T16. The production backup path remains only a future configuration choice.

Also install `proxy_context.py` and a root-owned nonsecret `proxy.env` beside `manage.sh`, using `proxy.env.example` as a template. Choose a dedicated RFC1918 IPv4 subnet with prefix /24 through /29 **after inspecting the actual Docker networks and host routes**; choose a usable gateway address inside it, excluding network/broadcast and the first host reserved for Docker's bridge. There is no default or assumption about the existing web-network CIDR. `proxy_context.py proxy.env` checks ownership, strict values, network/route overlap and existing project topology without changing anything. `manage.sh start` requires that validation and starts the gateway before migration/app containers, reserving its pinned address. The context is separate from `release.env` and survives image/container replacement; changing it requires a reviewed stopped-app network transition, never automatic network deletion/recreation. Preserve the data and certificate mounts throughout that transition.

The app and gateway share an internal `proxy` network; only the gateway uses the external-facing `web` network. The app and database share the internal database network. Only the app also joins the dedicated outbound `mail_egress` bridge; neither the database nor gateway joins it. This gives the app an outbound route for Gmail without giving the database an internet route, publishing an app/database port, or changing proxy trust; actual target reachability still needs verification. The bridge isolates which service can use outbound connectivity; it is not a destination/port firewall. The application fixes SMTP to Gmail port 587 with verified STARTTLS. Docker allocates the new bridge independently; inspect its target subnet against existing routes/networks before acceptance, and preserve the existing proxy subnet/pin rather than recreating it. The gateway's exact pinned IPv4 becomes the app's `TRUSTED_PROXY_IP`. Caddy overwrites `X-Real-IP` with the actual peer (`{remote_host}`), and the shared HTTP/LiveView resolver consumes one bounded numeric address only from that exact gateway. Untrusted direct clients ignore forwarding headers; malformed or multiple values retain the raw peer budget. WebSocket and longpoll mounts receive server-side peer/header context. No quota is increased, and one NAT/off-host driver still shares its real observed IP. Default local execution trusts no proxy. Do not enable backend proxy trust on an old gateway configuration that does not overwrite the header.

```sh
/opt/juegamuchachon/staging/manage.sh start
python3 deployment/staging/verify.py .env.staging.d/access.json EXPECTED_SOURCE_REVISION
/opt/juegamuchachon/staging/manage.sh stop
```

The verifier requires real trusted TLS, gateway 401 without credentials, healthy PostgreSQL-backed catalog/account screens on the expected revision, local assets, secure host-only cookies, private settings, no release mailbox and private app/database ports. It checks that mail egress is an outbound bridge containing only the app, retains the original internal proxy/database boundaries, and reports the configured fake/SMTP mode without inspecting or printing credentials. It does not claim inbox delivery; that requires the separate real-message check below. It prints no credentials. It also uses strict-host-key batch SSH to inspect target app/database port mappings and host listeners. External TCP handshakes are recorded alongside an unused control port: some network paths acknowledge all SYNs, so a connected control makes handshake-only inference inconclusive; the verifier still requires no app/database publications or host listeners. Caddy obtains/renews the certificate using public ACME and persists certificate/account state outside container writable layers. Successful initial issuance, valid certificate dates, active maintenance and durable storage demonstrate renewal readiness; they do not claim a renewal already occurred. DNS/CAA and TCP 80/443 must stay usable. No DuckDNS change or API token is required for ordinary hostname validation.

`manage.sh stop` now requires both modes closed by the fresh owner/MFA workflow and a gate-held terminal financial drain before stopping the application and database; see [RELEASES.md](RELEASES.md). The small gateway remains running for access protection and automatic certificate maintenance. Its upstream can be unavailable behind authentication during this period. Starting applies migrations and the nonsecret catalog seed before application launch. The release operator serializes changes, holds the final settings gate through app stop and selects only admitted exact image identities. Actual A/B/rollback/drain target evidence remains required for T17 acceptance. Image rollback does not reverse database changes.

Before accepting the later target rollout, verify the pinned gateway address, app runtime trust and internal network membership, then attempt forged forwarding headers over actual HTTPS and socket traffic. Do not add a public IP/debug endpoint. Local quota and gateway tests alone do not establish that the target has the corrected artifact/configuration.

Initial caps are app 512 MiB / 1 CPU, PostgreSQL 384 MiB / 0.5 CPU and gateway 96 MiB / 0.25 CPU. App/database root filesystems are read-only except explicit data/tmp mounts; app and gateway use unprivileged users. All services drop capabilities; the gateway adds only `NET_BIND_SERVICE`, required by the official Caddy binary’s file capability. Its HTTP health check verifies that the gateway is listening; the separate external verifier requires trusted TLS. Logs rotate with fixed limits (50 MB nominal across these services). A dedicated local BuildKit builder has a 2 GB cache GC policy and 2 GB RAM / 2 CPU limits, and stops after each build. It does not prune another project’s cache. No builds run on the VPS, so deployment adds no VPS build cache. Retain the current and at most two previous known-good app images as available, plus one bounded temporary candidate/archive; never prune unrelated images, database/certificate volumes or backups. T16 initially installs one app image; later retention/drain/rollback evidence belongs to T17. These budgets are a measured staging starting point, not a real-game capacity result.

Primary sources checked for this implementation: [Phoenix releases](https://phoenix.hexdocs.pm/releases.html), [Docker's Ubuntu installation](https://docs.docker.com/engine/install/ubuntu/), [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https), [Caddy access protection](https://caddyserver.com/docs/caddyfile/directives/basic_auth), [Caddy CLI password input](https://caddyserver.com/docs/command-line#caddy-hash-password).

## Gmail staging acceptance and return to fake

Use the existing private staging configuration; do not rerun the secret generator to change mail mode. After the normal owner/MFA closure and gate-held drain, stop the app with the admitted release operator. Prepare a mode0600 candidate of the existing `app.env` inside the root-owned private configuration directory using a trusted private editor. Preserve its database URL, signing/MFA keys and every unrelated setting. Change only these mail settings: `MAIL_DELIVERY_MODE=smtp`, `MAIL_FROM=juegamuchachon@gmail.com`, matching `SMTP_USERNAME`, the privately supplied Gmail app password as `SMTP_PASSWORD`, and a comma-separated `SMTP_RECIPIENT_ALLOWLIST` of exact owner-approved real test recipients. Staging SMTP refuses an absent allowlist and fixture/reserved recipient addresses. Do not put values in shell command arguments/history, reports, issues, logs, a repository file or the image. Replace the candidate atomically on the same filesystem, retaining root ownership and mode0600, then start the selected immutable release through the normal operator. Configuration changes do not rebuild or select a different image.

Gmail uses its full sender address, an app password, required authentication and certificate/hostname-verified STARTTLS on `smtp.gmail.com:587`. Delivery has a ten-second total deadline and no automatic retries. A configured mode or successful TCP connection does not establish authentication or received mail. During an authorized bounded staging window, verify actual received Spanish confirmation, access/recovery and email-change messages, the visible sender, staging-only HTTPS links and once-only/expired-link behavior. Keep only redacted timing/result evidence and the exact source/image/mode. Never record message URLs, login tokens, recipient credentials, recovery codes or SMTP secrets. Initial planning volume is at most 300 account messages/day, with no promised Gmail quota or inbox-delivery SLA.

Synthetic benchmark, acceptance and restore fixtures require fake delivery. Keep their existing fake-adapter guards; never relax them to exercise real SMTP or add fixture/stress addresses to the allowlist. The isolated restore Compose app additionally forces fake mode and remains on its internal-only database network even if source staging is temporarily configured for SMTP. Run those fixture journeys in a separate fake-mail configuration window. Tests and the generic staging verifier never contact real inboxes.

The owner's approved staging-unblock amendment permits initial staging deployment and human QA with fake mail and the private handoff below. Keep real Gmail inbox acceptance pending in #23 and required before production launch. The generic verifier and operational release confirmation do not prove SMTP delivery. Production remains dormant until the owner approves the exact tested artifact and separately authorizes promotion. At that later promotion, privately provision a separately named production Gmail app password. Staging defaults to fake with confirmed QA accounts: atomically restore `MAIL_DELIVERY_MODE=fake`, remove its unneeded SMTP password/allowlist/username, restart through the normal drained operator procedure, and remove/revoke unneeded staging app passwords. Later staging SMTP canaries require an explicit bounded window, private staging credentials and approved recipients, then return to fake. The dormant production environment example is preparation only; this work adds no production deployer, workflow, activation or live production mail.

## Private fake-mail owner QA

The only approved private QA recipient is initially `loldlm1@gmail.com`. First register that identity through the normal HTTPS browser registration, including current terms and the adult declaration. Registration creates an unconfirmed account; this helper never registers, confirms, promotes, seeds a password or enrolls MFA. It issues a new ordinary confirmation/access link, which retains its normal fifteen-minute expiry and once-only browser consumption. A later handoff for the same confirmed account supports ordinary access/recovery. This establishes the staging workflow, not ownership of the real mailbox. Additional QA recipients need an explicit approval and a reviewed allowlist change.

After verifying the selected staging image and fake runtime configuration, run this on the staging host as its normal operator. The release `eval` starts dependency applications and Repo only; it does not start another Endpoint, recovery worker, room manager or full application VM. `STAGING_QA_EMAIL` and `STAGING_QA_RUN_ID` are per-command nonsecret inputs; no new credential or permanent configuration is required.

```sh
set -euo pipefail
STAGING_QA_RUN_ID=$(cat /proc/sys/kernel/random/uuid)
docker exec -e STAGING_QA_EMAIL=loldlm1@gmail.com -e STAGING_QA_RUN_ID="$STAGING_QA_RUN_ID" \
  juegamuchachon-staging-app-1 /app/bin/juegamuchachon eval 'Juegamuchachon.Staging.QA.run()'
```

Success prints only a redacted status and `/tmp/jm-staging-qa-<UUID>/link.json`. The newly created directory is mode0700 and the artifact mode0600, with the normal link contained only in that artifact and the isolated process's fake mail. Production, SMTP/Test delivery, nonmock payments, other recipients, missing registration/consent, invalid run IDs and existing output paths are refused. A failed issuance rolls back its new token without deleting prior valid tokens. Use a new UUID for each request.

Copy the artifact directly to private local storage over strict-host-key SSH, without printing its contents. On the trusted off-host machine, set `STAGING_QA_RUN_ID` to the same nonsecret UUID reported above, validate it, then:

```sh
set -euo pipefail
[[ $STAGING_QA_RUN_ID =~ ^[a-f0-9-]{36}$ ]] || exit 1
umask 077
QA_LOCAL_DIR="/tmp/jm-private-qa-$STAGING_QA_RUN_ID"
mkdir "$QA_LOCAL_DIR"
chmod 0700 "$QA_LOCAL_DIR"
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ForwardAgent=no root@82.39.186.45 \
  "docker exec juegamuchachon-staging-app-1 cat /tmp/jm-staging-qa-$STAGING_QA_RUN_ID/link.json" \
  > "$QA_LOCAL_DIR/link.json"
chmod 0600 "$QA_LOCAL_DIR/link.json"
```

The local `mkdir` must succeed; stop on any failed command rather than reusing an existing path. Open the artifact in a trusted private editor and follow its `url` in the staging browser, then submit the normal confirmation/access form. Choose a fresh unique password privately in account settings; never reuse the password exposed in chat. The owner promotion operation and normal Authenticator enrollment remain separate steps. Do not paste the artifact, link, password, setup key or recovery codes into chat, logs, issues, screenshots or shell history. Disable browser tracing/screenshots during these private steps. Fake mail alone does not give testers an inbox UI.

After normal consumption or expiry, remove the exact container artifact and its now-empty directory and the exact off-host copy. Do not remove the account or unrelated staging files:

```sh
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ForwardAgent=no root@82.39.186.45 \
  "docker exec juegamuchachon-staging-app-1 rm /tmp/jm-staging-qa-$STAGING_QA_RUN_ID/link.json"
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ForwardAgent=no root@82.39.186.45 \
  "docker exec juegamuchachon-staging-app-1 rmdir /tmp/jm-staging-qa-$STAGING_QA_RUN_ID"
rm "$QA_LOCAL_DIR/link.json"
rmdir "$QA_LOCAL_DIR"
```

Ordinary confirmed QA accounts can subsequently use their privately chosen passwords while fake mail remains selected. When WasabiHosting approves outbound 587, use the bounded SMTP window above with the same image, prove actual received messages, and return staging to fake. Provider approval does not itself establish SMTP authentication or inbox arrival.

### Finish the owner's browser setup

The owner completes the normal registration declarations, privately consumes the handed-off link, and chooses a fresh password at `/users/settings`. These personal steps are not seeded by deployment. Gateway access is separate from the application account; the existing private `access.json` contains the gateway login.

After the browser confirms the exact account, run the explicit operator promotion on the staging host:

```sh
docker exec juegamuchachon-staging-app-1 /app/bin/juegamuchachon eval \
  'IO.inspect(Juegamuchachon.Release.promote_owner("loldlm1@gmail.com"))'
```

Require `:ok` before continuing. This starts Repo and required dependencies only, promotes the existing confirmed account idempotently and refuses missing, unconfirmed or competing-owner accounts. It creates no password, Authenticator secret, financial operation or game runtime.

In the owner's browser, visit `/admin`, prepare Authenticator, add the displayed key to the owner's Authenticator app, enter its current code and privately save the eight once-shown recovery codes. No Google API key or OAuth setup is needed. Select “Iniciar sesión y recordar este dispositivo” when logging in to keep the normal persistent cookie.

Routine administration remains approved for a fixed fourteen days from successful fresh authentication plus MFA. Automatic day-seven session renewal preserves that original deadline; logout, password/role/MFA changes or recovery can end it sooner. A new explicit login needs a new Authenticator challenge. New grants, enrollment/recovery and sensitive account settings retain their shorter freshness checks. Actual external mailbox ownership remains unverified until the separate real-SMTP acceptance window.
