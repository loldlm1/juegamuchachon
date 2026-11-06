# Ticket 84 — selected direction and reference-safe retirement

The owner selected **A · Ilustración viva** against [PR #96](https://github.com/loldlm1/juegamuchachon/pull/96) at reviewed head `7f1cc5b75bf555fc58d54cca52ac7f0bc4a564c3`, containing actual candidate source `803aebe0fe77572f950604b8a9a08fa4c522576e`. The [owner direction](owner-direction.md) records their praise, delegated decisions and [marked head/body join and halo feedback](evidence/owner-feedback/head-body-seam.png). That refinement belongs to #85; no raster or geometry refinement was made or represented as human-approved by this cleanup. The owner also delegated remaining recommended routine design choices so the approved stories can continue with source-backed review and verification. Final target merge, release and deployment remain separate.

This is current selection evidence. The [original packet](evidence/84/review-packet.json), comparison images and original measurements remain historical; their `ownerSelection.selectedTreatment: null` was truthful when captured. Resolve all original packet source paths and hashes against [the exact `803aebe` snapshot](https://github.com/loldlm1/juegamuchachon/tree/803aebe0fe77572f950604b8a9a08fa4c522576e). Historical [candidate record](issue-84.md) and [independent review](merge-84.md) retain their original findings with snapshot links. No original captured bytes/hashes or results were rewritten to imply that selection happened earlier.

## Scope and reusable seed

- Worker `worker/spec83-84-selected`, isolated from integration head `7f1cc5b`; original review baseline remains `main` at `7397594a8fcfbec40fad067218653678ead8c799`. Routine scoped task commit authorization comes from the explicit hybrid implement-spec invocation; ECC TDD replaces delegated Matt TDD, without extra checkpoint commits. Root owns shared tracker/execution-record updates and independent integration.
- [Selected shell/copy](https://github.com/loldlm1/juegamuchachon/blob/cb4f2df57a242ba0d8d31c2623e8958b8cfd4779/design/identity/treatments/index.html), [styles](https://github.com/loldlm1/juegamuchachon/blob/cb4f2df57a242ba0d8d31c2623e8958b8cfd4779/design/identity/treatments/treatments.css), [controller](https://github.com/loldlm1/juegamuchachon/blob/cb4f2df57a242ba0d8d31c2623e8958b8cfd4779/design/identity/treatments/treatments.js), canonical [tokens](../../../design/identity/tokens.css) and A-only [editable native arena art](https://github.com/loldlm1/juegamuchachon/blob/cb4f2df57a242ba0d8d31c2623e8958b8cfd4779/design/identity/treatments/art.js) were the one selected reusable seed at this checkpoint. Historical art exports were `renderArena(svg)`, `renderHeads()` and `setEffect(svg, effect)`.
- B's selector, renderer branch, CSS variants and unused master/export are retired. [Current inventory](../../../design/identity/assets.json), [copy](../../../design/identity/COPY.md), [states](../../../design/identity/STATES.md), [provenance](../../../design/identity/PROVENANCE.md), [guide](../../../design/identity/GUIDELINES.md), setup and review entry now agree. The current candidate metadata records actual `ownerSelection` separately from the unchanged packet.
- Old `?treatment=clean` links render A and explain B's retirement in Spanish. Missing/unknown inputs render A safely. Existing local gates/destinations, focus/Escape/return, normal/Impulso/protected-return exclusivity, non-color food/participant cues, saved visual anchor and long content remain.
- [Historical B master](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/masters/clean-art.svg) and [export](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/exports/clean-art.svg) remain accessible at their exact source; no permanent second implementation package was retained.

## TDD and validation

The selected-review journey uses the existing pinned npm/Playwright 1.64.1 standalone Chromium seam, served only from this worker on port 4186. No Phoenix/database was started.

1. **Intended RED:** focused selected-review and retired-link tests both failed in a healthy HTTP200 setup. `/review.html` lacked the new selected-direction link (3s timeout); `treatment=clean` rendered body `data-treatment="clean"` instead of selected A (5s assertion). This was the expected missing behavior, not broken runner/dependencies.
2. **GREEN:** the identical two tests passed **2/2 in 3.5s** after implementing A-only presentation and the retirement notice.
3. **Refactor while GREEN:** removed obsolete comparison loops from the selected-treatment tests; the final focused suite passed **17/17 in 40.3s**. Before that test-only refactor, the combined selected-treatment and existing assembled-handoff suite passed **27/27 in 1.3m**. Latest integration `9383ceaeda24294cc27fdd4b4d6aafcf801cb3c1` was fast-forward merged before handoff; it adds only the coordinator-owned selection/authorization record and feedback image, with no source overlap. Original two-candidate captures remain untouched.

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4186 IDENTITY_TREATMENTS_EVIDENCE_DIR=tmp/spec83-84-selection-evidence IDENTITY_HANDOFF_EVIDENCE_DIR=tmp/spec83-84-selection-handoff npm run test:e2e -- test/e2e/identity_treatments.spec.ts test/e2e/identity_handoff.spec.ts --project=chromium --output=tmp/spec83-84-selection-results
```

Local verification does not establish final design 0.2.0 acceptance. Physical SM-T725 Chrome, an identified phone, actual-size/touch and revised-art/full-game performance remain pending. Unchanged application suites are outside this standalone cleanup; there are no standalone build/type/lint scripts. No application `lib/` or `assets/`, dependency, mechanic/contact/financial rule, release or deployment change occurred.

[Portable current checks](evidence/84/selection-checks.json) retain measured results and current source hashes; raw screenshots/traces/V8 entries are in this worker's ignored `tmp/spec83-84-selection-*` directories.

| Check | Actual result |
| --- | --- |
| Current JS V8 ranges/functions | **91/91 ranges (100%); 26/26 functions**. Nested ranges are counted separately; line/branch/byte coverage remains unmeasured. |
| Browser journeys | Selection/revision display; retired `clean`, unknown and `__proto__` query fallback; no B request; gates/destinations/focus/Escape; food/participant cues; exclusive effects; five widths, long content, local assets and portrait/landscape emulated touch pass. |
| Rendered sampled contrast | Text minimum **8.5899:1**, focus **13.5521:1**, secondary border **3.8012:1**. |
| Desktop/name geometry | Direct action bottom **757.15625px** within 800px; short/long name bottom both **334.28125px** within the arena. |
| Assets and historical evidence | **40 current assets** match inventory hashes/bytes; all **39 original asset records** unchanged; **21 original packet source/image hashes** match exact `803aebe`; all **8 original screenshots** and original packet unchanged. |
| Reference/syntax/scope review | Current local links and exact historical targets resolve; Node module syntax and `git diff --check` pass. Query input is only compared to the retired constant; no input reaches HTML/URLs. No new secret, storage, remote request, worker/socket, real auth or financial boundary. |

The current catalog/arena captures were viewed: selected A retains its raster face/cover, shaded patterned body, distinct food, rival number and head-size proofs. This cleanup deliberately preserves the reported join/halo defect for the source-backed #85 refinement. Root independently reviews/integrates this scoped commit, then advances the approved frontier; it owns GitHub and shared execution state.

The original reusable seed above is now historical at the exact linked revision. Ticket86 moved its selected direction into the [maintained main catalog](../../../design/identity/index.html) and retired duplicate shell/adapter code; [current handoff](../../../design/identity/catalog-preview.md) maps replacement checks. This note changes no original #84 measurements, selection or hashes.
