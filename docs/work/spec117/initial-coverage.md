# Initial T01/T02 combined coverage

Current status: independently integrated as `7ddc3651244475acdbd931f9c076c2d207b1e27a`; scoped source-line80% and functional acceptance passed. Earlier stopped-report failures below are historical and resolved by the final offline follow-up. No overall specification, full-application, device, capacity or deployment acceptance is claimed.

Scope: close the required affected-module coverage evidence for [T01/#118](issue-118.md) and [T02/#119](issue-119.md), under [spec117](../spec-117.md), without starting T03 or later game features. Immutable review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Worker `worker/spec117-coverage` began clean at `3573fb7`, incorporated accepted T02 `576a970`, then current integration `4a3aab6`. Root owns the shared execution record, tracker and draft PR129. Ordinary scoped commits are authorized by the existing explicit hybrid execution; no checkpoint commits, final main merge, deployment, generation or external writes are selected.

ECC `tdd-workflow` is the sole implementation cycle, replacing delegated Matt TDD. Relevant ECC search-first, e2e-testing, security-review and verification-loop guidance applies. No excluded ECC frontend/design skill, additional art direction, app dependency, new test framework, hook, watcher or Pixi MCP trial was introduced. The established director-approved presentation and canonical identity remain unchanged.

## Behavior and RED/GREEN

The only product change closes an actual native pointer defect. With a real mouse pointer held on the real Pixi canvas, a synthetic second pointer's `pointerup` previously completed the first pointer's choice: intended RED in `test/benchmark/rebulu_scene.test.mjs`, **6 choices versus expected5**, exit1. The smallest fix retains the active pointer's ID, ignores other down/up events and only cancels the matching press. GREEN: **1/1 PASS**,17.61s test /19.53s Node command. The same check proves that a second pointer's down/cancel cannot replace or cancel the first pointer. This is browser input behavior, not a fabricated counterexample against error copy.

The isolated fixture imports the unchanged real scene and actual Pixi through the existing esbuild binary, with only disposable fixture globals/artifacts. It draws all six ordinary and four special counters, checks62 pieces for a deliberately sparse board, tap/horizontal/vertical swipe, secondary button/pointer rejection, cancel/up and capture release. It runs swap/clear/fall/refill, cancel-and-redraw during a tween, destruction while a tween is pending, idempotent destruction and reduced motion. It also rejects a controlled post-init host failure with its original error and no orphan canvas, and a fresh-context WebGL-denied startup with no orphan canvas. The fixture is separate from Phoenix integration; it supplies no competitive or physical-device claim.

Five new real PostgreSQL/HTTP room-command cases were GREEN on existing behavior, **5/5 PASS**,5.3s. They exercise malformed join/leave, malformed/unknown room IDs, quote/operation rejection, insufficient funds, insufficient prize headroom, full-room rejection, nonparticipant/already-released leave and running-room release refusal. Each denial preserves complete wallet rows plus operation, ledger-entry and participation counts. No server behavior was changed and no invented intended RED is attributed to these coverage additions.

## Source-consistent server coverage

One successful export, `cover/spec117-initial.coverdata`, measures the combined T01/T02 implementation. Command uses `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=_spec117_coverage bin/mix-local test --cover --export-coverage spec117-initial`, seed117117, with these existing targets beneath `test/juegamuchachon_web/`: retirement, Rebulú practice, new room command boundaries, username, page controller, game transport, private practice, staging catalog, rooms, rooms readiness LiveView, `snake_duel_journey_test.exs:282`, finite wire close; plus `test/juegamuchachon/games/snake_display_profile_test.exs`. Result: **66 PASS**,26.3s; **8 ordinary line-selection exclusions** from the duel file, not skipped regressions. No failed export is imported.

`test/support/affected_module_coverage.exs` uses the installed BEAM source-line convention: discard generated line0, deduplicate lines, and count a source line covered if any corresponding entry has a hit. It reads this single successful export against the same compiled source, rather than combining old exports with shifted lines. These are source lines, not branch/function or whole-application coverage.

| Module | Covered / source lines | Percent |
| --- | --- | --- |
| Catalog |22/22|100%|
| Practice |10/12|83.33%|
| PageController |33/35|94.29%|
| GameController |15/15|100%|
| GameHTML |21/22|95.45%|
| PracticeController |13/13|100%|
| PracticeHTML |6/7|85.71%|
| RoomController |36/38|94.74%|
| RoomsLive |197/219|89.95%|

All nine modules exceed the existing source-line80% policy on the same export. Practice includes real eligibility and retained profile-reader execution; its remaining misses are fallback clauses16/28. Other measured gaps include the safe database-read-unavailable branch (RoomController68), unsupported saved-contract handling (113), existing PageController terms/eligibility alternatives (12/52), generated HTML module line1, and existing RoomsLive retry/throttle/account/private-fixture connection branches. Real database shutdown was not used to force defensive rescue. Existing revoked-session fail-closed, limiter and username controls remain covered. Copy-only admin/title changes retain their direct validation from T02, without prose-only tests or broad admin coverage claims.

## Standard browser conversion and integrity

Read-only seam findings are retained privately at `/home/loldlm/.local/state/juegamuchachon/spec117/scene-coverage-seam.md`. Primary research selected the maintained [Istanbul converter](https://github.com/istanbuljs/v8-to-istanbul), its [supported API](https://github.com/istanbuljs/v8-to-istanbul/blob/master/index.d.ts) and npm registry9.3.0 metadata. The bounded external installation is `/home/loldlm/.local/state/juegamuchachon/spec117/coverage-tools`: exact `v8-to-istanbul@9.3.0` and `istanbul-lib-coverage@3.2.2`, npm `--ignore-scripts`, seven packages, audit **0 vulnerabilities**. Its separate lockfile SHA256 is `af451d7e00f92a6e7e0c60b658c5a6d9a3d110bd577b45be1ab24771a2ef61e1`. No application lockfile/dependency or global configuration changes.

The existing Playwright1.64.1 collects exact script source and detailed V8 functions/ranges. The unchanged Phoenix esbuild profile is invoked once with `--sourcemap=inline` after assets.build; the temporary native ESM fixture uses the same installed esbuild with an inline map. `test/support/source_mapped_coverage.mjs` delegates conversion and source metrics to the pinned standard Istanbul tools. Its initial implementation required both mapped functions and branches; the offline reporting correction below accepts either nonempty mapped denominator, retains empty metrics as N/A and reports each entry independently. Exact captured Phoenix bundle versus local built bytes, exact original source content versus current disk and consistent source digests remain required. It records the exact bundle/map/source SHA256 and preserves full raw entries outside Git. Both app.js module spans map to the original source automatically.

Independent sanity assertions run a known outer function with an uncalled nested function and untaken branch in another mapped source. The converter must preserve zero hits at original lines3/6 and for the nested function; sanity **PASS**. Raw positive-range or generated-byte ratios are never presented as TypeScript line coverage. The reported lines/branches/functions use the standard V8/Istanbul original-source convention, not AST instrumentation; compact lines can be covered while a branch on that line remains missed. No empty or unmapped module is awarded100%.

Native scene alone: lines **166/166 (100%)**, functions **19/19 (100%)**, branches **106/115 (92.17%)**. Remaining defensive/missing-sprite branches are real gaps; full branch coverage is not claimed. The native source SHA256 is `8c89785629cc92a048f071c9ca86239d564e36ecb6e5b59698a663bff8d13c6f`.

## Actual Phoenix captures and bounded conversion handoff

The existing private finite-fixture browser case passes **1/1**,44.6s, with real keyboard input/accepted sequence and durable pending-settlement result/reload. Rebulú's real journey passes **1/1**,approximately1.3min instrumented /1.4min command: legal pointer swap/score, keyboard, finite ending, restart, pagehide disposal, pageshow remount, exit/re-entry, local font, four viewport containment assertions, reachable exit, no competitive traffic and no page errors. The first combined profile passed the fixture but timed out in Rebulú's later duplicate screenshot loop after its core capture. The bounded correction preserves all behavioral/layout assertions, omits duplicate screenshots only under `REBULU_COVERAGE_DIR`, and gives the instrumented case90s. No further browser or layout campaign follows.

The combined conversion helper remains **NOT PASS**: it rejects app.js because its required named-function denominator is empty. Repair stopped at the agreed diagnostic bound; no default100%, readiness or whole-JS branch/function acceptance is claimed. One read-only inspection of the existing captures identified two same-URL script entries per Phoenix journey. Entry0 has no source-owned function/branch maps: its converter-default100% is invalid and must not be aggregated. Rebulú's app.js entry1 also lacks a mapped denominator and must not contribute default100%.

Direct standard-converter output from the real fixture's **entry1**, with nonempty mapped branches, provides this narrower source-owned evidence for root review:

| Source | Source lines/statements | Named functions | V8/Istanbul branches |
| --- | --- | --- | --- |
| app.js |85/94 (90.42%)|0 denominator, N/A|3/3 (100%)|
| game.js |104/124 (83.87%)|10/14 (71.42%)|35/45 (77.77%)|

app.js misses existing dev-editor keyboard lines81–89. game.js misses31–33,71–79,82–83,109,113–117: disconnected/refunded/interrupted, retry and cleanup variants. Its Rebulú-only entry1 separately measures50/124 lines (40.32%),13 functions/0 branches; it is the expected no-game-root path and cannot replace the fixture journey. These line measurements exceed80%, while game.js branch/function percentages remain below80%; project-policy interpretation and acceptance belong to root. No unrelated private-fixture behaviors were forced solely to increase a percentage.

Raw captures: `/tmp/spec117-coverage-evidence/{scene-native,fixture-phoenix,rebulu-phoenix}.json`. Complete direct app/game `statementMap`, `s`, `fnMap`, `f`, `branchMap`, `b`, entry identity and exact bundle/map SHA256 are retained in `app-game-source-maps.json`; per-entry summaries/gaps are in `app-game-converter-inspection.json`. Helper is `test/support/source_mapped_coverage.mjs`; `conversion.log` retains its final refusal. The earlier successful `source-mapped-summary.json` is the native-only result, not a passing combined report. Root can select the smaller adequate reporting path from these captures without another browser run.

## Local verification and limits

Node24.16.0 pure Rebulú target remains **15/15 PASS**,94.03% lines /94.62% branches /88.41% functions: engine100% lines, session100%, practice95.83%, retained utility90.48%. Existing utility diagnostics/conversion helpers and startup event registration remain explicit gaps. Dispatcher guard cases **5/5 PASS**. Strict production scene TypeScript check uses the already existing external TypeScript5.9.3 compiler with no new application dependency. Scoped Elixir formatting, JS parse and diff checks pass. Actual app/CSS/private-worker builds are exercised by the browser launcher; the separate converter audit is clean.

Local raw logs, coverage exports/converted JSON, metadata and exact fingerprints remain private under `/tmp/spec117-coverage-evidence/`; ignored BEAM export stays in the owned worktree. No credential, authenticated HTML or incident payload is committed. Substantial jobs serialize through the shared `verification.lock`. Owned PostgreSQL partition `_spec117_coverage`, browser database `juegamuchachon_e2e_spec117_coverage`, port4117; Erlang `+S 4:4`. Trusted runners alone read ignored `.env.dev`; no `.envrc` sourcing or owner/staging credential work.

Execution snapshots identify Linux7.2.15, AMD A8-3850, four available logical CPUs/affinity0–3, Node24.16.0 and kernel-visible RAM7,263,068,160bytes. Ancestor cgroup limits, browser renderer/GPU acceleration and separate database-process limits remain unknown. This is local headless Chromium, not native scheduling, sustained capacity, actual-device, staging, deployment or owner acceptance. Later exact phases/scoring/deadboard/competition stay outside this receipt. Root retains combined review and prerequisite-unlock decisions; the explicit next action is to review the direct source-owned app/game maps and resolve the reporting gate, without restarting the stopped tooling investigation.


## Offline reporting correction (review-fix worker)

This section supersedes the reporting refusal and next action above while preserving them as the bounded-investigation history. Worker `worker/spec117-coverage-report` began clean at integration `4a3aab6bd05f848c127c3df2064cfaa2be6a5122` and fast-forwarded the unchanged review candidate `12daf5ab94c72f9273898d0da0435ca6848ca99f`. It changes only the reporting helper, two focused offline tests and this receipt. There is no additional product change, future-ticket work, browser/server/PG/MCP launch, dependency installation, raster generation or deployment.

**Actual reporting RED → GREEN:** the original helper on the existing captures exited1 with `app.js must be measured`. The focused new `source_mapped_coverage.test.mjs` then failed the intended assertion `anonymous app with mapped branches must be measured`: the standard converter produced mapped branches but the helper omitted the module because named functions were absent. The smallest eligibility fix changes the two-denominator requirement to accept either mapped denominator; every empty metric reports JSON `pct: null` (N/A). Entry0s with neither map remain excluded. The synthetic test uses the actual pinned converter and the existing locked `@jridgewell/gen-mapping`, preserving the missed nested function/branch lines3/6. The final **3/3 helper tests PASS** also prove independent same-URL entries never erase missed lines, exact served-bundle mismatch is rejected, unrelated JSON is ignored and worktree paths normalize only after current source byte equality. No new test framework or application dependency was added.

The helper now writes `<capture>.entry-<index>.istanbul.json` and identifies each module's capture/entry in `source-mapped-summary.json`. It deliberately does **not** union generated function/branch maps from different entries/builds. Earlier aggregate `.istanbul.json` files are historical outputs; the new per-entry report is authoritative. `PHOENIX_BUNDLE_PATH` selects the existing exact original build in the earlier worker tree, while every selected original source is compared against this worker's current source bytes. Complete helper conversion of all three **existing** captures is now **PASS**, with the unchanged narrow results:

| Seam / source | Source lines | Named functions | V8/Istanbul branches |
| --- | --- | --- | --- |
| actual Phoenix fixture entry1 / app.js |85/94 (90.42%)|0, N/A|3/3 (100%)|
| actual Phoenix fixture entry1 / game.js |104/124 (83.87%)|10/14 (71.42%)|35/45 (77.77%)|
| actual Phoenix Rebulú entry1 / scene.ts |88/166 (53.01%)|12/19 (63.15%)|35/45 (77.77%)|
| isolated native Pixi entry0 / scene.ts |166/166 (100%)|19/19 (100%)|106/115 (92.17%)|
| actual unchanged Node ESM / game.js |124/124 (100%)|14/14 (100%)|97/97 (100%)|

The Node row is independent sufficient module evidence, **not** a merged percentage or a Phoenix/browser result. `game_lifecycle.test.mjs` loads the unchanged production bytes through `vm.SourceTextModule`, substitutes only the imported Phoenix socket with a `SyntheticModule`, and uses fake DOM/control events. Its five behavioral subcases prove unavailable/missing-identity and duplicate mounts, real roster/control updates and ordered/latest-queued input, disconnect/error/snapshot/timeout recovery, all four terminal statuses, and pagehide listener removal/stale callback rejection/remount. The test additionally checks inspector-retrieved script bytes equal the production source and obtains precise coverage from exactly one module entry. Standard conversion uses the same pinned `v8-to-istanbul@9.3.0` / `istanbul-lib-coverage@3.2.2`, without source transforms, real waiting or browser instrumentation. This is characterization of existing correct behavior, so no fabricated product RED is attributed to it. Initial test-harness issues (cross-VM object prototypes and enabling the Debugger agent for source retrieval) were corrected before the successful final run.

The Node V8-converter report has no missed recorded lines/functions/branches; this does **not** establish exhaustive AST branch coverage or all hostile payload combinations. Browser fixture callback gaps and the native scene's nine branch gaps remain visible in their own rows. app.js still misses dev-editor lines81–89; its empty named-function metric cannot be called100%. The source-line80 policy applies per affected executable source, using these truthful complementary seams plus the nine prior source-consistent server results; this receipt does not assert whole-application coverage or overall ticket acceptance.

**Integrity:** current source SHA256s remain app `0463cc852f8f1fcdb8017e77a7d954b9c8314fc5a00923fce378962b0a409588`, game `251418757048cea5a91ab64ac97c0919b1901c966ceb3c7647fbd8562bcbf76c`, scene `8c89785629cc92a048f071c9ca86239d564e36ecb6e5b59698a663bff8d13c6f`. The Phoenix bundle/map hashes remain `6cd0c0482809ac618b5204a6ae2ebbd13623765e6b3be97ca0f49fa1ddc9b753` / `4d3157e1a5a63549ffc407bff78da20863c192b37d798497c573786f4161b993`. The report labels `mapSha256` as SHA256 of the **raw decoded inline-map UTF-8 bytes**. Native map raw hash is `39e40eb571c666c17637c32ec3d758ee4beaf29cd0f494e804adae287472a560`; the earlier `393748a8b1f97747fb74145b61c5b62bd1baa4d1c3baf83b9cb9dcdd717db576` is the same map parsed and compactly reserialized, not a different source revision. Independent read-only reproduction and exact full-object comparisons are retained at `/home/loldlm/.local/state/juegamuchachon/spec117/coverage-integrity-review.md`; that audit did not rerun/import BEAM coverage or review these subsequent reporting edits.

Actual commands (run from this worker tree, substantial commands under the existing `verification.lock`):

```sh
COVERAGE_TOOL_ROOT=/home/loldlm/.local/state/juegamuchachon/spec117/coverage-tools \
GAME_LIFECYCLE_COVERAGE_DIR=/tmp/spec117-coverage-evidence \
node --experimental-vm-modules --test test/support/source_mapped_coverage.test.mjs test/support/game_lifecycle.test.mjs assets/js/game_dispatch.test.mjs

COVERAGE_TOOL_ROOT=/home/loldlm/.local/state/juegamuchachon/spec117/coverage-tools \
PHOENIX_BUNDLE_PATH=/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec117/coverage/priv/static/assets/js/app.js \
node test/support/source_mapped_coverage.mjs /tmp/spec117-coverage-evidence
```

After merging the actual unchanged integration tip `4a3aab6` (already up to date), final focused combined Node result **14/14 PASS**,0 skipped,2.04s (five existing dispatcher tests, three helper tests and six counted lifecycle parent/subtests). New `.mjs` parse checks, scoped secret/network review and diff check PASS. A final full-object comparison also passes for all three eligible app/game Istanbul objects against the saved direct-converter evidence, and for the native scene object; only byte-verified worktree paths differ. There is no app-source/dependency change requiring another build/type/server/browser campaign; prior candidate build/type/native/server evidence remains separately recorded. Private logs are `report-fix-{red,green,tests}.log`, `helper-regression-test.log`; exact unchanged-module raw coverage, standard Istanbul data and summary are `game-node{,.istanbul,-summary}.json`. `report-fix-environment.json` identifies this actual test-driver context: Linux7.2.15 / Node24.16.0 / AMD A8-3850 / four available CPUs; the existing unknown physical/device/cgroup limits remain unknown. Logs and captured code/ranges stay outside Git, with no credentials accessed.

Next action: root independently reviews this combined candidate against the immutable original baseline and decides initial coverage acceptance/prerequisite unlock. No owner, device, capacity, readiness, deployment or overall specification-completion claim is made here.

## Coordinator independent integration

Fresh independent merger integrated final worker `39544960fd4c7810a50f0fbc9bc1d4f98f1c9fe7` (including native candidate `12daf5a`) as `7ddc3651244475acdbd931f9c076c2d207b1e27a`. Actual root checks: offline14/14 (1.83s), Rebulú15/15 (2.11s,94.03% measured footprint lines), real PostgreSQL8/8 (5.9s, `_spec117_mcov`, seed117117); saved-capture conversion/current hashes, compile warnings-as-errors, assets.build, scoped format,10 syntax checks, built guards and immutable-baseline diff all PASS. The unchanged66-case server export and actual code-current native evidence were reused without a new campaign.

The [independent data audit](coverage-integrity-review.md) reproduced all eight app/game entry objects and verified both app module spans, source identity and invalid-default exclusion. Its native map-hash labeling finding is resolved in the offline follow-up: raw decoded JSON and compact-reserialized JSON hashes are distinct conventions, not source divergence. T01/T02 scoped local acceptance can close; root retains the explicit T03 unlock and later final-scope review.
