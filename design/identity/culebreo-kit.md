# Culebreo 0.2 design kit: source and integration contract

This is a standalone selected-A presentation, reviewed by the coordinating agent under the [owner's delegated design direction](../../docs/work/spec83/owner-direction.md). It does not change the application, game release, saved rules, input readers, money or availability. Original v1 artwork and its human approvals remain historical and unchanged. New v2 artwork is agent reviewed under delegation, not directly owner approved.

## One reusable kit

| Seam | Contract |
| --- | --- |
| `practice-art.js` → `artSources` | Local absolute module-relative URLs for focused/relaxed v2 WebP and current SVG elements; safe from nested consumers. Masters and 2×/small exports are in assets.json. |
| `sceneSpecimens` / `renderScene({participants,food,density='sparse',relaxed=false})` | Preserved public seam. Clears those two SVG groups, returns the selected fixed counts. Sparse=2/12/2 and crowded=12/70/10 (participants/natural/collision). Crowded is a readability plate, never a practice roster or capacity promise. |
| `renderParticipant(parent,{curve,own=true,number=1,relaxed=false})` | One shared SVG renderer for a cubic trail: four [x,y] pairs beginning at the logical head center. Derives outward heading from the first control point, applies one image rotation around that center, builds tube strips along the trail normal and underlaps opaque neck. Own diamond/bands and rival dots/number survive color loss. |
| `artMapping` / `culebreo-art-model.mjs` | Frame 96×64; declared center (42,32.9375); rear neck (18.125,32.9375), forward +X, skin17.25/outline18.75 illustration units. Focused/relaxed share the identical mapping. `mapArtPoint` maps art relative to that origin through scale+rotation+translation. `headingFromTrail`, `sampleCurve`, `ribbonPath` are pure reusable primitives. |
| `renderArenaBase(svg)` / `artElement` | Native SVG background/grid/double boundary and a small namespace-safe element helper. No game engine, time, transport or storage. |
| `treatments/art.js` | Compatibility adapter retaining renderArena/renderHeads/setEffect; it consumes this same kit. The obsolete duplicate selected renderer is removed. |
| `boostPresentation` | Explicit presentation fixture: held input alone cannot show boost. Enabled profile plus paid mass/credit is required; protected return always suppresses boost. No simulation or spending occurs here. |

The [32 joined proofs](culebreo-kit.html) show focused/relaxed, own/rival, 96/48 frames, navy/light and straight/tight curves. Headings include 0°,45°,90°,-90°. These frame dimensions include transparent margins: focused alpha≥128 footprint is about55.94×35.63 CSSpx, relaxed55.81×34.13 at the96×64 frame. A raw RGB preview can expose fully transparent former-bloom colors; actual composited navy/light output and measured alpha are the acceptance evidence.

The source neck at x300 has focused alpha≥240 y378–674 and relaxed381–672. The declared centerline527 and outer width300 source pixels reconcile both siblings within a few source pixels (under .25 displayed px). Body starts at the logical head, continues behind the raster and underlaps its opaque neck. Width/mapping are authored presentation decisions informed by these measurements, never collision inferred from alpha. No per-participant neck offset, glow collar or separate neck renderer is used.

## Unchanged authoritative geometry

| Source inspected | Actual existing support | Integration obligation / remaining delta |
| --- | --- | --- |
| `lib/juegamuchachon/games/snake.ex:83–106` | Trail begins at player x/y and extends backwards along the saved angle. | Map the declared art center to authoritative player x/y; forward axis follows actual player angle. Preserve body coordinates and steering. The fixture's former own-head15-unit offset is removed. |
| `assets/js/snake/render.ts:79–92`; `snake_profile.ex:27–28` | Current app body width12; head radius8; eye direction follows player angle; food radius3. | A future integration chooses a render-only scale to those existing centers. 96×64,18.75 and pictured295 radius are illustration fixtures, not replacement saved parameters. |
| `snake_contact_profile.ex:13–24`; `snake_contact.ex:16–35,118–125`; configured/steering profiles | Saved contact distances14/16; configured and0.2 steering readers preserve that contact contract. | Preserve readers and contact distances. No alpha, glow, expression, ring, frame, mesh width or concept changes them. Source inspection does not reproduce collision behavior. |
| `snake.ex:154,277–279`; `snake_comeback.ex:45–47,71–76` | Natural food earns1 mass; collision food carries an exact variable value. | Render authoritative kind/value, never chapitas. Fixed sample collision values12/5 and later3/8/20 are labels, not new rules. |
| `snake.ex:199–203,325–345,415–431`; `snake_adaptive_profile.ex:73–74` | Actual paid boost and protected suppression; selected profile example1 mass/250ms. | Render actual boosting/protected state and saved cost; held input is independent. The three availability fixtures explicitly show enabled prepaid, empty and disabled cases; never treat pictured cost as a global default. |
| `assets/js/snake/controls.ts:28–44,66–91,117–128`; renderer immersive camera | Pointer aim; configurable left/right keys, Space/default mouse boost, touch stick/held boost; safe opposing placements and own-follow. | Bind real preferences/input/camera, preserve safe areas, held/released/blur reset and actual touch target sizing. Here buttons provide explicitly synthetic signal feedback, no moving snake. |
| `lib/juegamuchachon_web/router.ex:109–115`; `controllers/page_controller.ex:43–54`; `assets/js/snake/practice.ts` | Authenticated practice permits unverified accounts and owns one local player+bot worker, no competitive result or awards. | Replace allowlisted account query fixtures with actual session/availability, retain private-worker validation/disposal. No account/worker or application code is changed. |

## Presentation and next consumers

Practice retains instructions→active/menu→completion/reset/error, focus restoration, default and opposite controls, long names with ≥4px clearance, shape/value food, local-only meaning and no entrada/prize/balance/ranking effects. Future magnet/bolt/crown/cosmetic artwork is a separately labeled original native SVG concept plate; none is a pickup, power, entitlement or complete inventory.

#86 should consume the same head/body/mapping for its bounded catalog/detail animation; #88 should drive these current cues from its source-backed competition fixtures. #94 must replace the historical render-lab body/frame implementation with this actual kit or an explicitly equivalent Canvas adapter using the same pure ribbon/heading/mapping data before matched-art measurements. Changing artSources alone does not update that historical renderer; its old timing results cannot claim revised-art performance. Preserve the existing artSources/sceneSpecimens/renderScene seams.

Future validation: actual runtime contact/steering+camera alignment; saved boost profiles and credit boundaries; protected input suppression; input hold/release/blur; authenticated/disabled private worker; catalog dispose/reduced motion; actual-size/touch on physical SM-T725 Chrome and the specified phone; matched-art performance under #94. Local Chromium fixture checks establish none of those physical/application/performance outcomes.

## Editing and export

Native focused/relaxed edit history, exact prompts/input roles, selected source paths and hashes: [provenance](PROVENANCE.md#ticket-85-straight-neck-siblings-and-current-kit). SVG elements/concepts are original editable geometry; the raster heads are not vectors. V1 masters are temporarily retained as the exact native-edit inputs referenced by current source/provenance records; old v1 exports/elements remain in the historical0.1 inventory/proof contract. There are no remaining current runtime, helper-hash or missing-resource-test consumers of those exports. #95 should retire historical-only v1 masters/exports after repairing those history/provenance/inventory references to exact Git revisions. This is not a permanent second package or dead-version exemption. The lab helper now hashes actual artSources and the failure fixture targets the actually loaded URL; legacy body/frame measurements still require #94 migration. The current masters produce versioned WebP siblings with existing ImageMagick only:

```sh
convert design/identity/masters/culebreo-head-focused-v2.png -resize 192x128 -strip -quality 88 design/identity/exports/culebreo-head-focused-v2.webp
convert design/identity/masters/culebreo-head-focused-v2.png -resize 96x64 -strip -quality 88 design/identity/exports/culebreo-head-focused-v2-small.webp
convert design/identity/masters/culebreo-head-relaxed-v2.png -resize 192x128 -strip -quality 88 design/identity/exports/culebreo-head-relaxed-v2.webp
convert design/identity/masters/culebreo-head-relaxed-v2.png -resize 96x64 -strip -quality 88 design/identity/exports/culebreo-head-relaxed-v2-small.webp
cp design/identity/masters/culebreo-elements-v2.svg design/identity/exports/culebreo-elements-v2.svg
cp design/identity/masters/culebreo-future-items-v1.svg design/identity/exports/culebreo-future-items-v1.svg
```

No crop, raster paint, filter, API fallback, local model, dependency or application asset build was used. Native generation exposes no model/cost/quota receipt; none is inferred. [Ticket evidence](../../docs/work/spec83/issue-85.md) records actual checks and scope.

