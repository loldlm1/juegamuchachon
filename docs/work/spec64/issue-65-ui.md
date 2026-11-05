# Ticket 65 catalog UI evidence

This internal assist implements the standalone welcome/catalog in `design/identity/{index.html,tokens.css,styles.css,catalog.js}` and its focused browser spec. The primary #65 worker owns artwork, fonts/notices, provenance, guidelines, inventories and the final portable review evidence. No application, account, balance, game, dependency, deployment or tracker changes belong to this assist.

The original review baseline remains `main` at `5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. The isolated branch `worker/spec64-65-catalog-ui` started at integration `d065a50`. See the coordinator's [execution record](../spec-64.md) and [approved ticket](../../tickets/visual-identity-package/01-brand-and-catalog.md).

## Review contract

The first viewport is a usable gaming catalog: compact navy navigation, Culebreo artwork and actions, yellow emphasis and a welcoming controller mascot. The supplied platform board informs the warm brand; the neon board informs Culebreo's individual expression. Future Corredera/Pinta la Zona entries have no invented cover art and explicitly remain unavailable concepts. Canonical CSS roles are consumed directly by both stylesheets and the actual page.

The review controls live below the product surface. Synthetic account and catalog choices demonstrate signed-out, signed-in, unverified, empty, unavailable, loading, partial, error and success states. Loading is a fixed review specimen with a manual safe return, not a claimed server operation. Dialogs explain local future destinations and return safely; no account, mail, reservation, balance or match operation occurs. Práctica requires sign-in, permits an unverified account and has no entrada, prize, chapita or ranking effects. Room access requires confirmed email, matching the current router/controller boundary and ADR 0008. The header intentionally truncates a long public name; its accessible name and wrapping profile-dialog heading expose the complete name.

## TDD evidence

ECC `tdd-workflow` was the sole implementation cycle. Extra checkpoint commits were not selected. The inherited valid-200 shell/test were reused before implementing behavior; missing artwork/404s were never counted as behavior RED.

All behavior commands used the npm-locked Playwright Chromium runner and an explicit loopback `BASE_URL=http://127.0.0.1:4185`, with the bundle served by `python3 -m http.server 4185 --bind 127.0.0.1 --directory design/identity`. The initial RED runs preceded introduction of the opt-in flag; current executions also require `IDENTITY_REVIEW=1`.

| Behavior / focused `--grep` | Actual intended RED | Actual GREEN |
| --- | --- | --- |
| `catalog navigation` | Clicking the valid shell's `Ver juego` left the `Culebreo` heading absent (one executed test failed). | Same journey passes, including game/detail return, brand navigation, safe dialogs, Escape and returned focus. |
| `practice requires` | Expected `Inicia sesión para practicar`; the dialog incorrectly said `sin cuenta, chapitas ni ranking` (one failed test). | One passed in 4.3s after source-based correction; signed-out login invitation and unverified practice are also included in the final full run. |
| `catalog navigation` keyboard extension | Activating the skip link in Culebreo changed `#culebreo` to `#main`, losing the chosen view (URL assertion failed). | Skip now focuses the main content without navigating away; final journey passes. |
| `empty, loading` long-name extension | Expected the complete public name in the profile dialog; received `Tu cuenta de muestra` (one failed test). | The complete name is visible and wraps in the dialog; final state journey passes. |

Intermediate runs also caught and fixed test-selector ambiguity from a closed dialog, decorative symbols in accessible button names, and a keyboard check performed after pointer trials had scrolled the page. These were verification fixes, not additional behavior-RED claims. Green refinements preserved the snake's face in narrow landscape artwork crops, increased normal descriptions to 14px and concept/status metadata to 11–12px, and normalized screenshot scroll position.

## Final local verification

`IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4185 npm run test:e2e -- test/e2e/identity_catalog.spec.ts --project=chromium --timeout=25000` completed with **11 passed, zero skipped, 39.9s** on 2026-11-05. Pinned Playwright is 1.64.1; Chromium is 156.0.8078.4.

The browser checks cover navigation, access wording, every demonstrated catalog state and recovery, visible long names/content, native dialog focus/Escape, skip-link order, visible focus, enabled target geometry, text and non-text contrast, reduced decorative motion and no unintended horizontal overflow at 390×844, 844×390, 1280×800, 320×812 and 375×812. Images decode, bundled Montserrat loads, requests remain same-origin GETs, and page errors, console errors, request failures and HTTP errors are absent in the observed journey. These checks used uncommitted exact copies of the primary worker's real exports/fonts; those files are deliberately absent from this assist commit.

Runner isolation was checked separately: without `IDENTITY_REVIEW=1`, the same focused spec reports **11 skipped** and does not open the page. `IDENTITY_REVIEW=1` without `BASE_URL` fails collection with an explicit configuration error, before starting the application harness. A selected identity run never skips a missing/broken bundle.

Actual Chromium V8 coverage is **57/58 executed nested function/block ranges (98.28%)**, with **18/18 functions executed**, satisfying the applicable 80% target for the new `catalog.js`. This is neither line nor byte coverage. The one unexecuted startup range is the initial direct-`#culebreo` call; normal in-document navigation exercises the view function. CSS, artwork and documentation have no manufactured code-coverage number.

The nine measured ordinary-text specimens have contrast from **9.88:1 to 18.22:1**. The actual focus ring measures **13.55:1** against its surrounding surface; the secondary-control border measures **3.31:1** against its fill. This is focused rendered evidence, not a full accessibility certification.

`node --check design/identity/catalog.js` and `git diff --check` pass. The scoped content scan found no remote URLs, network-write APIs, browser storage, dynamic HTML insertion or credential patterns. This static bundle has no build, lint or TypeScript-check script; Playwright compiles/runs its actual TypeScript spec. Application/backend tests are not applicable to these isolated files and were not run. No dependency was installed or changed.

## Rendered evidence and limits

The focused spec writes reproducible local artifacts to `tmp/spec64-65-ui-evidence/` (or the explicitly selected `IDENTITY_EVIDENCE_DIR`): five normal catalog, five long/unverified and five permission-dialog screenshots, per-viewport contrast JSON and raw V8 coverage JSON. All five normal layouts plus long/unverified and permission examples were visually inspected. Culebreo stays recognizable, controls remain readable, text wraps, future entries remain visibly unavailable, and the review tool is separate. A local `frontend-evidence.json` with the five matching captures passed ECC's frontend evidence checker; that validates record completeness, not identity quality.

The primary worker must rerun the same opted-in command after merging this assist with its committed real assets, retain the final portable evidence, and finish the combined ticket review. Owner mascot/artwork/guideline/sample approval is still pending. Browser emulation is not actual Opera, physical SM-T725 Chrome or physical-phone acceptance; those remain separate evidence. This assist establishes an internal review result, not acceptance of ticket #65 or permission to advance its successors.
