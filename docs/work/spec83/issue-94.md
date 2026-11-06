# Ticket94 — current-art and actual-preview measurement evidence

Scope: [ticket](../../tickets/visual-identity-upgrade/11-rendering-evidence.md), specification83stories132–133, [delegated owner direction](owner-direction.md). Standalone only; no application, saved game/contact, finance, schema, API, credential, dependency or deployment change. Original review baseline7397594a8fcfbec40fad067218653678ead8c799; prerequisite85/86 integration08c80f4934a1c00fa451636ad465170c6cebdac7. Shared execution record/tracker remains coordinator-owned.

Current [measurement guide](../../../design/identity/render-measurements.md) is canonical for protocol, exact source roles, commands, metric limits and physical-target resolver. Implementation source was frozen before actual timing; revision-linked raw results and pending-target judgments are below.

## Implemented seams and TDD

ECC tdd-workflow was the sole cycle, replacing delegated Matt TDD; actual package detector selected npm from package.json/lockfile, existing Node24.16.0/npm11.13.0/Playwright1.64.1. No extra checkpoint commits selected. Journeys reuse the existing deterministic lab: prepare→scene→run/stop/error→retain/export, plus actual catalog→detail→pause with one SVG.

| Behavior | Actual RED | Actual GREEN |
| --- | --- | --- |
| Equivalent revised-body adapter | `node --test test/benchmark/identity_render_lab.test.mjs`:4pass/1fail, executed new test `bodyLayers is not a function` after healthy existing tests. Earlier missing named-export import failure was replaced with namespace import to obtain healthy runtime RED. | Same5/5pass: actual nine material strips, current18.75outline, patterns/opacity and complete long-body/cache bounds. |
| Preview partial/failed statistics | Same command:5pass/1fail, executed `previewSamples is not a function`. | Same6/6pass: empty failed samples→null stats;90sample crop after30warmup; partial valid samples summarized; null unavailable cadence retained with null stats. |

`node --test --experimental-test-coverage --test-coverage-include='**/render-model.mjs' test/benchmark/identity_render_lab.test.mjs`:6/6pass, **100% lines/branches/functions** for maintained pure model. Shared current art/preview pure tests7/7pass. Existing Node typeless package warning is retained; no package metadata change. Ordinary scoped implementation commit preserves RED/GREEN evidence, no TDD checkpoint commits.

Browser command: `/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 design/identity/tools/run-render-review.py env IDENTITY_REVIEW=1 IDENTITY_RENDER_EVIDENCE_DIR=tmp/spec83-94-functional npm run test:e2e -- test/e2e/identity_render_lab.spec.ts test/e2e/identity_culebreo85.spec.ts --project=chromium --timeout=60000 --output=tmp/spec83-94-test-output`: **20/20pass,32.7s**. This includes current art8, lab12, five responsive44px/focus/contrast viewports, run/stop/export/partial/resize, actual missing-resource and draw failure, shared source/neck/material proof and actual preview probe's one-build/two-participant/no-Canvas/pause/move behavior. Prior lab-only11/11pass17.3s. Existing actual catalog86lifecycle/failure/responsive/disposal suite17/17pass26.5s with the same finite launcher and `test/e2e/identity_catalog86.spec.ts`. Functional collection is outside timing, not performance evidence.

The actual preview controller remains unchanged; the injected tool-only observer wraps real decode/SVG construction/rAF rather than copying draw logic. It schedules zero rAF; timed driver uses25ms timer polling. Clock/wrapper/poll overhead is disclosed. Shared `bodyMaterial` is extracted unchanged for two real adapters; native current SVG output remains covered by existing visual/material tests. No new framework.

## Measurement and judgment

Measured current source and historical attribution are separated below. Historical measured source32c9da4eaea04d0499a56c7715776341a55d9692matches all six original raw source/asset hashes in final Chromium/headlessOpera/headedOpera, separate from immutable main review baseline7397594; exploratory evidence lacks that hash map and keeps its original attribution. Historical [Chromium success, headless Opera failure and isolated headed Opera success](../spec64/render-lab/observations.md) remain unchanged with original hashes and conditions; installed Opera is now139.0.6053.38, so old139.0.6053.22results are not current-browser acceptance.

Physical SM-T725 Chrome, phone model/browser identification, actual physical-size/touch/art-performance remain pending. [Guide resolver](../../../design/identity/render-measurements.md#evidence-and-unresolved-acceptance) names the next authorized operator checks; delegated art review cannot supply missing physical measurements.

## Frozen-source actual measurements

All primary runs measured **clean `c5539031a0f972b9cf6951138d0948ca06f5e3e6`**, not a guessed current main. [Chromium raw](../../../design/identity/evidence/spec83-measurements/chromium.json), [headless Opera failed smoke](../../../design/identity/evidence/spec83-measurements/opera.json), [headed Opera failed art/preview attempts](../../../design/identity/evidence/spec83-measurements/opera-headed.json) and [compact individual-repeat summary](../../../design/identity/evidence/spec83-measurements/summary.json) retain exact source/tool/asset SHA256 and bytes, raw pairs, order, warmup, sample counts, partials, flags, hardware, focus and timestamps. The baseline is the current reduced-detail geometry in each run; the matched pair is actual current direct/cache. Historical73 is a separate unequal-detail/art/source/environment reference, never relabeled.

The coordinated timing window had no own functional tests, screenshots, coverage, exports or generation; other agents were restricted to concise reporting/light Git metadata. Normal owner Opera, remote desktop and root4174 stayed running. No quiet/controlled-host claim. Finite4199 server and exact browser/command groups were closed after each run; root4174/owner profile remained untouched.

AMD A8-3850 APU,7,263,371,264OS-visible bytes (~6.76GiB),4reported threads, Linux7.1.1-76070101-generic, Node24.16.0/npm11.13.0/Playwright1.64.1. Viewport1280×800,DPR1. Canvas CSS1070×695.5, backing1070×695=743,650px, ratio1, authoring1000×650, scale1.0692307692. Actual current sparse2/12/2 and crowded12/70/10 counts, seed64, body points104/456 including80point long bodies, names/value labels, normal state/no boost/protection/glow/blur and quality details are declared in the [guide](../../../design/identity/render-measurements.md#actual-workload-and-valid-comparisons). Direct/cache share actual geometry/head96×64/material/food/background and detail; geometry reference has deliberately less detail. This is authored frame/contact-independent drawing, not simulation.

| Mode | UTC interval, 2026-11-06 | Engine / product / graphics | Actual outcome; one-minute load start→end |
| --- | --- | --- | --- |
| Chromium headless |03:23:47.874–03:24:43.269|156.0.8078.4 / pinned / ANGLE Vulkan SwiftShader|18Canvas+6SVGcomplete;1.61→1.63|
| Opera headless |03:25:20.383–03:25:34.893|155.0.8059.85 /139.0.6053.38 / ANGLE Vulkan SwiftShader|120callback/8s smoke failed after8callbacks; no full batch or sampled-art distributions;1.24→1.26|
| Opera headed DISPLAY`:0` |03:25:53.958–03:29:31.709|155.0.8059.85 /139.0.6053.38 / ANGLE Mesa AMD SUMO OpenGL4.5|Startup120callbacks/1978.7ms passed; all18Canvas+6SVGattempts later deadline-failed;1.06→0.66|

Headed/headless graphics are separate. Every primary sampled endpoint reports visible/hasFocus=true. Original73 used Opera139.0.6053.22, different from current.38. No owner-profile behavior is inferred. Headed helper exited0 while artifact said`partial-or-failed`: this is **not** a performance pass. No additional full failed batch or deadline extension was used.

## Preparation, distinct from recurring work

Exactly three named current artwork files total **11,905bytes**: focused4520, relaxed4464, elements2921. Original73total11,529bytes differs by376; changed art/frame/material/detail and host load make cross-revision cost comparisons noncausal. No new art/font export was made. Each primary artifact records source-file bytes/hashes; preview additionally records actual local-page resource bytes/hashes, resource transfer/encoded timings and decode operations. Page-wide resources include covers/marks/fonts separately from the three named art files. Local browser/disk/cache effects prevent a cold-network claim.

| Preparation | Chromium, ms | Headed Opera, ms |
| --- | --- | --- |
| Focused fetch body / decode |110.1 /9.6|220.8 /42.5|
| Relaxed fetch body / decode |102.8 /15.2|239.0 /23.1|
| Elements fetch body / parse |112.3 /5.3|236.4 /17.5|
| Shared body Path2D preparation |17.8|19.5|
| Cache build / total ready |5.2 /245.5|11.5 /323.7|
| Actual preview SVG build+first draw / navigation→ready |8.6 /329.3|28.6 /1386.2|
| Actual preview focused/relaxed/elements decode calls |3.7 /2.0 /0.1|932.8 /934.6 /0.1|

Parallel asset times cannot be summed into an invented total. Canvas head decode49,152pixels and resident cache71,252pixels are counts, not RAM. The SVG elements image decode reports79,200intrinsic pixels; it remains a native SVG source. Preview construction measurement brackets actual SVG replacement through first visible update, including real kit construction/initial transform/state update and probe overhead. It is not an isolated rendering-function CPU profile. Preview navigation→ready includes loading/import/other page work. Headless Opera preparation statistics are unavailable because the collector stopped after its failed scheduling smoke.

The preview uses **one original68node SVG**,2participants/12natural/2collision and viewBox`220 75 600 440`; no Canvas exists on that page. Actual catalog SVG CSS602.375×312.53125, detail584.65625×350, bothDPR1 and no Canvas backing. Preparation stayed1 across all moves. Current `createCatalogPreview(figure)→{move(host|null),dispose()}`, `previewMode`/`previewFrame`, pause/static/retry/hidden/offscreen/disposal behavior are unchanged and independently checked. The collector wraps the actual callback, never copies draw logic or schedules its own rAF. Timer polling25ms, wrapper/clock overhead, callback CPU versus GPU paint limits remain disclosed. A timer-poll overshoot caused catalog repeat2toobserve121callbacks; only the declared first30warmup+90sample pairs were summarized, and actual count121is retained.

## Completed Chromium distributions and trade-offs

Every cell lists repeats1/2/3 in protocol order; each complete attempt has90sample pairs after30warmup. CPU is synchronous Canvas submission; rAF is native callback cadence; rate is completed draw calls per observed interval second, **not presented FPS**. Full min/mean/p50/p95/p99/max and every sample remain raw. No arbitrary pass budget.

| Scene / mode | CPU p50, ms | CPU p95, ms | rAF p95, ms | Submitted draws/s |
| --- | --- | --- | --- | --- |
| Sparse geometry, unequal detail |0.5 /0.4 /0.4|0.8 /0.7 /0.7|16.7 /16.7 /16.8|60.00 /60.00 /60.00|
| Sparse direct |0.5 /0.5 /0.5|0.7 /0.9 /0.6|16.7 /16.7 /16.7|60.00 /60.00 /60.00|
| Sparse cached |0.5 /0.4 /0.4|0.9 /0.9 /1.0|16.8 /16.8 /16.8|60.00 /60.00 /58.70|
| Crowded geometry, unequal detail |0.9 /0.8 /0.8|2.4 /1.5 /1.6|16.7 /16.8 /16.8|60.00 /59.34 /60.00|
| Crowded direct |1.4 /1.2 /1.2|1.4 /1.5 /1.5|33.4 /33.4 /33.4|52.43 /49.54 /50.95|
| Crowded cached |1.2 /1.1 /1.1|1.5 /2.0 /2.1|16.7 /16.7 /16.8|60.00 /60.00 /60.00|

All completed Canvas interval>50mscounts are0; maximum50ms is retained. Cached crowded cadence is better in this observation, while its CPU p95 is worse in all three repeats. Sparse cached p95 worsens twice and ties once. **No consistent CPU cache win** follows. Geometry usually has less work/detail, not equivalent runtime quality. No art-related full-game no-regression claim follows from these numbers or earlier lower/higher host loads.

Actual native SVG transform callbacks are a separate workload:

| Context | CPU p50, ms | CPU p95, ms | rAF p95, ms | Callback count / sampled pairs |
| --- | --- | --- | --- | --- |
| Catalog |0.1 /0.1 /0.1|0.3 /0.2 /0.2|16.8 /16.8 /16.7|120/90;121/90;120/90|
| Detail |0.1 /0.1 /0.1|0.2 /0.2 /0.2|16.8 /16.7 /16.7|120/90each|

All six completed preview interval>50mscounts are0. These low main-thread callback times include two transforms/scheduling and do not measure SVG rasterization, GPU presented frames, input latency, battery, thermal behavior or server capacity.

## Failed Opera attempts and bounded diagnostic

Headless Opera stopped honestly after its8callback/8ssmoke; lab report/statistics are null. Headed Opera passed startup but later all24art/previewattempts failed their unchanged8sdeadline. The first sparse-geometry attempt drew50frames with20partial sample pairs (CPU p50/p95=.8/.9ms; rAF p95=1016.3ms,max1072.5ms;7intervals>50ms). Remaining17Canvasattempts reached8warmupdraws each, with empty arrays/null statistics. First catalog preview reached68callbacks/38partial pairs (CPU p50/p95=.1/.3ms; rAF p95=1011.7ms,max1016.6ms;7intervals>50ms); remaining5previewattempts reached8callbacks, no sampled pairs and null statistics. Partial distributions are **not completed-repeat performance**. All reasons/raw values remain retained; no inconvenient attempt was discarded.

A separately coordinated finite [12s plain-rAF headed diagnostic](../../../design/identity/evidence/spec83-measurements/opera-headed-plain-12s.json), with [exact diagnostic source](../../../design/identity/evidence/spec83-measurements/opera-headed-plain-12s.mjs), used the same browser/flags/temp-profile/display policy and a loopback CSS-text document with zero scripts/art/canvas. It completed720callbacks in12000.6ms,180in each3swindow, visible/focus=true. It does **not** explain the primary failure. An always-slow headed mode, a demonstrated new-art cause or a fixed scheduling root cause is unsupported. The remaining problem could involve page/workload/graphics/harness interactions; this is an inference, not diagnosis. No further full batch/flag experiment was performed.

Judgment for measured `c553903`: **local Chromium implementation verified; Opera revise/pending; overall target art-performance acceptance pending**. Do not reduce authored nine-strip art or invent a budget to disguise unresolved scheduling failure. No specific expensive cosmetic effect has been isolated; all modes already omit per-frame blur/glow. Next local diagnostic is an authorized bounded comparison of a plain page under the same timer-poll driver versus the art page with real submission suspended, preserving engine/graphics/flags and recording native callbacks beyond startup; then rerun only affected protocol after a concrete diagnosed change. No blanket renderer/cache choice is made.

## Visual review, coverage and delivery limits

Curated **browser CSS-size** proofs: [sparse direct](../../../design/identity/evidence/spec83-measurements/sparse-direct.png), [sparse cached](../../../design/identity/evidence/spec83-measurements/sparse-cached.png), [crowded direct](../../../design/identity/evidence/spec83-measurements/crowded-direct.png), [crowded cached](../../../design/identity/evidence/spec83-measurements/crowded-cached.png), [actual catalog](../../../design/identity/evidence/spec83-measurements/preview-catalog.png), [detail](../../../design/identity/evidence/spec83-measurements/preview-detail.png), [narrow320](../../../design/identity/evidence/spec83-measurements/lab-320x640.png). Agent review under owner delegation: current head/neck/body is continuous, own bands/diamond and rival dots/number survive, actual natural/collision shapes and values remain distinct. Cache outlines soften slightly at fractional tile sampling. Crowded stress geometry retains occluded names/food and an illustrated-boundary-crossing long body; even sparse Bot1label is partly occluded by the own body. This is disclosed drawing composition, not collision-valid gameplay/crowd-readability acceptance. Phone-width canvas art is small; CSS capture is not physical-size/touch acceptance. No direct owner viewing of these new proofs is claimed.

[Browser coverage summary](../../../design/identity/evidence/spec83-measurements/browser-coverage-summary.json): render-lab102/124nested V8ranges82.26%,33/37functions; render-model36/41ranges87.80%,16/18functions; combined138/165ranges83.64%. These are nested executable V8ranges, **not** line/branch/byte coverage. Native model remains100%line/branch/function6/6tests. Browser-only uncovered controller paths include deadline and delayed download-URL revocation; actual Opera exercises deadline outside coverage, downloads/errors/resource failures are independently tested. Preview probe/finite-launcher operational line/branch coverage is unmeasured; actual complete/failed invocations, current probe browser checks and pure report boundaries supply their stated evidence. No whole-repository coverage is invented.

Existing stack has no standalone design build/tsc/lint script; node syntax, Python compile, actual Playwright transpilation/browser execution, direct source/hash/link/SVG/inventory/security/scope/whitespace validation are appropriate. No Mix/DB/application suite is claimed for this unchanged-application slice. [Interrupted download](../../../design/identity/evidence/spec83-measurements/interrupted-download.json) preserves actual reviewer stop/export behavior outside timing. Historical measurements/numeric observations remain unchanged; their active source links now point to exact32c9da4 rather than silently following the current renderer. No permanent legacy renderer or new benchmark platform was added.

Physical SM-T725 Chrome and unspecified phone model/browser, actual physical-size/touch/art-performance remain pending with the guide's precise resolver. Local browser checks, delegated design review and eventual issue completion do not waive those gaps. Source/scene/hash changes require affected rerun or an explicitly earlier-revision result.

Final direct validation before integration: [report](../../../design/identity/evidence/spec83-measurements/direct-validation.json) **339 checks pass**, including131relative links, all current recorded source/tool/resource hashes and asset bytes, exact historical6source/asset hashes for each original final browser batch, expected complete/partial/null sample structure, SVG parsing, JS syntax, unchanged application/dependencies and whitespace. Two operational checks reject a remote URL and unknown browser before launch/output. Initial direct validation found two stale shared-source inventory hashes after material extraction; both inventory byte/hash records were corrected and all337base checks reran green. Source security inspection found only intentional local art fetch and loopback server URLs, no eval/dynamic HTML/storage/beacon/socket/credential paths.

Final integration reconciliation: merged `spec/83-visual-upgrade` at966c0c3fd84d1f8315433682a08de060646c3ac6into worker merge `bde37ee`. Preserved88consumer crops and all85/86/87/92metadata. The sole assets.json append conflict retains both88and94records;88source hashes remain attributed to its exact reviewed2d5f1181502309311960bb26e67eebcf9f107280snapshot, with a maintenance pointer to94's unchanged-material export. **Every measured current source/tool/loaded-resource hash still matches clean c553903 after merge**; no affected timing-source change requires a rerun. Current source/inventory and relative links now pass342direct checks (134relative links, including two operational rejections). Native tests13/13pass with maintained render-model100%line/branch/function; final affected browser suites20/20pass31.3s using the same finite command with evidence/output folders `tmp/spec83-94-postmerge` and `tmp/spec83-94-postmerge-output`. No further timing attempt was run. All owned browser/server commands exited and cleanup completed. Next action: coordinator's fresh independent ticket review and scoped integration; physical and unresolved Opera target evidence remains pending.
