# Ticket #65 independent integration review

**Result: PASS for partial delivery integration and the required early owner checkpoint.** This is not the final specification 64 Standards/Spec review, owner artwork acceptance, permission to start dependent tickets, or feature readiness. No material correctness, scope or visual finding remains from this review. No implementation fix was made by the reviewer.

Reviewed on 2026-11-05 in isolated branch `merge/spec64-65-review`. The exact final worker tip is `a6738206d4adde322b39949f904962baa22b2ee8` (delivery `26c24d6` plus font-notice normalization). Normal integration merge: `bcb797c`. Original immutable review baseline remains `main` at `5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`; the task delivery adds 61 files relative to integration `503bf42`. The reviewer read the [specification](../../specs/visual-identity-package.md), [ticket](../../tickets/visual-identity-package/01-brand-and-catalog.md), project/domain instructions, ADR 0008, installed hybrid execution contract and relevant ECC verification, browser, frontend and security guidance. The coordinator retains shared issue/PR/execution-record ownership.

## Independent checks

The real committed bundle was served with `python3 -m http.server 4187 --bind 127.0.0.1 --directory design/identity`. Existing ignored `node_modules` was linked to the repository's locked installation; no dependency was installed or changed. Environment: Node 24.16.0, npm 11.13.0, Python 3.12.11, Playwright 1.64.1, Chromium 156.0.8078.4 and ImageMagick 6.9.11-60.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4187 IDENTITY_EVIDENCE_DIR=tmp/spec64-65-review-evidence npm run test:e2e -- test/e2e/identity_catalog.spec.ts --project=chromium --timeout=25000
```

**11 passed, zero skipped, 41.4s.** The tests exercise navigation and safe returns, truthful practice/room access, synthetic account/content states, long content, recovery, native dialogs, local assets/font loading, same-origin GET-only runtime, focus, geometry, contrast and reduced motion at 390×844, 844×390, 1280×800, 320×812 and 375×812. No observed page/console/HTTP/request error or off-origin/write request occurred. Independent normal catalog captures are byte-identical to all five retained [portable captures](../../../design/identity/evidence/).

The independent V8 result repeats **57/58 executed nested function/block ranges (98.28%), 18/18 functions**. It exceeds the applicable 80% target for this measured catalog metric; it is not line, byte or conventional branch coverage. The initial direct-`#culebreo` call remains the unexecuted range in that measurement. A separate reviewer browser check exercised that startup path successfully without modifying the test or claiming a new percentage.

Supplemental browser checks passed actual emulated-touch taps through game/practice/return at 390×844 and 844×390, initial dialog focus, Escape focus restoration and a six-Tab traversal that never reaches background controls. An initial supplemental assertion incorrectly expected the sole dialog button to retain focus after every Tab; diagnosis showed Chromium's native modal permits browser-chrome focus (`document.activeElement` becomes `BODY`), then returns to the dialog button. The corrected check verifies the intended background-inert behavior. This was a review-script assumption, not an implementation RED or product defect.

| Verification phase | Actual result |
| --- | --- |
| Build/runtime | PASS: real static files served and browser exercised; this package has no build step. |
| Syntax/types | PASS: `node --check design/identity/catalog.js`, Python `py_compile` with cache outside the checkout, and actual Playwright TypeScript collection/execution. No package-specific type-check script exists. |
| Lint/whitespace | PASS: `git diff --check 5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00 HEAD`, without file exclusions. No package-specific linter exists. |
| Runner isolation | PASS: identity flag absent gives 11 skips against the explicit static URL; opt-in without `BASE_URL` exits 1 during collection with the explicit configuration error. |
| Inventory/links | PASS: all 19 asset hashes/bytes, bitmap dimensions/modes/alpha, all JSON, SVG XML/unique IDs/no raster or script wrappers, HTML/CSS/Markdown relative paths. |
| Source/export recipe | PASS: two actual rebuilds from `/tmp` leave every retained package source/export byte-identical. A third rebuild of a temporary relocated copy preserves deliberate edits to all three SVG masters, all raster/font/reference sources, and copies the edited outlined/compact masters to display exports. |
| Frontend evidence | PASS: installed ECC completeness checker against the committed `frontend-evidence.json`; actual images separately inspected. |
| Security/scope | PASS: no credential patterns, executable network-write/storage/dynamic-HTML operations, external runtime URLs or hidden application effects found. Initial word-only matches were two descriptive references to font fetching; inspection found no executable call. |
| Diff boundaries | PASS: task changes are confined to `design/identity`, task evidence and the focused browser spec. Application, account, financial, game/release, dependency and deployment sources are unchanged. |

At the initial review checkpoint, the Python host recipe had three real rebuild/source-preservation checks but no instrumented coverage. The timestamped supplemental exporter check below closes that measurement gap. Artwork, SVG, font, CSS and documentation have no manufactured code-coverage number. Whole-Phoenix/database tests and an unrelated dependency audit were not run because their boundaries are unchanged.

All nine measured ordinary-text specimens range from **9.88:1 to 18.22:1**; focus measures **13.55:1** and the secondary-control border **3.31:1**. Non-color unavailable/unverified messages remain explicit. These are focused rendered checks, not whole-game accessibility certification.

## Visual and semantic review

The reviewer viewed both full reference boards and the selected master images, then independently viewed the newly rendered five normal layouts, long/unverified portrait, landscape permission dialog, art proof on navy/checkerboard and full-name profile at 320px. The exact merged master/reference hashes match the inspected artwork and inventory. The corrected controller has eight separated stars, a welcoming expression, recognizable cap/buttons and genuine alpha; the separate text-free Culebreo cover carries the detailed blue/cyan/purple snake direction. The light proof has no baked rectangle, and small exports retain the silhouette. The wordmark keeps the accent and stays legible at navigation size; compact marks remain recognizable at 16/32/64px.

The actual surface presents a game catalog and useful game actions. Narrow copy/actions wrap, landscape retains the snake face, and page scrolling is intentional. The long header name uses documented compact ellipsis while the accessible name and wrapping profile heading expose the complete public name. Canonical CSS roles are directly consumed. The guide, copy and state inventories match the tested layout. Corredera and Pinta la Zona remain named unavailable concepts with no final-art claim.

The existing route/controller boundary independently confirms that Práctica requires sign-in, permits an unverified signed-in account, and has no entry/prize/balance/ranking effects. Room browsing requires confirmed email. Wording preserves room selection versus reservation, test chapitas and ADR 0008's single terms decision; no extra adult declaration or account operation was introduced. Browser actions remain synthetic local information.

SVGs contain genuine paths/shapes, with a separately retained live-text source and local full Montserrat font. The font notice retains all upstream words and lines; independent comparison with the imported original confirms that only trailing whitespace was removed (4400→4399 bytes), matching the upstream/bundled hashes recorded in `fonts/SOURCE.json`. Raster masters and optimized exports retain distinct truthful roles. Native generation provenance/prompts and tool/access limitations are present; no external generation or account access occurred during this review.

## Evidence and remaining gates

Portable evidence remains in [the delivery packet](../../../design/identity/evidence/), including [portrait](../../../design/identity/evidence/catalog-390x844.png), [landscape](../../../design/identity/evidence/catalog-844x390.png), [desktop](../../../design/identity/evidence/catalog-1280x800.png), [320px](../../../design/identity/evidence/catalog-320x812.png), [375px](../../../design/identity/evidence/catalog-375x812.png), [art proof](../../../design/identity/evidence/asset-proof-1280.png) and [full-name profile](../../../design/identity/evidence/profile-long-320x812.png). [Worker evidence](issue-65.md) and [UI TDD evidence](issue-65-ui.md) retain the actual intended RED/GREEN history; this reviewer did not recreate or reinterpret those historical failures. Independent rerun captures and supplemental inventory/export/security/runner/browser JSON remain locally in this review worktree's ignored `tmp/spec64-65-review-evidence/`.

**Owner mascot-master, cover, marks, representative guideline/token, Spanish-copy and catalog approval remains required and pending against the delivered revision.** Ticket #65 and its successors remain unaccepted/blocked as recorded in the parent execution record. Actual Opera on the older desktop, physical SM-T725 Chrome, unspecified phone evidence and rendering/FPS comparisons were not measured here; later ticket #73 retains the relevant performance work. The full selected specification and final portable identity skill remain incomplete.

Next permitted action: the coordinator may integrate this reviewed delivery and publish/update the partial in-progress draft PR, then present the exact artifacts for the owner's early approval. Preserve the waiting gate and issue references without closing specification 64 or advancing dependent tickets. No final-main merge, release or deployment is authorized by this review.

## Supplemental exporter coverage — 2026-11-05 13:58:15 UTC

The already installed coverage.py 7.10.7 C extension measured the unchanged `tools/export-assets.py` through two real acceptance rebuilds in a temporary relocated package copy. **61/61 statements (100% line coverage), 8/8 branches (100% branch coverage), zero missing statements/branches or partial branches**; the actual `coverage report --fail-under=80` passed. [Portable native measurement and acceptance evidence](merge-65-export-coverage.json) records source hash, commands, scenarios, exact executed lines/arcs and gaps. Full function/context detail remains in the local ignored evidence directory.

The default scenario deleted generated display outputs, deliberately edited all three temporary SVG masters, then verified that rebuilding preserves those edits and protected raster/font/reference sources. The explicit `--refresh-vectors` scenario verified that the edited vector masters return to the exact canonical recipe bytes. Both assert real regenerated WebP dimensions/modes/alpha/hashes, decoded WOFF2/accented-glyph/hash, valid SVG paths/live lettering and exact master-to-export copying. A before/after hash snapshot confirms the original reviewed package stayed untouched; temporary package/coverage data were removed after reporting.

This meets the applicable 80% exporter line/branch coverage target without a dependency install, new framework, product-code edit, browser rerun or invented RED claim. Successful exporter acceptance does not measure dependency internals or missing/corrupt-source and missing-host-tool failure paths. The original owner/device/performance/full-spec acceptance gates remain unchanged.
