# Rendering lab protocol — revision 1

This is an isolated Canvas2D artwork experiment, not the deployed game, a whole-renderer benchmark or a gameplay capacity result. Actual [observations and pending judgment](observations.md), [derived summary](summary.json) and [raw results](raw/) are retained beside this protocol. [Original source](https://github.com/loldlm1/juegamuchachon/blob/32c9da4eaea04d0499a56c7715776341a55d9692/design/identity/render-lab.js), [original deterministic model](https://github.com/loldlm1/juegamuchachon/blob/32c9da4eaea04d0499a56c7715776341a55d9692/design/identity/render-model.mjs), [original review UI](https://github.com/loldlm1/juegamuchachon/blob/32c9da4eaea04d0499a56c7715776341a55d9692/design/identity/render-lab.html), [ticket evidence](../issue-73.md).

## Workload and quality

Seed64 uses the kit's sparse2participants/12natural/2collision and crowded12/70/10 art fixtures. Player indices divisible by4 have80 body points; all others24. Sparse has1longbody/104points,2value labels and2player labels; crowded3longbodies/456points,10value labels and12player labels. Food positions use a fixed LCG; every treatment receives the same scene object. Participant rigid translation is a fixed sine/cosine function of measured frame index, not wall time. There is no simulated collision, input, networking or account state.

The scene uses the #66 artwork's1000×650 world framing. The actual immersive renderer uses a520-unit shortest-side span; that differs materially. Only its explicit backing ratio formula is reused: `min(max(1,requestedDpr),2,sqrt(2_000_000/(cssWidth*cssHeight)))`, floor both pixel dimensions and clamp to1. Large surfaces may legitimately have a ratio below1. Record CSS/backing sizes, requested/applied DPR and scale; do not compare unlike surfaces.

Treatments:

| ID | Content | Valid comparison |
| --- | --- | --- |
| geometry | Current-style approximation: simple head circles/eyes, thin pastel body, simple food. Same counts, motion, names and values. | Reduced visual quality case only. No claim to reproduce unchanged runtime or equal artwork quality. |
| direct | Proposed kit heads, per-draw body strokes/bands/dots and natural/collision shapes read from the actual element SVG. Values/names/identity signals drawn every frame. | Compare to cached, with the same visual source/detail. |
| cached | Same head images/shapes/body detail; body and food pre-rendered on offscreen canvases at the surface's backing scale. Text/signals still per-frame. | Matched source/detail with possible subpixel edge/filtering differences; inspect screenshots and record those differences. |

All treatments draw the same grid/boundary/text/identity signals, no blur, glow, shadow or animated decorative effect. Head display60×40world units uses192×128WebP exports. The kit's editable food symbols are parsed once into Path2D; no source fetch occurs during frame sampling. Caching allocates bounded food/body surfaces and records pixel count; it does not download extra sprites. No blanket conclusion that images or procedural drawing always win is allowed.

## Initialization and sampling

1. Serve `design/identity` on an owned loopback port (worker4193). Use the repository's already locked npm dependencies and pinned browser. No app/database or dependency installation.
2. Wait for local font readiness. Separately record asset bytes/body-fetch duration, head decode or SVG parse duration, cache construction duration and total ready time. Fetch timings can include browser/disk cache effects and are not a cold network claim. Resource timing records can supplement these. Pixel counts are not measured total RAM.
3. Keep the document visible at a fixed viewport and DPR. Close only the owned browser after each environment. Never use the owner's usual profile. Record exact browser/engine versions, OS/hardware, viewport, headless/headed and GPU renderer/launch flags if observable. Headless software rendering does not prove physical display performance.
4. For each density, run three repeats with rotated treatment order: geometry/direct/cached, direct/cached/geometry, cached/geometry/direct. Each attempt draws30warmup frames then90sample frames. All treatments use the same warmup and sample poses. Attempt deadline8s. Failed/interrupted attempts remain records with reasons and available samples, not zero-filled successful rows.
5. Measure synchronous draw-call CPU duration with performance.now around the drawing function. Also record rAF callback intervals, nearest-rank p50/p95/p99/min/max/mean, interval count>50ms and measured draw calls per observed interval second. The50ms bin is a descriptive long-callback count, not an agreed pass/fail tolerance. A completed function call is not proof of GPU presentation. Raw arrays are retained for every attempt.
6. Stop on reviewer request, hidden document or surface resize. Keep completed/partial records and export JSON. At most18attempts per session and90CPU/interval samples per completed attempt. Starting another session replaces the on-page buffer; save first. A process interruption before export must be recorded separately by the operator, not silently discarded.
7. Repeat sequentially in actual Opera and pinned Chromium on the confirmed AMD A8-3850/~6.8GiB OS-visible RAM host; keep results separate. Browser functional/screenshot/coverage checks run outside measurement. No screenshots, coverage, DevTools tracing or simulated load during the timing run. The helper defaults to headless; `RENDER_HEADED=1` selects an existing display and distinct `opera-headed.json`. Establish headed plain-rAF cadence beyond startup first; preserve headless failures and actual focus/graphics rather than comparing those modes as identical.

## Judgment and unresolved targets

Review individual repeats and distributions, not only an average. Compare direct/cached quality at actual use size. An increased draw cost or worse cadence must be disclosed; reduce repeated detail/effects or retain a revise/pending judgment. No numerical tolerance,60FPS guarantee, native-vs-file universal winner, RTT/input-to-visible/battery/thermal claim is supplied by this experiment.

SM-T725(GalaxyTabS5eLTE) physical Chrome access is unavailable here: an authorized operator must record Chrome version, memory configuration, actual viewport/DPR/backing, rendering conditions, exported runs and small-art readability. Phone model/browser is still unspecified: owner identifies target hardware/browser, then the same physical-device check is required. Desktop viewport emulation proves layout only. Actual Opera headless and isolated headed measurements remain separate from each other and the owner's normal profile. The retained headed run verifies this local protocol under its recorded AMD Mesa conditions; no owner-profile automation or whole-game acceptance follows. These pending targets do not prevent delivering the local lab, but they prevent full target-performance acceptance.
