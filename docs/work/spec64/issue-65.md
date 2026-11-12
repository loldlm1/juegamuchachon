# Ticket #65 — brand and catalog evidence

Status: local review candidate delivered and verified; **waiting for owner mascot/guideline/cover/catalog approval**. This ticket must not yet unlock its successors as an approved identity baseline. No GitHub issue closure, application integration, release or deployment is claimed.

Scope: [approved ticket](../../tickets/visual-identity-package/01-brand-and-catalog.md), within [specification 64](../../specs/visual-identity-package.md). Immutable original review baseline: `main` at `5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. Main worker branch: `worker/spec64-65-brand-catalog`, initially descended from integration `c54df4e`. Internal UI assistance stays within this one ticket; the coordinator owns the shared execution record and tracker progress.

The local package is [design/identity](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/README.md). Its current state and approval boundaries are described in [GUIDELINES.md](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/GUIDELINES.md), with [copy](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/COPY.md), [states](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/STATES.md), [assets](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/assets.json) and [exact generation prompts/provenance](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/PROVENANCE.md). The running application's routes, Serpientes releases, mechanics, accounts and financial code remain unchanged.

## TDD evidence

The implementation used `ecc:tdd-workflow` as the sole implementation/test cycle, replacing the coordinator's delegated Matt TDD instruction. Extra checkpoint commits were not opted in; ordinary scoped task commits preserve this evidence. Runner resolved from the actual `package.json` and ECC detector: npm 11.13.0 / locked Playwright 1.64.1. The final specimen run requires `IDENTITY_REVIEW=1` plus explicit `BASE_URL`; the existing application config then bypasses Phoenix/PostgreSQL. Normal application mode skips these eleven foreign-target checks. The initial historical RED below preceded addition of that explicit target guard.

Behavior journey: a visitor opens a game, inspects the distinct truthful room-selection and browser-local practice choices, and returns to the catalog. Synthetic account/content switches demonstrate preserved browsing/practice for unverified signed-in players, unavailable concepts, empty/error recovery and long content. Source inspection confirmed that actual practice routes require authentication (`router.ex:110–115`, `page_controller.ex:43–50`); anonymous browsing does not imply anonymous practice. Local browser tests preserve this boundary and also inspect asset/font delivery, runtime isolation, viewport geometry, focus and reduced decorative motion.

Actual initial RED command, after serving a valid HTTP-200 HTML scaffold with an existing “Ver juego” button:

```sh
BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_catalog.spec.ts --project=chromium --grep 'catalog navigation'
```

Result: **1 failed**, `identity_catalog.spec.ts:10`. Playwright clicked the existing button successfully, then failed the intended observable behavior assertion: `getByRole('heading', { name: 'Culebreo', exact: true })` expected visible, element not found after 5000ms. The test compiled and actually executed; HTTP/runner/browser dependencies worked. This was missing navigation behavior, not broken test setup or a missing asset/server. The UI helper reused this test/scaffold and repeated its own intended RED before implementation.

The UI assist preserved three further intended REDs and their fixes: anonymous practice was incorrectly promised; the skip link navigated away from the selected game; and the profile information omitted the complete long name. The exact observed failures and focused GREENs are in [the UI evidence](issue-65-ui.md). Source inspection resolved the practice boundary before final wording was accepted locally; no product policy was changed.

Final combined GREEN command, with the real art/fonts and integrated UI:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4173 IDENTITY_EVIDENCE_DIR=design/identity/evidence npm run test:e2e -- test/e2e/identity_catalog.spec.ts --project=chromium --timeout=25000
```

Result on 2026-11-05: **11 passed, zero skipped, 41.3s**, Playwright 1.64.1 / Chromium 156.0.8078.4. Worker merged UI delivery `8b7f66c` through `b2d4bc8`, including current integration `503bf42`; a subsequent merge of `spec/64-visual-identity` reported already up to date. The original review baseline remains unchanged.

| Observable guarantee | Actual test target | Final result |
| --- | --- | --- |
| Game/detail/brand navigation, truthful mode information, skip link preserves view, Escape returns focus | `identity_catalog.spec.ts:59` | PASS |
| Practice requires sign-in, accepts an unverified signed-in player, and has no entrada/prize/balance/ranking effects | `identity_catalog.spec.ts:86` | PASS |
| Synthetic account states and permission feedback preserve browsing/practice | `identity_catalog.spec.ts:98` | PASS |
| Empty/loading/partial/unavailable/error/success states, safe local recovery and full long name | `identity_catalog.spec.ts:119` | PASS |
| All artwork decodes, local Montserrat loads, same-origin GET-only runtime, no browser/HTTP/request errors | `identity_catalog.spec.ts:151` | PASS |
| Five target viewports: overflow, targets, focus, text/non-text contrast, reduced motion and normal/long/permission captures | `identity_catalog.spec.ts:179` | Five PASS |
| Measured demonstration-code coverage meets 80% target | `identity_catalog.spec.ts:230` | PASS |

Coverage: [raw Chromium V8 evidence](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/coverage.json) measures **57/58 executed nested function/block ranges, 98.28%**, with **18/18 functions executed**. This metric counts the actual V8 ranges individually; it is not line, byte or conventional branch coverage. The unexecuted range is the initial direct-`#culebreo` startup call; ordinary in-document navigation exercises the view function. The local export helper is checked by real repeated rebuild/output/source-preservation validation rather than instrumented coverage. CSS, SVG, fonts, documentation and artwork have no manufactured code-coverage percentage.

Runner isolation: `BASE_URL=http://127.0.0.1:4173 npm run test:e2e -- test/e2e/identity_catalog.spec.ts --project=chromium` with the identity flag unset reports **11 skipped**, as intended for the normal application suite. `env -u BASE_URL IDENTITY_REVIEW=1 npm run test:e2e -- test/e2e/identity_catalog.spec.ts --project=chromium --list` exits 1 with the explicit `IDENTITY_REVIEW=1 requires BASE_URL` configuration error before running the application harness. Opted-in runs do not skip missing/broken bundle behavior.

## Rendered review and applicable checks

Actual normal catalog screenshots were inspected at [390×844](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/catalog-390x844.png), [844×390](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/catalog-844x390.png), [1280×800](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/catalog-1280x800.png), [320×812](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/catalog-320x812.png) and [375×812](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/catalog-375x812.png). The first page presents the real game/art/actions, not a marketing detour. Landscape crop keeps the snake face; narrow layouts wrap descriptions, modality labels and future-concept names without horizontal overflow. Pointer-trial and keyboard checks confirm enabled targets and unobscured actions. Page scrolling remains intentional.

The packet also includes five long/unverified and five permission-dialog captures. Representative [long portrait](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/long-unverified-390x844.png), [landscape permission](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/permission-844x390.png) and [full long-name profile at 320px](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/evidence/profile-long-320x812.png) were inspected. The compact header deliberately ellipsizes the long name with its full accessible name; its profile heading shows the full name and wraps. Unverified status has text plus a visible notice; unavailable concepts have explicit labels and disabled actions. The review controls and no-effects notice are separate from normal catalog content.

The measured nine ordinary-text pairs range from **9.88:1 to 18.22:1**; focus is **13.55:1** and the secondary-control border **3.31:1**. Exact per-viewport values are in `design/identity/evidence/contrast-*.json`. Reduced motion sets scrolling to automatic and disables nonessential animation/transitions. This is focused rendered evidence, not full-game accessibility certification.

The ECC frontend completeness checker validates [frontend-evidence.json](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/frontend-evidence.json) against the five matching real artifacts. Its PASS confirms record completeness, not visual approval. The [art proof](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/asset-proof-1280.png) was recaptured using canonical token CSS and inspected on navy/light surfaces; [browser validation](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/asset-proof-validation.json) confirms all images decoded, local Montserrat loaded, and zero off-origin requests/faults.

ECC verification loop, scoped to this local static boundary:

- Build: directly served and exercised real static files; no static build step or application build is required.
- Types/syntax: `node --check design/identity/catalog.js` and `python3 -m py_compile design/identity/tools/export-assets.py` pass; Playwright compiles/runs the actual TypeScript spec. No separate type/lint command exists for this package, and none was invented.
- Tests/coverage: eleven opted-in browser checks pass with the measured coverage above; ordinary-run isolation is verified separately.
- Assets/licenses: [inventory validation](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/inventory-validation.json) checks all 19 hashes/bytes, unique SVG IDs, no embedded raster wrappers, outlined standalone exports and the real font notice. [Export validation](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/evidence/export-validation.json) records two byte-identical rebuilds and preservation of raster/vector/font masters by the default exporter.
- Security/scope: source scan finds no credential patterns, external runtime URLs, network-write APIs, browser storage or dynamic HTML insertion. No application/account/game/financial/dependency source changed. No deployed systems or private credentials were used.
- Diff: direct relative-link checks and the complete `git diff --check` pass. The imported OFL notice had one trailing space on line 21; only that whitespace was normalized, preserving every notice/license word and line. Upstream and bundled hashes/byte counts are recorded in font provenance and the measured inventory was updated. No Git whitespace exclusion/configuration was added. Backend/application tests were not run because this delivery does not alter those boundaries. Target acceptance is owner review pending; no deployment is requested.

## Art and export inspection

Both supplied boards were viewed before native generation and are included unchanged as portable references. Built-in generation completed an initial mascot, a distinct Culebreo cover and one focused eight-star master correction. No alternate pose/variant was made. Selected raster masters are retained under `design/identity/masters`; detailed generation/access/usage limitations are in the provenance record. Actual bitmap inspection verified 1536×1024 RGBA mascot alpha0–254 (transparent corners) and opaque 1672×941 RGB cover. Human inspection found eight stars, a welcoming expression and no baked lettering. Root independently viewed both selected masters and confirmed the corrected arc and distinct text-free cover.

The SVG wordmark uses genuine editable glyph paths with a separate live text source; the compact mark/favicon use actual SVG geometry. Font is bundled locally with original OFL notice, full TTF, derivative WOFF2 and official resolved-source metadata. Optimized exports are separate from masters; their actual bytes/dimensions/hashes are recorded in the asset inventory. The principal display mascot/cover/wordmark/compact-mark plus WOFF2 total 160,629 bytes; this is that named asset subset, not whole-page transfer or frame-time/FPS evidence.

## Acceptance gaps and next action

The concrete owner checkpoint is the real catalog, art proof sheet, both original references, guide/token roles and Spanish copy at the final worker revision. Approval is pending; local tests do not establish artwork acceptance. No dependent ticket starts from this worker. Actual desktop Opera, physical SM-T725 Chrome, unspecified physical phone and later rendering/performance workloads are not measured by this static Chromium catalog delivery; they remain separate specification acceptance work.

Next action: the coordinator independently reviews/integrates this concrete packet and presents the mascot master, cover, guide/tokens, marks, Spanish copy and local catalog for the owner's required early checkpoint. Preserve the waiting state and exact reviewed revision; do not start dependent tickets before its required approval.
