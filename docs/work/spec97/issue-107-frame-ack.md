# Ticket 107: frame ACK notification ordering

**Diagnostic ACK-order fix and focused native preflight PASS.** This corrects the independent review's P2 prospective false rejection. It does not repair, reinterpret or replace the retained eight-block integrity FAIL. The earlier positive preflight remains valid and unchanged. No timed experiment, quality improvement or107 acceptance is claimed;109 waits, PR110 stays draft and the owner's response-definition decision remains pending.

The isolated `worker/spec97-issue107-frame-ack` starts at `0e27ec087b75b8fb5b8f6c0623c53063abbf8fa3`. Original review baseline stays `e3fbde0dcb579cf3cadfff2155c006240542526c`; current root documentation `d12c6007e8b9a8a84e414dca1b4dd2dadb5e9ab8` is reconciled before handoff. Only the diagnostic helper, focused tests and this receipt change. Product `lib/assets/config/priv`, Mix/npm manifests and locks remain exactly frozen `4586e36a4ef6852eae0d994443669f18c11010bf`. Root owns shared execution/GitHub/PR updates, independent review and any further experiment selection.

## Correction and TDD

The old private runner published page-local `joined` immediately, then recorded coordinator ACK after `page.evaluate` returned. A valid callback61 milestone could reach the coordinator first and permanently fail its measured boundary. The tracked `acknowledgeFrameJoin` helper now awaits the page-emitted ACK (milestone5) through the same milestone binding; that handler returns `barrier.ack` before the helper publishes `joined`. The runner has no post-evaluate ACK. Only the warm-up handshake awaits; native product callbacks, rAF timestamps, clocks and scheduling remain synchronous and unchanged. Pending automation evaluations and target notifications share the existing90s deadline.

ECC `tdd-workflow` alone replaces delegated Matt TDD; no extra checkpoint commits. `node --test test/benchmark/culebreo_frame_phases.test.mjs` produced actual **15/18 PASS,3 intended RED failures**, then **18/18 GREEN** after the helper was added. The first test delivered actual coordinator `measure(0,61,joined)` before resolving the simulated evaluation response and failed `false !== true` with the faithful legacy page-publish/post-evaluate-ACK flow. Delayed/refused ACK also exposed10 instead of0; missing ACK returnedtrue instead offalse. RED used an explicit test-only legacy fixture while the helper was absent, so no missing import/API/setup error counted as behavioral RED. Final tests call the actual exported helper directly; the explicit legacy negative control remains. Missing/refused/rejected ACK cannot publish joined, and a delayed ACK cannot extend or repair the missed61 boundary.

Final command: `node --test --experimental-test-coverage --test-coverage-include='deployment/benchmark/culebreo-frame-phases.mjs' test/benchmark/culebreo_frame_phases.test.mjs test/benchmark/culebreo_browser_environment.test.mjs test/benchmark/snake_draw_cost.test.mjs test/benchmark/snake_source.test.mjs test/benchmark/culebreo_age_window.test.mjs` → **42/42 PASS,100% helper lines/97.62% branches/100% functions**. All prior38 cases remain; four regression cases are added. Private runner source coverage is unmeasured; native integration evidence is separate. No148client/73PG repeat or overall application coverage is claimed.

Pinned esbuild0.25.4 successfully bundles the actual unchanged mount/notices with the helper. Node24.16.0/Playwright1.64.1 and existing npm11.13.0 policy are reused. Tracked/helper/test/private runner syntax checks, `git diff --check`, empty product diff and direct storage/credential/network/console source review PASS. No configured standalone TypeScript/lint gate applies to these `.mjs` files. Existing module-type/strip-TypeScript warnings remain informational; no dependency, framework, manifest or hook changes.

## Native preflight and numeric audit

One private `run.mjs --check` exits0 and accepts no experiment mode. Native headless Chrome156.0.8078.4,1280×1000/DPR1/es-VE, existing owned-child display isolation and launch flags are preserved. It reuses the retained actual DisplayProfile/GameHTML/immersive Layout markup and frozen compiled CSS. Actual mount/notices run through unchanged composed observers (costfalse,agetrue,deathtrue,visiblefalse) and ordinary EventTarget WebSocket→synthetic Socket; remaining bootstrap/server/producer/network/financial paths stay excluded. The preserved fixture has119/21 bodypoints,40 naturalfood,100ms elapsed updates, no active Impulso/protection and the same rotation/translation.

These are eight short **preflight control pairs**, not the unselected eight-block timing experiment. Every ordinary page freezes diagnostics at60warm+120measured while actual product rAF/state updates continue until both targets; static pixel controls use60+12. All old false-failure controls/counters remain. The512-callback/90s/1MiB bounds and signed phase9/23-duration-bin contracts are unchanged.

| Control | Result | Tail draws, pages0/1 |
| --- | --- | --- |
| Bare/full pose0,60+12 |PASS |2/9 |
| Bare/full pose0.7,60+12 |PASS |3/8 |
| Bare/full moving,60+120 |PASS |8/6 |
| Peer mount delayed until page0 callback61 |Expected FAIL; first measured join0 |72/6 |
| Page0 stopped at61 before peer target |Expected FAIL; early-stop errors2 |0/5 |
| Moving; evaluate responses held until actual61 notifications return |PASS; ACK ordinals2/1 < measure3/5 < evaluation responses4/6 |7/5 |
| Page0 ACK held until actual61 notification |Expected FAIL; measure4 before ACK5, first measured join0 |1/9 |
| Page0 ACK refused |Expected FAIL; acceptedfalse, first measured join0 |0/14 |

For the forced-order positive, `page.evaluate` awaits the page's measurement-notification promise after the actual helper finishes. The promise resolves after the coordinator receives callback61; no artificial delay or await occurs inside the product callback, and no measurement clock changes. Normal overlap ordinals independently prove ACK precedes the first measured callback. All four negatives have zero deadline errors and permanent boundary/stop failures.

Sixteen owned contexts close, browser closes, zero unexpected requests/page errors. Offline audit reconciles2329captured callbacks/draws=960warm+1369measured,2484actual=2329+155tail; maximum252/page. All ten phases have expected populations, every46-signed/23-duration-bin sum reconciles, finite extrema/sums/negative counts and telescoping callback phase sums reconcile. Six finite negative offsets remain retained, with independent at-most7 origins/7 gap rows per page. Numeric observation leaves pass privacy validation; no raw RGBA/screenshots, identifiers, URLs, payloads, text or full traces are exported. Fixed source/environment metadata is separate.

Four post-stop pixel proofs remain byte-identical to the earlier preflight: bare/full pose0 both `ac7b445564023d9edd67570e88378065aac8c5bfb79a9894834f9a682377b0b1`; pose0.7 both `21078a6eb1616a3c064f3bea2ec18475a6b117b62f24ddbe4e9296c7c2d50022`. Poses differ. All68 source bindings reconcile; only the diagnostic helper binding changes. Observers `3abbc7d190845c99baa5adf776734da84b5b16dbc3d7893d12a968c149c7dcb1`, CSS `ac40b8f7487481fb20b2ad2fc669ffe9b4ce7e3178048176df77e7eb7006e932` remain unchanged. New component bundle is `a6f787b250f6fbb399242d790f66858e45d38e6279a999d2e3ddd641ff8bc0c5`.

## Immutable private artifacts and limits

New private directory `/home/loldlm/.local/state/juegamuchachon/spec97-issue107/frame-ack-20261107` is0700; all files are0600. Outer-shell umask077 precedes log redirection. Prior runner/preflight hashes are rechecked unchanged; no historical artifacts were rewritten.

| File | Bytes | SHA256 |
| --- | ---: | --- |
| run.mjs |20313 |`a554b2d407075a61b178428a9c1b1f8f549d8b679edafe03db0995b83c9dbd44` |
| preflight-01.json |457404 |`63ad5a561b997178585155aa289bb71e56bae3f7cd7a9d63f1840f121482d131` |
| preflight-01.log |826 |`8820b33b6e5cc120bef2d81bf3b0a671f97b44508b0cd13d5f3b43d45c62ace9` |
| immersive.html |13477 |`10cb759acdffb4936925c740cec211332eb22c8f94d575870fa34151ce746fc6` |
| render-source.exs |623 |`c4685ff4793cdd24ee40ff1fb1cc58b8a2f848090b1bb9c94eed4d9528ddd708` |
| unit-red-expanded.log |4428 |`24939cd47c36badb1ec8a0e63364a8c292e4003dca72cfdbfc9b2dee2663bf9b` |
| unit-green.log |2213 |`079595e64236bd5fdfa37711762b6c029fca10430d1457cff8e74e1e22bbc23b` |
| coverage-green.log |6269 |`385fe8fad14f1c766dc16becbb2ad3ab7360af8b1f53c8c0381148658c6e850b` |

Tracked helper SHA256=`121020657238ad881ad04814322146dbd3d7eb3b205d5bf0fb1702e0b0e2b41f`; focused test=`f14fd559ef75cea96b1b16d5b756ac57e07d7c429809f2bbbea20cfe6d471e48`. Initial16-case RED log is additionally preserved privately (2843bytes,`01a1c3bfc1b868752bce9842b62a405e7e4f4f8f7c209489d7a3d00f3cd8e778`).

ALL-heavy lease explicitly released to root at2026-11-07 07:08:13UTC after owned browser/Node checks stopped. No server/PG/cohort/credentials/provider/deployment, push or GitHub action occurred. This establishes focused diagnostic integrity, not quality/capacity/historical cause/physical or target acceptance. Next action: fresh independent source/artifact review before root separately selects any timed experiment; no such experiment is authorized here.
