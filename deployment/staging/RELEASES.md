# Identified staging releases

The complete-core rehearsal baseline A2 was built off-host from `c7b6fba30688a69eee1466e30ef5d04381f319c3`, a descendant of accepted core `1849c2d5c05f9e1fa82e2974ec02a5aea7127bd3` with only migration-manifest tooling corrections. Its immutable OCI manifest/image ID is `sha256:28aa44c40ffed07c5471d8ac20bdf14dddc5ef8b234e36914c6b853651178c42`, config digest `sha256:6add004e15c46eaa962a3dc94e3fd3748e8b733bef3354a6fb5324dfdce86bc0`, and sixteen-migration schema fingerprint `d6e365b1572b7f70515bc05023b2f3b0754304752331040ad2bf97ec7519eefd`. This documentation checkpoint changes no executable application/configuration or migration; it records build identity, not a claim of completed image compatibility or staging acceptance.

These tools are staging-only preparation. The historical same-policy T17 acceptance required actual A → B → A, trusted HTTPS, owner MFA, latest financial data, interruption timing and cleanup on the target. No production operation, VPS build, registry publication, distribution port or daily job is enabled. Spec27 uses the forward-only transition below; historical A → B → A receipts cannot admit this release.

## Build and admit off-host

Wait for accepted T10 recovery and T19 instrumentation/operator/driver integration. Build two fresh clean committed descendants of that accepted security/financial source with `deployment/build-release.sh OUTSIDE_REPOSITORY_DIRECTORY`. A reviewed documentation-only B change gives a distinct immutable source while retaining the same code/schema. Legacy T16/T18 images are not compatible rollback candidates for this core.

The manifest binds source, Docker29 OCI manifest image ID, config digest, archive hash/bytes, and every migration's filename/content SHA. The staging ownership label aids scoped cleanup. `RELEASE_DISTRIBUTION=none` remains unchanged; operator files are excluded from the app image.

Test both actual images against one isolated staging-equivalent database, including latest credential/MFA state and replay of existing financial identities. Only after those checks pass, create private nonsecret local evidence JSON with `environment: "staging"`, `source_revisions: [A,B]`, the shared `schema_sha256`, and `checks: {"auth_mfa":true,"financial_replay":true,"schema_data":true}`. Use actual values, not placeholders or invented results:

```sh
python3 deployment/staging/compatibility.py --floor ACCEPTED_CORE_REVISION \
  --evidence LOCAL_ACTUAL_EVIDENCE.json --output /tmp/compatibility.json \
  /tmp/artifact-a/manifest.json /tmp/artifact-b/manifest.json
```

Admission verifies clean committed source, accepted ancestry, exact migration file hashes, identical schema sets and supplied evidence bound to those revisions/schema. It does not run or manufacture compatibility tests. Unknown migration compatibility is refused. Rollback runs forward idempotent migration/startup only; it never reverses a migration or restores database data.

Issue #26 introduces one explicitly reviewed exception: the pending-owner declaration expansion, pinned by migration filename, contents and the original sixteen-migration schema in `release.py`. Use `--pending-owner-expansion` only after actual retained-old → new → retained-old image rehearsals prove authentication/MFA, financial replay and data preservation with the expanded schema. Supply the exact `migration_expansion` object in the evidence; include every retained identity (at most four artifacts). The resulting format-two contract permits retained images on the original or reviewed expanded schema and requires the new image's full expanded schema. It rejects changed old migrations, unrelated additions and implicit mismatch overrides. Install the matching reviewed operator and contract together under the existing release lock, preserving state, data and keys. An image rollback keeps the expansion; it does not run the migration down or invent consent for a pending owner.


## Spec27 forward-only admission

Spec27 changes genuine mailbox proof, terms-only consent and highest-score payout contracts. An old binary must not run against these policies/data even when it can read the SQL schema. Format three admits only `spec27_accounts_and_payouts_forward_v1`: the exact seventeen-migration base `371707b07d6370f55617e813cbafbe4ba50c1027e3e3920b993b153f42c4d466`, five filename/content-pinned additions in `SPEC27_FORWARD`, and final twenty-two-migration schema `86396dfb1088d0e02bcbf79298d6f8393990851b8b57a70a68b488f26f77fda0`. New/repair sources must descend from unchanged review baseline `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.

Only the three exact historical source/image/config/schema tuples recorded for `1c2fb9c`, `ca74d41` and `22ad261` may bypass that ancestry test. They are retention records, never executable candidates. Their committed migration hashes and full supplied manifests are still validated. The selected transition predecessor is specifically `1c2fb9cb1205faafeb9d2952ce34906c2ff7228d`; another old selection is refused. Inventory actual state and all images first. Preserve `state.json`, historical known-good facts and private keys; never reset state or lower the baseline to the historical branches' common ancestor.

Build the final clean committed artifact off-host. Rehearse the actual predecessor image → actual new image on owned synthetic fake-mail data, preserving account/password/MFA/recovery/session facts, legacy/pending account shapes, exact old payout receipts and financial operation identities. Migrate without a second running application, exercise the new normal account/financial workflows and restart, and prove historical start/rollback/restore rejection. Do not execute an unsafe old image after migration. These local tests do not prove genuine mailbox receipt or authorize target actions.

The redacted evidence JSON is itself the detailed report. It must contain `environment: "staging"`, the exact `SPEC27_FORWARD` object as `transition`, and `artifacts` in manifest argument order using `artifact_identity`: `source_revision`, `docker_image_id`, `image_config_digest`, `schema_sha256`, `archive_sha256`, `archive_bytes`. For each nonhistorical target in that order, `rehearsals` contains its full `predecessor` and `target` identities, nonempty redacted `measurements`, and these boolean checks only: `old_auth_mfa`, `migration_data`, `new_auth_mfa`, `financial_replay`, `restart`, `old_execution_denied`. Mark a check true only from actual successful phase evidence. A repair artifact needs its own matching actual-image rehearsal. Admission hashes the entire report and verifies the supplied results; it does not generate them.

```sh
python3 deployment/staging/compatibility.py --spec27-forward \
  --floor b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c \
  --evidence ACTUAL_FORWARD_REPORT.json --output /tmp/compatibility.json \
  PREDECESSOR_MANIFEST.json RETAINED_MANIFEST_1.json RETAINED_MANIFEST_2.json FINAL_MANIFEST.json
```

The two-to-four-artifact bound remains. Install this reviewed operator and its exact contract together under the existing release lock in the separately approved stopped/drained target window. Installing format three durably excludes historical execution immediately, including before any migration. Do not revert to an old contract/operator to recover; that would remove the policy boundary. Normal `start`, `rollback`, `image` (default and explicit pinned ID), `confirm`, and defensive backend startup all enforce it.

A migration/start/health failure keeps the new selection unconfirmed. Successful guarded abort records `stopped_forward_failure`; failed abort records `failed_active_state_unknown`. A crash after durable selection may leave `awaiting_verification`. Re-inventory the actual immutable container and database. `stop` can handle an unhealthy selected unconfirmed process by identity without pretending its health passed. Closed admissions, terminal room/match/participant accounting, restricted database role and the held settings gate remain mandatory. Unknown state is not successful execution. A later restart of an already known-good forward image preserves that historical fact: successful guarded abort records `stopped_forward_failure`, failed abort records `startup_state_unknown`, and ordinary `start` retries only after the process is stopped and the full schema passes its guard.

For the stopped, unconfirmed forward selection, only the original seventeen versions plus an ordered prefix of the five reviewed additions may be drained and resumed. Holes, extra versions and missing base versions are rejected. `activate` without a candidate resumes that same admitted selection after rechecking identity and drain; it never retires itself or starts historical code. All twenty-two versions are required before application startup/health acceptance. Known-good normal restarts require the full schema. File/rename/directory-sync failure prevents migration from starting without durable new selection.

```sh
/opt/juegamuchachon/staging/manage.sh status
/opt/juegamuchachon/staging/manage.sh stop       # guarded recovery; failure remains explicit
/opt/juegamuchachon/staging/manage.sh activate   # retry the selected unconfirmed forward artifact
```

If the same artifact cannot recover, leave it safely stopped. After scoped retirement cleanup, prepare a new reviewed contract admitting existing retained records and one independently rehearsed repair artifact within the four-artifact limit. Install under the same lock, then use normal `import` and `activate`. Import refuses a running/unconfirmed selection until a guarded `stop` has established the stopped phase. Confirm only after actual target checks. This is a fix-forward route, not an image rollback or data restoration result.

## Install and select

Install `release.py` beside `manage.sh`, Compose, Caddy, initializer and `proxy_context.py` in `/opt/juegamuchachon/staging`. Install the admitted `compatibility.json` root-owned 0600. Create root-owned 0700 `incoming/` and `/var/lib/juegamuchachon/staging/releases`. Preserve private environment keys, exact proxy context, PostgreSQL, certificates and latest backup; do not regenerate them.

The atomic root-owned `releases/state.json` is the sole image-selection authority. Caller `APP_IMAGE`, `COMPOSE_*`, remote Docker context and old `release.env` cannot select another image/project. Docker is explicitly local. A legacy app must already be stopped before initial managed activation; no old image becomes fallback automatically.

The restore clone uses this same authority. `release.py image` emits only the exact verified current image; optional `image sha256:...` validates a pinned retained known-good identity that the installed contract still permits to execute. Restore `prepare` captures current identity in a private clone `selection.env`, and `start` revalidates it. A stage switch cannot silently make the clone boot legacy `release.env`; unknown/evicted images and spec27 historical images fail before clone migration or app startup. Stop/status/remove only use the pinned lexical identity and never start another app.

The pending trusted-proxy topology transition remains a separately reviewed stopped-app operation. Inspect actual Docker networks/routes before selecting the persistent exact gateway/subnet. There is no default CIDR or automatic conflicting-network recreation. Final target acceptance must check configured/actual/pinned gateway agreement and real HTTPS/socket forwarding-header forgery with unchanged quotas; local source tests are insufficient.

Validate size locally, then transfer only one admitted `manifest.json` and `image.tar.gz` into private `incoming/`. Import caps the archive at 128 MiB and decompressed validation at 512 MiB, preserves 512 MiB reserve plus expansion space, checks config/source/digests/platform/distribution, loads locally and inspects exact identity. It removes the archive after successful import. At most four scoped images may exist during replacement: current, two previous and one candidate.

```sh
/opt/juegamuchachon/staging/manage.sh import
/opt/juegamuchachon/staging/manage.sh activate
/opt/juegamuchachon/staging/manage.sh status
```

Initial legacy → A has no eligible legacy rollback. On failure fix forward or leave safely stopped/unknown as reported. Startup validates proxy context, reserves gateway, starts staging DB, migrates/seeds, verifies role/schema and starts the app. Internal health must match exact source/staging and a working database. New selection remains `awaiting_verification`, not known-good merely because a process started.

## Drain, verify and roll back

Through the normal fresh owner/MFA HTTP form close both competitive admissions and new Práctica requests. T15 cancels waiting rooms with only their entry/headroom released; finite running matches finish and settle normally. Saved-but-unsettled/interrupted work is not drained. T10's durable `financial_receipt.decision="refunded"` plus `refunded_at` is terminal. Pending uncertain simulated payments remain durable and are neither required terminal nor falsely released.

`activate`, `rollback` and `stop` poll snapshots without holding the gate while normal play/settlement needs it. The final mutation-free normal SQL transaction locks the existing settings row and rechecks closed flags, exact migrations/restricted staging role and terminal room/match/participant financial decisions. It holds the gate through app stop, so a competing mode re-enable cannot race the shutdown. This is deliberately not `BEGIN READ ONLY`: PostgreSQL `FOR UPDATE` needs a normal transaction. No new app VM, endpoint, runtime/recovery worker or RPC starts.

Same-transaction lock heartbeats detect loss of the PostgreSQL holder even if Docker/psql remains alive. Open modes, unknown schema or drain timeout refuse stop/selection. App stop has a 60-second wall bound and 30-second container grace; gate hold is bounded at 75 seconds with a 90-second PostgreSQL idle fallback. The gate is released before DB stop. Child process groups/output and the full 900-second CLI have bounds. A lost gate during stop records `shutdown_state_unknown`, preserves selection and avoids a false completed deployment or DB stop. Inspect real container/financial state before retrying.

After selecting B, independently verify trusted HTTPS/access, accounts/MFA, latest financial replay/data and compatibility. Write root-owned private target evidence JSON with exact `image_id`, `revision`, `schema_sha256`, and `checks: {"https":true,"access":true,"accounts_mfa":true,"financial_replay":true,"compatibility":true}` only for actually successful checks. `confirm` binds the evidence and rechecks loaded identity/current DB-backed health; it is an explicit trusted operator attestation, not a fabricated automated test.

```sh
/opt/juegamuchachon/staging/manage.sh confirm /opt/juegamuchachon/staging/verification.json
/opt/juegamuchachon/staging/manage.sh rollback KNOWN_GOOD_A_SOURCE_REVISION
```

For the historical format-one/two contracts, rollback admits only retained known-good A with the same migration contract and uses the same gate-held drain. Check A against newest B-era auth/financial data, record last successful old health to first successful new health, and confirm actual target verification again. Under those historical contracts an unhealthy candidate preserves the prior known-good selection/artifact without claiming it is running. Format three instead preserves the new unconfirmed forward selection as described above. If safe candidate abort cannot be established, status remains explicitly failed/unknown rather than a false rollback success.

## Retention and unused state

Retain current plus at most two actual known-good previous images and one pending/retiring candidate. Clean retirement before importing another. `discard` removes only an unused verified candidate. `cleanup` removes recorded retirement, or up to three explicitly supplied exact legacy staging image IDs after repository/source ownership and all container references are checked.

```sh
/opt/juegamuchachon/staging/manage.sh cleanup
/opt/juegamuchachon/staging/manage.sh discard
# Optional transition cleanup after A is verified:
/opt/juegamuchachon/staging/manage.sh cleanup sha256:EXACT_LEGACY_ID
/opt/juegamuchachon/staging/manage.sh stop
```

Any running/foreign reference blocks image deletion. Only stopped app containers in this exact staging project without persistent mounts can be removed. Database/gateway containers and volumes/data/certificates/backups are excluded. There is no blanket prune, force-delete, recursive filesystem cleanup or VPS build cache. Existing rotating logs and CPU/RAM limits stay unchanged. Operator interruption can leave one bounded unrecorded loaded candidate or stale atomic metadata candidate; re-inventory exact IDs before retry/explicit cleanup. Never infer successful activation from incomplete state.

Leave app/DB stopped when unused; keep protected gateway and latest backup. Before T19 restore normal owner-MFA policy to 2 rooms × 12 players, entry 1000, provisional fee 1500 bps, canonical rules. After T17 fixtures are terminal/clean, start a fresh VM with fresh benchmark run UUID on the same final image and verify its active collector window/two empty match slots before admissions. Do not consume/reset T19's bounded cohort during T17 or change production-equivalent caps.

## Snake forward expansion (spec46)

The original format-four family admits `spec46_snake_forward_v1`. It retains the spec27 policy
boundary and strengthens the source floor to accepted main
`fca48744c6aab723843178d94300b40856eb6285`. The base is the exact final spec27
22-migration schema; additions010000–050000 are filename/content pinned in
`SPEC46_FORWARD`, producing the exact27-migration schema. Changed old migrations,
unrelated additions, prefix holes and unknown versions remain inadmissible.

The sole cutover predecessor is final spec27 source59023d5, with the exact
source/image/config/schema/archive tuple pinned in the operator. The earlier
three spec27 historical tuples remain retention-only. Installing this contract
immediately denies all predecessor start/image/rollback/restore execution. An
already-running exact predecessor can still be inspected and stopped under the
original closed row1 admission gate; it is never restarted after expansion.
Preserve state.json, known-good history, all keys and owner/MFA facts.

Use `compatibility.py --spec46-forward --floor
fca48744c6aab723843178d94300b40856eb6285` with the same complete actual-image
report shape and checks as format three, with the exact `SPEC46_FORWARD`
transition and artifact identities. Every new/repair image needs its own
predecessor→target rehearsal. The two-to-four artifact bound, archive validation,
restricted database role, held drain gate, partial-forward retry, guarded abort
and explicit stopped/unknown failure phases are unchanged. A known-good target
requires the full27 versions before restart; only an unconfirmed selected target
may resume the exact22 base plus an ordered prefix of the five additions.

`SNAKE_STAGING_ENABLED=true` is a separate default-off staging-only capability
for the fixed assembled snake. It does not enable the runtime, master gate,
selected child competition mode or Práctica. Production stays dormant even if the
flag is copied. Development food/clock initializers remain test-only; use real
clock/input for immutable staging-image evidence. Complete local rehearsal with
`SPEC46_LOCAL_REHEARSAL=1 node deployment/acceptance/spec46-local.mjs
ACTUAL_TARGET_MANIFEST.json PRIVATE_REDACTED_REPORT.json`; it creates only owned
synthetic fake-mail containers, loopback HTTPS and an ephemeral database, and
cleans only its labelled resources. This local operation is not target admission,
release/deployment permission,12-player capacity evidence or cash activation.

## Combined Snake and administrator amendment

`SPEC46_ADMIN_FORWARD` is a second exact format-four family,
`spec46_snake_admin_forward_v1`. It preserves the original22-migration base,
original five Snake migration hashes, immutable spec46 review floor and all
four historical tuples. It additionally pins only
`20261104010000_allow_multiple_administrators.exs` SHA256
`6880223cdb7cd9a2f604b348c9c254c44bea5aa441f49b9ef2b9e4e5732b13a6`,
producing exact28-migration schema
`448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1`.
The original `--spec46-forward` continues to admit only the original27 family;
use mutually exclusive `--spec46-admin-forward` for this combined candidate.
Unknown transitions, changed migrations and cross-family schemas fail closed.
Historical binaries remain retention-only even before migration; partial
recovery allows only the exact22 base plus an ordered prefix of these six
additions. Known-good startup requires the entire28-migration schema.

Build a new immutable combined artifact and perform its own actual predecessor
preservation rehearsal before admission. Original990/f9 receipts do not identify
this new image. Run the explicit local combined mode with private paths:

```sh
SPEC46_LOCAL_REHEARSAL=1 node deployment/acceptance/spec46-local.mjs \
  --spec46-admin-forward ACTUAL_COMBINED_MANIFEST.json PRIVATE_REHEARSAL.json
```

This mode keeps the old account/MFA/financial replay and game checks, adds a
separate staging technical administrator through bounded private stdin and
ordinary terms/TOTP, proves idempotent owner/agent preservation and restart,
then removes only the labelled local agent and normal owned fixtures. It never
removes the persistent target agent. Follow [the staging-agent contract](../../docs/agents/staging-agent.md)
for target configuration and persistent private credentials. Install the new
operator and exact admitted contract together under the existing release lock;
all prior drain, backup, identity, resource and target-verification requirements
remain in force. Admission itself does not execute compatibility tests.

## Steering0.2 current28 → new29 admission

`--spec46-steering-forward` selects the separate exact `SPEC46_STEERING_FORWARD`
family. It pins current source `7a9642fd0caa9e2b5b0253f0f916e2641621b55a`, its
image/config/archive tuple and its full28-migration base. The sole addition is
`20261104020000_allow_snake_steering_offers.exs`, SHA256
`7f0f83ddc316261cd9981351ab7b9a788fbf26a832ad5e250ca3ad8e8aa84b66`, producing
schema29 `95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e`.
The immutable source floor remains `fca48744c6aab723843178d94300b40856eb6285`.
All earlier family objects/selectors and historical tuples retain their original
identities. Historical artifacts cannot execute; no28 binary runs against29.

Admission still requires a separately measured actual7a/schema28→candidate29
preservation report bound to both immutable artifacts and all existing forward
checks. Source tests and historical990/f9/7a receipts do not provide that proof.
Two-to-four-artifact admission, exact retained history, role/schema checks,
archive/storage limits, drain/backup/time bounds and one-way recovery remain.

The currently unconfirmed7a selection may import an independently admitted29
candidate only after guarded stop establishes `stopped` or
`stopped_forward_failure`, the exact pinned predecessor identity remains selected,
no app is running, both admissions are closed, and the held financial drain guard
observes exactly the28 versions. Import does not confirm7a. Activation retains it
as unconfirmed retirement metadata. Other historical/unconfirmed selections,
partial/extra schemas and active/unknown phases retain their existing refusals.
A selected unconfirmed29 image may recover only from exact28 or exact29; normal
known-good29 restarts require all29 versions.

```sh
SPEC46_LOCAL_REHEARSAL=1 node deployment/acceptance/spec46-local.mjs \
  --spec46-steering-forward ACTUAL_NEW_MANIFEST.json PRIVATE_REHEARSAL.json
```

This new local mode genuinely seeds fractional historical operations on the
exact590/schema22 image, upgrades and starts actual7a/schema28, and only then
captures the admission preservation baseline. It completes ordinary owner and
independent-agent password/terms/TOTP, a real saved0.1 match, and retained sessions
before the actual28→29 transition. It verifies exact whole/fractional replay,
history, a real30-second0.2 match, Práctica, same-image restart, and owned cleanup.
Its owned mode0700 incident bind belongs to service10002:10002 and survives both
same-container restart and container replacement. A synthetic storage sentinel
is identified as such; live checks use bounded read-only `Journal.read/1`.
`SPEC46_FULL_BASELINE=1` additionally runs the unchanged real N12/300-second game
and360-second host capture. Target acceptance remains a separate required check.
