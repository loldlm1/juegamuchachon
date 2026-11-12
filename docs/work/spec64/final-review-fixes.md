# Specification 64 — bounded final review fixes

Local actionable Standards/Spec findings are corrected. This worker starts at integration `d210530f4f1e3f4f86d6202a98b488af0606e974` on `worker/spec64-final-review-fixes`; original immutable review baseline remains `main@5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. Scope follows [specification 64](../../specs/visual-identity-package.md), [ticket 74](../../tickets/visual-identity-package/10-portable-identity-handoff.md) and the root-owned [execution record](../spec-64.md). The original explicit hybrid execution grant authorizes this scoped task commit. No shared tracker/record, main merge, release or deployment is changed here.

## Changes

- [Live identity proof](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/asset-proof.html): Spanish `es-VE` document language, title, navigation, headings, captions and alternatives. The live approval notice now names the accepted initial #65 scope, candidate `a673820` independently reviewed at `1b95043`. #72 artwork, later compositions, art-performance judgment and final package acceptance remain pending.
- [Lab display](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/render-lab.js): Spanish density/status mappings for progress and result rows. Internal density/status keys, schema, raw JSON, renderer/model, workload, ordering and protocol remain unchanged. Historical timing artifacts retain their original source hashes; these presentation fixes make no new performance claim.
- [Existing browser journey](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/test/e2e/identity_render_lab.spec.ts): observe Spanish running, complete, interrupted and failed displays; download and inspect actual JSON to confirm schema `1` and internal `sparse`, `complete`, `interrupted` keys. Existing resize/failure cases also retain internal-status checks.

All 39 inventory entries, bytes, SHA-256 values and per-asset approvals match the starting integration: 12 accepted #65, eight accepted initial #66, 12 pending #72 and seven reference/third-party entries. Tokens, fonts/notices, artwork, identity skill, model and archived performance records are unchanged.

## TDD and focused verification

Used repository identity guidance and ECC TDD as the sole implementation/test cycle; no Matt TDD, nested orchestrator or optional checkpoint commits. Package detection selected npm from `package.json` and lockfile; actual Node `24.16.0`, npm `11.13.0`, pinned Playwright and Chromium `156.0.8078.4` were reused through the ignored root `node_modules` symlink.

| Guarantee | Actual evidence |
| --- | --- |
| Running density is Spanish | Intended [RED](final-review-fixes/red.log): test executed and failed at the visible status, expected `Midiendo · Despejada`, received `Midiendo sparse · Geometría actual aproximada…`. This was a display defect, not broken setup or the coordinator's separately interrupted full run. |
| Spanish display preserves raw report keys | Same focused target [GREEN](final-review-fixes/green.log): 1/1, 12.4s. After GREEN, moved the internal-key assertions to the downloaded JSON; final affected replay passes that stronger boundary. No production refactor was needed. |
| Lab states, five layouts, keyboard/touch, errors, JSON export, local assets and assembled destinations remain sound | [Final affected replay](final-review-fixes/affected.log): 16/16, zero failures/skips/retries, 1.0m. Includes all ten lab cases, the catalog local-resource boundary and five handoff destination/layout cases. |
| Exact changed source meets the coverage target | [Raw source-bearing V8 output](final-review-fixes/render-lab-coverage.json): 105/127 nested ranges = **82.68%**, 33/37 functions. The recorded source matches current `render-lab.js` byte-for-byte, SHA-256 `041f8d8a8a1c6591c4af8c652d98c0891d2144fa20cf5760abcdff4e592c67dd`. |

Commands used the explicit loopback static target, without Phoenix/database setup:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4203 IDENTITY_RENDER_EVIDENCE_DIR=tmp/final-review-fixes/red npm run test:e2e -- test/e2e/identity_render_lab.spec.ts --project=chromium --timeout=60000 --grep 'reviewer can change matched scenes' --output=tmp/final-review-fixes/red-results
# Same command with green evidence/output paths after the minimal display fix.
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4203 IDENTITY_RENDER_EVIDENCE_DIR=tmp/final-review-fixes/lab IDENTITY_EVIDENCE_DIR=tmp/final-review-fixes/catalog IDENTITY_HANDOFF_EVIDENCE_DIR=tmp/final-review-fixes/handoff npm run test:e2e -- test/e2e/identity_render_lab.spec.ts test/e2e/identity_catalog.spec.ts test/e2e/identity_handoff.spec.ts --project=chromium --timeout=60000 --grep 'reviewer can|all fixture|lab fits|surface changes|a missing|a recurring|local assets, font|review entry and assembled' --output=tmp/final-review-fixes/affected-results
node --check design/identity/render-lab.js
git diff --check
```

Coverage is nested V8 function/block coverage, not line/branch/byte coverage. This preview session leaves HTTP error, deadline, guard/empty-sample, full-protocol completion, export/revocation, visibility and preparation-error alternatives unexecuted; exact offsets are retained in [validation](final-review-fixes/validation.json). Separate focused journeys exercise complete/interrupted/failed rows, download, resize and missing assets. No coverage is manufactured for HTML, CSS, prose or artwork. Unchanged timing/model/export recipes were not rerun. There is no static bundle build, lint or standalone type-check script; Playwright compiles and executes the actual TypeScript. Source syntax, diff/whitespace, scope and local resource checks pass, with no new external operation, dynamic HTML, dependency or credential finding.

## Rendered review and handoff

Direct review used five actual Chromium proof captures: 1280×800, 390×844, 844×390, 320×812 and 375×812. Every width has ten decoded images, local Montserrat, ten HTTP-200 links, no horizontal overflow/page errors/off-origin requests, and a visible 3px keyboard focus ring. Spanish headings, notice and captions wrap naturally; the same mascot remains clean on navy/checkerboard surfaces and small variants/marks retain their aspect ratios. Retained representative captures: [desktop](final-review-fixes/proof-1280x800.png), [320px](final-review-fixes/proof-320x812.png). The other proof, lab and handoff captures remain in this preserved worker worktree under ignored `tmp/final-review-fixes/`. Source/asset and rendered findings are recorded in [validation](final-review-fixes/validation.json); static prose was reviewed directly, without adding prose assertions.

The owned finite browser jobs completed, all contexts/browsers closed, and the owned Python server PID `2897332` stopped with exit143. Port4203 is closed. Root4174, owner Opera/profile and unrelated worktrees were untouched. There is no watcher. Current integration still equals the starting tip, so no integration merge is needed before return.

Next action: coordinator independently integrates this clean scoped commit and performs its planned final whole-bundle replay. These bounded local fixes pass; required final owner acceptance, later art/composition and art-performance judgments, unavailable physical SM-T725 Chrome and unspecified phone evidence remain unresolved. No waiver, new acceptance, release readiness or whole-package completion is inferred.
