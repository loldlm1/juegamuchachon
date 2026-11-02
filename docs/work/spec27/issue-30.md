# Ticket #30 — one-time terms

Scope: [#30](https://github.com/loldlm1/juegamuchachon/issues/30), [approved ticket](../../tickets/manual-qa-improvements/03-one-time-terms.md), [ADR 0008](../../adr/0008-registration-verification-and-consent.md). Original review baseline: `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`; worker started from integration `d68fd80`.

## Behavior

Signup and pending-owner completion expose one unchecked checkbox and readable simulated-credit terms. Revised text has version `2026-11-02`; first consent records that displayed version and the controlled server clock once. Historical version/time/adult timestamps remain unchanged; new consent creates no adult or mailbox proof. Repeat completion cannot update consent or credentials. Existing accounts retain access after the current terms version changes.

All consent checks (account/admin, game session SQL, room reconciliation, staging handoff and benchmark verification) require the saved version/time, independent of the current version or adult timestamp. PostgreSQL's actual `users_declarations_or_pending_owner` constraint was inspected before replacing it. The migration changes only that constraint, preserves the exact pending-owner exception and performs no data updates. Its rollback intentionally refuses incompatible new adult-null accounts instead of fabricating declarations or deleting accounts. Older images still impose adult/current-version gates and therefore are not behaviorally compatible with new consent rows; #44 must evaluate artifact compatibility explicitly. Browser/operator fixtures now follow the actual checkbox flow.

## TDD and verification

ECC `tdd-workflow` exclusively replaced delegated Matt TDD; routine ticket commits only. Commands use `ERL_FLAGS='+S 4:4'` and `MIX_TEST_PARTITION=spec27_30`.

- Intended RED: `bin/mix-local test test/juegamuchachon_web/account_journey_test.exs test/juegamuchachon_web/owner_onboarding_test.exs test/juegamuchachon_web/terms_journey_test.exs test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon/staging/qa_test.exs`: **48 tests, 11 expected failures** (two checkboxes, adult proof written/required, historical-version rejection across account/wallet/room/game/helper). An initial concurrent cold-build warmup hit database creation contention; this setup failure is excluded from RED evidence.
- Same focused target GREEN: **48 passed**, after correcting one additional test fixture schema-name typo. PostgreSQL migration down/up was exercised on the isolated database before the final focused pass.
- Public HTTP/LiveView/Channel checks cover truthful timestamps, injected fields, signup/completion, old-version access and connected room/game predicates, simulated recharge/withdrawal, revoked/anonymous/unconfirmed access, and password-bearing owner MFA/role/session deadline plus nonzero balance/ledger preservation.
- Independent read-only design/security review found no blocker. Its owner-fixture and empty-version consistency suggestions were incorporated. Existing session locks, freshness, mailbox confirmation, role, MFA and fixed deadline checks remain in force. No deployment, SMTP mode, real mail or verification-policy changes.

## Integration and final checks

Latest integration `e1567eb` (including #28 and #31) merged cleanly as `f8bcff4`. The first integrated full run reported **484/485 passed, 85.41% coverage** and found one inherited #28 fixture assumption: the MFA recovery case requested a second account email during the recipient cooldown. At the coordinator's direction, that case now advances its existing test clock exactly 60 seconds before the next deliberate message, retaining every MFA assertion and staying inside the 300-second recovery grant. This is an integration-test correction, not a mail-budget exception or terms behavior. Focused recovery/onboarding rerun: **12 passed**.

- `MIX_ENV=test bin/mix-local compile --warnings-as-errors`, dev `bin/mix-local compile --warnings-as-errors`, and `MIX_ENV=test bin/mix-local format --check-formatted`: passed.
- Isolated `bin/e2e-mix assets.build`: passed with pinned Node 24.16.0 / npm 11.13.0. Python operator verification script compiles; changed acceptance/restart JavaScript parses with `node --check`; `git diff --check` passes.

- Final `bin/mix-local test --cover`: **485 passed, 0 failures; 85.53% overall**, above the project 80% gate. Changed eligibility modules: Accounts.User **93.88%**, Rooms **94.88%**, Games **96.30%**. OwnerOnboardingHTML is **58.33%** in ExUnit (its confirmation rendering is exercised by the separate browser journey); Staging.QA is **70.27%**, with release-VM/IO fallback paths unexercised here. No coverage threshold was weakened.
- Browser command: `E2E_DATABASE=juegamuchachon_e2e_spec27_30 E2E_PORT=4030 E2E_INTERNAL_FIXTURE=1 npm run test:e2e -- test/e2e/account.spec.ts test/e2e/owner_bootstrap.spec.ts test/e2e/username.spec.ts test/e2e/wallet.spec.ts test/e2e/rooms.spec.ts test/e2e/game.spec.ts test/e2e/practice.spec.ts` with pinned Node and `BASE_URL` unset: **14 passed**, no skips/retries. Readable terms, one unchecked signup/owner checkbox, normal confirmation/MFA, account repeats, multiplayer reconnect/results, practice isolation, room readiness, username validation and simulated recharge/withdrawal passed. Sensitive browser artifacts are disabled in these journeys.

No standalone frontend type/lint command is configured. Whole-release and target-artifact acceptance, cross-image compatibility and actual bounded mail receipt remain #44 responsibilities; this ticket performs no staging deployment or SMTP operation.
