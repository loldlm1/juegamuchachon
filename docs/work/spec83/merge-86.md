# Independent catalog/preview integration review — #86

Scope: [approved ticket](../../tickets/visual-identity-upgrade/03-animated-catalog.md), specification83 stories36–53 and shared identity, accessibility, provenance, handoff and retirement obligations. Original immutable `main` baseline remains `7397594a8fcfbec40fad067218653678ead8c799`. Selected A and subsequent composition review follow [owner delegation](owner-direction.md); this is agent review, not direct owner approval of unseen work. Explicit hybrid execution authorizes these local task commits/merges, not final main merge, application integration, release or deployment. Root retains the shared record, tracker and PR96.

Worker tip `d7aac027f2c85e24a03804e6350f364639e16c7f` (implementation `56422f7`, joined integration `91c4392`) merged normally into integration `87692720fbaeb3fcf559899c090460baf99aa9fc` as **`807fe5a1baa727c8ab7345ca960d9434f9a114a0`**. Independent review correction: **`d4b5086bca3959ee796babc919b421e3e8904bdf`**. No extra RED/GREEN checkpoint commits were selected.

## Review and correction

The actual main selected-A catalog and narrow expanded view put title/intro/direct room and practice actions before art/long explanation, retain restrained shared imagery, and consume the ONE #85 kit without copied drawing or neck offsets. Desktop feature, portrait catalog/detail and failure fallback were independently viewed. Fresh captures reproduce every committed #86 proof byte-for-byte, and reproduce #85's accepted joined proof `09452195704c1f79d7ceaa825870bc47a44c971e1780b2b7d2844a21be483e1c` exactly. No composition or raster changes were needed.

One genuine review defect was reproduced: refusing the initial `requestAnimationFrame` after resume or page restoration left a stopped scene labeled `running`. ECC TDD was the sole correction cycle. Healthy Chromium executed both new cases and produced **2/2 intended RED** (`expected error; received running`); guarding scheduling through the existing failure path gave **2/2 GREEN**, with useful approved fallback, truthful disabled control, room gate and successful retry. Existing tick/draw failure handling remains intact. No refactor was needed. The canonical lifecycle table and current composition asset hash were updated; original worker evidence was not rewritten.

Single-instance movement/replacement, pause/static/reduced-motion precedence, offscreen/hidden suspension, pagehide/pageshow restoration, resize/orientation, delayed/disposed preparations and resource release were reviewed and replayed. Browser tests observe transforms, native bounds and instrumented pending/cancelled browser frames, rather than a private loop variable. Synthetic restoration exercises BFCache-like events; an actual BFCache/browser matrix remains later integration work. No practice worker, game feed/socket, audio, account state or financial activity starts from art viewing.

## Executed validation

Environment: Node24.16.0, npm11.13.0, existing pinned Playwright1.64.1 / Chromium156.0.8078.4 headless shell. Every browser command used `/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 /tmp/jm-spec83-86-review/run-browser.py …`; the finite launcher acquires the lock before its own4198 loopback server, runs the exact child from this worktree and cleans only its owned process groups. No installs, Mix, database, new harness or timing run. Temporary raw logs/traces/captures are in `/tmp/jm-spec83-86-review`; the results below are the durable summary.

| Actual target / command | Result |
| --- | --- |
| `test/e2e/identity_catalog86.spec.ts --grep 'animation scheduling failure'` | Initial resume-only RED1/1, then expanded RED2/2; same expanded target GREEN2/2 after the fix. Logs `red-raf.log`, `red-raf-both.log`, `green-raf.log`; failed traces preserved. |
| `npm run test:e2e -- test/e2e/identity_catalog86.spec.ts test/e2e/identity_catalog.spec.ts test/e2e/identity_future_catalog.spec.ts test/e2e/identity_handoff.spec.ts test/e2e/identity_treatments.spec.ts test/e2e/identity_culebreo85.spec.ts --project=chromium --timeout=60000` through the launcher | **58/58 PASS**,2.7min, no skips/retries:47 cases in the four requested full suites,3 compatibility cases and8 shared-kit cases. `green-full.log`. |
| `npm run test:e2e -- test/e2e/identity_rooms.spec.ts --grep 'confirmed catalog visitor' --project=chromium --timeout=60000` through the launcher | **1/1 PASS**,4.7sec, after the review-fix commit; confirmed navigation inspects saved conditions without reservation and retains500/0 balances. `green-room-entry.log`. |
| `node --test --experimental-test-coverage --test-coverage-include='**/catalog-preview-model.mjs' --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 test/benchmark/identity_catalog_preview.test.mjs` | **3/3 PASS;100% lines/branches/functions**. |
| Same native command with `culebreo-art-model.mjs` and `test/benchmark/identity_culebreo_art.test.mjs` | **4/4 PASS;100% lines/branches/functions**. |
| Current catalog V8 evidence from full browser replay | **86/99 executable function/block ranges=86.87%,24/25 functions**. This is not native or controller line/branch coverage. |
| Source/asset/proof/link/SVG/security/diff review | **PASS**:53 current asset byte/hash records,22 raster dimensions,18 native SVG safety checks,253 current local links,17 exact Git-history links; all39 original asset records unchanged. No added unsafe HTML, arbitrary URL input, credential, storage, remote request, worker/socket/audio or application/API mutation. `node --check` catalog/controller/policy and `git diff --check` pass. |

No standalone build, typecheck or lint script/config exists for this seam; Playwright transpiles the TS checks. Unchanged application/dependency/schema/deployment directories have no diff against the immutable baseline, so no unrelated application suite was run. Fresh five-width contrast measurements retain minimum text8.59:1, focus13.55:1 and control border3.31:1. Shared-kit32 frames ×5 viewports remain actual96/48CSSpx (160 cases).

## Current hashes and historical evidence

| Current file | SHA256 |
| --- | --- |
| `design/identity/catalog-preview.js` (5926 bytes) | `304117bdfdaed485e604f4c6cf25652eacb8deb6f87945cb09143295c18f7917` |
| `design/identity/catalog-preview-model.mjs` | `4a956fa0f419db9951bc418041f08a7c3209ec3e113ef9b3697fcee76872f7f9` |
| `design/identity/catalog-preview.md` | `6131c7a4364371d14b088b3a60a0172675ea9ef2778cbb772351711aad046cab` |
| `design/identity/assets.json` | `e11d6802ada92e68a5455d01aa4a1d278e8788fa6ab678d90660b9f3ce7f3652` |
| `test/e2e/identity_catalog86.spec.ts` | `131489228efaa51ac9f7fdc8c4a44101c3544c7c157b3db37aceee9d6b419040` |
| Shared `practice-art.js` / `culebreo-kit.css` | `e401722adcc66174e6f07e48a4af61398c4b28025c205a01cd369e7358f8a631` / `f606ac1c00e9db8267bfc23bd8f7227a3691f091a4d314ee897d0b8092ff9d59` |

All other source/proof entries in the [frozen worker packet](evidence/86/review-packet.json) still match. Its controller/test/inventory/handoff hashes belong to worker tipd7aac027, before this review correction; the table above supplies their successors. Its four artwork proofs remain exactly current. Original #84/#85/#87 packets, #85 source hash history and reviewed #85/#87/#92 guidance remain intact. Retired seed controller/CSS/adapter links resolve at their exact Git revisions; `/treatments/` is only a compatibility route. Current inventory preserves53 assets and explicitly records the retired adapter rather than claiming it still exists.

## Handoff and limits

Public lifecycle seam: [`createCatalogPreview(figure) → {move(host|null), dispose()}`](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/catalog-preview.md#one-scene-and-lifecycle); policy is `previewMode` / `previewFrame`. Same renderer/artSources/sceneSpecimens/renderScene and pure mapping/ribbons come from the [kit contract](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/culebreo-kit.md). Current preview: [catalog](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/index.html), `#culebreo`; coordinator root4174 is preserved. Source inspection confirms existing independent mode gates, session/unverified practice/confirmed competition and onboarding/name boundaries, participation return and saved conditions. Presentation bindings and later executable checks remain explicit; no preview backend delta is required. Precise prepaid availability is the conditional projection-versus-wording gap retained from #85, not implemented support. `#detail-ranking` intentionally links the real local ranking; #95 owns embedding actual #92 list/count/own context.

Local #86 implementation/review is complete. Latest integration remained `87692720fbaeb3fcf559899c090460baf99aa9fc` at final reconciliation, already reachable; no new merge or affected replay was needed. Owned4198 is stopped; root4174 remains listening. No efficiency, presented-frame-rate, physical SM-T725/unspecified-phone actual-size/touch, cross-browser module-cache or target acceptance is claimed. #94 must measure the actual final kit/preview, distinguishing SVG callback cost from presented frames; #95 owns assembled ranking/context, package cleanup and acceptance. Root's next action is to fast-forward this clean reviewed tip into the existing integration branch and update the same PR96/record; final main merge/release/deployment remain ungranted.
