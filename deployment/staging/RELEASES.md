# Identified staging releases

The complete-core rehearsal baseline A2 was built off-host from `c7b6fba30688a69eee1466e30ef5d04381f319c3`, a descendant of accepted core `1849c2d5c05f9e1fa82e2974ec02a5aea7127bd3` with only migration-manifest tooling corrections. Its immutable OCI manifest/image ID is `sha256:28aa44c40ffed07c5471d8ac20bdf14dddc5ef8b234e36914c6b853651178c42`, config digest `sha256:6add004e15c46eaa962a3dc94e3fd3748e8b733bef3354a6fb5324dfdce86bc0`, and sixteen-migration schema fingerprint `d6e365b1572b7f70515bc05023b2f3b0754304752331040ad2bf97ec7519eefd`. This documentation checkpoint changes no executable application/configuration or migration; it records build identity, not a claim of completed image compatibility or staging acceptance.

These tools are staging-only preparation. T17 acceptance still requires actual A → B → A, trusted HTTPS, owner MFA, latest financial data, interruption timing and cleanup on the target. No production operation, VPS build, registry publication, distribution port or daily job is enabled.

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

## Install and select

Install `release.py` beside `manage.sh`, Compose, Caddy, initializer and `proxy_context.py` in `/opt/juegamuchachon/staging`. Install the admitted `compatibility.json` root-owned 0600. Create root-owned 0700 `incoming/` and `/var/lib/juegamuchachon/staging/releases`. Preserve private environment keys, exact proxy context, PostgreSQL, certificates and latest backup; do not regenerate them.

The atomic root-owned `releases/state.json` is the sole image-selection authority. Caller `APP_IMAGE`, `COMPOSE_*`, remote Docker context and old `release.env` cannot select another image/project. Docker is explicitly local. A legacy app must already be stopped before initial managed activation; no old image becomes fallback automatically.

The restore clone uses this same authority. `release.py image` emits only the exact verified current image; optional `image sha256:...` validates a pinned retained known-good identity. Restore `prepare` captures current identity in a private clone `selection.env`, and `start` revalidates it. A stage switch cannot silently make the clone boot legacy `release.env`; unknown/evicted images fail. Stop/status/remove only use the pinned lexical identity and never start another app.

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

Rollback admits only retained known-good A with the same migration contract and uses the same gate-held drain. Check A against newest B-era auth/financial data, record last successful old health to first successful new health, and confirm actual target verification again. An unhealthy candidate preserves the prior known-good selection/artifact without claiming it is running. If safe candidate abort cannot be established, status remains explicitly failed/unknown rather than a false rollback success.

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
