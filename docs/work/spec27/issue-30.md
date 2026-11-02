# Ticket #30 — one-time terms

Scope: [#30](https://github.com/loldlm1/juegamuchachon/issues/30), [approved ticket](../../tickets/manual-qa-improvements/03-one-time-terms.md), [ADR 0008](../../adr/0008-registration-verification-and-consent.md). Original review baseline: `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`; worker started from integration `d68fd80`.

## Behavior

Signup and pending-owner completion expose one unchecked checkbox and readable simulated-credit terms. Revised text has version `2026-11-02`; first consent records that displayed version and the controlled server clock once. Historical version/time/adult timestamps remain unchanged; new consent creates no adult or mailbox proof. Repeat completion cannot update consent or credentials. Existing accounts retain access after the current terms version changes.

All consent checks (account/admin, game session SQL, room reconciliation, staging handoff and benchmark verification) require the saved version/time, independent of the current version or adult timestamp. PostgreSQL's actual `users_declarations_or_pending_owner` constraint was inspected before replacing it. The migration changes only that constraint, preserves the exact pending-owner exception and performs no data updates. Its rollback intentionally refuses incompatible new adult-null accounts instead of fabricating declarations or deleting accounts. Browser/operator fixtures now follow the actual checkbox flow.

## TDD and verification

ECC `tdd-workflow` exclusively replaced delegated Matt TDD; routine ticket commits only. Commands use `ERL_FLAGS='+S 4:4'` and `MIX_TEST_PARTITION=spec27_30`.

- Intended RED: `bin/mix-local test test/juegamuchachon_web/account_journey_test.exs test/juegamuchachon_web/owner_onboarding_test.exs test/juegamuchachon_web/terms_journey_test.exs test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon/staging/qa_test.exs`: **48 tests, 11 expected failures** (two checkboxes, adult proof written/required, historical-version rejection across account/wallet/room/game/helper). An initial concurrent cold-build warmup hit database creation contention; this setup failure is excluded from RED evidence.
- Same focused target GREEN: **48 passed**, after correcting one additional test fixture schema-name typo. PostgreSQL migration down/up was exercised on the isolated database before the final focused pass.
- Public HTTP/LiveView/Channel checks cover truthful timestamps, injected fields, signup/completion, old-version access and connected room/game predicates, simulated recharge/withdrawal, revoked/anonymous/unconfirmed access, and password-bearing owner MFA/role/session deadline plus nonzero balance/ledger preservation.
- Independent read-only design/security review found no blocker. Its owner-fixture and empty-version consistency suggestions were incorporated. Existing session locks, freshness, mailbox confirmation, role, MFA and fixed deadline checks remain in force. No deployment, SMTP mode, real mail or verification-policy changes.

Integration-tip merge, final coverage, browser journeys, format/build and final diff checks are in progress. Whole-release and target-artifact acceptance remain #44 responsibilities.
