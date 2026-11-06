# Ticket 84 selected shared-shell and art seed

**A · Ilustración viva is the owner-selected direction.** The owner chose A against PR #96 at `7f1cc5b75bf555fc58d54cca52ac7f0bc4a564c3`, containing the actual art source `803aebe0fe77572f950604b8a9a08fa4c522576e`. See the [selection and verification record](../../../docs/work/spec83/selection-84.md). Selection approves this direction; the requested head/body join and halo refinement belongs to #85. This cleanup does not edit the raster or claim approval of unseen refinements or the expanded package.

From the repository root:

```sh
python3 -m http.server 4186 --bind 127.0.0.1 --directory design/identity
```

Open `/treatments/`, also linked from `/review.html`. `?treatment=illustrated` still works. An old `?treatment=clean` link opens selected A with a Spanish retirement notice; unknown values safely open A. There is one renderer and no artwork selector.

## Reusable selected seed

| Role | Maintained source / export | Scope |
| --- | --- | --- |
| Shared shell and Spanish catalog/detail copy | `index.html`, `treatments.css`, `treatments.js`; canonical `../tokens.css` | Direct actions, local account gates, restrained unchanged mascot, long content, keyboard/touch/focus and review fixtures. Expand this maintained seed for approved later tickets. |
| Culebreo cover | `../masters/culebreo-cover-master-v1.png` → `../exports/culebreo-cover.webp` | Existing approved raster bytes unchanged. |
| Focused head | Existing source/export relationship in `../assets.json` → `../exports/culebreo-head-focused.webp` | Existing approved raster bytes unchanged; requested neck/halo refinement is next-ticket work. |
| Arena/body/food/effects | `art.js`, exporting `renderArena(svg)`, `renderHeads()` and `setEffect(svg, effect)` | Editable native SVG geometry for A only; fixed specimen, never an authoritative game renderer or contact profile. |

The scene retains the 1000×650 frame, owner endpoint `(525,325)`, 96×64 head frame at `(x−42,y−32)`, 22-unit body/28-unit dark separation and pictured boundary radius 295. It depicts two participants, 12 natural-food marks and two valued collision-food marks (12 and 5). These are art fixtures, never simulation/capacity/collision parameters. The 96×64 and 48×32 head proofs, light background, owner bands/diamond, rival dots/number, shape/value food cues, exclusive Impulso/protected-return states and upward-growing name anchor remain available.

## Provenance and retirement

Existing rasters, exact marks, local Montserrat and the restrained eight-star mascot remain unchanged. [Provenance](../PROVENANCE.md), [assets](../assets.json), original prompts/reference roles and [font notices](../fonts/) retain their scope. No raster generation/edit, hosted prompt, paid API fallback, service/model install, dependency or global 0.1 style change occurred in this cleanup.

Rejected B's renderer branch, selector, CSS variants and unused native-vector master/export are retired. The original comparison and reviews remain truthful at their original source revision:

- [Two-candidate source/setup](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/README.md), [renderer](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/art.js), [B native master](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/masters/clean-art.svg) and [B export](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/exports/clean-art.svg).
- [Original review packet](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/docs/work/spec83/evidence/84/review-packet.json), unchanged local packet and eight purposeful comparison images in `docs/work/spec83/evidence/84/`. Its historical `ownerSelection.selectedTreatment: null` and captured hashes describe that original checkpoint, not current selection.

## Source-backed integration notes

Direct source inspection supports these boundaries; it does not reproduce application behavior or establish a new backend contract:

| Demonstrated proposal | Existing support / source | Later integration requirement |
| --- | --- | --- |
| Direct Ver salas / Practicar, local account gate | `lib/juegamuchachon_web/router.ex:90–115`, `controllers/page_controller.ex:43–79`; existing `catalog.js:54–96` destinations. Practice requires sign-in and permits unverified accounts; rooms/competition need confirmation. | Reuse real authentication, availability, eligibility and public-name checks. URL fixture values never grant authorization. |
| Information/detail and restrained catalog shell | Existing local `index.html`/`catalog.js`; application catalog/game components. | Preserve catalog/admission ownership; no preview worker, game socket or reservation is started by browsing this sample. Existing destination pages intentionally remain their accepted 0.1 specimens. |
| Natural circle +1, X-diamond with exact12/5 | `lib/juegamuchachon/games/snake.ex:154,277–279`, `snake_comeback.ex:45–47,71–76`; `practice-art.js:37–45`. | Read authoritative food kind/value. Points are earned mass, never chapitas or a monetary prize. |
| Impulso / protected return | `games/snake.ex:199–203,325–345`, `snake_comeback.ex:50–58`; `assets/js/snake/render.ts:41–102`, `controls.ts:28–44,66–91`. | Drive art from authoritative actual boosting/protection, distinct from held input. Protection suppresses boost; no new duration, power or cost. |
| Matching head/body frames and stable visual name anchor | `practice-art.js:50–61`, `practice.html:18`, `practice.css:35–40`; saved readers in `games/snake_contact_profile.ex:13–24`, `snake_configured_profile.ex:54–65`, `snake_contact.ex:16–45`. | Map visual scale/neck/head anchor to saved contact geometry. Alpha edges, outlines, expression, frame and protection ring cannot redefine contact, steering or body size. |

This ticket does not integrate artwork into the current primitive Canvas renderer or alter any release/financial/mechanic rules. Full expanded item/gameplay families, crowded examples, animated catalog preview and art-performance measurements belong to later approved tickets with the selected direction.

## Verification and limits

Use the existing pinned standalone Playwright seam without Phoenix/database:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4186 npm run test:e2e -- test/e2e/identity_treatments.spec.ts test/e2e/identity_handoff.spec.ts --project=chromium
```

`IDENTITY_TREATMENTS_EVIDENCE_DIR` selects current screenshot/contrast/V8 output. The [selection record](../../../docs/work/spec83/selection-84.md) preserves actual RED/GREEN, current validation and coverage limits. The historical packet retains its original bytes/hashes; resolve historical paths against source `803aebe`, not today's selected seed.

Physical SM-T725 Chrome, an identified phone, actual-size/touch and revised-art performance acceptance remain pending. Emulation and the selected direction do not establish those targets or final design 0.2.0 package acceptance. The owner delegated remaining routine design choices so approved story work can continue under source-backed review and verification; final merge, release and deployment remain separately authorized.
