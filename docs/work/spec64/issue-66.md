# Ticket 66 — Culebreo Práctica and game artwork

Implementation in progress on `worker/spec64-66-practice`, from integration `45ece4f`; immutable specification review baseline remains `main@5dd1a6a0cfeb3efeb1784bfbbf9417a3796f0d00`. Parent coordinator owns [the execution record](../spec-64.md), GitHub progress and integration. Routine scoped edits/validation/task commits are authorized by the owner's explicit implement-spec grant; no final main merge, release or deployment. Extra TDD checkpoint commits are not selected.

Scope: approved [ticket 66](../../tickets/visual-identity-package/02-culebreo-practice.md), isolated browser practice sample, derived game art, canonical guide/copy/state/inventory extensions. The owner accepted #65's identity/catalog; unseen practice artwork still needs sample approval before #74 finalization. No application/game/mechanic/financial/dependency changes.

Cycle: `ecc:tdd-workflow` replaces delegated Matt TDD. Existing npm@11.13.0 and pinned Playwright/Chromium, loopback static server4188. Tests opt in with IDENTITY_REVIEW=1 and require BASE_URL; no Phoenix/database. RED/GREEN, visual evidence, measured V8 coverage and scoped review will be recorded below before handoff.

Next action: verify intended catalog-to-practice RED, implement the bounded visual journey, then capture browser/art evidence.

## Implementation and current evidence

- Connected signed-in/unverified catalog practice information to the standalone sample; signed-out information stays gated. Direct account parameters are allowlisted fixture values, never authentication. Instructions, own-centered sparse art, menu/left-right+upper-lower layouts, control feedback, completed/reset and local-error/retry are reviewable. Sparse2 participants/12 natural/2 collision; crowded12/70/10 is explicitly an art-only stress sheet, not a capacity or multiplayer-Práctica claim.
- `practice-art.js` exposes deterministic `artSources`, `sceneSpecimens` and `renderScene`, with no engine/application imports. SVG viewBox1000×650; preserve-aspect crop centered on owner; no Canvas backing resolution or game FPS measured. Heads96×64 scene/image frames,48×32 small proof,192×128/96×64 WebP exports. Current-body geometry and saved collision rules remain outside this visual package; never use alpha/tongue/glow as collision geometry.
- Native hosted generation produced focused/relaxed head raster siblings from the accepted cover; genuine1536×1024 RGBA masters, alpha0–254 retained. Original editable SVG body/food/control-state geometry and local HTML/CSS UI complete the kit. Exact prompts/reference roles/export commands and hashes are in the canonical provenance/inventory. Master and sprite generation is not owner acceptance.

## TDD evidence

`ecc:tdd-workflow` was the sole cycle; no Matt TDD, orchestration nesting, new dependency or extra checkpoint commits. Existing npm package manager was detected by the installed ECC helper. First attempted RED failed on a mistaken test locator (`getByLabel` for the catalog selector); corrected to the existing role locator before counting RED.

1. Intended catalog-to-practice RED: the existing unverified account fixture opened its truthful practice dialog, but “Explorar práctica” did not exist. Runtime Playwright test executed and failed at that missing link after3s. After implementation, the same test passed in the full practice suite.
2. First full GREEN:10/10 in1.3m; after stale protected→boost feedback correction and rendered-contrast/module coverage extension,10/10 in50.8s. A separate initial GREEN attempt got connection-refused because the long-lived local server had exited143; this is an environment failure, not feature RED. Restarted the owned4188 server before the passing rerun.
3. Keyboard review RED: Escape left the initial dialog visible (expectation failed after5s). Dismissal fix GREEN1/1 in9.3s. Follow-up semantic RED: dismissed completed panel incorrectly said “Escena activa”. Corrected to retain terminal labels until reset/retry. Same test GREEN1/1 in6.6s, including real skip-link focus to main and unchanged score after each dismissal. Menu/catalog remain available; Escape neither resets nor retries.

The retained [browser evidence](../../../design/identity/evidence/practice/) includes actual five-viewport instruction/crowded/completed captures, head-alpha/vector/future-concept proof, rendered contrast, V8 ranges and export validation. Final combined regression and integration checks follow below. No application/backend suite, competitive acceptance, physical-device performance or art approval is claimed.

Next action: commit this ticket candidate, merge current integration332d813, run the final affected catalog+practice browser checks and retain their evidence.
