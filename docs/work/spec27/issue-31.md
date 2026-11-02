# Issue 31 — fixed public usernames

Source: [ticket #31](https://github.com/loldlm1/juegamuchachon/issues/31), [T04](../../tickets/manual-qa-improvements/04-public-usernames.md), [approved specification](../../specs/manual-qa-improvements.md). Worker: `worker/spec27-issue31`. Immutable review baseline: `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.

## Behavior and boundaries

- Add nullable `citext` usernames for existing accounts, a case-insensitive unique index and database ASCII format constraint. Registration and authenticated completion enforce 3–20 ASCII letters/digits/underscores; chosen spelling is preserved. Account/session locks make legacy selection once-only and concurrent conflicts return a form error.
- `/users/username` changes only the current session owner's username. Passwords, roles, MFA/recovery credentials, session deadlines, confirmation, consent, wallets and history remain intact. Existing owner provisioning remains compatible with a missing username.
- Competitive admission and room/game sessions recheck persisted username completion. Existing financial/admin eligibility and practice rules are unchanged. A legacy participant with a reservation is guided to completion; historical results remain readable.
- Game and result labels resolve the frozen roster's stable account IDs to usernames. Missing historical names display `Jugador`; no email or participant-number label is used. No public account lookup endpoint was added, and accounting/outcome identifiers remain unchanged.
- Ordinary account, benchmark, browser and acceptance/probe fixtures now supply usernames. Future password-login cutover, email-proof policy and ranking implementation remain their own tickets; ranking must exclude accounts without usernames.

## TDD and verification

ECC `tdd-workflow` was the sole implementation/test cycle, replacing delegated Matt TDD. No additional checkpoint commits were selected.

| Guarantee | Evidence |
| --- | --- |
| Reject missing/invalid names and case conflicts without creating a replacement account | Intended RED: `bin/mix-local test test/juegamuchachon_web/username_journey_test.exs:8` executed and failed because empty username registration redirected successfully; 0/1 passed, 4 excluded. Production code was unchanged before this failure. |
| Preserve legacy identity, credentials, MFA/session deadlines, funds and history; require completion only for competition | `username_journey_test.exs` and `game_transport_test.exs` cover authenticated HTTP/LiveView/Channel workflows with real PostgreSQL. |
| Resolve simultaneous choices safely | `username_concurrency_test.exs`: independent PostgreSQL backends race a shared mixed-case name and distinct choices for one account; exactly one request succeeds. |
| Preserve access to completion for an existing reserved participant | Second intended RED: 5/6 journey tests passed; existing room redirected to `/users/log-in` instead of `/users/username`. The fix rechecks the normal session before choosing completion vs login. |
| Public labels stay private through game/results and historical fallback | Authorized HTML/LiveView and Channel assertions check usernames, no private email, and generic legacy fallback. Game browser assertions cover labels after reload. |

All Mix commands used `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_31`, the existing `bin/mix-local` environment loader and the worker's own build/dependency cache.

- First complete GREEN: **153 passed**, covering username journeys/concurrency, game transport, accounts/account journeys/limits/user LiveViews, rooms/practice, owner onboarding/bootstrap and benchmark contexts. Command: `bin/mix-local test test/juegamuchachon_web/username_journey_test.exs test/juegamuchachon_web/username_concurrency_test.exs test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon/accounts_test.exs test/juegamuchachon_web/account_journey_test.exs test/juegamuchachon_web/account_limits_test.exs test/juegamuchachon_web/live/user_live test/juegamuchachon_web/rooms_journey_test.exs test/juegamuchachon_web/practice_journey_test.exs test/juegamuchachon_web/owner_onboarding_test.exs test/juegamuchachon/owner_bootstrap_test.exs test/juegamuchachon/benchmarks`.
- Final focused GREEN after the reserved-participant fix and wording polish: **29 passed**: username journey/concurrency, game transport, room journey and room readiness LiveView suites. Shared username validation and one room recovery redirect helper keep the implementation small; no further refactor was needed after GREEN.
- `MIX_ENV=test bin/mix-local compile --warnings-as-errors`, `MIX_ENV=test bin/mix-local format --check-formatted`, `git diff --check`: **PASS**.
- `bin/e2e-mix assets.build`: **PASS**, pinned Node 24.16.0; own generated assets.
- `node --test test/benchmark/acceptance_bootstrap.test.mjs`: **4 passed**.
- Browser verification: **7 passed** in 2.3 minutes: `npm run test:e2e -- test/e2e/account.spec.ts test/e2e/username.spec.ts test/e2e/game.spec.ts`, using pinned Node 24.16.0, `E2E_DATABASE=juegamuchachon_e2e_spec27_31`, `E2E_PORT=4031`, `E2E_INTERNAL_FIXTURE=1`, managed local server and fake delivery.
- `bin/mix-local hex.audit`: **PASS**, no retired/advisory packages. `npm audit`: **PASS**, 0 vulnerabilities.

Setup failures are distinct from RED: cold dependencies were compiled locally; an initial game-label test missed `require Phoenix.LiveViewTest` and was corrected before the complete GREEN run. Neither is counted as an intended behavior failure.

## Scoped security review and gaps

Manual review checked session ownership/revocation, account-before-token lock ordering, database uniqueness, bounded and CSRF-protected POSTs, fixed-name immutability, escaped rendering and no public private-account lookup. Owner/MFA/session and financial-preservation tests passed. Username choice grants no mailbox proof or role. Coordinator's independent scoped review reported no security finding and requested the applied player-facing wording polish.

Whole-application coverage was not measured by this worker; coordinator's pre-change baseline was 458 passing at 85.13%, and final assembled coverage remains #44 evidence. No standalone TypeScript checker is configured. Restart/remote acceptance probes were updated for the required registration field but were not executed here. No deployment, real email, SMTP activation, raw `.envrc` access, owner reset or final main merge occurred.

Integration reconciliation: fast-forwarded to integration tip `91036b4f0e0188741eda44e6729858623c3b9df6` before committing; intervening commits only update the shared execution record, so no application recheck was needed solely for that merge. Original review baseline remains unchanged.
