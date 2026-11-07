# Ticket 101 — daily and all-available Histórico

[Approved ticket](../../tickets/backend-alignment/published-bodies/04-daily-and-historical-ranking.md), [parent decisions and testing seams](../../specs/backend-alignment-and-culebreo-tuning.md), [shared execution record](../spec-97.md), [accepted #100 contract](issue-100.md) and [independent #100 acceptance](merge-100.md).

This worker began clean on `worker/spec97-issue101` at `c1c730c36792fffb6c36938270ad8f9748be33e2`, after accepted #100 merge `a1d688e` and receipt `c1c730c`. The immutable original review baseline remains original main `e3fbde0dcb579cf3cadfff2155c006240542526c`. User-invoked hybrid implementation authorizes routine scoped commits/local integration; the coordinator alone writes shared GitHub/PR #110 state. No main merge, deployment, staging, physical acceptance, SMTP, providers, credential action or account reset is authorized or performed here.

## Working frontend contract

The existing public `Rankings.read/2` and `standings/2` remain compatible. Their optional third argument is a parsed day anchor for daily/weekly selections. `period=historical` enables Histórico in the ordinary `/ranking` LiveView. Unsupported period values retain the weekly default. This extends the single #100 reader and unchanged `saved-culebreo-settlement-v1` eligibility policy; there is no second ranking engine, new money policy, schema, index, dependency, polling or financial command in reads.

| Field/context | Meaning |
| --- | --- |
| Actor and currency | Public leaders/counts; own data derives exclusively from the authenticated server scope, never query/event identity. Integer hundredths of free simulated nonredeemable chapitas, cohort `simulated-chapitas-v1`; no real Bs. |
| `period` | `:weekly` default, `:daily`, or `:historical`, all using stable saved Culebreo/Serpientes identity `snake-primitive` and the same supported saved-profile validation. |
| Daily/weekly `first_day`, `last_day`, `starts_at`, `ends_at` | Exact effective selection in Caracas, midnight through next midnight or Monday through next Monday, with inclusive start/exclusive end. PostgreSQL IANA conversion applies independently of its session timezone. |
| `day=YYYY-MM-DD` | Bounded selection context, not an accounting cutoff, authority or date-picker product. Invalid/noncanonical shape uses current selection; future input clamps to the current Caracas period; input before actual validated history clamps to that first available day/week. With no qualifying history it uses the current period. The returned bounds and visible dates describe the effective selection, even when a supplied URL hint differs. |
| `previous_day`, `next_day` | Canonical adjacent daily/weekly anchors, bounded by the actual qualifying-history period and the current Caracas period. Empty intervening periods remain known empty; no invented records. Histórico has neither link. |
| Histórico `first_day`, `last_day`, `starts_at`, `ends_at` | Available earliest/latest qualifying finish dates, exact earliest finish, and current accounting cutoff. Histórico includes all qualifying finishes **through the cutoff inclusively**; its upper endpoint differs from the exclusive daily/weekly calendar boundary. Empty history has nil date bounds/start, and cutoff remains known. |
| `history_starts_at`, `history_ends_at`, `history_first_day`, `history_last_day` | Earliest/latest trustworthy qualifying saved finish visible through this read's cutoff and their Caracas dates, across all available local history. All nil when none qualify. Corrupt, unsupported, pending/review, refunded, fixture or future evidence cannot establish a bound. This does not certify a complete lifetime before the lower bound. |
| `cutoff`, `read_at`, `snapshot`, `complete` | Same #100 accounting cutoff, actual PostgreSQL successful statement time and MVCC snapshot identity, complete under the saved-evidence eligibility policy. Uncommitted later settlement remains invisible. |
| `top`, full `positive_count` / `eligible_count`, `own` | Same signed-sum-before-positive-filter policy, stable shared competition ranks, at most ten public positive leaders, full distinct X/Y including zero/loss, and private positive/outside-ten/zero/loss/absence semantics. No funding, withdrawal or second commission deduction enters these totals. |

One joined PostgreSQL statement now also supplies current/requested calendar bounds and the saved finishes' Caracas date/bounds. Validation remains pure over that evidence. The actual validated earliest/latest finish determines history disclosure and anchor clamping. The SQL still reads available candidate history for provenance validation, including in the weekly selection; it does not promise bounded-memory or production-scale history performance.

The minimal Spanish interface retains the existing shell and selected identity terminology. Hoy/Esta semana return to the current selection; bounded previous/next links inspect older periods. A successful daily/weekly read pins its effective day in the LiveView so an explicit refresh after midnight or Monday updates that older selection rather than silently jumping forward. Those current-period links are not marked `aria-current` when an older period is displayed. Selection changes discard another selection's data/recovery state; only confirmed exact same-selection data can remain stale. Initial failed reads stay unknown, and retry marks successful recovery. No asynchronous read queue, polling or financial mutation was added, so no old asynchronous completion can overwrite the current selection.

## Persisted examples and TDD evidence

ECC `tdd-workflow` is the sole implementation/test cycle, explicitly replacing delegated Matt TDD. Extra checkpoint commits were not opted in.

The initial focused command was:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i101 bin/mix-local test test/juegamuchachon_web/weekly_ranking_test.exs --only ticket101
```

Initial seed `187027`: **0/4 passed**, nine original journeys excluded. Intended RED independently demonstrated missing Histórico support, a historical URL incorrectly returning the empty current weekly view, and a requested old day displaying the current day. A separate prematurely corrupted receipt made the existing wallet overview fail while building later fixtures; that is a setup failure, not intended feature RED. Corruption is now applied only after constructing valid examples. Subsequent runs exposed/fixed implementation URL encoding of a `Date` through Phoenix.Param and fixture issues (pending participation reused for another match, DateTime precision, and the existing twenty-recharge HTTP limit). The cost cohort now alternates two losing accounts, preserving the actual rate limit rather than disabling it. These unsuccessful runs are not additional feature RED claims.

Seed `729729`: **5/5 focused new journeys passed**, nine original journeys excluded, 55.5 seconds. The journeys use real PostgreSQL, HTTP login/recharge/admission and actual room LiveViews, saved validated runtime outcomes and real once-only settlement. The retained #100 population journey also reads Histórico with thirteen positive/seventeen eligible accounts and a positive own result outside the ten leaders.

Examples include earliest qualifying legacy finish 12 October, newer supported configured release results, an earlier corrupt receipt, earlier pending result and later future result. Only validated qualifying records establish the available 12 October–4 November range. One account's +2000 then two −5000 results become −8000; the opposite account is also negative, and two fee-free tied participants remain own-zero. Histórico is 0 positive /4 eligible with explicit own loss/zero/absence, rather than a fabricated empty population. Anonymous and supplied foreign identities cannot obtain the private own summary.

At a later 9 November cutoff, the selected 1 November day first has one positive/two eligible accounts; an actual later settlement of a 1 November finish revises it to two positive/three eligible, with own +2000. The current day remains empty. The containing 26 October–1 November Monday week retains the original finish attribution. An invalid stored participant net excludes the entire result; a controlled fixture repair restores it on read. The ranking itself never repairs, settles or credits. Exact wallet, operation, ledger, participation and match facts remain invariant across read/refresh. Caracas midnight/Monday boundaries are exercised with PostgreSQL's session set to Asia/Tokyo.

The independent-connection concurrency journey now pauses an actual later settlement transaction before commit and repeatedly reads anchored old daily/weekly selections plus Histórico. Each observes a complete old empty/count/own tuple until commit, followed by complete positive1/eligible2/own2000 tuples and the same genuine finish bounds. A separate real missing-table outage proves same-selection stale retention of rows and original successful-read time, unknown data after scope changes, and retry recovery.

The local E2E launcher reuses existing strict `E2E_RECOVERY` and `E2E_SETTLEMENT_WORKER` controls in its explicit owned snake mode, retaining default1. This permits a separate-process persisted-history fixture without another server treating its runtime as a foreign boot. No release/production gate changes. `node test/probes/e2e-worker-controls.mjs` executes the actual shell launcher and evaluates its generated Elixir setup immediately before application startup; it starts no application/database. Against the unchanged launcher, intended RED proved explicit/separate0 were ignored and invalid values accepted; default1 and owned-database rejection already passed. After the scoped launcher change, **6/6 PASS**: defaults, explicit0, separate recovery0, invalid recovery, invalid settlement and foreign database rejection. Ordinary game/recovery browser journeys retain both workers enabled by default.

## Query cost and validation

The reproducible cost specimen admits and settles **28 two-player matches across seven weeks and nine accounts**, with four matches per week, seven repeated winners and two alternating repeated losers. The weekly projection returns one positive/three eligible accounts; Histórico returns seven positive/nine eligible. Both query the same 56 evidence rows in one statement, asserted through Ecto telemetry, with no N+1 profile or financial reads. Existing indexes only, warm local PostgreSQL on the shared operator host; no production-scale claim.

| Seed 729729 specimen | Weekly | Histórico |
| --- | --- | --- |
| PostgreSQL execution (`EXPLAIN ANALYZE BUFFERS JSON`) | 6.730 ms | 6.189 ms |
| PostgreSQL planning | 4.652 ms | 4.447 ms |
| Shared hit blocks | 516 | 516 |
| Ecto telemetry total | 42.246 ms | 37.797 ms |

Setup/runtime time is not included in SQL execution cost. Both selections already scan available history for saved-provenance validation, so comparable query costs are expected. This sample shows no demonstrated need for a new cache, index or preaggregation; larger production history remains unmeasured.

Private development `compile --warnings-as-errors` and `assets.build` passed using `ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_i101 E2E_PORT=4501 E2E_SNAKE_PREVIEW=1 bin/e2e-mix ...`. Node syntax, shell syntax and scoped whitespace validation passed. Locked dependencies/builds were reused; no dependency/lock/schema/index changed.

Integration `023d1a7` was fast-forwarded into this worker with the scoped changes preserved; it changes only the shared execution record relative to the accepted prerequisite. The final affected command was:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i101 bin/mix-local test --cover --export-coverage issue101 test/juegamuchachon_web/weekly_ranking_test.exs test/juegamuchachon_web/ranking_test.exs test/juegamuchachon_web/weekly_ranking_concurrency_test.exs test/juegamuchachon_web/snake_recovery_journey_test.exs test/juegamuchachon_web/snake_practice_journey_test.exs
```

**28/28 PASS**, seed `620363`, 71.9 seconds, exit0; coverage exported to ignored local `cover/issue101.coverdata`. This includes all earlier #100 affected journeys, extended historical/anchored concurrency and the five new persisted journeys. Under this covered run, the same 28-match/nine-account/seven-week/56-row specimen measured weekly execution27.379ms/planning6.028ms/773 shared-hit blocks/Ecto43.067ms and Histórico execution20.375ms/planning5.357ms/773 shared-hit blocks/Ecto38.211ms. These are additional actual samples, not a replacement chosen for better latency; variation reinforces the absence of a production-scale performance claim.

The initial actual Chrome command ran one successful ordinary weekly/empty selector journey (13.7s), then its new data journey failed during seed setup before ranking assertions; private command output was withheld. The exact initial seed cause was not captured, so no product failure or experimentally proven race cause is claimed. A standalone seed succeeded without the browser server. Inspection identified historical-looking waiting offers as susceptible to the other process's ordinary room poller, so offers now use current time and only the final atomic runtime start uses the controlled old clock. A later safe diagnostic exposed `MatchError`/`:ineligible` at the final connection because a token had been issued after that controlled clock; issuing that fixture token in the intended clock restored eligibility. Final standalone seed plus real reader assertions passed (Histórico own1000, current week own−5000, both1/2), followed by identified-data cleanup. No stored-result rewrite or additional clock/room-poller flag was added. These are fixture preparation outcomes, not target acceptance.

The coverage export was analyzed with OTP `:cover.analyse(module, :coverage, :line)`, using the same unchanged Mix source-line policy as #100: discard generated line0, deduplicate source lines, and mark a line covered when any entry is covered. **Rankings132/132 (100%)** and **RankingLive70/71 (98.59%)**. The only uncovered source alternative is the inherited username-completion link (line183 at measurement). These are BEAM source-line metrics; branch/function and browser JavaScript coverage are unmeasured. No authored application client module changed. LiveView's measured source SHA256 before the final static layout-only class change is `43f702fa139622eadfc91bd9ab3c6f6f8dcccd1aee95f4a078eb31f6651ff466`; the reader and executable LiveView logic remain identical. Final layout was directly verified in Chrome rather than re-running28 backend journeys for static classes.

The corrected complete Chrome command was:

```sh
ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_i101 E2E_PORT=4501 E2E_SNAKE_PREVIEW=1 E2E_RECOVERY=0 E2E_SETTLEMENT_WORKER=0 npm run test:e2e -- test/e2e/ranking.spec.ts --project=chromium --output=/tmp/jm-spec97-101-browser-final
```

**2/2 PASS**, ordinary weekly/empty selector13.2s, actual persisted-history journey36.3s, total command1.5minutes, exit0. This proves the pre-layout revision's normal weekly default, complete simulation/count metadata, authenticated own absence despite foreign parameters, actual daily/weekly/Histórico scope changes and bounded earlier periods, deliberate read-only refresh, no polling and wallet invariance.

The four actual seeded results use ordinary verified browser accounts and existing admission/runtime/outcome/settlement commands. Three earlier finishes earn the requesting account6000 hundredths; its current finish loses5000. Histórico therefore reports own+1000, while current daily/weekly own−5000, and the older week own+6000. Each complete selection reports one positive/two eligible accounts; an intervening empty day/week is0/0 with own absence. Late settlement remains attributed to those controlled earlier runtime finishes.

Actual capture inspection identified a clipped final table header inside the earlier horizontal-scroll container at390px. The narrow readability correction wraps the period navigation, public names, amount text and headers with a fixed table layout. Headers/accessibility, exact data and all read logic are unchanged; this is not full design/artwork integration. The final direct browser command adds `--grep 'actual settled history'` to the above command and uses output `/tmp/jm-spec97-101-browser-layout-final`. **1/1 PASS**,34.9s test/1.3minutes command, exit0. It repeats the full actual-data journey and verifies table fit/page width at both390px and320px. An intermediate style-validation run passed these layout assertions but later exposed a test sequencing race: it captured the old URL before the previous-day patch completed. Waiting for the selected link's expected URL and old-scope DOM before capture fixed that harness race; no product change or hidden failure is claimed.

Both final public-only cropped captures were inspected: [390px Histórico](evidence/101/historical-ranking.png), [320px Histórico](evidence/101/historical-ranking-320.png). Public names, exact amounts, available-history disclosure and controls remain readable without clipping. No credential/email/private operation identifier appears. Playwright stopped its owned server after every run, and `ss -ltn '( sport = :4501 )'` confirmed port4501free after the final run. Owned fixture rooms/accounts/financial facts were cleaned by the guarded helper. This is actual local Chrome evidence, not physical-device acceptance.

Final formatting/build-warning/static/security/diff closure is recorded below. Current full combined backend coverage belongs to #109/final integration, not this focused slice. Physical and combined staging acceptance remain intentionally NOT PERFORMED. The coordinator's independent merge review is the next action; no GitHub write, publication/readiness, final merge or target-acceptance claim is made by this worker.


## Scoped review and handoff

ECC security review found no scoped issue. Game/period selection remains allowlisted and the day anchor is a bounded parsed ISO date passed through SQL parameters, never dynamic SQL or an accounting cutoff. Scope-derived own data ignores supplied identities; public HTML contains escaped public names/ranks/exact net only. Current account verification does not rewrite saved eligibility. Registered saved profile/contract/outcome/receipt validation remains unchanged, so a separately integrated supported release is admitted through its actual registry rather than a fabricated future-version whitelist. Reads call no financial command, create no wallet, and catch only database availability exceptions. The guarded E2E helper accepts only its owned database, explicit mode/worker controls and two unique synthetic email shapes; its command diagnostics withhold private output. No credential, dependency, lockfile, schema/index or production configuration changes were introduced.

Final public capture SHA256:390px `11a043c41eb3917e5717b2786dfd606cabef0f84fd2cbdf9eae122a9a9470311`;320px `dbcf35046a4a28ab62f14d0f873a5e089c970523b9a70a41d040f1dfc9e19856`. The complete backend/logic and Chrome behavior evidence above predates only the final static readability classes; the final1/1 actual-data Chrome run covers those classes and both viewports. There is no current whole-suite/overall coverage, production-scale query-capacity, physical-device or combined-staging claim.

After the coordinator released the shared-host window, the worker rechecked the actual integration branch: `git merge --ff-only spec/97-backend-alignment` reported already up to date at `023d1a7`. No integration application change invalidates the measured backend evidence. Formatting after the final static layout adjustment changes presentation source formatting only; no new executable ranking behavior was added after the28/28 covered run.

| Final closure check | Actual result |
| --- | --- |
| `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec97_i101 bin/mix-local compile --warnings-as-errors` | PASS, exit0;2 changed files compiled. |
| Same test environment, `bin/mix-local format --check-formatted` | PASS, exit0 after formatting all changed Elixir/HEEx fixture sources. |
| `node --check test/e2e/ranking.spec.ts` and `node --check test/probes/e2e-worker-controls.mjs` | PASS; no standalone TypeScript typecheck/lint script is configured. |
| `bash -n bin/e2e-mix` | PASS. Actual6/6 launcher configuration probe is recorded above. |
| `git diff --check`, scoped diff and ECC privacy/security review | PASS; only ticket implementation, affected persisted/browser checks, guarded E2E support and this receipt/public captures. |
| Required current whole-suite/combined coverage | Pending #109/final integration, intentionally not re-running the historical808-test suite for this focused ticket. |
| Target acceptance | Local backend/minimal-interface proof only; physical and combined staging NOT PERFORMED. |

Changed implementation: the existing `Rankings` reader and ordinary `RankingLive`; tests extend the accepted weekly/concurrency journeys and actual ranking Chrome flow. The explicit local E2E launcher control/probe and guarded persisted-history helper support that actual-data read journey. The two public captures and this receipt are the working frontend handoff; the shared execution record remains coordinator-owned. No checkpoint commit, push, GitHub update, main merge, deployment, SMTP, credential action or physical acceptance was performed. Next action: the coordinator independently reviews this scoped task commit, integrates it and reruns directed affected checks; #109/final integration owns combined full-suite/coverage and contributor handoff.
