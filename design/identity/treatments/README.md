# Ticket 84 representative candidates

**Status: design 0.2.0 candidates; actual owner selection pending.** Neither viewing a candidate nor passing browser checks records selection or artwork/package approval. The unchanged 0.1.0 source assets retain their existing approval scope. Do not expand a treatment in downstream tickets before the owner names the actual reviewed candidate/revision.

From the repository root, serve the maintained bundle:

```sh
python3 -m http.server 4184 --bind 127.0.0.1 --directory design/identity
```

Open `/treatments/` (also linked from `/review.html`). Direct review links are `/treatments/?treatment=illustrated` and `/treatments/?treatment=clean`. Invalid treatment parameters fall back to A. These are temporary comparison candidates within the one maintained bundle, not two permanent version packages.

## Actual artwork and source roles

| Candidate | Catalog | Arena and small proofs | Status |
| --- | --- | --- | --- |
| A · Ilustración viva | Unchanged approved `../masters/culebreo-cover-master-v1.png` via its existing WebP export. | Unchanged focused raster head, with newly authored native SVG material gradients, broad turquoise body bands, dotted rival body and dimensional natural food in `art.js`. | Source rasters retain their 0.1 approval; this composition and revised geometry remain candidate pending. |
| B · Formas claras | Actual native vector composition in `masters/clean-art.svg`, displayed via its identical `exports/clean-art.svg`. | The same SVG's `#head` symbol, with deliberately flat body materials, crisp food and restrained state marks in `art.js`. | New artwork candidate pending; no embedded raster, CSS removal of raster glow, filter, generated lettering or external font. |

`art.js` is the editable native geometry source for both arena specimens; it is not a game renderer. `masters/clean-art.svg` is the editable cover/head/symbol source. Re-export after editing with `cp design/identity/treatments/masters/clean-art.svg design/identity/treatments/exports/clean-art.svg`. The matching scene uses the existing 1000×650 frame, owner endpoint `(525,325)`, 96×64 head frame at `(x−42,y−32)`, 22-unit body/28-unit dark separation and pictured boundary radius 295. Both have 2 pictured participants, 12 natural-food marks and 2 valued collision-food marks (12 and 5). These are art dimensions/fixtures, not saved simulation, capacity or collision parameters.

The 96×64 and 48×32 head proofs are inside the art disclosure; the latter has a light background. Owner bands/white diamond, rival dots/number, circle food and X-diamond collision food supplement color. The current effect selector is a reviewer fixture, with one normal/Impulso/protected-return state; protection hides the boost trails. No shield or bolt pickup is invented. The long owner name grows upward from a stable bottom anchor above the artwork.

Both reuse the canonical palette, Montserrat, exact wordmark and restrained approved eight-star mascot. Shared candidate shell/copy is `index.html` + `treatments.css`; it consumes `../tokens.css` directly. It can seed the selected design after actual selection, without changing shared 0.1 styles before that checkpoint. Unavailable future-game labels remain unchanged in meaning.

## Provenance and capability

Existing rasters were inspected at their actual source/export relationship before reuse. Canonical reference roles, raster-generation prompts, font source/OFL and original approvals remain in [../PROVENANCE.md](../PROVENANCE.md), [../assets.json](../assets.json) and [../fonts/](../fonts/). The platform board supplies recognizable shared identity; the neon board and accepted Culebreo cover/head supply the cobalt/turquoise/purple snake expression. They are references, not blanket approval of revised art.

Native `image_gen__imagegen` was present in the actual tool catalog; the installed imagegen skill was read and local references inspected. No raster generation/edit was necessary: A reuses approved raster bytes; B and the revised body/food/effect art are genuine editable native vectors. No hosted quota claim, prompt run, API fallback, service/model installation or dependency change occurred. Existing ImageMagick/font export tools are available, but this SVG export only needs file copying.

## Source-backed integration notes

Direct source inspection supports these boundaries; it does not reproduce application behavior or establish a new backend contract:

| Demonstrated proposal | Existing support / source | Later integration requirement |
| --- | --- | --- |
| Direct Ver salas / Practicar, local account gate | `lib/juegamuchachon_web/router.ex:90–115`, `controllers/page_controller.ex:43–79`; existing `catalog.js:54–96` destinations. Practice requires sign-in and permits unverified accounts; rooms/competition need confirmation. | Reuse real authentication, availability, eligibility and public-name checks. URL fixture values never grant authorization. |
| Information/detail and restrained catalog shell | Existing local `index.html`/`catalog.js`; application catalog/game components. | Preserve catalog/admission ownership; no preview worker, game socket or reservation is started by browsing this sample. Existing destination pages intentionally remain their accepted 0.1 specimens. |
| Natural circle +1, X-diamond with exact12/5 | `lib/juegamuchachon/games/snake.ex:154,277–279`, `snake_comeback.ex:45–47,71–76`; `practice-art.js:37–45`. | Read authoritative food kind/value. Points are earned mass, never chapitas or a monetary prize. |
| Impulso / protected return | `games/snake.ex:199–203,325–345`, `snake_comeback.ex:50–58`; `assets/js/snake/render.ts:41–102`, `controls.ts:28–44,66–91`. | Drive art from authoritative actual boosting/protection, distinct from held input. Protection suppresses boost; no new duration, power or cost. |
| Matching head/body frames and stable visual name anchor | `practice-art.js:50–61`, `practice.html:18`, `practice.css:35–40`; saved readers in `games/snake_contact_profile.ex:13–24`, `snake_configured_profile.ex:54–65`, `snake_contact.ex:16–45`. | Map visual scale/neck/head anchor to saved contact geometry. Alpha edges, outlines, expression, frame and protection ring cannot redefine contact, steering or body size. |

This ticket does not integrate artwork into the current primitive Canvas renderer or alter any release/financial/mechanic rules. Full expanded item/gameplay families, crowded examples, animated catalog preview and art-performance measurements belong to later approved tickets after selection.

## Verification and review packet

Run the pinned standalone seam, without starting Phoenix or its database:

```sh
IDENTITY_REVIEW=1 BASE_URL=http://127.0.0.1:4184 npm run test:e2e -- test/e2e/identity_treatments.spec.ts --project=chromium --output=tmp/spec83-84-results
```

`IDENTITY_TREATMENTS_EVIDENCE_DIR` selects screenshot/contrast/V8 output; default `tmp/spec83-84-ui-evidence`. See [ticket evidence](../../../docs/work/spec83/issue-84.md) for actual RED/GREEN, measured coverage, selected portable screenshots and limitations. Browser tests cover navigation, exact gate destinations, real local login navigation on emulated touch, effect exclusivity, anchor disclosure, decoding/local-only requests, five responsive sizes, long Spanish/name content, keyboard focus and contrast. V8 function/block ranges are not line/branch coverage.

Actual owner choice and later family/package approval remain open. Physical SM-T725 Chrome, an identified phone, actual-size/touch and art-performance acceptance remain separate inherited gaps. Emulation and local design verification cannot close them. After recorded owner selection/reference review, retire rejected candidate implementation and unused assets with reference checks, retaining selected sources and purposeful historical evidence.
