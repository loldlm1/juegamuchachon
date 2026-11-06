# Current Culebreo artwork and preview measurement guide

This is a local reviewer experiment for #94, not gameplay, a new rendering engine, a performance budget or target acceptance. [Ticket evidence](../../docs/work/spec83/issue-94.md) owns actual results/judgment. The earlier [#73 protocol/results](../../docs/work/spec64/render-lab/observations.md) are preserved at their original source, art and environment. They are historical context, not matched revised-art measurements.

## Reproduce a bounded run

From the repository root with the existing locked Node/npm/Playwright dependencies:

```sh
/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 design/identity/tools/run-render-review.py env RENDER_RESULT_DIR=tmp/my-measurement RENDER_CONDITIONS='Record actual host contention here' node design/identity/tools/measure-render-lab.mjs chromium
/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 design/identity/tools/run-render-review.py env RENDER_RESULT_DIR=tmp/my-measurement node design/identity/tools/measure-render-lab.mjs opera
/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 design/identity/tools/run-render-review.py env RENDER_HEADED=1 RENDER_RESULT_DIR=tmp/my-measurement node design/identity/tools/measure-render-lab.mjs opera
```

Run sequentially and keep each result before reusing its filename. A new directory preserves every run. The finite launcher acquires no lock itself: the explicit flock above owns the complete temporary4199 loopback server/command lifetime, checks readiness, bounds execution420s and finally stops only its exact process groups. Root4174 and owner browser profiles are untouched. The tool permits only loopback HTTP and actual installed Chromium/Opera; it installs nothing. It first tests120native callbacks within8s after1.5ssettle. If scheduling fails it retains that smoke, null/unavailable lab evidence and an error, without another full failed18-attempt batch. Exit status alone is not a performance pass: inspect artifact/attempt statuses.

For manual Spanish review, use [the lab](render-lab.html): preparation → scene/treatment → run/stop → retained rows → JSON export. The [real catalog](index.html) supports preview pause/static/retry and **Ver juego** moves the same figure into detail. The finite CLI measures both real contexts without copying drawing logic. Functional checks/screenshots/coverage must be outside timing; coordinate a quiet agent window and still disclose normal owner/OS contention.

```sh
node --test --experimental-test-coverage --test-coverage-include='**/render-model.mjs' test/benchmark/identity_render_lab.test.mjs
/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 design/identity/tools/run-render-review.py env IDENTITY_REVIEW=1 IDENTITY_RENDER_EVIDENCE_DIR=tmp/review npm run test:e2e -- test/e2e/identity_render_lab.spec.ts --project=chromium --timeout=60000
```

## Actual workload and valid comparisons

Canvas model seed64 is unchanged: sparse2participants/12natural/2collision,1long80-point body/104total bodypoints; crowded12/70/10,3long80-point bodies/456points, remaining bodies24points. Every treatment uses the same sinusoidal polylines, frame-indexed rigid poses,2or12names and2or10exact collision-value labels. It uses the current kit's nine cylindrical tube strips and colors through shared `bodyMaterial`/`ribbonPath`,18.75outline/17.25skin, pattern6/24own or1/14rival,96×64WebP frame with logical center42/32.9375 and heading from the trail. Body starts at the logical head and underlaps the actual neck. Food uses actual current SVG paths; background uses current navy/grid/double boundary. These authoring units never replace contact/steering geometry. State is normal: no boost/protection effect, blur, shadow or glow. This art fixture has no game simulation.

Geometry is a deliberately reduced-detail reference with simple head/body/food, otherwise identical points/labels/background; it is not unchanged runtime or equal quality. Direct and cached draw identical current head/food/body detail and same poses/backing; direct submits prepared Path2D layers each draw, cache tiles the same body/food at actual backing scale. Preparation of shared body paths and offscreen caches is separate; caches remain resident for all treatments. Fractional tile sampling may soften edges; pixel counts are not RAM. The new96×64head/current body differs from historical60×40/stroke art, so cross-revision costs do not isolate one effect or prove no regression.

Canvas has1000×650authoring coordinates; record actual CSS/backing, DPR, cap≤2/2million pixels and scale. Three rotated repeats per density/treatment;30warmup+90samples,8s/attempt, up to18attempts. Stop/hidden/resize/errors retain actual partial arrays and reasons. Nearest-rank min/p50/p95/p99/max/mean, intervals>50ms and submitted draws per interval second stay distinct. The50ms bin is descriptive, not a pass budget.

The recorded preview run uses the **actual `catalog-preview.js` public API** and CSS/index at its measured revision: one movable native SVG, viewBox22075 600440,2participants/12natural/2collision. No Canvas backing. Pure `previewMode`/`previewFrame` bound its12000msrepeat and two participant translations; no simulation/labels/boost are invented. Three repeats per catalog/detail with rotated order,30warmup+90sample real callbacks and8sdeadline. Record exact SVG CSS media bounds/DPR/node counts. It is a separate workload, not comparable CPU totals to Canvas12participants.

`preview-probe.mjs` wraps the **real** native rAF callback and image decode, plus SVG replacement→first visible update for construction/first-draw elapsed time. The latter includes synchronous actual shared-kit construction, initial transforms and update; it is not an isolated function profile. Navigation→ready also includes loading/module/font work. Resource entries/decode timings and cache effects are separate; no cold-network claim. Collector schedules zero rAF; Playwright uses25ms timer polling during sampling. Clock/wrapper bookkeeping and timer polling add overhead, so this is an instrumented local observation. CPU measures real transform callback including its scheduling, not SVG rasterization or GPU presented frames. Missing/partial cadence keeps null statistics where unavailable.

## Evidence and unresolved acceptance

[Current raw and curated proofs](evidence/spec83-measurements/) retain exact hashes, source commit, hardware/OS/browser/graphics/flags/headed mode, timestamps, viewport/backing/quality/counts, individual samples/order/repeats, initialization and failures. [Ticket94](../../docs/work/spec83/issue-94.md) interprets them with explicit source-backed versus observed versus pending claims. Do not infer FPS, input latency, battery, thermal, capacity, universal cache benefit or unchanged full-game no-regression from callback costs.

Those runs measured `c5539031a0f972b9cf6951138d0948ca06f5e3e6`. The later [#93 static concept revision](../../docs/work/spec83/issue-93.md) changes catalog HTML/CSS/controller and future-game cover/title resources. Its unchanged Culebreo preview/shared kit does not make every current page resource match the recorded hashes or extend navigation/load timings to the revised page. Raw measurements remain unchanged; #93 adds no timing run.

Physical **SM-T725 Chrome** is unavailable in this environment: an authorized operator must record Chrome version/memory/viewport/DPR and rerun/export actual-size art, touch and performance checks. The **phone model/browser remain unspecified**: owner identifies them, then the authorized operator runs the same physical checks. No repeated availability request or delegated artwork decision waives this evidence. Browser viewport/touch emulation proves only the executed layout/input fixture. Keep local revise/pending judgment until those targets are measured.
