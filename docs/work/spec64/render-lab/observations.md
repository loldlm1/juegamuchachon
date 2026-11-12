# Local observations — 2026-11-05

Judgment: **pending art-performance acceptance**. The local lab and its controls are verified, including18completed actual headed-Opera attempts on this desktop. Physical tablet/phone art-performance acceptance remains pending. No renderer is selected for application integration. Retain the reduced/no-blur/no-glow approach; the observations below do not establish a consistent CPU cache win, a quality-equivalent gain over runtime artwork, or target-device readiness.

Sources: [final Chromium raw](raw/chromium.json), [actual headless Opera raw including failures](raw/opera.json), [actual headed Opera raw](raw/opera-headed.json), [headed setup smoke](raw/opera-headed-raf-smoke.json), [exploratory Chromium](raw/chromium-exploratory.json), [derived summary](summary.json), [protocol](protocol.md), [actual screenshots/coverage](https://github.com/loldlm1/juegamuchachon/tree/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/render-lab). The exploratory run retained its 18 completed attempts and declares overlapping own source/test-discovery work; the final sequential pair had no own tests/screenshots/coverage during timing. No run is silently discarded.

## Conditions and exact workload

Confirmed AMD A8-3850 APU with Radeon HD Graphics, 7,263,371,264 OS-visible memory bytes (~6.76GiB), Linux kernel7.1.1-76070101-generic, Node24.16.0, npm11.13.0, Playwright1.64.1. Both final headless browsers reported four hardware-concurrency threads and **ANGLE Vulkan SwiftShader software graphics**, headless, isolated temporary profiles. The owner's normal Opera and remote-desktop activity remained running and uncontrolled. OS one-minute load average was7.10→6.63 for Chromium and6.63→4.33 for Opera; this is context, not an isolated CPU-utilization measurement. No user process/profile was changed or stopped.

Chromium156.0.8078.4 ran15:37:16–15:38:03UTC; actual installed Opera139.0.6053.22/engine155.0.8059.85 ran15:38:05–15:40:36UTC. Exact UAs, launch flags, source/asset SHA256s, timestamps and raw arrays are retained. These are actual separate browsers, not Opera-branded Chromium emulation. Neither run establishes the owner's normal headed hardware-rendering conditions.

All three full-run environments use viewport1280×800,DPR1; Canvas CSS1070×695.5, backing1070×695=743,650pixels, applied cap ratio1; world1000×650, scale1.0692307692backing pixels/world unit. Scene seed64; sparse2participants/12natural/2collision,104bodypoints including1long80-point body,2value labels/2names; crowded12/70/10,456points including3long80-point bodies,10value labels/12names. Same points/poses,30warmup+90sample frames,3rotated-order repeats, fixed quality across proposed direct/cache. The runtime520-unit immersive short side and unchanged whole game are not benchmarked.

## Asset/preparation costs, separate from recurring draws

All three art assets are loaded once for the shared lab before any treatment. Geometry's hypothetical independent download/init is not measured. Both proposed modes use the same head assets and the actual SVG symbols. All caches remain resident during all treatments; this is not an isolated per-strategy memory comparison.

| Asset | Bytes | Chromium fetch body / decode or parse, ms | Opera fetch body / decode or parse, ms |
| --- | ---: | ---: | ---: |
| focused192×128WebP |4,592|89.1 /45.4|215.9 /30.4|
| relaxed192×128WebP |4,514|113.4 /34.1|226.1 /50.2|
| editable element SVG |2,423|110.9 /13.1|225.8 /39.8|
| Named art sum |11,529|Not whole-page transfer|Not whole-page transfer|

Total-ready time206ms Chromium/851ms Opera, including local font readiness and preparation. Cache build10.7ms/67.0ms; head decode49,152pixels, offscreen caches214,148pixels in both. These are pixel counts, not measured RAM. Parallel fetch/decode durations must not be summed into a fictional total, and local cache/disk effects prevent a cold-network conclusion. Head display is60×40world units; the #66 practice sheet uses a different96×64world-unit placement.

## Completed Chromium observations

Each cell lists repeats1/2/3; CPU is synchronous drawing-call duration, rAF is callback cadence, and draw rate counts completed function calls in the observed interval. These do not prove completed GPU presentation.

Matched proposed source/detail:

| Scene/mode | CPU p50, ms | CPU p95, ms | rAF p95, ms | Draw calls/s | Intervals>50ms |
| --- | --- | --- | --- | --- | --- |
| sparse direct |0.8 /0.7 /0.6|3.0 /2.8 /2.2|33.3 /33.4 /16.8|54.00 /47.79 /57.45|0 /1 /0|
| sparse cached |0.7 /0.6 /0.7|2.1 /2.5 /2.0|16.8 /33.4 /16.8|58.70 /41.54 /57.45|0 /0 /0|
| crowded direct |2.1 /1.9 /1.7|5.8 /3.5 /3.7|49.9 /33.4 /33.4|36.99 /40.00 /39.13|2 /0 /1|
| crowded cached |2.1 /1.9 /1.9|6.5 /4.4 /4.3|33.4 /33.4 /33.4|45.38 /46.96 /45.00|1 /0 /1|

Crowded cached CPU p95 is higher in all three observed repeats despite better observed callback draw rate. Sparse results also vary. No consistent CPU cache win is established. Maximum final Chromium callback interval66.7ms; raw min/mean/p50/p95/p99/max and every sample remain available. The50ms count is descriptive, not an agreed pass/fail threshold.

Reduced-detail current-style approximation, **not quality equivalent**:

| Scene | CPU p50, ms | CPU p95, ms | rAF p95, ms | Draw calls/s |
| --- | --- | --- | --- | --- |
| sparse geometry |0.6 /0.5 /0.6|1.6 /2.3 /1.6|33.2 /33.4 /16.8|56.25 /44.26 /57.45|
| crowded geometry |1.8 /1.5 /1.5|4.0 /4.2 /3.1|16.8 /33.4 /16.8|58.07 /51.43 /58.07|

Proposed art generally costs more than this simpler geometry and has slower crowded callback cadence here. That unresolved observation is disclosed; unequal detail prevents calling it a matched runtime regression or claiming the art meets a no-regression budget. No numerical tolerance or60FPS guarantee was invented.

## Actual Opera failures

Opera loaded the local assets and initialized successfully, reported a visible document and the same viewport/backing/SwiftShader conditions, with no page errors. **All18attempts failed the8s limit after only7–8warmup draws; none reached the30-frame warmup boundary.** Their statuses/reasons/counts are retained with empty sample arrays and null statistics. No Opera sample timing distribution or draw rate exists, and no cause is established from this experiment. This is a failed local measurement, not physical or normal-profile Opera acceptance. Increasing the deadline to manufacture successful samples or treating warmup counts as benchmark rates would hide that limitation.

A separate bounded [simple-page rAF diagnostic](raw/opera-raf-diagnostic.json) used the same isolated Opera/flags and3s windows:52callbacks initially, then3after `page.bringToFront()`. The last initial intervals were approximately1016.6–1016.7ms and the two later intervals1016.6ms; document visibility was `visible` and hasFocus was `true` at the sampled start/end points. This is consistent with a scheduling/setup limitation (inference), including without artwork; it does not establish a cause. Bringing the isolated page forward did not demonstrate a fix, so no arbitrary flags/settings change or full rerun was used. This diagnostic is not an art, full-game or owner-profile benchmark.

## Actual headed Opera observations — separate mode/graphics

Existing DISPLAY`:0` was already accessible through installed xdpyinfo,1920×1080; no display software was installed or profile/settings read. An isolated temporary-profile **headed** plain-page smoke, after1.5sstartup settle, completed120callbacks in1988.4ms within the unchanged8sbound, visible/hasFocus=true. This established a usable local target mode; it did not identify a root cause for headless scheduling.

The unchanged full matched protocol then completed**18/18attempts**,90samples each,15:52:25–15:53:12UTC. Opera139.0.6053.22/engine155.0.8059.85, headless=false, same explicit launch flags, viewport/DPR/backing/world dimensions/counts/quality as above. Renderer**ANGLE(Mesa,AMD SUMO,OpenGL4.5)**, document visible and hasFocus=true at both start and finish. This differs materially from SwiftShader headless graphics; cross-mode results are not interchangeable. The owner's normal profile was untouched; only the owned temporary window was closed. OS one-minute load4.08→6.14; normal user/remote-desktop activity continued. Coordinator light Git metadata/branch/worktree operations overlapped, without coordinator browser/tests/exports. No controlled-idle-host claim.

Headed preparation: same11,529artbytes/49,152headpixels/214,148cachepixels. Focused fetch/decode247.2/42.5ms, relaxed276.0/41.5ms, SVG281.7/41.1ms; cache build39.8ms,total ready1368.3ms. These are separate local preparation observations, not recurring draw costs or cold-network/RAM results.

Matched proposed source/detail, repeats1/2/3:

| Scene/mode | CPU p50, ms | CPU p95, ms | rAF p95, ms | Draw calls/s | Intervals>50ms |
| --- | --- | --- | --- | --- | --- |
| sparse direct |0.9 /0.7 /0.8|4.0 /2.0 /4.2|33.4 /16.8 /16.8|53.34 /59.85 /59.85|0 /0 /0|
| sparse cached |0.7 /0.7 /0.7|2.1 /1.8 /2.3|33.4 /16.8 /16.8|53.33 /59.85 /59.85|0 /0 /0|
| crowded direct |3.0 /2.5 /2.5|6.2 /6.7 /5.4|33.4 /33.5 /33.5|48.53 /48.09 /47.25|0 /1 /0|
| crowded cached |2.9 /2.1 /1.9|8.1 /4.1 /4.2|16.8 /16.8 /16.8|58.55 /59.19 /59.85|0 /0 /0|

The cache helped crowded callback cadence in this headed run. CPU p95 still worsened in repeat1, so no universal cache win or fixed budget passes. Reduced-detail geometry sparse CPU p50=0.6/0.6/0.6ms,p95=4.7/2.3/1.8ms; crowdedp50=2.3/1.7/1.6ms,p95=7.3/3.6/3.9ms. Geometry draw rates41.44/59.85/59.85sparse and59.19/59.19/59.85crowded. The first sparse geometry had7intervals>50ms and133.4msmaximum callback interval; retain that variability rather than attributing every delay to the artwork. The headless/current-style approximation remains unequal detail and a separate mode; no whole-game or GPU-presentation guarantee follows.

## Visual observations and next check

The six actual mode/scene captures show the head art, own bands/diamond, bot dots/numbers and food shapes/values. Direct/cache preserve source detail; cached outlines are slightly softer at fractional backing scale. The crowded stress composition visibly occludes some names/food and one long body crosses the illustrated boundary. These artificial positions are drawing-cost fixtures, not collision-valid simulation or a demonstrated crowd-readability/capacity limit. The sparse view is clearer. No art assets or accepted #66 gameplay layout were changed to conceal those trade-offs.

Local layout checks cover1280×800,390×844,844×390,320×640,375×667. Page width fits,44pxcontrols, visible3pxfocus, actual skip-link focus, touch/reduced-motion behavior, partial/error recovery and text contrast pass; minimum recorded normal-text ratio9.879:1. At phone-width canvas framing the art is necessarily small; emulation proves layout only.

Actual isolated headed Opera on this desktop is now locally verified for this protocol; normal owner-profile behavior and full-game acceptance were not tested. Next permitted target evidence is physical **SM-T725 Chrome** with exact Chrome version/memory/viewport/DPR/backing and actual-size art review. Owner still needs to identify the **physical phone model/browser**, followed by the same check. No installation, user's-profile automation, multiplayer/heartbeat/input-response/battery/thermal test, release or deployment is implied. The coordinator should independently review/integrate this local deliverable while keeping target-performance acceptance pending.
