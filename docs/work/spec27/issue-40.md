# Issue 40 — Juegos settings workflow

Scope: [ticket #40](https://github.com/loldlm1/juegamuchachon/issues/40), [approved local ticket](../../tickets/manual-qa-improvements/13-admin-juegos-workflow.md), [specification](../../specs/manual-qa-improvements.md). Worker started from integration `e9a8d63`; original review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.

## Behavior and boundaries

- Juegos uses the existing administration navigation and guarded settings routes. Capacity/participants, entry/commission and supported rules have separate labeled groups. Rule choices describe the actual 90- and 10-second matches; fixed commission-version submission remains server-validated without becoming an ordinary editable setting.
- The catalog shows the actual gated staging example and unavailable custom game using existing Catalog APIs. Runtime availability and admission permissions remain distinct. Controls cannot publish a game, create an offer or select outcomes.
- Existing strict field allowlists, capacity/amount bounds, request-size/rate limits, CSRF, private response headers and locked fresh owner/MFA authorization remain unchanged. Entry, fee, participants and rules affect future offers; capacity reduction and mode disablement retain waiting cancellation/reservation release and running-match commitments.

## Validation evidence

ECC `tdd-workflow` is the sole implementation cycle, replacing delegated Matt TDD; no checkpoint commits. ECC e2e testing, security review and verification guidance applied. Commands use the isolated worktree, `MIX_TEST_PARTITION=spec27_40`, `ERL_FLAGS='+S 4:4'` and pinned Node 24.16.0. No dependency or lockfile changes.

- Intended RED: `bin/mix-local test test/juegamuchachon_web/admin_room_settings_test.exs` compiled and ran **12 tests: 10 passed, 2 failed**. Failures were the missing Juegos heading and missing catalog availability. No production code changed before that run.
- Focused GREEN: the same target passed **12/12**.
- Expanded PostgreSQL regression passed **66/66** in 43.1 seconds, covering room settings and authorization races, capacity/mode draining and its races, existing MFA/lifetime protection and administration inspection. The command below instruments only the selected modules for source coverage; it does not change the application-wide threshold.
- Whole-project `bin/mix-local format --check-formatted`, development/test `compile --warnings-as-errors`, `assets.build`, Node `--check` for both changed browser specs and `git diff --check` passed.
- Managed browser command below passed **2/2 in 3.7 minutes**. The draining case took 2.4 minutes and the mobile future-quote case 41.9 seconds. No browser failure or production follow-up fix was needed. This run includes all final scoped implementation and formatting changes against integration `e9a8d63`; #34's shared interface changes were not integrated yet.

```sh
env -u BASE_URL E2E_INTERNAL_FIXTURE=1 \
  E2E_DATABASE=juegamuchachon_e2e_spec27_40 E2E_PORT=4030 \
  npm run test:e2e -- test/e2e/admin_room_settings.spec.ts test/e2e/admin_mode_draining.spec.ts
```

The 390px browser journey enters through Juegos, finds the labeled groups and truthful catalog states, updates exact entry/fee/rules, preserves the connected player's original reservation and quote, sees different future-offer conditions, corrects an inline invalid amount without losing other entries, rejects over-capacity/forged economic requests and denies ordinary-player administration. The draining journey disables competition, cancels the waiting room, releases its reservation, preserves the running match, independently disables new practice while downloaded practice finishes, verifies winner/loser prize/net/fee and exact balances, then reopens modes without reviving cancelled rooms.

```sh
MIX_ENV=test bin/mix-local run --no-start /tmp/jm40-coverage.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  test/juegamuchachon_web/admin_room_settings_concurrency_test.exs \
  test/juegamuchachon_web/admin_mode_draining_test.exs \
  test/juegamuchachon_web/mode_draining_concurrency_test.exs \
  test/juegamuchachon_web/admin_mfa_test.exs \
  test/juegamuchachon_web/admin_lifetime_test.exs \
  test/juegamuchachon_web/admin_inspection_test.exs
```

The local driver uses OTP `:cover.compile_beam/1` and `:cover.analyse/3`, deduplicates executable source lines and excludes generated line zero. Initial source/raw measurement before formatting:

| Module | Source lines | Raw coverage |
| --- | --- | --- |
| `AdminRoomSettingsController` | 34/37 (91.89%) | 37/50 (74.00%) |
| `AdminRoomSettingsHTML` | 30/31 (96.77%) | 30/43 (69.77%) |
| `Admin.RoomSettings` (unchanged) | 47/55 (85.45%) | 47/64 (73.44%) |

Gaps are the template's module line, defensive/default domain fallbacks and the controller's unsupported request or post-authorization race fallbacks. These are focused measurements, not whole-application coverage. The assembled 80% application gate remains unchanged.

The browser quote assertions replace old raw rule-version text with the already integrated #42 public duration labels, retaining entry, percentage, player limits and frozen-versus-future quote checks. These are locator/content compatibility updates, not a change to economic expectations.

## Security and remaining limits

The owned HTTP MFA setup helper checks status/content type before using the private body, avoiding whole-response status-failure dumps. Both owned sensitive browser specs disable screenshots/traces/video, set the pinned Playwright 1.64.1 automatic-snapshot guard and clear per-error ARIA context alongside credential/code redaction. Failures and behavior assertions remain intact.

No deployment, real mail, production activation, owner credential reset or final merge occurred. Final assembled application coverage and target acceptance remain #44/coordinator work.

Final reconciliation: integration remained `e9a8d63`; merging `spec/27-manual-qa-improvements` reported already up to date. The scoped diff contains only the settings controller/template, owned HTTP/browser tests and this record. #34's final shared-layout navigation/contrast checks and #44's assembled checks remain pending outside this ticket. Next action: independent review/integration into the existing specification branch.
