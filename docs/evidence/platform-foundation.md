# Platform foundation execution evidence

Source: approved specification #1 and its 20 child tickets. The canonical execution status and immutable review base are recorded in [the project plan](../plans/platform-architecture-discussion.md#execution-record). The [ticket manifest](../tickets/platform-foundation/manifest.json) records the execution DAG.

## Handoff verification — 2026-11-01

- Live parent and all 20 child bodies match the published SHA256 hashes; all are open and ready for agent work, with no comments.
- All 31 native blocker edges match the manifest; there are no outside prerequisites. T01 is the only initial frontier.
- Approved untracked planning documents reviewed before the first application change. No worker worktrees existed before their integration-branch commit.
- No application test, browser acceptance, staging deployment, restore or workload result is claimed by the planning handoff.

## Acceptance ledger

User amendment during execution: external staging email delivery and an operator-owned real inbox check are deferred. Confirmation/recovery behavior and isolated mail tests remain required. T16/T20 must report external delivery as deferred, not passed.

| Tickets | State | Evidence / prerequisite gate |
| --- | --- | --- |
| T01 / #2 | Integrated; focused acceptance passed | `3abf549`: 7 ExUnit tests, browser smoke, local CSS/JS build; final cumulative coverage gate remains open |
| T02 / #3 | Integrated; acceptance passed | `6ce6e99`: 141 ExUnit / 4 integrated browser tests pass, 86.19% coverage; review findings resolved |
| T03 / #4, T04 / #5, T16 / #17 | Ready | T02's integrated acceptance passed; external T16 mail criterion explicitly deferred by user |
| T05–T15 / #6–#16, T17–T20 / #18–#21 | Waiting | Follow the manifest; unlock only after integrated prerequisite acceptance |

## TDD and verification

Record each behavior, test target, actual RED and GREEN results, coverage and gaps here as implemented. Infrastructure setup failures do not count as RED. Operational evidence must name the tested staging artifact and environment; local tests cannot stand in for required staging acceptance. Production activation remains outside authorization.

### T01 — catalog (integrated acceptance at `3abf549`)

- Journey: browse a persistent Spanish catalog, distinguish unavailable modes, and reject attempts to launch an unpublished game.
- Runtime: Elixir 1.20.5 / OTP 28.5.0.8; Phoenix 1.8.16, LiveView 1.2.13, Plug 1.20.3, Plug Crypto 2.2.1. Local isolated PostgreSQL 18.6, pinned image `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
- RED: `bin/mix-local test test/juegamuchachon_web/controllers/page_controller_test.exs` executed with missing Spanish content / 404 instead of unavailable-mode rejection: 0/2 passed. Added persistence guarantee then executed the same target: 0/3 passed, including missing `Catalog` behavior. Four Spanish fallback response assertions also executed and failed against the generated English responses.
- GREEN: the same catalog target passed 3/3, including persisted defaults, repeated nonsecret seeding and database-backed rendering. `bin/mix-local test` passed all 7 tests, including translated error responses. `MIX_ENV=test bin/mix-local compile --warnings-as-errors` passed for the application.
- Browser RED: isolated worker on `c53f6dc` executed the catalog smoke: 1 failed, expected `es-VE`, received `en`. Same smoke GREEN on `0508d4f`: 1 passed. Strengthened smoke additionally verified JavaScript/CSS HTTP 200 and no browser page/console errors: 1 passed. After merge into integration `3abf549`, `npm run test:e2e` passed 1/1 in 27.2 seconds and `bin/mix-local test` passed 7/7. `npm ci --ignore-scripts --no-fund` passed with audit 0 vulnerabilities.
- Asset build: the generated standalone Tailwind executable exited 132 on the local CPU, which lacks SSE4.2. The supported npm CLI at the same Tailwind 4.3.3 and daisyUI 5.5.20 versions passes real CSS/JS builds. The immutable dependency lockfiles and repeatable browser launcher are integrated from isolated worker commit `1143e1c`. No version downgrade or weakened acceptance was used.
- Independent review: restored the generated hidden-attribute handling for disconnect notices after finding a CSS visibility regression, translated the close label, and reran all 7 tests successfully at `efb911b` before integration. The future connected account browser journey must also exercise disconnect rendering.
- Initial coverage: `bin/mix-local test --cover` ran 7 passing tests but exited 3 because measured overall coverage was **33.17%**, below the unchanged 80% target. Much of the unused generated form/component and framework scaffolding is not exercised by the first journey. This is an outstanding final verification requirement, not a passing coverage claim or a waived threshold. Do not add artificial tests merely to inflate it.
- Initial PostgreSQL port configuration and dependency compilation failures were infrastructure setup failures, excluded from RED evidence. Upstream dependencies emit some Elixir 1.20 type/deprecation warnings during fresh compilation; application warnings-as-errors passed.

### T02 — accounts (accepted at `6ce6e99`)

- Journeys: register with current terms and explicit 18+ declaration; confirm email, log in/out, recover through a single-use email link, manage only the current account, and deny unconfirmed play. Test mail is isolated; external staging email remains explicitly deferred.
- RED: `bin/mix-local test test/juegamuchachon_web/account_journey_test.exs` first executed 0/2 passing against missing routes, then 0/5 against generated auth missing consent, Spanish UI and eligibility. Subsequent executed public-workflow reproducers exposed HTTP 302 instead of quota 429; unlimited connected email-link requests; missing terms page; malformed-token and direct-password-change exceptions; token URLs and raw test session credentials in debug logs. Infrastructure/undefined-module failures while integrating the separate limiter are excluded from behavioral RED evidence.
- GREEN: after merging limiter `d3a339c` via `524153e` and wiring connected guards at `f46618b`, `bin/mix-local test` passed **136/136**. These include 11 focused limiter cases, registration/consent validation, confirmation and token reuse, malformed requests, unconfirmed play, recent-auth password gates, logout/session invalidation and token-log rejection. Generated auth regression tests were preserved and their presentation assertions translated with the Spanish UI.
- `MIX_ENV=test bin/mix-local compile --warnings-as-errors`, formatting and diff whitespace checks passed. `bin/mix-local test --cover` passed at **86.09% overall** (Accounts 98.00%, UserAuth 98.15%, AccountGuards 82.76%, RateLimit 92.86%, AccountLimits 100%). The earlier cumulative coverage gap is resolved; later changes must retain the 80% gate. Unused generated component/macro branches remain the largest coverage gap.
- Browser RED on `385b01e`: 3/3 failed on missing Spanish registration and English expired-link feedback. Worker is verifying normal registration/confirmation, logout/recovery/token replay and independent account settings through the dev-only isolated mailbox, without real delivery or fixture-account shortcuts. Final GREEN and integrated rerun are pending.
- Rate limits are bounded to one application instance and reset on process restart. No shared/distributed limiter is claimed. PostgreSQL remains the authority for account/session data; ordinary request logging remains enabled while token-bearing paths and SQL parameter logging are suppressed. Query timing telemetry is retained.
- Independent security/correctness review is in progress. No T03/T04/T16 prerequisite is treated as satisfied before that review and browser acceptance finish.

Final acceptance:

- Review found that connected LiveView debug mount logs still emitted the raw session map. A connected settings `live/2` test reproduced the credential disclosure; shared LiveViews now use `log: false` while retaining telemetry (`bdabb05`).
- Review also found stale connected settings handlers raising `MatchError`. A controlled server clock refactor retained all 137 tests; advancing it 21 minutes reproduced both email/password event crashes. Both now navigate to Spanish reauthentication without mutation/crash (`0c9d28e`), with 139 passing tests. Additional otherwise-valid role/stale-terms tampering and old-session invalidation after recovered password replacement brought the suite to **141 passing tests** (`6ce6e99`). The reviewer confirmed both findings resolved, with no remaining concrete blockers.
- Browser worker `5ae8644` passed all 3 account journeys. After merge `af796cf`, the complete browser suite passed **4/4 in 41.5 seconds**: catalog/assets, normal registration/consent/local-mail confirmation, logout/consumed-link rejection/email recovery, Spanish invalid/expired-link handling, separate owned settings, and an actual relayed WebSocket close/reconnect with visible Spanish feedback. Account traces/screenshots/video are disabled and failure diagnostics redact test tokens.
- Final `bin/mix-local test --cover` passed at **86.19% overall**; warnings-as-errors, formatting and whitespace checks also passed. No external email, staging deployment, real game or cash behavior is claimed by these local checks. T03, T04 and T16 may now start; later gates still require their own integrated acceptance.
