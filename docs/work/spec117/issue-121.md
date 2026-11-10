# T04 / #121 — authoritative Rebulú

Implements the ten criteria of [T04](../../tickets/pixi-puzzle-game-adaptations/04-rebulu-authoritative-match.md) within [spec117](../../specs/pixi-puzzle-game-adaptations.md). Worker `worker/spec117-issue121` reuses the preserved isolated candidate; immutable original review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Current integration `a607afb` was fast-forward merged before delivery. Root owns the shared execution record, issues, manifest and PR129; this receipt owns only T04 evidence. The owner's explicit hybrid invocation authorizes the ordinary task commit, not final target merge, release or deployment. T05 still needs independent candidate review/integration and prerequisite acceptance.

The implementation cycle is `ecc:tdd-workflow`, replacing delegated Matt TDD, with proportional ECC security/verification support. No checkpoint commits, nested orchestration or ECC frontend/design guidance. Presentation reuses the project identity skill, [upfront native direction](art-direction.md), existing scene and styling; zero raster jobs or new artwork direction.

## Implemented boundary

Rebulú has independent release0.1.0, saved `rebulu-source-batches-fifo-v1` gameplay and `rebulu-adaptive-v1` payout identity, explicitly naming shared `adaptive-v1`. Its saved contract supports frozen2–6 rosters,9×7 private boards,180000ms duration, minute stages0/60000/120000,60-second connected lobby,100 test-chapita entry and15% once-per-Bote fee. Existing platform admission, atomic entry commitment, durable outcomes, exact settlement and refund recovery remain authoritative. Shared payout prefactoring was already independently integrated as `cedc320`; [component receipt](issue-121-payout.md).

One common opening precedes a separate fresh256-bit future key per participant. Runtime-only HMAC generation, rejection bounds and independent test vectors are described by the [private RNG seam](private-rng-seam.md). Owner projections allowlist current board, score, phase, clock and own sequence; accepted replies add bounded already-resolved own frames. No seed/key/cursor, future stream, rival board or private financial history is projected. Server input cadence250ms, snapshot250ms, tick50ms, sequence/rate/connection/work/frame bounds and fresh authority checks control action acceptance. A finite accepted action retains its captured phase and completes before its durable outcome; animation cannot earn moves, points or time.

Start captures a valid runtime birth once under the admission gate before releasing absent reservations and committing only connected eligible participants. A missing birth leaves the waiting holds releasable. Session diagnostics retain only match ID, adapter and aggregate participant/connection/terminal context; input, failure, debug-log and future callback fields are redacted. This follows the installed OTP28.5.0.8 contract and [official callback contract](https://elixir.hexdocs.pm/GenServer.html#c:format_status/1), preserving exactly the supplied keys. Privileged raw `:sys` debugger internals outside the formatted module status are outside this callback's guarantee.

## Ten-criterion evidence

| Criterion | Local evidence |
| --- | --- |
|1 · real discovery, saved conditions and lobby | `rebulu_authoritative_journey_test.exs` uses actual accounts/HTTP, saved instructions, LiveView Listo, visible deadline, duplicate tabs and frozen late denial; existing room/readiness tests retain single-player and timer controls. Native case independently logs in two players and sees the countdown before Listo. |
|2 · atomic connected-only commitment and seat retention | Journey cases release an unconnected hold at start, release pre-start exit, reject concurrent participation, keep duplicate tabs one account and retain the started match/board through pagehide/remount. Missing-runtime-birth regression leaves no Match or charge and both holds releasable. |
|3 · saved2–6 contract and existing finance | `rebulu_test.exs` freezes each supported count, validates exact numeric types and independent readers. Shared payout tests and retained historical profile/versioned-result cases preserve the old2–12 interpretation; no second wallet or settlement implementation. |
|4 · server source rules and common deadline | `rebulu_rules_test.exs` consumes accepted source/manual `rebulu-rules.json`: opening, complete cascade/refill draws, powers/FIFO/scoring, nine time boundaries, captured continuation and finite deadboard fallback. Adapter tests independently initialize all2–6 counts and reject pre-start/deadline/cadence violations. |
|5 · private authorized state | Adapter allowlist/key-bundle tests; real two-channel journey proves equivalent openings, one player's action changes only its own board, own-only sequences and no outsider access. Queued read/input revocation tests cover authority changes while a request waits. Diagnostic regression covers private data in ordinary OTP reports. |
|6 · hostile input and bounded commands | Strict action/coordinate schemas, forged actor/score/seed/state, stale/repeated/out-of-sequence/cadence/rate cases, expired/revoked/foreign readers and queued mutation controls. Client tests enforce one outstanding action, nested frame bounds, freshness and connection epochs. |
|7 · finite result and honest display | Actual durable server outcome after controlled180s; pending result leaves prize/net unknown and balances uncredited. Final view shows points, Premio and signed Neto separately. Terminal DOM tests pin phase3/time0 only for a durable complete outcome and `Sin confirmar` for interruption/refund without one. |
|8 · exact actual-roster payout | Independent shared adaptive expectations cover2–6 default/fractional schedules, all-zero/occupied-position ties, unchanged outside prizes, ascending-user residual cents and fee conservation. Actual duel pays120/50, nets+20/−50, final balances320/250 from300 each; fee30 once. A lower prize is described as a net loss. |
|9 · once-only settlement/refund safety | Journey replays outcome save, recovery and settlement and asserts one settlement operation, durable result recovery, full entry refund/no fee without result, and refusal to award after refund. Page loss only disposes/rejoins the same seat and clock. Existing finite-close wire cases retain their original terminal errors. |
|10 · focused real verification and review | Successful208-case PostgreSQL selection,31-case current-Session follow-up,64 Node cases, actual-ESM lifecycle coverage, one retained native Pixi case, current source-consistent coverage and independent reviews below. Controlled time proves finite behavior; no sustained capacity claim. |

Test paths above are under `test/juegamuchachon{,_web}/` and `assets/js/rebulu/`. The exact source/entrypoint boundaries are indexed in [authoritative entrypoints](authoritative-entrypoints.md) and [Pixi integration](../../agents/pixi-games.md).

## RED, GREEN and review corrections

- Retained terminal-display RED ran seven competitive tests: **5/7 pass**, exposing phase1 after a complete180s outcome and invented0:00 on interruption. Same target became **7/7 GREEN**; the current64-case Node run includes both regressions.
- Retained atomic-birth RED: **7/8 pass**, specifically creating a Match after runtime availability disappeared between reservation and final Listo. Capture/check before commitment fixes that case. The next combined **15/16** run had an unrelated **fixture setup failure**: a normal user cannot lose persisted declarations. It was corrected to the permitted pending-owner state. Current208 and31-case runs both pass the birth/eligibility cases. The15/16 result is not a product RED or final GREEN.
- Independent client probes reproduced old ACK clock/phase/board rollback, excessive nested presentation data and stale resync reopening controls. Epoch/connection/freshness guards and nested bounds are exercised by the completed competitive tests. Independent rules review reproduced accepted float rank1.0 followed by a payout crash and loose frozen numeric types; the completed integer/exact-schema regressions now pass. These reports remain evidence of their original snapshots, not substitutes for current verification.
- Diagnostic privacy: two direct callback regressions failed for retained message/reason/log/future values and adding a nonexistent state key. Initial **0/3** also included an overbroad assertion over privileged raw `:sys` debugger internals; that assertion was corrected to the actual callback-formatted module status. Final **4/4 GREEN**, including actual OTP formatted status and an abnormal logger report with synthetic markers only; the focused runtime follow-up includes all four. No real credentials were used or printed.
- A retained legacy finite-stop correction passed **11/11**: successful own replies recheck fresh authorization while error replies preserve the original terminal protocol. Current208 and31 selections include the corresponding finite/wire cases.

Independent [rules](issue-121-rules-review.md), [client](issue-121-client-review.md), [server](issue-121-server-review.md), [source-coverage](issue-121-source-coverage-review.md) and [diagnostic follow-up](issue-121-followup-review.md) reports identify their reviewed hashes and limitations. Required reported findings are addressed by the regressions above; fresh independent candidate integration review remains the next gate.

## Actual local checks

All substantial jobs were serialized using `/home/loldlm/.local/state/juegamuchachon/spec117/verification.lock`; Erlang `+S 4:4`, test partition `_spec117_i121`, seed121117. Existing trusted `bin/mix-local` and `bin/e2e-server`/`bin/e2e-mix` alone read ignored private development configuration. No dependency/lockfile/CI/hook, owner/staging identity or hosted environment change.

The final successful29-file PostgreSQL command selected these exact groups (brace notation expands to the recorded argv):

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec117_i121 bin/mix-local test \
  test/juegamuchachon/{game_runtime,rooms,rooms_runtime,rooms_readiness,rooms_quote_integrity,settlements,recovery}_test.exs \
  test/juegamuchachon/games/{rebulu_random,rebulu_rules,rebulu,adaptive_payout,snake_adaptive_profile}_test.exs \
  test/juegamuchachon_web/{game_integration_journey,rebulu_authoritative_journey,rooms_journey,rooms_roster,rooms_readiness_live,settlement,recovery,result_identity,versioned_payout,snake_finite_stop_journey,snake_finite_close_wire,per_game_settings,admin_room_settings,game_transport,rebulu_practice_journey,practice_journey}_test.exs \
  test/juegamuchachon_web/controllers/page_controller_test.exs \
  --seed 121117 --cover --export-coverage spec117-i121-current-final
```

**208/208 PASS**,136.0s test time/172.39s process. Source hashes before/after202 backend/test files match. The first attempt stopped before tests because the identified existing `juegamuchachon-local-db` container was stopped; only that container/owned55476 port was restored. Setup-failure output is retained privately. An earlier interrupted coverage attempt exposed an obsolete admin expectation that no practice game was available; it now expects the already-integrated Rebulú practice while preserving production fixture/competition denials. Earlier153/153 is historical only and is not reused as current hashless coverage.

After the diagnostic fix, the same environment ran `game_runtime_status_test.exs`, `game_runtime_test.exs`, `rebulu_authoritative_journey_test.exs`, both `snake_finite_{stop_journey,close_wire}_test.exs`, `snake_camera_profile_test.exs:14` and `snake_feedback_profile_test.exs:15`, with `--cover --export-coverage spec117-i121-status-final`: **31/31 PASS**,1 ordinary line-selection exclusion,32.6s tests/68.11s process. Both203-file source manifests match. Compared with the208-case freeze, only production `game_runtime/session.ex` changed; no208-case rerun is inferred.

| Check | Actual result |
| --- | --- |
| `node --test --experimental-test-coverage --test-coverage-include='assets/js/rebulu/*.ts' --test-coverage-exclude='**/*.test.ts' assets/js/rebulu/*.test.ts assets/js/game_dispatch.test.mjs` | **64/64 PASS**,0 failures,3.400s runner;94.64% lines/93.79% V8 branches/88.71% functions overall |
| `node --experimental-vm-modules --test test/support/game_lifecycle.test.mjs` with the existing external pinned converter | **6/6 PASS**; executes exact current `game.js` ESM, substitutes only Phoenix import, verifies inspector bytes/hash;125/125 lines,14/14 functions,98/100 branches |
| Strict external TypeScript5.9.3, `npm exec --offline --yes --package=typescript@5.9.3 -- tsc --noEmit --strict --allowJs --baseUrl deps --target es2022 --module esnext --moduleResolution bundler --allowImportingTsExtensions --lib es2022,dom --types @webgpu/types` on engine/session/practice/scene/competitive | **PASS**, no skipped library checks or application compiler dependency |
| `bin/mix-local compile --warnings-as-errors`, `assets.build`, scoped `format --check-formatted` | **PASS**; no compile/build warnings;32 owned Elixir/HEEX files checked |
| Direct split browser harness/fixture compile through `mix run --no-start` | **PASS**,0 source warnings; no new browser/server run or account creation |
| Five changed JS/TS parse checks, `bash -n bin/e2e-mix`, scoped credential-pattern scan and `git diff --check` | **PASS**; no credential-pattern finding. Scope review retains server authority, parameterized persistence, authenticated projections, finite work and no client-selected finance |

Private evidence is under `/home/loldlm/.local/state/juegamuchachon/spec117/issue121/`: exact command/result JSON, `pg-current-final.log`, both source manifest pairs, both cover exports in the owned worktree, `beam-coverage-{current,qualified}-final.json`, `status-{red,green,followup}.log`, `status-coverage.json`, `node-current-final.log`, `game-esm-current/`, `final-checks.json`, clean harness/compile/build/type logs and compiler proof. Failed PostgreSQL output stays mode0600 because framework mailbox diagnostics may contain session material; no raw log, authenticated HTML or capture is committed.

## Coverage integrity and gaps

Current affected executable server modules all exceed80% source lines. The208-case export is retained for unchanged modules. Session uses **only** the fresh31-case export after its code change. Integration alone combines covered line sets from the two successful exports: identical source SHA and52-line denominator, original40/52 plus two newly exercised reader lines168/174 gives42/52. The precise hit/miss sets and hash are retained in the private qualified JSON; this is one module/source/coverage layer, never a Session, function, browser or cross-layer counter union. No failed/interrupted or old153 export enters the final metrics.

Integration source SHA256 is `7a564a44b7bc963c40e4e854d6acb37440985eb7b17662de87e1b54c3a550f8e`. Both raw exports remain independently retained and were re-imported separately to verify the identical52-line universe. Exact covered-line sets:

| Successful export | Covered source lines |
| --- | --- |
| `spec117-i121-current-final.coverdata` ·40/52 |28,30,31,32,33,36,38,39,43,45,52,59,66,72,75,78,84,87,90,98,101,102,104,105,107,109,112,115,118,121,124,127,135,136,137,140,160,192,221,222|
| `spec117-i121-status-final.coverdata` ·27/52 |28,30,31,32,33,38,43,45,52,59,66,72,78,102,104,105,109,112,115,124,140,160,168,174,192,221,222|

Their42-line union leaves exactly34,37,106,146,152,180,186,203,209,215 uncovered. `integration-hitsets.json` retains both full52-line universes, independent hits/misses, source hash and derived sets; no other module combines these exports.

| Affected BEAM module | Covered/total source lines | Percent |
| --- | ---: | ---: |
| Catalog |21/21|100.00|
| GameRuntime |74/82|90.24|
| GameRuntime.Session |163/195|83.59|
| Games.Rebulu |51/55|92.73|
| Games.RebuluProfile |50/53|94.34|
| Games.Rebulu.Rules |154/163|94.48|
| Games.Rebulu.PrivateRandom |14/15|93.33|
| Games.Integration |42/52|80.77|
| Rooms |393/427|92.04|
| Rooms.GameSettings |40/40|100.00|
| Settlements |130/135|96.30|
| Settlements.Standings |146/151|96.69|
| Recovery |77/83|92.77|
| Web.PageController |40/48|83.33|
| Web.GameController |16/16|100.00|
| Web.GameHTML |33/34|97.06|
| Web.GameComponents |55/59|93.22|
| Web.RoomsLive |207/225|92.00|
| Web.MatchResultLive |61/71|85.92|
| Web.PageHTML |raw0/1|N/A template source metric|

PageHTML's raw uncovered line1 belongs to generated component metadata. The current BEAM's instrumented-function list contains only metadata/verification functions, with **no `home/1` instrumentation**; compiler metadata identifies the external `home.html.heex` but supplies no usable HEEX line map. Actual HTTP catalog cases exercise rendered content. This is an explicit source-coverage instrumentation gap, neither0% meaningful template coverage nor invented100%. `page-html-{compiler-proof,calls}.json` retains the evidence. Behaviour-only adapter declarations have no executable line denominator.

Current competitive Node coverage is **90.85% lines/85.04% V8 branches/81.58% functions**. Remaining gaps include lazy native import/startup registration and defensive nested-frame paths. Retained utility91.67/100/80.95, practice95.95/90/81.25, engine100/100/100 and session100/90.91/100 use the same runner convention. BEAM gaps include exceptional/benchmark/connection-limit handling, older adapter fallbacks and defensive page/result paths; full uncovered-line lists remain in the qualified JSON. None is reported as exhaustive path or whole-application coverage.

Unchanged `app.js` has independently qualified manual native source-line evidence **87/96=90.62%**, with positive enclosing-IIFE/source-map ownership proof; functions/branches have zero denominators and remain **N/A**. The source audit rejects callback-only/default100 results. Current `game.js` uses the separate actual-ESM result above; the real browser no-root path is51/125 and is not unioned. Unchanged scene SHA `8c89785629cc92a048f071c9ca86239d564e36ecb6e5b59698a663bff8d13c6f` retains separately accepted166/166 native source lines,19/19 functions and106/115 branches. The competitive browser capture predates the terminal-label correction and is stale for current competitive coverage; fresh Node metrics supply that current seam.

## Retained actual Pixi journey and limits

The corrected90-second native case passed **1/1**, approximately1.3min case/2.0min including setup. It uses the existing owned `juegamuchachon_e2e_spec117_i121` database/port4121, guarded fixture factory and **two actual HTTP password logins**, with legacy Snake/private fixture flags false. It sees the shared60-second lobby, uses a legal pointer swap on the actual63-piece private Pixi board, receives positive authoritative points/seq1, destroys its canvas on pagehide, remounts the same board/points, reaches controlled180s, rejects extra terminal input and sees actual settled120/+20 with no page errors. First75-second attempt timed out and remains `native-incomplete.log`; only the corrected pass is acceptance evidence.

Inspected retained PNG: `test-results/rebulu_authoritative-compe-e5a56-itely-and-disposes-remounts-chromium/rebulu-competitive-ended.png`. It shows the complete7×9 board, distinct stamped pieces, visible focus,15 saved points, pending-settlement copy and reachable result/exit controls. Its old phase1 label at0:00 is the retained defect corrected by the current terminal DOM regressions; it is not a current screenshot of that text. No complete native rerun was needed for the isolated DOM-label or diagnostic callback corrections.

Driver: local Linux7.2.15, AMD A8-3850,4 logical/available CPUs, Node24.16.0, Elixir1.20.5/OTP28.5.0.8, kernel-visible RAM7263068160 bytes. Browser: Playwright1.64.1, Chromium156.0.8078.4,1280×720/DPR1, actual ANGLE/Vulkan SwiftShader Device(Subzero). Installed physical RAM, ancestor cgroup/database-container limits, competing load and any slowdown cause remain unknown. Controlled server/browser clocks, local functional results and emulation establish no physical-device comfort, sustained native capacity, deployment, owner acceptance or whole-spec completion. Larger standalone artwork and reviewed-design application binding remain later selected work.

Next action: root performs fresh independent candidate review/integration against the immutable baseline and these ten criteria, reruns its affected checks and decides T05 unlock. Original issues/PR remain under root's ownership; no final merge, release or deployment is implied.
