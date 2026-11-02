# Ticket #29 independent integration review

Reviewed [ticket #29](https://github.com/loldlm1/juegamuchachon/issues/29), its [acceptance criteria](../../tickets/manual-qa-improvements/02-verification-and-practice-access.md), [protocol](../../accounts/email-verification.md) and [worker evidence](issue-29.md). Immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. The reviewed ticket delta is integration `a69e103f7fa6c7340b9ab943c929786615ce399d` to worker `54d45d79389d2ac9bb08e5d68846e2892d2898a4`.

Independent ECC security review found no blocking correctness, security or scope finding. No implementation fix or new RED/GREEN cycle was needed; the worker's actual ECC TDD evidence remains linked above. The clean integration branch received a non-fast-forward merge at `c1b3246650f8e09a9249b33e5101e213c3aa8919`, preserving #41 ancestry and payout behavior.

## Reviewed guarantees

- Separate SHA-256-stored verification credentials bind purpose, account and current email, reject the exact seven-day expiry and future issuance, and consume outstanding proof once under the account lock. Inspection does not mutate state; confirmation grants no login/reset authority. Password-bearing accounts require their own fresh normal session.
- Explicit email-change confirmation rechecks current session/authentication, account ID and current-address context. It retains the new address's proof provenance and invalidates all old-address email credentials. Owner credentials, MFA, role and historical facts are preserved.
- The additive migration never backfills proof from `confirmed_at`. SMTP provenance remains distinct from the reserved synthetic protocol, which staging gates by owned fixture identity, enabled fixture controls and current Local/Test delivery; production rejects synthetic proof. Existing genuine proof survives mail failure without an admission bypass.
- HTTP, connected LiveView, socket/Channel, context and direct SQL gates use explicit proof. Pending authenticated users retain environment/mode-gated browser-local practice with no wallet or participation effects.
- Deliberate issuance uses the existing persistent recipient/global budgets; transport occurs outside account locks. Failed sends remove only the new credentials and preserve earlier valid proof. Transitional registration sends separate access/verification credentials in one budgeted message; #33 owns access-link retirement.
- Public token input is bounded, POST retains CSRF, confirmation pages use private/no-store/no-referrer headers, sensitive parameters are filtered, and token-bearing paths are excluded from request-line logs. No secret/configuration/lockfile changes were introduced by integration.

## Integration verification

Executed on the merged code with `MIX_TEST_PARTITION=spec27_merge29 ERL_FLAGS='+S 4:4' bin/mix-local` and the existing isolated PostgreSQL service. The heavy test slot was serialized; no browser or full-coverage workload overlapped.

- `compile --warnings-as-errors`: passed.
- `format --check-formatted`: passed.
- Focused `test`: **260 passed, 0 failures**, seed `788590`, 106.5 seconds. Targets: `accounts_test`, `email_proof_test`, verification HTTP/concurrency, practice/account journeys, bounded account mail, account settings, page controller, owner onboarding/bootstrap, admin MFA/recovery/lifetime/mode/room settings, room readiness/context/LiveView/concurrency, game transport/runtime, settlement/context/concurrency, all benchmark suites and staging QA. These checks exercise the changed SQL predicates and preserve versioned #41 settlement behavior.
- Pinned Node 24.16.0 `node --test test/benchmark/acceptance_{bootstrap,boundaries,client,owner_observer,readiness,restore}.test.mjs`: **22 passed, 0 failures**.
- Node syntax checks for `deployment/acceptance/bootstrap.mjs`, `test/probes/match-restart.mjs` and `test/probes/wallet-restart.mjs`: passed.
- `git diff --check a69e103..HEAD`: passed. Main checkout was clean before integration and after the checks. No standalone TypeScript typecheck or lint script exists; no dependencies changed.

## Evidence limits

This integration review did not repeat browser journeys, whole-application coverage, dependency audits or operational restart drills. Worker evidence records 14 distinct passing browser journeys and clean npm/Hex audits. Its coverage measurement was **85.88% at `9ce904e` with 505/506 passing**; the sole stale copy assertion was subsequently corrected and passes in the merged 260-test run. That measurement predates #41 reconciliation and is not a full-pass or current combined-branch coverage claim.

Final assembled coverage and final-artifact received verification/resend/reset mail remain #44 requirements. No deployment, real mail, application SMTP activation, owner reset or final main merge was performed. The coordinator owns the shared record/GitHub update and dependent-ticket scheduling; the main checkout and test slot are released after this evidence commit.
