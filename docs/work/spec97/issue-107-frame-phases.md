# Ticket 107: bounded component frame phases

**The one selected experiment completed all eight blocks, but diagnostic integrity FAILs.** Four blocks retain nonzero invalid-clock counts; exact simultaneous rendering throughout both pages is also unproved. This is a component observation, not a product quality PASS, causal rendering improvement, capacity result or acceptance of107. The original/current resource failures and all31 fixed caps remain binding;109 waits and PR110 stays draft.

Only `deployment/benchmark/culebreo-frame-phases.mjs`, its focused test and this receipt are added. Tracked application `lib/assets/config/priv`, Mix and npm manifests/locks are byte-identical to frozen `4586e36a4ef6852eae0d994443669f18c11010bf` (reviewed productceca758/game0.5.2). New isolated branch `worker/spec97-issue107-frame-phases` was created from4586, then merged rootdocsa60cf656e5bd882d9e661be39f965484941f1fbc before edits (merge2bd7cdee1f1f17aa96a23da76c3e58de28cceed5). The then-current root docs-only recovery tip `5faffa2a1885e56639fabd00ea67f8e0cf87f78d` is merged before handoff. Original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. Root owns shared execution/GitHub/PR and further experiment selection.

## Selected component and exclusions

The unchanged mount/interpolator/renderer and notices initializer are bundled with the existing pinned Mix esbuild0.25.4 binary. Actual `GameHTML.show`/immersive `Layouts.app` markup is rendered from the cached frozen compiled modules using the actual pure `SnakeDisplayProfile.quote/freeze` contract in an isolated Elixir VM with no application/server/DB start. Only endpoint path metadata is supplied to render links. Frozen compiled `priv/static/assets/css/app.css` bytes are reused. Full composition includes this markup/CSS and the unchanged notices initializer. Bare uses the same mount DOM with diagnostic Canvas sizing and hides the other nodes, with no app CSS/notices initializer.

This omits the remaining app bootstrap/LiveView/Socket machinery, real server mechanics, runtime producer, network, financial calls and active player/controller input. Steering/transport/HUD functions still execute, but input is idle and transport has no desired command. The synthetic state is not a gameplay workload or whole-game overhead correction. Current quality draw means30.968930/30.838796>30.044ms, peer age281.2>222ms, original draw failures, one unclassified interrupted input and the old visible composite failure remain. The owner first-pixel response-definition decision is unanswered.

Two fresh native headless Chromium156.0.8078.4 contexts are created per block, viewport/CSS/backing1280×1000 and DPR1, localees-VE. The existing `headlessBrowserLaunch` factory removes DISPLAY/WAYLAND_DISPLAY only from the owned browser child; no launch flags or clocks are changed. Each page receives the exact frozen observer composition: selectionfeedback-0.5.2, fineCanvascostsfalse, agewindowtrue, deathtrace true, visiblestagesfalse. Synthetic in-memory EventTarget WebSocket frames traverse each observer’s registered message listener before the synthetic Socket forwards the same event to normal mount transport hooks. No direct observer-state mutation occurs. Normal parser/age/death/scene work is active.

The existing upper calibration geometry is reused: own119/peer21 body points,40 natural food, no boost/protection. Deterministic rotations and translations change body positions relative to the own-follow camera; Canvas hashes at0 and0.7 radians differ. This fixed synthetic119-point curve is the prior calibration fixture, not a strict actual119/528-arc quality qualification. Every condition advances public elapsed100ms on a native100ms interval, so static pages still update the actual clock DOM and full notices observer. All blocks preserve this cadence and dimensions.

**Overlap limitation:** `Promise.all` prepares/mounts both contexts asynchronously, without a shared start/end rendering barrier. Every page completes its own60 warm+120 measured callbacks and both are concurrently active for much of the block, but exact overlap for every measured callback is not recorded or proved; the leading page may finish before its partner. No claim of1920 strictly simultaneous two-page measured draws follows. This defect is retained; there is no replacement run.

## Predeclared protocol and phase meaning

Before the first block, `declaration.json` fixed A=bare/static,B=bare/moving,C=full/static,D=full/moving and order **A B D C C D B A**, two pages each,60 warm+120 measured/page/block,90s total deadline,1MiB artifact ceiling and >30.044ms outer-clear gap rule. Native rAF timestamps reach the original callback unchanged and each product callback schedules normally once. No rAF suppression or replacement timer is used. Fresh contexts prevent wrapper/population carryover.

Numeric phases:0 native rAF interval;1 outer clear interval;2 callback entry→outer clear;3 outer clear-wrapper chain;4 clear-wrapper return→outer restore entry (Canvas-call span including per-call observers);5 restore chain including native and primary/local probes;6 complete synchronous product callback;7 restore return→callback exit (steering/transport/HUD/scheduling);8 previous callback exit→current callback entry;9 callback entry−native rAF timestamp. Phase5 is not observer-only. Phase8 does not identify GPU/raster/compositor/presentation or separate notices microtasks, scheduling and other browser work. Diagnostic wrapper/clock overhead is included/unknown and is never subtracted.

Each phase has23 fixed bins with count/sum/max, including a final overflow bin; maxima are direct group maxima, never cumulative-max differences. Warm and measured histograms/counts stay separate; warm is explicitly excluded from measured summaries. First-measured-gap context retains at most7 numeric rows per page/block (up to3 predecessors plus first crossing and successors); warm excursions retain complete counts/histograms but no context. Each row joins block/page/callback/draw ordinal/native timestamp and the outer entry/clear/restore/exit positions. No payloads, actor IDs, socket references, URLs, arbitrary strings, raw RGBA/screenshots or full CDP traces are persisted. Source names/cryptographic hashes and fixed environment metadata are separate from numeric observations.

## Actual run

UTC `2026-11-07T06:38:12.599Z`→`2026-11-07T06:38:41.168Z`; wall **28568.542962ms** (<90000). All8 scheduled blocks ran exactly once:16page populations,2880callbacks=2880draws=960warm+1920measured. No timeout/unfinished block, missing draw, duplicate draw, row/buffer overflow, hidden/unfocused callback, unexpected request or page error. All16 owned contexts closed and browser closed; the Node command exited1 because four blocks failed integrity validation.

Invalid counts total18, consistent with9 rejected negative entry−native-timestamp observations:4warm and5measured. Source counts each once at entry and once at phase9 histogram validation. Phase9 retained956/960warm and1915/1920measured observations; these are explicitly incomplete populations. The negative values themselves were not in retained gap rows and were not exported: all9 exact values and their range are unavailable. Their magnitude and cause remain unknown; no scheduling origin is assigned. No clamp, subtraction, reclassification, resampling or rerun occurred. All other per-draw phase histograms retain960warm/1920measured; native/clear intervals retain944warm/1920measured, excluding the first interval per fresh page. All bins sum to their reported counts.

The table reports measured observations, including failed blocks; rounded values provide no quality allowance. Each page has60warm/120measured draws. `invalid` is all warm+measured increments; `gaps` is measured >30.044ms crossings. `scene` is accepted full-window primary/local snapshots, which agree and advance on every page.

| Block/condition | Page | Integrity | Native interval mean ms | Clear interval mean/max ms | Callback mean ms | Gaps | Invalid | Scene |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0/A | 0 | PASS | 16.805000 | 16.776667/26.000 | 0.684167 | 0 | 0 | 31 |
| 0/A | 1 | PASS | 16.804167 | 16.785000/26.400 | 0.741667 | 0 | 0 | 31 |
| 1/B | 0 | PASS | 16.805000 | 16.894167/38.000 | 0.712500 | 1 | 0 | 31 |
| 1/B | 1 | PASS | 16.805833 | 16.838333/27.500 | 0.810000 | 0 | 0 | 31 |
| 2/D | 0 | FAIL | 18.471667 | 18.524167/34.200 | 0.945000 | 1 | 4 | 34 |
| 2/D | 1 | FAIL | 18.749167 | 18.714167/40.100 | 0.928333 | 3 | 4 | 35 |
| 3/C | 0 | FAIL | 18.888333 | 18.808333/39.300 | 0.964167 | 3 | 2 | 34 |
| 3/C | 1 | PASS | 18.610000 | 18.541667/34.200 | 0.970000 | 2 | 0 | 34 |
| 4/C | 0 | PASS | 19.165833 | 19.226667/38.800 | 0.949167 | 4 | 0 | 35 |
| 4/C | 1 | FAIL | 18.750000 | 18.757500/29.200 | 0.886667 | 0 | 2 | 35 |
| 5/D | 0 | FAIL | 18.887500 | 18.827500/37.000 | 1.017500 | 4 | 4 | 35 |
| 5/D | 1 | FAIL | 18.333333 | 18.381667/35.300 | 0.950833 | 1 | 2 | 34 |
| 6/B | 0 | PASS | 16.665833 | 16.563333/23.400 | 0.746667 | 0 | 0 | 31 |
| 6/B | 1 | PASS | 16.666667 | 16.612500/23.800 | 0.694167 | 0 | 0 | 32 |
| 7/A | 0 | PASS | 16.805000 | 16.802500/24.900 | 0.692500 | 0 | 0 | 31 |
| 7/A | 1 | PASS | 16.804167 | 16.819167/24.500 | 0.727500 | 0 | 0 | 31 |

| Block/page | Preclear mean ms | Clear chain mean ms | Canvas span mean ms | Restore chain mean ms | Postrestore mean ms | Exit→entry mean ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0/0 | 0.150833 | 0.055833 | 0.316667 | 0.101667 | 0.059167 | 16.092500 |
| 0/1 | 0.165833 | 0.062500 | 0.345000 | 0.099167 | 0.069167 | 16.042500 |
| 1/0 | 0.179167 | 0.047500 | 0.328333 | 0.108333 | 0.049167 | 16.182500 |
| 1/1 | 0.209167 | 0.050000 | 0.389167 | 0.104167 | 0.057500 | 16.028333 |
| 2/0 | 0.383333 | 0.060833 | 0.320000 | 0.096667 | 0.084167 | 17.579167 |
| 2/1 | 0.379167 | 0.056667 | 0.342500 | 0.090833 | 0.059167 | 17.785000 |
| 3/0 | 0.423333 | 0.061667 | 0.336667 | 0.085000 | 0.057500 | 17.839167 |
| 3/1 | 0.404167 | 0.076667 | 0.346667 | 0.095000 | 0.047500 | 17.572500 |
| 4/0 | 0.425000 | 0.063333 | 0.320000 | 0.081667 | 0.059167 | 18.278333 |
| 4/1 | 0.340833 | 0.064167 | 0.332500 | 0.093333 | 0.055833 | 17.874167 |
| 5/0 | 0.467500 | 0.071667 | 0.322500 | 0.093333 | 0.062500 | 17.810833 |
| 5/1 | 0.391667 | 0.064167 | 0.344167 | 0.095833 | 0.055000 | 17.432500 |
| 6/0 | 0.195000 | 0.058333 | 0.341667 | 0.103333 | 0.048333 | 15.815000 |
| 6/1 | 0.173333 | 0.057500 | 0.323333 | 0.093333 | 0.046667 | 15.919167 |
| 7/0 | 0.173333 | 0.060000 | 0.311667 | 0.091667 | 0.055833 | 16.110000 |
| 7/1 | 0.166667 | 0.064167 | 0.350833 | 0.096667 | 0.049167 | 16.090000 |

All primary/local draw counts are180/page, primary CPU counts180 and clear intervals179. All parser invalid/hidden draws/visible pixel readbacks/death transitions, scene dropped samples, age diagnostic errors/dropped records/missing clear boundaries/crossings/unfinished windows are0. Every page proves first actual draw, accepted own-frame/body equality, mount elapsed equality,119/21 body points,40food, dimensions/DPR, native-clock provenance and cleanup. Snapshot counts31–35 prove callback ingestion and scene advancement, not real state freshness.

One joined retained example: block2/D,page1,draw62 has40.100ms outer-clear interval and50ms native-rAF interval. The preceding callback used1.800ms; its exit→current entry gap is39.200ms, with current−prior preclear difference−0.900ms:39.2+1.8−0.9=40.1ms. This identifies a large interval outside the two enclosed synchronous product callbacks in this synthetic component. It does not locate notices/scheduling/raster/GPU or explain the actual game’s30.97ms mean. This happens to be the observed global measured clear maximum; other retained first crossings and global maxima remain separate. No causal improvement or product optimization follows.

## Negative controls, TDD and verification

Final preflight has four12-callback native pages (48draws), with equal frozen previous/current geometry at each pose. Bare/full Canvas SHA256 is identical for pose0: `ac7b445564023d9edd67570e88378065aac8c5bfb79a9894834f9a682377b0b1`; pose0.7: `21078a6eb1616a3c064f3bea2ec18475a6b117b62f24ddbe4e9296c7c2d50022`. Different poses differ. Hashing occurs after callbacks stop, outside measured blocks; RGBA never leaves the page. Every control proves first draw, snapshot/scene counts>=2, current own body/elapsed, exact dimensions, unchanged native clock/timestamp forwarding and cleanup. All4contexts close; no network/pageerror.

Preparation retains three earlier control outputs: setup01 used a manually supplied hidden contract and3callbacks/page (12draws), then was replaced prospectively by actual immutable-profile rendering and12callbacks/page (setup02,48draws). Setup03 (48draws) followed the seven-total-row integrity fix; final control then removed an inferred missing dropped-field default and exports actual age counters. All156preflight draws are separate from the2880 timed draws and remain indexed; no timed block was repeated. The initial no-start HEEx render failed because endpoint path metadata was absent; adding only isolated VM path metadata allowed actual rendering without endpoint/server start. Neither this setup failure nor initial missing-helper import is a runtime RED.

ECC `tdd-workflow` was the sole implementation cycle, replacing delegated Matt TDD; extra checkpoint commits were not selected. Tests cover bounded numeric export, hist count/bin reconciliation and maxima, missing/duplicate/overflow/order errors, callback-without-draw populations, seven-row hard bound, timestamp/receiver forwarding, chained Canvas observer return effects, exception propagation and ownership-safe cleanup.

Actual behavioral RED1: `node --test test/benchmark/culebreo_frame_phases.test.mjs` produced5/6PASS, with native callback-without-draw intervals expected2/actual1. Minimal change includes every callback in native/work populations independently of draw populations; same target6/6GREEN. Actual RED2 after adding the page/block hard-bound counterexample produced6/7PASS because two seven-row groups exported14rows; measured-only context (warm counts unchanged) makes the same target7/7GREEN. Earlier initial import failure deliberately referenced the missing new helper; a separate mistaken warm-context expectation was corrected and is not claimed as behavioral RED.

Final command: `node --test --experimental-test-coverage --test-coverage-include='deployment/benchmark/culebreo-frame-phases.mjs' test/benchmark/culebreo_frame_phases.test.mjs test/benchmark/culebreo_browser_environment.test.mjs test/benchmark/snake_draw_cost.test.mjs test/benchmark/snake_source.test.mjs test/benchmark/culebreo_age_window.test.mjs` → **31/31PASS**, new helper **100%lines/99.07%branches/100%functions**. Coverage applies to the tracked pure helper/wrappers; the private runner has native control/run evidence, not fabricated Node source coverage. Existing default-off/legacy observer report equivalence tests pass. No148client/73PG repeat is claimed; application files are unchanged.

Pinned esbuild bundling of unchanged mount/notices plus the helper succeeds in every preparation/control/run invocation. Node24.16.0/npm11.13.0 and existing Playwright1.64.1 are reused; ECC package-manager detection selects npm from package.json. `node --check` for both new source/test and `git diff --check` PASS. Focused `rg` security scan for credentials/storage/network/environment/console patterns in new tracked source/test returns no matches. No new dependency/framework/hook or standalone TypeScript checker is introduced. Applicable code/format/security review found no product edits; final independent review belongs to root. Existing module-type/experimental-strip warnings remain informational and dependencies/locks are unchanged. One post-run version check mistakenly invoked the native ELF binary through Node and failed; invoking `_build/esbuild-linux-x64 --version` directly correctly reports0.25.4. This command mistake is not TDD RED or an asset-build failure.

## Private artifacts and source binding

Private directory `/home/loldlm/.local/state/juegamuchachon/spec97-issue107/frame-phases-20261107` is0700; every file was created under umask077 and is0600. All JSON numeric outputs are below the1MiB ceiling; the actual run is338266bytes. Phase context max7rows/page/block,23bins/phase,512callback capture limit; no count or row overflow. Artifact metadata binds every actual product/observer source hash, compiled component/observer bundles, CSS and markup. Final controls and timed run have identical source/bundle/runner hashes. Immutable application diff is empty.

| Artifact | Bytes | SHA256 |
| --- | ---: | --- |
| run-01.json | 338266 | `b407f9e62d453c7204cf712058c362bf88046acdf4ad735c5c3ee4bea4c6bb30` |
| declaration.json | 8840 | `4a1f85b2a6ed1e89de6bca309be15ffe5d1267ee3fc0cb734212cdbaa630bcba` |
| check.json | 88236 | `406d7ad32c4addfcb567bcfe7c97d5054ad93a9b9ecf2b6363363c679c2696a9` |
| run-01.log | 3682 | `e9c34b02518db3293cb996ab46a2ef8a9eaa1a45719e94e766042a114303749e` |
| run.mjs | 15206 | `0835382b8f44a32f553d28fa2b0e04b9fb6cf37b884e1e930259676cb22e2274` |
| render.exs | 623 | `c4685ff4793cdd24ee40ff1fb1cc58b8a2f848090b1bb9c94eed4d9528ddd708` |
| immersive.html | 13477 | `10cb759acdffb4936925c740cec211332eb22c8f94d575870fa34151ce746fc6` |
| check-setup-01.json | 80973 | `332cadd36502d7a4e35a5e0bca2993bc1bf5fa8e73b2b5386f5f120c226f3de3` |
| check-setup-02.json | 85504 | `85385501073416fdc93935c7734db654ce0a47aeaeecf55e6994ce13b3547d15` |
| check-setup-03.json | 87907 | `246c60bcc6ae9b424faa8c82e905588fa7269585d24308968780b852180655e3` |

All owned browser contexts/browser, isolated render VM and Node commands have stopped. ALL-heavy lease was explicitly released to root at2026-11-07 06:43:02UTC; no further experiment or source correction was selected. No application/competitive server, DB/container/volume, QA cohort, credentials, provider, SMTP, staging/deployment or unrelated desktop service was touched. No GitHub/push action occurred.

Next action: root independently reviews retained artifacts and these integrity/fidelity gaps before selecting any further diagnostic. If a future seam is selected, distinguish valid signed native timestamp offset from invalid event ordering, retain bounded failure-origin evidence, and coordinate a measured overlap barrier. A later minimal allowlisted browser trace could locate work outside synchronous callbacks, only after root selection; this result does not authorize it or a product patch.
