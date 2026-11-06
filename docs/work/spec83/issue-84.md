# Ticket 84 — representative treatment checkpoint

Historical checkpoint at source [`803aebe`](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/README.md). Its pending-choice statements and measurements describe that capture; current selection/retirement is recorded separately in [selection-84.md](selection-84.md). Historical source paths and packet hashes resolve against that exact committed snapshot.

**Design 0.2.0 candidates; actual owner selection pending.** This implements the reviewable candidate portion of [#84](https://github.com/loldlm1/juegamuchachon/issues/84), not completion of the ticket, expanded families or the whole package. Coordinator-owned continuity remains [spec-83.md](../spec-83.md). No owner choice or new artwork/package acceptance is recorded here.

## Scope and revision pointers

- Worker: `worker/spec83-84-treatments`, isolated from seed `94c16900b2a0969482fd67a42aaf5c46fb58c3ae`; current integration `0666732ae7e2f3d80af8d4144e4e96127c88724b` merged before final verification. Immutable original review baseline remains `main` at `7397594a8fcfbec40fad067218653678ead8c799`.
- Entry: [comparison](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/index.html), linked from the maintained [review index](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/review.html). Serve `design/identity` and open `/treatments/`; direct queries are `?treatment=illustrated` and `?treatment=clean`.
- [Source/export/integration notes](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/README.md) identify the actual existing backend support and later artwork integration needs. The candidate revision is the scoped commit containing this record; its exact Git SHA is returned to the coordinator. [Review packet](evidence/84/review-packet.json) retains portable source/screenshot hashes and local check summaries.
- Routine task commit authorization comes from the selected hybrid implement-spec invocation. ECC TDD replaces delegated Matt TDD; extra RED/GREEN checkpoint commits were explicitly not selected. No application code, dependencies, game/release identities, contact/mechanic/financial rules, deployment, owner credentials or shared tracker writes changed.

## Delivered candidate slice

| Candidate | Actual artwork | Shared review behavior |
| --- | --- | --- |
| A · Ilustración viva | Accepted Culebreo cover/focused-head raster bytes reused unchanged; new dimensional native SVG body materials, highlight bands, dotted rival and natural-food material. | Direct Ver salas/Practicar, secondary detail navigation, existing account gates, matched static arena, normal/Impulso/protected-return state and size/anchor proofs. |
| B · Formas claras | New genuine editable vector cover/head/symbol master and identical SVG export; deliberately flat matching bodies, crisp food/effects and quieter arena. No embedded raster/filter or CSS-only suppression of baked glow. | Same copy, scene paths, pictured counts, exact food values, states, local destinations and access meanings as A. |

Both preserve exact approved marks, local Montserrat, canonical palette and a restrained unchanged mascot. The candidate shell consumes existing tokens directly and does not change global 0.1 styles. New/revised art remains per-asset candidate pending; all original asset entries, bytes metadata and approval scope are preserved. The temporary candidates are retained for real owner comparison, with retirement of rejected implementation/unused assets after selection and reference review.

Source inspection confirms sign-in for practice, unverified practice access, confirmation for competition, exact natural/collision-food earned-mass meaning and authoritative boost/protection boundaries. The sample uses the existing normalized visual frame/anchor; it cannot redefine saved contact geometry through silhouette, alpha, glow or protection ring. These are source-backed integration notes, not a reproduced backend test or artwork integration into the current Canvas game.

## TDD and verification evidence

1. **RED:** the focused navigation test loaded existing `/review.html` with HTTP200, then failed after 3s on the absent “Comparar tratamientos 0.2.0” link. This was the missing feature in a healthy pinned-browser/server setup. An earlier new-route404 was also observed; the healthy-page missing-link failure is the primary recorded RED.
2. **GREEN:** implemented actual artwork, scoped shell/controller and review entry; the focused suite exercised navigation, both candidates' three account gates, real local login destinations, mutually exclusive effect presentation, food/non-color cues and local delivery. Reviewer-disclosure/locator and keyboard-modality test setup issues were corrected. A server SIGTERM/connection-refused interruption was excluded from behavior evidence.
3. **Additional valid RED → GREEN:** a desktop framing assertion found the direct room action ending at 803.15625px in the800px viewport. Compacting the reviewer toolbar moved both candidates' action bottom to 779.15625px. The companion anchor check compares coordinates within the arena, because longer catalog text legitimately moves the whole section; short/long names retain the same 334.28125px local bottom anchor.
4. **Refactor while green:** expanded CSS for review, preserved head/eyes with right-aligned cover framing, bounded the long-name width, and clipped the unfocused offscreen skip link so tall art captures do not paint it. Keyboard focus remains independently checked at all five viewports.

Final local validation results are recorded in [the packet](evidence/84/review-packet.json); raw rerunnable output remains in the worker's ignored `tmp/spec83-84-*` directories.

| Check | Actual result |
| --- | --- |
| Final focused treatment suite | **14/14 PASS**,55.7s; no skipped, flaky or unexpected results. |
| Existing assembled handoff regression | **10/10 PASS**, including five viewport destination crawls; also passed in the23-test post-merge combined run before the final candidate-only CSS refinement. |
| New-script V8 function/block ranges | **110/111 executed,99.10%;29/30 functions**. The skip-link handler is absent from the coverage-only session and exercised separately by all five responsive tests. Line/branch/byte coverage unmeasured. |
| Sampled rendered contrast | Text minimum **8.59:1**; keyboard focus **13.55:1**; secondary border **3.80:1**, in both candidates. |
| Default desktop/long-name geometry | Both direct action bottoms **779.15625px** within800px; short/long owner-name bottom **334.28125px within the arena**. |
| Runtime and direct checks | Local-only resource/input checks, Node syntax, SVG/asset/hash/reference validation, scoped security inspection and `git diff --check` **PASS**. |

Commands use the actual pinned npm/Playwright/Chromium standalone seam and do not launch Phoenix/database:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4184 npm run test:e2e -- test/e2e/identity_treatments.spec.ts --project=chromium
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4184 npm run test:e2e -- test/e2e/identity_handoff.spec.ts --project=chromium
```

The focused target covers 1280×800,390×844,844×390,320×812 and 375×812; portrait/landscape touch contexts; no horizontal overflow; 44px controls; 3px keyboard focus; long Spanish/name fit; native dialog heading/focus return; static reduced motion; loaded local Montserrat/images; and no console/page/request/HTTP failures, remote origins, non-GET writes, game workers or sockets. It also measures actual new-script V8 function/block ranges. This is neither line/branch coverage nor a claim about full-game accessibility or performance.

Proportional ECC verification includes browser runtime/syntax, native SVG parsing and identical source/export bytes, new asset hashes, unchanged old approval records, relative HTML references, `git diff --check`, scoped security inspection and diff review. No standalone build/type/lint scripts exist beyond the established browser seam; unchanged application suites were not run. Security inspection found no new secret, raw HTML/eval, storage, credential, fetch/worker/socket or real account/financial boundary. The treatment query is allowlisted and presentation text uses `textContent`.

## Portable visual review

| Surface | A | B |
| --- | --- | --- |
| Default catalog at desktop | [Illustrated](evidence/84/catalog-illustrated-1280.png) | [Clean vector](evidence/84/catalog-clean-1280.png) |
| Default portrait, normal name/state and closed fixtures | [Illustrated](evidence/84/default-illustrated-390x844.png) | [Clean vector](evidence/84/default-clean-390x844.png) |
| Arena, current food/effect grammar and 96×64/48×32 proof | [Illustrated](evidence/84/art-illustrated.png) | [Clean vector](evidence/84/art-clean.png) |
| 390px long-content/account fixture | [Illustrated](evidence/84/illustrated-390x844.png) | [Clean vector](evidence/84/clean-390x844.png) |

Observed differences are actual art: A retains expressive glossy raster heads and connects them to dimensional patterned bodies; B uses a coherent angular golden-eye native character with flat broad bands and no bloom. Face/eye framing is retained in both final covers. Participant number/diamond/patterns, food shape/X/value and textual current-effect meaning survive both treatments. Fine mouth/material detail at 48×32 remains decorative, never the only state cue. These are worker visual observations, not owner selection or independent final review.

## Gate, feedback and next action

- Actual owner treatment choice: **pending**; no selected candidate/reviewed owner revision exists. Browsing A/B, approved ticket text, local GREEN and elapsed time do not substitute for that choice.
- Independent coordinator review/integration: next. Root owns shared issue/PR/record updates; #84 remains open and downstream tickets stay blocked on actual selected-treatment evidence.
- Target acceptance: physical SM-T725 Chrome, an identified phone, actual-size/touch and revised-art/full-game performance remain **not performed/pending**. Emulation, old closures and this candidate checkpoint cannot waive those inherited gaps. Later family and whole-package artwork acceptance are separate.
- Feedback: no owner treatment feedback received at this checkpoint. Early worker/coordinator visual findings about clipped desktop faces and a long-name orphan were corrected before final capture.
- **Next action:** independently review/integrate the scoped candidate commit, then obtain the owner's actual A/B selection against its exact reviewed Git revision before expanding any treatment.
