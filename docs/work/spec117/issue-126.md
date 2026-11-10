# T09 / #126 — ¡Qué Bolas! finite Práctica

Worker `worker/spec117-issue126`, isolated `spec117/issue126` worktree, began at accepted T08 integration `70f979a1cbac284e4315c55eaeabf271e7d3f250`. Current integration metadata `96baf5fc1c16291e1e26b351108c02c4bcbeace5` was fetched and merged before delivery. Immutable original review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`. This receipt covers [T09's nine criteria](../../tickets/pixi-puzzle-game-adaptations/09-que-bolas-timed-practice.md); root owns shared execution/manifest/GitHub updates and independent acceptance. T10–T11, whole-spec review and human QA remain later work. Routine scoped commit/push is authorized; final main merge, release and deployment are not.

## Implemented boundary

The browser-local engine now selects phases at elapsed60000/120000, with ordinary3000/2500/2000ms rows. A scheduled row retains its phase/duration until completion; delayed advances schedule following rows at their actual logical start time. The separate source sparse rule captures `logicalLineCount < 8` before insertion and selects150ms. Counting the highest retained row plus one preserves empty interior lines and source removal of empty bottom lines; it does not count occupied rows or balls. There is no per-row speed decrement. Freeze pauses pressure for5000ms while the common clock and phases continue.

`beginShot` accepts one serializable shot with captured key/angle/phase/ordinary conditions and a260ms flight deadline clamped to180000. It loads the next reserve immediately, preserving source Cannon generation order before intervening pressure draws. `continueShot` consumes that pending work once and performs the bounded512-step flight,96-step snap, collision, powers and logical detachment against the then-current board. Completion does not consume another queue item. The session advances to the flight deadline, confirms the result, then advances any remaining clock delta. At180000 it can finish this accepted work with zero additional elapsed time. Cosmetic completion cannot add score, time, rows or input authority. An earlier attached-ball loss fixes score and cancels pending scoring, including pressure-caused loss.

Source four colors, ten13/12 staggered opening rows, matching/support, powers and logical drop-group awards remain. Three scored ordinary balls in a fresh group earn10+20+30=60; later source paths may continue that group. Destroyed specials and scoring special drops retain different treatment. Danger remains a strict attached lower-edge crossing; equality and released/projectile bodies do not lose. Early loss preserves the original clock, with no respawn. Explicit free Restart/Exit abandon the local generation and discard late work.

The existing Spanish DOM now shows phase/ordinary duration and separate urgent refill. Menu help describes the completed finite rules. Native scene/CSS/artwork are unchanged. This reuses the [upfront T08/T09 direction and exact native prompt](bolas-direction.md), identity skill, existing14px supporting treatment and approved controls. No new visual direction, raster/audio generation, dependency or framework was introduced. Competition remains unavailable: no paid profile, settings allocation, room, participation, score saving, wallet, result or ranking path is added. Culebreo and Rebulú boundaries remain unchanged.

## Independent fixtures and RED/GREEN

ECC `tdd-workflow` was the sole implementation/test cycle, explicitly replacing delegated Matt TDD; no nested orchestration or checkpoint commits. Actual runner: Node24.16.0 `node --test`, root npm11.13.0. A separate source-oracle worker created [bolas-rules.json](../../../test/fixtures/bolas-rules.json) through source inspection, graph reasoning and arithmetic, without executing the candidate reducer. It retains source/adaptation provenance and independent geometry,9 clock boundaries,8 sparse cases,6 captured-row cases,8 scoring/power cases,5 independently calculated PRNG cases, danger/loss and final-continuation expectations for T10. Upstream was rechecked at `83b46762a5572430a94c01091353d0fa3d9909a4`; no clone/synchronization/download occurred.

| Behavior / test target | Actual RED | GREEN guarantee |
| --- | --- | --- |
| `assets/js/bolas/timed.test.ts` |6 executed,5 failed on absent phase/captured-flight behavior | Exact minute boundaries, captured row/freeze, cutoff row rejection, final-board continuation at fixed180000, single use, next-action phase and cancelled scoring after early loss. |
| `session.test.ts` / `practice.test.ts` |5 executed,4 failed on missing delayed acceptance and phase DOM | Clock/input ownership, held logical flight, exact-cutoff ending, visual completion, phase text, restart/dispose/stale work, menu and failure handling. |
| Source Cannon queue order in `timed.test.ts` |8 executed,1 failed because reserves were still unchanged at acceptance | Queue/RNG advances once at acceptance before pressure, and never again on completion or bounded failure. Independent review identified this source-order requirement. |
| Final `node --test assets/js/bolas/*.test.ts` with actual V8/LCOV |31/31 PASS | Existing source foundation plus independent parity, all source powers/group continuity/exclusions, generation gates, attached/falling/equality danger, early/all-run loss, exact expiry, no-slot and flight-exhaustion fallbacks. |

Two initial parity failures were fixture setup errors: disconnected rows were correctly detached before urgency measurement. Correcting the preconditions to a scheduled-row boundary/connected support was not an implementation RED. Updated old session tests keep the fake clock monotonic after their restart; time is not moved backward to test a real monotonic clock.

## Actual checks and environment

Substantial jobs used `/home/loldlm/.local/state/juegamuchachon/spec117/verification.lock`. Existing `juegamuchachon-local-db` was running at loopback55476; test partition `_spec117_i126` and E2E database `juegamuchachon_e2e_spec117_i126`/port4126 were owned. The E2E database was proven absent before creation and port free. Trusted `bin/mix-local`/`bin/e2e-server`/`bin/e2e-mix` loaded the private ignored configuration; no values were printed/copied. PostgreSQL output remained0600 under umask077 in the0700 private evidence directory. An initial direct PostgreSQL ownership probe failed; a trusted configured no-start query established count0. This setup failure is not a passing database check or product RED. No operator/staging/amigo identity was used.

| Executed check | Result |
| --- | --- |
| Node31 focused tests, raw V8 and LCOV | PASS; current source hashes/line sets verified. |
| `MIX_ENV=test MIX_TEST_PARTITION=_spec117_i126 bin/mix-local test` Bolas and Rebulú practice journeys, `--cover --export-coverage spec117-i126 --seed 107126 --max-cases 1` |6 PASS; actual authenticated/unverified gates and forged completion preserve room/participation/match/wallet/operation/entry snapshots. |
| Existing `practice_journey_test.exs:25`, own cover export |1 PASS,4 excluded. Exercises the untouched integration-template function to complete the affected PracticeHTML module's genuine denominator. No broad backend campaign. |
| Test/dev `bin/mix-local compile --warnings-as-errors`; final `bin/mix-local assets.build` | PASS. |
| Existing formatter on PracticeHTML; `node --check assets/js/app.js`; `git diff --check`; unchanged package/Mix manifests/locks | PASS. JSON fixture parses and documentation links resolve. |
| Scoped input/credential/transport/persistence/unsafe-HTML review | PASS; zero scoped credential-pattern or transport/storage/unsafe-HTML findings. Finite angle validation, deadline/busy gates and existing financial isolation remain. |
| Actual full timed Phoenix/Pixi case | **FAILED whole-case status**, detailed below; not rerun after final collector guard. |
| Isolated replay of the actual final collector function |2/2 PASS: real archived empty+nonempty entries, idempotence, empty-only/missing-fixture negative controls. This verifies collection logic, not gameplay or acceptance coverage. |

Strict TypeScript checking remains unavailable: no `tsc` executable in PATH or the root local bin. Esbuild is compilation, not a substitute type-check claim. No dependency was added solely for checking.

## Current source-line coverage

`node-final.lcov`, raw V8, `node-source-coverage.json` and `source-final.json` in the private issue126 evidence directory bind the GREEN31-case run to current executable bytes. Percentages below are actual source lines, not branch/function coverage or empty-entry defaults.

| Changed executable module | Covered / source lines | Percent / gaps |
| --- | --- | --- |
| `boardConfig.ts` |23/23 |100%; source lines only. |
| `engine.ts` |324/324 |100%; this does not claim every branch or malformed state is covered. |
| `session.ts` |59/60 |98.33%; line20, session's no-action continuation branch. Pure bounded failed continuation is covered separately. |
| `practice.ts` |62/65 |95.38%; lines63–65, application event registration. |
| PracticeHTML |8/9 |88.89%; compiler wrapper metadata line1 uncovered. |

PracticeHTML's two successful exports have identical current SHA-256 `32035ab3a112c55479ea6a98649cf9b4d4c83db4c6b3f6aff7276a2db824a48f` and identical9-line executable universe. The explicit same-source union covers5,6,83,84,146,147,148,173; only1 remains uncovered. Each export's own hit/miss sets are retained in `template-current-source-coverage.json`; there is no cross-layer substitution. No Router/PageHTML change or exemption is involved.

Unchanged scene and app bytes were independently compared with the accepted T08 integration. Their existing GREEN evidence is inherited explicitly: scene96/112=85.71%, app98/98=100%, as indexed in [T08 independent review](issue-125-integration-review.md). Those are exact-source inherited support, not fresh T09 measurements or additions to the Node denominator. The failed timed runs supply **no acceptance coverage**.

## Short actual-native evidence and limits

One bounded actual timed case was attempted three times, then full-journey repetition stopped. Each used the real served authenticated Phoenix page/DOM and actual loaded Pixi modules, with a disposable ESM wrapper and controlled fixture clock; no shipped globals/fixture branches. The wrapper stopped the private renderer between deliberate clock/ticker steps. It did not run a native three-minute game.

1. Attempt1 reached aim, phases, source timer freeze, strict danger/loss and ending. Its observer read the last drawn state179999 during a pending animation while the real HUD correctly showed0:00. Whole case FAILED; served bytes were archived, no raw capture/coverage is accepted.
2. Correcting the observer established actual final score280, captured phase3 and elapsed180000; visual completion retained the score/time, and Restart/Exit assertions executed. The whole case FAILED afterward because collecting after Exit retained only an app script. This is functional assertion evidence within a failed case, not a passing journey/capture.
3. Restoring collection before Exit repeated the real completion/restart assertions and archived current app/fixture/CSS/maps/raw V8/runtime/screenshot. The collector then accessed missing `source` on an empty entry; whole case FAILED and Exit was not reached in that attempt. The final test-only guard handles missing source. It passed isolated actual-function replay/negative controls; the whole native case was **not rerun** afterward.

Attempts2/3 therefore retain observed aim/clock/phase/freeze/loss/ending/normal+reduced-motion/restart assertions under explicit failed-whole-case qualification. Attempt2 retains Exit; existing unchanged T08 green scene/app retain accepted cleanup/control evidence. This is not a claim that the new timed E2E target passed. Root's independent merger must assess that limitation against the required short functional evidence; no QA/readiness claim is made here.

Runtime actually recorded in the executing browser: Chromium156.0.8078.4,1280×720 viewport, Pixi WebGL renderer type1, ANGLE Vulkan SwiftShader. The full-document screenshot was personally inspected: readable phase/supporting copy, complete field/danger/cannon/previews and reachable controls in normal flow. Existing unchanged T08 narrow/landscape evidence is inherited; no new physical-device/narrow-layout/performance claim. No CSS/art changes or new contrast treatment were made.

Raw third-attempt entries remain separate: empty app entry excluded; current app/fixture originals match their archived served bytes and inline maps, with6/5 current source bindings respectively. Diagnostic standard v8-to-istanbul9.3.0 conversion preserves uncalled nested body line3 and false-branch line6 as zero. Its measurements are deliberately excluded from acceptance coverage because the whole run failed. No union of native entries, stale export or fabricated100% is used. Later assets builds occurred only after these bytes were archived.

Private evidence/context: `/home/loldlm/.local/state/juegamuchachon/spec117/issue126/` contains handoff/seam/oracle notes; RED/GREEN logs, successful exports/current hash+line sets, check statuses, separate failed native attempts, actual collector replay and a continuation pointer. Next action: root independently reviews/integrates the clean pushed candidate and decides scoped T09 acceptance; only that acceptance unlocks a fresh T10 worker. No main merge, issue closure, deployment/hosted preview, full-app/895-case/legacy Canvas/coiling/24-player/native-capacity/MCP campaign or owner acceptance occurred.
