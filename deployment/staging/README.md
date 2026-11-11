# Staging operations

This workflow deploys only `juegamuchachon-staging.duckdns.org`. Production is dormant; approval of an identifiable tested staging image and authorization to promote it are separate requirements. The same release reads `APP_ENV` at boot and refuses a mismatched hostname, database role or database name. Staging and production cookies have different host-only names and signing salts; signing/MFA/database secrets must also be independent.

Build the committed source on the development machine:

```sh
deployment/build-release.sh /tmp/juegamuchachon-release
python3 deployment/staging/generate-secrets.py .env.staging.d
```

The ignored private directory is mode 0700 and its files are mode 0600. `access.json` contains only the staging URL. Staging is public for QA: the proxy has no shared username/password gate. Account login and owner role/MFA checks still protect application features. Older access files remain usable, but the verifier, browser acceptance helper and benchmark driver ignore retired gateway credentials and send no Basic authorization. The app file contains a random signing secret, database credentials and a Base64-encoded 32-byte `MFA_ENCRYPTION_KEY` for the subsequent admin integration. The generator seeds no owner account or MFA secret; use the private owner bootstrap below. New staging configuration explicitly uses `MAIL_DELIVERY_MODE=fake` and the dedicated sender `MAIL_FROM=juegamuchachon@gmail.com`. Fake delivery stays inside the application; there is no release mailbox UI. The same image also supports the explicitly selected Gmail SMTP mode described below. Earlier foundation receipts that deferred real email remain historical evidence.

The build records the exact source revision, BuildKit export descriptor (including media type), verified OCI config digest/media type, Docker image identity/descriptor, Docker-reported RepoDigests and the compressed archive SHA256 in `manifest.json`. Docker29 can assign RepoDigests to a local build/load; these are reported local metadata, not proof that an image exists in a registry. No registry is published or queried for the app image. The archive is transferred over strict-host-key SSH, its SHA256 is checked, then loaded; compare the loaded Docker image identity and source label with that manifest. No registry publication, CI account, paid service or GitHub push is needed.

On the inspected Ubuntu 24.04 staging VPS, run the reviewed `provision-host.sh` as root after local artifact checks. It installs Docker from Docker's signed official stable repository, creates only staging directories, and adds only TCP 80/443 while preserving SSH/desktop rules. It does not upgrade the OS or stop XRDP/RustDesk. Docker-published ports bypass UFW; this Compose file intentionally publishes only gateway 80/443, with no app, database or Docker daemon port published.

Install `compose.yml`, `Caddyfile`, `init-db.sh` and `manage.sh` in `/opt/juegamuchachon/staging`, and private `app.env` and `database.env` in `/etc/juegamuchachon/staging` (root-owned 0600). For T17, use the admitted immutable selection and compatibility procedure in [RELEASES.md](RELEASES.md); `release.env` is legacy metadata and no longer selects an image. Keep data below `/var/lib/juegamuchachon/staging`; backups have their own private directory, with no backup job activated in T16. The production backup path remains only a future configuration choice.

Also install `proxy_context.py` and a root-owned nonsecret `proxy.env` beside `manage.sh`, using `proxy.env.example` as a template. Choose a dedicated RFC1918 IPv4 subnet with prefix /24 through /29 **after inspecting the actual Docker networks and host routes**; choose a usable gateway address inside it, excluding network/broadcast and the first host reserved for Docker's bridge. There is no default or assumption about the existing web-network CIDR. `proxy_context.py proxy.env` checks ownership, strict values, network/route overlap and existing project topology without changing anything. `manage.sh start` requires that validation and starts the gateway before migration/app containers, reserving its pinned address. The context is separate from `release.env` and survives image/container replacement; changing it requires a reviewed stopped-app network transition, never automatic network deletion/recreation. Preserve the data and certificate mounts throughout that transition.

The app and gateway share an internal `proxy` network; only the gateway uses the external-facing `web` network. The app and database share the internal database network. Only the app also joins the dedicated outbound `mail_egress` bridge; neither the database nor gateway joins it. This gives the app an outbound route for Gmail without giving the database an internet route, publishing an app/database port, or changing proxy trust; actual target reachability still needs verification. The bridge isolates which service can use outbound connectivity; it is not a destination/port firewall. The application fixes SMTP to Gmail port 587 with verified STARTTLS. Docker allocates the new bridge independently; inspect its target subnet against existing routes/networks before acceptance, and preserve the existing proxy subnet/pin rather than recreating it. The gateway's exact pinned IPv4 becomes the app's `TRUSTED_PROXY_IP`. Caddy overwrites `X-Real-IP` with the actual peer (`{remote_host}`), and the shared HTTP/LiveView resolver consumes one bounded numeric address only from that exact gateway. Untrusted direct clients ignore forwarding headers; malformed or multiple values retain the raw peer budget. WebSocket and longpoll mounts receive server-side peer/header context. No quota is increased, and one NAT/off-host driver still shares its real observed IP. Default local execution trusts no proxy. Do not enable backend proxy trust on an old gateway configuration that does not overwrite the header.

```sh
/opt/juegamuchachon/staging/manage.sh start
python3 deployment/staging/verify.py .env.staging.d/access.json EXPECTED_SOURCE_REVISION
/opt/juegamuchachon/staging/manage.sh stop
```

The verifier requires real trusted TLS, public HTTP 200 without gateway credentials or a challenge, healthy PostgreSQL-backed catalog/account screens on the expected revision, local assets, secure host-only cookies, anonymous settings/admin redirects to login, no release mailbox and private app/database ports. It checks that mail egress is an outbound bridge containing only the app, retains the original internal proxy/database boundaries, and reports the configured fake/SMTP mode without inspecting or printing credentials. It does not claim inbox delivery; that requires the separate real-message check below. It prints no credentials. It also uses strict-host-key batch SSH to inspect target app/database port mappings and host listeners. External TCP handshakes are recorded alongside an unused control port: some network paths acknowledge all SYNs, so a connected control makes handshake-only inference inconclusive; the verifier still requires no app/database publications or host listeners. Caddy obtains/renews the certificate using public ACME and persists certificate/account state outside container writable layers. Successful initial issuance, valid certificate dates, active maintenance and durable storage demonstrate renewal readiness; they do not claim a renewal already occurred. DNS/CAA and TCP 80/443 must stay usable. No DuckDNS change or API token is required for ordinary hostname validation.

`manage.sh stop` now requires both modes closed by the fresh owner/MFA workflow and a gate-held terminal financial drain before stopping the application and database; see [RELEASES.md](RELEASES.md). The small gateway remains running for automatic certificate maintenance. When the app is stopped, public requests can receive an upstream-unavailable response. Starting applies migrations and the nonsecret catalog seed before application launch. The release operator serializes changes, holds the final settings gate through app stop and selects only admitted exact image identities. Historical T17 A/B/rollback evidence applies only to its admitted contracts. Spec27 requires the separately reviewed forward-only transition and target verification in RELEASES.md; retained old images cannot restart or roll back. Image selection never reverses database changes.

Before accepting the later target rollout, verify the pinned gateway address, app runtime trust and internal network membership, then attempt forged forwarding headers over actual HTTPS and socket traffic. Do not add a public IP/debug endpoint. Local quota and gateway tests alone do not establish that the target has the corrected artifact/configuration.

Initial caps are app 512 MiB / 1 CPU, PostgreSQL 384 MiB / 0.5 CPU and gateway 96 MiB / 0.25 CPU. App/database root filesystems are read-only except explicit data/tmp mounts; app and gateway use unprivileged users. All services drop capabilities; the gateway adds only `NET_BIND_SERVICE`, required by the official Caddy binary’s file capability. Its HTTP health check verifies that the gateway is listening; the separate external verifier requires trusted TLS. Logs rotate with fixed limits (50 MB nominal across these services). A dedicated local BuildKit builder has a 2 GB cache GC policy and 2 GB RAM / 2 CPU limits, and stops after each build. It does not prune another project’s cache. No builds run on the VPS, so deployment adds no VPS build cache. Retain the current and at most two previous known-good app images as available, plus one bounded temporary candidate/archive; never prune unrelated images, database/certificate volumes or backups. T16 initially installs one app image; later retention/drain/rollback evidence belongs to T17. These budgets are a measured staging starting point, not a real-game capacity result.

Primary sources checked for this implementation: [Phoenix releases](https://phoenix.hexdocs.pm/releases.html), [Docker's Ubuntu installation](https://docs.docker.com/engine/install/ubuntu/), [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https).

## Local defaults and owner bootstrap

The ignored local `.envrc` is an optional private source for owner and Gmail defaults. The application never reads it. Do not source it from an operator script, upload it, put it in an image, print it, or pass its values in process arguments. The preparer accepts conservative literal assignments only; it does not run shell commands or expand variables. Use single quotes for literal shell metacharacters. Private inputs must be regular files owned by the invoking operator, mode0600 or stricter, without symlinks. Run the target installation as root so its installed configuration remains root-owned.

| Local key | Selected target use |
| --- | --- |
| `ADMIN_USER`, `ADMIN_PASSWORD` | Complete pair for configured-owner bootstrap; maps email to nonsecret `OWNER_EMAIL` |
| `GMAIL_SMTP_APP` | Gmail sender address, not the app password |
| `STAGING_SMTP_PASSWORD_APP` | Staging-only Gmail app password |
| `PRODUCTION_SMTP_PASSWORD_APP` | Separate production Gmail app password; staging credentials never serve as its fallback |
| `SMTP_RECIPIENT_ALLOWLIST` | Exact approved real recipients during an explicit staging SMTP window |

Prepare locally from a private copy of the selected target's current app configuration. For a fresh staging installation, first generate the independent app/database secrets above and add `--initial-setup` so missing owner input fails closed. A complete private `--overrides` file uses the same allowlist and wins over local defaults; unspecified values retain local defaults or existing target settings. No existing input file is modified.

```sh
umask 077
python3 deployment/configure-defaults.py \
  --environment staging \
  --existing /private/staging/app.env \
  --defaults /private/project/.envrc \
  --output /private/staging-prepared
```

The output directory must be new. It is mode0700 and contains a mode0600 `app.env` candidate and, when owner defaults were supplied, a mode0600 `bootstrap.json` carrying only `{email,password}`. Standard output is a fixed redacted result, never credentials. Explicit malformed/partial values fail before output. Missing or unreadable optional defaults preserve existing configuration byte-for-byte when no change was requested, including a legacy deployment without `OWNER_EMAIL`; no owner payload is produced. Fresh installations must use `--initial-setup`, which refuses missing owner input. Explicit updates without either a complete owner pair or an existing configured owner also fail safely. Database, signing and MFA keys are retained. A conflicting deployed `OWNER_EMAIL` is refused. An app password's presence never selects SMTP: existing mode is retained unless `--mode fake` or `--mode smtp` is explicit. Fake mode removes unused SMTP secrets only when preparing an actual configuration update.

Review the candidate's nonsecret target identity and redacted diff privately. Use the admitted-image operator's normal mode-closure, financial-drain and stopped-app configuration window before replacing the target app file. Preserve the exact selected image, independent database configuration, proxy pin, ownership and permissions. Install only the selected candidate as root-owned0600 via a same-filesystem rename. Do not regenerate secrets. Configure `OWNER_EMAIL` before running the corresponding release helper. See [RELEASES.md](RELEASES.md) for schema/rollback admission; a config replacement and a database transaction are separate operations, so keep the application stopped or unavailable to users until both succeed.

Stream the private owner payload through stdin to the selected release's Repo-only bootstrap; never add the password to Docker environment, argv, `app.env` or logs. The shown command assumes that selected container is already running in an authorized setup window; use the corresponding admitted one-shot release when it must remain stopped.

```sh
docker exec -i juegamuchachon-staging-app-1 /app/bin/juegamuchachon eval \
  'Juegamuchachon.Release.bootstrap_owner()' < /private/staging-prepared/bootstrap.json
```

Require `OWNER_BOOTSTRAP_JSON:` with `ok:true` and `status:created` or `unchanged`. The helper reserves the configured owner account and hashes the initial password; it records no terms acceptance, adult declaration, confirmation or MFA enrollment. A repeated matching-owner call leaves password, MFA and sessions intact. An existing player at the configured email or an identity mismatch is refused; other independent administrators are preserved. If setup is interrupted, the pending owner remains unable to play, move funds or enter administration; safely retry the matching bootstrap rather than resetting credentials. Delete the exact local payload after successful handoff. It is transient input, never persistent deployment configuration. No production setup or deployment is authorized by these instructions.

The owner-approved dedicated staging agent uses a separate default-off private
technical provisioner, its own password and ordinary TOTP enrollment. Its
provenance never claims mailbox delivery. See [the persistent staging-agent
contract](../../docs/agents/staging-agent.md) for the exact identity, configuration,
private credential-file pointer and serialized login helper.

## Gmail staging acceptance and return to fake

Use the existing private staging configuration; do not rerun the secret generator to change mail mode. After the normal owner/MFA closure and gate-held drain, stop the app with the admitted release operator. Prepare the selected existing `app.env` with `configure-defaults.py --environment staging --mode smtp` and a private allowlist override, or use a trusted private editor inside the root-owned configuration directory. Preserve its database URL, signing/MFA keys and every unrelated setting. Change only these mail settings: `MAIL_DELIVERY_MODE=smtp`, `MAIL_FROM=juegamuchachon@gmail.com`, matching `SMTP_USERNAME`, the privately supplied Gmail app password as `SMTP_PASSWORD`, and a comma-separated `SMTP_RECIPIENT_ALLOWLIST` of exact owner-approved real test recipients. Staging SMTP refuses an absent allowlist and fixture/reserved recipient addresses. Do not put values in shell command arguments/history, reports, issues, logs, a repository file or the image. Replace the candidate atomically on the same filesystem, retaining root ownership and mode0600, then start the selected immutable release through the normal operator. Configuration changes do not rebuild or select a different image.

Gmail uses its full sender address, an app password, required authentication and certificate/hostname-verified STARTTLS on `smtp.gmail.com:587`. Delivery has a ten-second total deadline and no automatic retries. A configured mode or successful TCP connection does not establish authentication or received mail. During an authorized bounded staging window, verify actual received Spanish seven-day verification, resend, dedicated password recovery and email-change messages, the visible sender, staging-only HTTPS links and once-only/expired-link behavior. Keep only redacted timing/result evidence and the exact source/image/mode. Never record message URLs, login tokens, recipient credentials, recovery codes or SMTP secrets. The approved staging ceiling is 100 real account-message attempts per UTC day across verification and recovery, including failures and uncertain delivery. Each recipient also shares one attempt per minute and five per rolling hour across account purposes. Production sending volume remains deferred; no Gmail quota or inbox-delivery SLA is promised.

Synthetic benchmark, acceptance and restore fixtures require fake delivery. Keep their existing fake-adapter guards; never relax them to exercise real SMTP or add fixture/stress addresses to the allowlist. The isolated restore Compose app additionally forces fake mode and remains on its internal-only database network even if source staging is temporarily configured for SMTP. Run those fixture journeys in a separate fake-mail configuration window. Tests and the generic staging verifier never contact real inboxes.

The owner's historical staging-unblock amendment permitted initial staging deployment and human QA with fake mail. The historical fake-mail unblock does not waive the genuine mailbox-proof policy in spec #27. Final-artifact received verification/resend/reset evidence remains required by ticket #44. The generic verifier and operational release confirmation do not prove SMTP delivery. Production remains dormant until the owner approves the exact tested artifact and separately authorizes promotion. At that later promotion, privately provision a separately named production Gmail app password. Staging defaults to fake. Historical fake/manual `confirmed_at` values do not prove mailbox ownership; affected accounts retain credentials and history but must complete genuine verification before competitive, financial or admin admission. After an authorized SMTP window, atomically restore `MAIL_DELIVERY_MODE=fake`, remove its unneeded SMTP password/allowlist/username, restart through the normal drained operator procedure, and remove/revoke unneeded staging app passwords. Later staging SMTP canaries require an explicit bounded window, private staging credentials and approved recipients, then return to fake. The dormant production environment example is preparation only; this work adds no production deployer, workflow, activation or live production mail.

## Owner access after the password cutover

Use the existing owner password at `/users/log-in`; login remembers the browser automatically for fourteen days. After a fresh bootstrap, accept the displayed terms once at `/users/onboarding`, then complete dedicated verification in that same freshly authenticated browser. Existing owner passwords, MFA, recovery state and historical account/financial records are preserved. Never reset or reprovision them merely to complete QA.

The old `Juegamuchachon.Staging.QA` access-link handoff is retired. Its compatibility entry points return `access_links_retired` without issuing tokens, starting services, writing artifacts or altering accounts. Old `/users/log-in/:token` URLs and token-login POSTs no longer grant access; do not use an old private access artifact. There is no release mailbox. Credential presence does not authorize a target operation or mail-mode change.

Genuine proof for a real owner address requires separately authorized actual SMTP verification. Fake mail and historical/manual confirmation cannot establish that proof. Already verified accounts continue ordinary password access during mail outages; pending players can browse and use enabled Práctica. Passwordless legacy accounts deliberately request `/users/verification`, confirm genuine purpose-only proof, then separately request `/users/forgot-password` to choose their password. Verification never logs in or resets a password. Keep all emailed credentials and MFA artifacts private; preserve only redacted acceptance evidence.

### Finish the owner's browser setup

The pending owner completes actual declarations and confirmation through the normal password-login and dedicated verification flow described above. No extra promotion or initial password-selection step is needed after private bootstrap. `Release.promote_owner/1` remains a separate explicit legacy operator path for an already-confirmed account; it is not used by this bootstrap.

In the owner's browser, visit `/admin`, prepare Authenticator, add the displayed key to the owner's Authenticator app, enter its current code and privately save the eight once-shown recovery codes. No Google API key or OAuth setup is needed. The single “Iniciar sesión” action automatically keeps the normal persistent cookie.

Routine administration remains approved for a fixed fourteen days from successful fresh authentication plus MFA. Automatic day-seven session renewal preserves that original deadline; logout, password/role/MFA changes or recovery can end it sooner. A new explicit login needs a new Authenticator challenge. New grants, enrollment/recovery and sensitive account settings retain their shorter freshness checks. Genuine proof is recorded only by the dedicated SMTP-origin verification protocol. The separate bounded acceptance window still establishes received final-artifact mail; historical fake/manual confirmations are not promoted during migration.

### Private game incidents

Game incident recording is independent of benchmark flags and game availability.
The release uses `GAME_INCIDENT_DIR` (default
`/var/lib/juegamuchachon/incidents` in staging/production). Compose binds only
`${STAGING_DATA_DIR}/incidents` to that path; the rest of the application root
remains read-only. Provision the host leaf as UID/GID `10002:10002`, mode `0700`;
segments are `0600`. Existing hosts need this same narrowly scoped directory
before the new Compose selection. Keep it outside release/container directories
so replacement and deployment retain reports. Missing/unsafe/unwritable storage
safely disables recording; it must not block boot, authentication, gameplay or
settlement. This design does not authorize production deployment.

One supervised journal is the sole writer. It retains safe `game-incident-v1`
JSONL observations for up to seven days, prunes every ten seconds and on writes,
and caps all report segments together at 50,000,000 bytes (oldest segments first,
at most 512 segments). An export immediately excludes expired records. No
credentials, session/CSRF/context tokens, emails, usernames, raw traffic, DOM,
URLs, exception messages or stacks belong in these records. Browser observations
are untrusted observations; they never establish a match result or a root cause.
Browser `observed_at_ms` is **server ingestion** time, explicitly identified by
`time_basis`; browser `duration_ms` is local elapsed time within that diagnostic
connection/run. Do not subtract server/browser clocks as network latency.

Retrieve through existing private operator access with the release's **eval**
command, without starting an application or another journal. For example, inside
the already selected app container as its ordinary UID10002:

```elixir
{:ok, events} = Juegamuchachon.Diagnostics.Journal.read(
  match_id: "<saved-match-uuid>", limit: 200, max_bytes: 65_536
)
IO.puts(Jason.encode!(events))
```

`run_id:` selects an opaque diagnostic run instead; omit filters only for a small
retained export. Defaults are 200 records/65,536 JSON bytes; hard maxima are 1,000
records/1,000,000 bytes. Read-only inspection scans at most 50 MB of inspected
segment bytes and never prunes or writes. It returns `:storage_unavailable` for
missing/unsafe storage. For local code, use `mix run --no-start`, **not** the
E2E `run` wrapper, which deliberately starts an application. The `auth_start`
records precede match selection; use the socket ID linked by match stages to
retrieve their corresponding diagnostic `run_id`, without using account/session
identifiers.

`RELEASE_DISTRIBUTION=none` stays enforced. Release eval runs in a separate VM;
it cannot call live in-process `Journal.export/1` or `trace_window/3`. Those
functions are internal/test helpers, not deployed operator transports.

To open a detailed window without restarting a game, run the typed helper through
existing private server access **as app UID10002**, using release **eval**:

```elixir
{:ok, receipt} = Juegamuchachon.Diagnostics.Control.request_trace(
  "<saved-match-uuid>", 30_000, 120)
IO.puts(Jason.encode!(receipt))
```

This returns `status="queued"`, not proof of activation. A second no-start eval
reads `{:ok, status} = Juegamuchachon.Diagnostics.Control.status()`; confirm its
`sequence` matches the receipt, `result="applied"` and `run_id` matches the
requested run. `active_until_ms` describes the last applied window. Rejections
have fixed reason codes. The current server snapshot trace uses the saved match
UUID as its diagnostic `run_id`; browser context IDs remain correlation keys.
No helper starts an application, Repo or second journal.

The live writer polls one fixed request slot once per second under
`GAME_INCIDENT_CONTROL_DIR` (default `/tmp/jm-game-incident-control`). This app-owned
0700 tmpfs namespace and its0600 published files are separate from the durable
report directory and its50MB cap; no new mount is needed. Only versioned trace
JSON up to1024 bytes is accepted. A fresh per-Journal nonce, exact increasing
sequence and5-second request TTL reject replay, stale boot and delayed requests.
Unpublished abandoned staging files expire too. At most four requests/minute can
activate bounded windows; an active window cannot be renewed. Existing limits
remain30,000ms/120events,64 concurrent windows and shared10 trace events/second.
Unsafe paths, symlinks, wrong ownership/permissions and IO failures disable the
control path safely; they do not interrupt recording, authentication or games.
Never enable distribution, a public debug route or extra privileges for this.
Reporting is best-effort: a 256-message queue, 250-events/second journal budget,
HTTP 100/second plus 30/minute per account and browser 20/minute/60 per mounted
reporter bound overload. A reporting failure is never retried recursively.

### Room operator ceiling

`ROOMS_CAPACITY_LIMIT` is a nonsecret server setting: an integer from 1 to 100,
default `4`. It bounds administrator aggregate and per-game room allowances;
invalid values stop configuration loading. Set a deliberate override through the
selected environment's normal app configuration, never through the owner/SMTP
credential-default helper. A higher value enables configuration, not a claim of
measured game capacity. No deployed environment is changed by this documentation.

New configuration starts with aggregate allowance 4, two rooms per actual public
game, and at most six seats per ordinary offer. Existing administrator values,
including an aggregate 2, are preserved by forward migration. Conflicts with an
explicit lower operator ceiling are displayed; they are never silently raised.
Rebulú and ¡Qué Bolas! replenish offers (up to each game's allocation, initially 2)
through the existing one-second room poll when their integrations, competitive
runtime and platform/per-game competitive modes are enabled and capacity is free.
Both games count toward the public allocation sum: Rebulú 3 plus ¡Qué Bolas! 2
requires aggregate allowance and operator ceiling at least 5. Four rooms/24 places
describes the initial two-game allocation, not a limit on registered accounts,
browsing, local Práctica or all logged-in visitors.
Pending settlement/refund retains room capacity. Only committed settlement,
refund or waiting cancellation releases it; replacement copies current validated
terms, while offered/running/historical conditions keep their saved meaning.
