# Ticket #40 — independent integration review

Reviewed [ticket #40](https://github.com/loldlm1/juegamuchachon/issues/40), the [approved local ticket](../../tickets/manual-qa-improvements/13-admin-juegos-workflow.md), specification, relevant ADRs and [worker evidence](issue-40.md). The immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker `59fb0b1b8c9b9e30ad7aa8f7206cca91e40633c3` contained the completion-time integration `e9a8d638e49209ee32d91e08c585e66f2c98e883`. It merged without conflicts as `c79519d15bf4882840c28db7c0adf0fdc4e316dd`.

## Independent review

No blocking correctness, security or scope findings. Applied ECC security-review and verification-loop guidance. No implementation fix or additional TDD cycle was required; ECC remains the sole selected TDD provider. Independently inspected the worker's local RED/GREEN logs: the focused target compiled and executed, failed only for the missing Juegos heading and catalog availability (**10/12 passed**), then passed **12/12** after implementation.

- Juegos retains the existing administration navigation and guarded HTTP settings routes. Labeled capacity/participant, entry/commission and rule groups preserve form field names and correction values. The two human-readable rule choices match the supported 90- and 10-second contracts, and the published start explanation matches the existing fixed two-player minimum and 180-second deadline.
- Catalog state uses the existing virtual staging example and availability checks: production/development cannot expose the fixture, competition additionally requires the runtime, and practice remains independent. Saved catalog flags cannot publish the custom game. Mode admission switches remain distinct from actual game availability. No new publishing, room-opening, outcome, balance or award control was added.
- Existing strict request shapes, field/value bounds, fixed fee-version validation, request-size/rate limits, CSRF and private response headers remain unchanged. Hiding the fixed fee version does not bypass server validation. Settings fetch/write retains the singleton gate followed by locked fresh owner/MFA authorization; revoked role/session, stale proof, expiry and actual recovery races remain covered. Existing connected-event and navigation authorization hooks are unchanged.
- Future-offer changes preserve waiting quotes and running contracts. Capacity reduction and competition disablement still cancel only excess waiting rooms, release their reservations and receiving allowance, and preserve running commitments until normal settlement. Practice disablement blocks new launches while already downloaded practice can continue locally. No domain, schema, dependency, authentication or settlement implementation changed.
- The owned HTTP MFA helper checks status and content type without a whole-private-response assertion dump. Both sensitive browser files disable screenshots/traces/video, set the automatic-snapshot guard supported by the installed Playwright 1.64.1 implementation, clear matcher ARIA error context, and retain credential/code redaction without weakening assertions. The inspected worker artifact directory contained only `test-results/.last-run.json`.

## Merged validation

Commands ran at source merge `c79519d15bf4882840c28db7c0adf0fdc4e316dd` in the integration checkout, using `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_merge40` and pinned Node 24.16.0.

```sh
bin/mix-local compile --warnings-as-errors
MIX_ENV=test bin/mix-local compile --warnings-as-errors
bin/mix-local test \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  test/juegamuchachon_web/admin_room_settings_concurrency_test.exs \
  test/juegamuchachon_web/admin_mode_draining_test.exs \
  test/juegamuchachon_web/mode_draining_concurrency_test.exs \
  test/juegamuchachon_web/admin_mfa_test.exs \
  test/juegamuchachon_web/admin_lifetime_test.exs \
  test/juegamuchachon_web/admin_inspection_test.exs
bin/mix-local format --check-formatted
node --check test/e2e/admin_room_settings.spec.ts
node --check test/e2e/admin_mode_draining.spec.ts
git diff --check e9a8d638e49209ee32d91e08c585e66f2c98e883..HEAD
git diff --exit-code worker/spec27-issue40 HEAD -- lib test
```

Result: **66/66 PostgreSQL tests passed**, zero failures, 53.4 seconds, seed 876306. Development/test compilation with warnings as errors, whole-project formatting, both browser-file syntax checks and diff checks passed. No standalone TypeScript typechecker is configured or claimed. Local regression log: `/tmp/jm-merge40-regression.log`.

Read-only review and the authorized Git merge preceded the heavy-slot grant. Crossed coordination messages allowed part of this already-running regression to overlap #34's browser startup. On notification, no new heavy check started; the coordinator directed this existing run to finish. It passed without resource/setup or timing failures. Formatter and syntax checks ran only after a fresh grant confirmed #34's browser process had exited. No duplicate regression was justified by the successful run.

Independently inspected `/tmp/jm40-coverage.exs` and `/tmp/jm-issue40-regression.log`. The worker driver uses OTP `:cover.compile_beam/1` and `:cover.analyse/3`, excludes generated line zero and deduplicates executable source lines. It prints source/raw results without exporting a coverdata artifact; these are reused worker measurements from its pre-format regression, not a new merged coverage run:

| Module | Source coverage | Raw module coverage |
| --- | --- | --- |
| `AdminRoomSettingsController` | 34/37, 91.89% | 37/50, 74.00% |
| `AdminRoomSettingsHTML` | 30/31, 96.77% | 30/43, 69.77% |
| Unchanged `Admin.RoomSettings` | 47/55, 85.45% | 47/64, 73.44% |

Gaps are the template module line, defensive/default domain fallbacks and controller unsupported-request or post-authorization race fallbacks. These scoped counts do not establish overall application coverage. The unchanged 80% application gate remains required at #44.

The merged implementation and tests exactly match the reviewed worker. Inspected its managed browser log and assertions: **2/2** passed, including actual 90-second running-match settlement/draining and the 390px future-versus-frozen quote, invalid-correction and negative-authorization journey. Its asset build and syntax checks passed. No conflict, changed ticket behavior or unresolved browser concern justified repeating these long unchanged journeys. These are worker results against integration `e9a8d63`; they precede #34's shared-layout changes and do not replace final assembled UI acceptance.

Local ticket acceptance is satisfied. Final combined Standards/Spec review, assembled application coverage/UI checks and separately authorized target acceptance remain coordinator/#44 work. No deployment, real mail, owner reset, production activation or final target-branch merge was performed.
