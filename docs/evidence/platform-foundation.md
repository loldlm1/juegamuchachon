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
| T02 / #3 | Ready | T01 integrated and its focused acceptance rerun passed |
| T03–T20 / #4–#21 | Waiting | Follow the manifest; unlock only after integrated prerequisite acceptance |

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
