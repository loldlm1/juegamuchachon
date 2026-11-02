# Ticket #38 — private administrator overview and user inspection

Scope: [GitHub #38](https://github.com/loldlm1/juegamuchachon/issues/38), [approved ticket](../../tickets/manual-qa-improvements/11-admin-user-overview.md), [specification](../../specs/manual-qa-improvements.md). Started from `bb5f05f`; immutable specification review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.

## Behavior

- Resumen, Usuarios and Juegos share a restrained section navigation. Existing administrator landing, catalog and future-room configuration routes remain available.
- Overview reads account counts, actual available/reserved balances, original recharge/withdrawal request statuses and match statuses. Completion/release child records are not extra payment requests; nominal operation amounts and incoming payout headroom are not summed as owned funds.
- Usuarios supports case-insensitive literal username/email substring search and exact account ID, at most 160 characters/640 bytes. Pages contain at most 20 accounts, ordered by ID with a forward cursor and return to the first page. NUL, malformed and oversized search input is rejected before SQL. IDs/cursors are bounded to positive signed 64-bit integers; input is parameterized and SQL wildcard characters are escaped.
- Authorized detail shows stable ID, public username, private email, role, actual verification state, registration/terms facts and separate available/reserved chapitas. Absent wallets remain absent and display zero with “Sin saldo creado.”
- Inspection reads existing rows directly. It never invokes wallet initialization, payment processing, settlement or replay. Private selection excludes password/token/MFA material. Monetary display uses the integrated `Money.format/1` and truthful simulated-credit wording.
- Movement/source history remains #39; Juegos control changes remain #40. No arbitrary balance editing, bulk export or administrative action-history subsystem is added.

## TDD and validation

ECC `tdd-workflow` was the sole implementation cycle, replacing delegated Matt TDD. Ordinary ticket commit only; no checkpoint commits. Commands use `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_38` and the isolated worker checkout.

| Check | Actual evidence |
| --- | --- |
| Initial RED | `bin/mix-local test test/juegamuchachon_web/admin_inspection_test.exs`: 11 executed, 10 intended missing summary/routes/control failures. One separate fixture setup failure exposed the existing disabled MockControl gate; the test now explicitly enables the isolated fixture policy and restores it afterward. No production guard changed. |
| Initial GREEN | Same command: **11 tests passed**, 0 failures. |
| State preservation | Public inspection of missing wallets and a saved pending match leaves user, wallet, operation, ledger, match and participation snapshots unchanged. Actual public pending recharge/withdrawal and failed withdrawal/release fixtures prove separate available/reserved/headroom handling and request counting. |
| Authorization | Anonymous/player/MFA-pending entry denied. Connected search events, detail refresh and parameter navigation deny revoked role, session and MFA credential version. Existing no-store/no-referrer HTTP boundary retained. |
| Input and isolation | Empty search, 23 matching accounts across bounded pages, case-insensitive identifiers, literal wildcard/injection-looking strings, malformed/oversized parameters, invalid/missing IDs and other-account exclusion covered. |

Policy wording regression: `bin/mix-local test test/juegamuchachon_web/admin_inspection_test.exs:106` failed as intended because the test-verification note was still visible under a runtime policy that denies synthetic proof. The note now follows the existing policy; the same file passes **12/12** tests, including truthful pending detail and SMTP-provenance verification.

Admin regression: `bin/mix-local test test/juegamuchachon_web/admin_inspection_test.exs test/juegamuchachon_web/admin_mfa_test.exs test/juegamuchachon_web/admin_lifetime_test.exs test/juegamuchachon_web/admin_recovery_test.exs test/juegamuchachon_web/admin_room_settings_test.exs test/juegamuchachon_web/admin_mode_draining_test.exs --cover --export-coverage issue38` passed **59/59**. Test-environment `compile --warnings-as-errors`, project `format --check-formatted` and `git diff --check` passed.

Exported Erlang coverage was analyzed both at module level and by actual source lines (excluding generated line 0):

| Module | Source lines | Raw module coverage |
| --- | --- | --- |
| `Admin.Inspection` | 31/32, 96.88% | 73.81% |
| `AdminComponents` | 10/10, 100% | 45.45% |
| `AdminLive.Index` | 20/22, 90.91% | 57.14% |
| `AdminLive.Users` | 30/33, 90.91% | 65.22% |
| `AdminLive.UserDetail` | 27/29, 93.10% | 64.29% |

Uncovered source paths are defensive non-map input, post-hook authorization race fallbacks, malformed/unknown event fallbacks and the nil timestamp fallback. No project threshold was altered. This focused export is not a whole-application coverage claim; assembled coverage remains the coordinator/#44 gate. The same 59-test command was rerun after merging #33 and after the final input fix, exporting `issue38-final`: **59/59 passed**, with the source/raw coverage figures above unchanged. Both development and test `compile --warnings-as-errors`, the full formatter check and `git diff --check` passed on that final source.

## Final integration and browser evidence

- Feature commit `fc79d59` was merged with accepted #33 source `72592e9` in worker merge `1eaa2f2`, then reconciled with its integration evidence at worker merge `5731c1e`. The router and current account/browser helpers merged cleanly; password registration, normal password login and dedicated verification remain intact. The old public magic-login route remains absent.
- Pinned Node 24.16.0 with `ERL_FLAGS='+S 4:4'`: `bin/mix-local assets.build` passed. `env -u BASE_URL E2E_DATABASE=juegamuchachon_e2e_spec27_38 E2E_PORT=4038 npm run test:e2e -- test/e2e/admin_inspection.spec.ts` passed **1/1** (32.4-second case, 1.1 minutes total). This actual browser journey performs password signup/login, dedicated local proof, owner promotion/MFA enrollment, Resumen, empty and case-insensitive private email search, detail of an absent wallet, refresh, ordinary-player denial and Juegos navigation. No screenshot, trace or video was retained.
- Final review found an additional malformed-input boundary after that browser pass: embedded NUL caused PostgreSQL error `22021`. `bin/mix-local test test/juegamuchachon_web/admin_inspection_test.exs:231` confirmed the intended RED. A single validation guard rejects NUL before SQL; both HTTP query and connected submit cases pass in the final **59/59** regression. The normal browser journey preceded this input-only guard; final positive/negative search behavior is covered by the merged-source public LiveView suite.
- Local validation is complete for this slice. Final assembled coverage, all-ticket browser QA and target acceptance remain #44/coordinator work. No dependency, schema, hook or deployment configuration changed.

## Scoped security review

Every new LiveView uses the existing `AdminAuth` mount/event/parameter hooks. The read context separately calls `Admin.with_verified_session` in a transaction holding the established authorization rows, so an untrusted client-selected target ID never grants authority. Queries are parameterized, selected private fields are restricted and no new write endpoint exists. Browser artifacts are disabled for the MFA/search journey; failure messages redact credential paths and MFA material. Automated fixture identities and mail remain isolated; no raw defaults, deployment, real SMTP, owner reset or external message was used.
