# Canonical identity guide — review candidate 1

Status: the owner accepted the initial representative guideline/mascot/cover/catalog baseline for #65 on 2026-11-05. See the [execution record](../../docs/work/spec-64.md) for the exact candidate and approval scope. The owner also accepted the initial #66 Culebreo game-art/practice sample against corrected `7bd5c19`; other later samples and final package acceptance remain outstanding.

## Purpose and visible hierarchy

This is a game catalog for a returning player choosing what to play. Show the game and its actual next action in the first screen. The welcome is a brief invitation; the game selection is the main content. Keep the platform name, account state, featured Culebreo entry and clear unavailable future entries easy to scan. The memorable shared detail is the smiling controller wearing its Venezuelan cap, alongside the accented, energetic wordmark and yellow actions.

The browser contract is desktop 1280×800, portrait 390×844, landscape 844×390 and narrow shared pages 320/375px wide. Use real long Spanish labels and a long synthetic player name. Responsive changes adapt the catalog columns and artwork size, preserve content order, and allow page scrolling. They must not crop controls or force horizontal scrolling.

## References and the decisions they support

| Portable reference | Strong observations carried into this candidate | Deliberately bounded role |
| --- | --- | --- |
| [Platform board](references/platform-board.png) | Smiling white controller, violet outlines, yellow/blue/red cap and white star arc; energetic accented wordmark with white/yellow lettering; yellow CTA; Montserrat; welcoming Venezuelan character. | Strongest platform identity source. The landscape, human avatar, medals and promotional slogans are references, not additional #65 assets or promised features. |
| [Neon game board](references/neon-game-board.png) | Blue/cyan/purple snake with expressive head, glossy segmented body; deep navy arena, controlled neon highlights, luminous small food elements. | Strongest Culebreo expression source. Its embedded Serpientes text, illustrated power-ups, crowns and skin examples do not change selected names or current mechanics. |

Both original-size PNGs are included with hashes in [assets.json](assets.json). The master cap's corrected arc contains eight stars. No brand/game lettering is baked into either illustration: exact typography remains a separate layer, preserving **Juegamuchachón**, **Culebreo**, **Corredera** and **Pinta la Zona** without generating accents inside a bitmap.

## Shared brand and individual game expression

The platform owns the wordmark, compact J mark, controller mascot, Montserrat, navy surfaces, yellow main action, spacing, focus and readable status conventions. Culebreo owns the blue/cyan/purple snake, arena atmosphere and game title treatment. Its cover is decorative catalog art; it is not a screenshot or evidence of implemented gameplay. Future games inherit the shared shell but retain their own concepts in #72. Their named unavailable entries are sufficient here; do not use placeholder art and label it final.

One mascot master is supplied. Reusing that master at different sizes or exporting it to WebP does not create a variant. Additional poses, expressions, silhouettes, avatar variants or a cosmetic collection require the master approval first. Do not turn the compact geometric J mark into a substitute for detailed illustration.

## Tokens and contrast

[tokens.css](tokens.css) is the canonical role/value source. The specimen consumes it directly; this guide describes roles rather than maintaining another JSON palette. Deep navy is the page canvas; brighter navy separates content surfaces; soft white is normal text; muted text must remain readable. Yellow is reserved for the highest-priority action and selected emphasis. Blue/cyan/purple belong to brand accents and Culebreo art; they are not automatically suitable small-text colors.

Text defaults follow WCAG AA targets: 4.5:1 for normal text and 3:1 for large text. Meaningful interface outlines/focus use at least 3:1 against adjacent surfaces where required. Use yellow with dark ink, never white on yellow. Do not put body copy directly on busy neon art; give text a dark stable area. Record measured rendered pairs in the ticket evidence rather than assuming a reference-board swatch passes. Disabled controls remain textually marked as unavailable and are not the only explanation of the state.

Status always combines text with another cue: unavailable includes its label and a disabled action; unverified has a persistent explanatory notice; error/empty include a recovery action. The illustration's colored buttons are decorative and carry no account or gameplay meaning. The compact mark is identity, not a status indicator.

## Typography

Use local upright variable Montserrat (`fonts/montserrat.woff2`, weights 100–900) with `Arial, sans-serif` fallback. The full upstream TTF and OFL notice are retained beside it. Normal body copy should be at least 14px, predominantly 15–16px; use weight 400–500 for prose, 600–700 for controls/subheads, and 800–900 for major titles. Avoid all-caps paragraphs. Keep line height near 1.5 for body text and approximately 1.1–1.2 for display headings. Permit wrapping for long Spanish action labels and descriptive text. The compact navigation may ellipsize a long player name while retaining its full accessible name; opening its profile information must visibly display the complete name with natural wrapping. Do not clip required action text to fit a control.

The wordmark is a custom composition of Montserrat glyph outlines with a slight forward slant, dark contour and two simple underline paths. Its live text source is [wordmark-text.svg](masters/wordmark-text.svg); install the retained font to edit text. The final [standalone SVG](exports/wordmark.svg) has editable per-glyph paths and no external font requirement. Altering outlined letters requires vector editing; the source text file supports spelling changes. Do not claim an outlined wordmark has live text editing.

## Spacing, shapes and components

Use the token spacing rhythm built on 4/8px increments for controls, gaps and page insets. Reserve larger gaps for section transitions. The catalog's featured cover can dominate its content region, while supporting entries stay compact. Use a coherent rounded card edge, a slightly smaller button edge and pill shapes for short status chips; do not put nested visual cards around every paragraph.

The top navigation is concise: brand returns to the catalog, Juegos identifies the selected section, and account access sits on the opposite side. Signed-in navigation names the synthetic user; signed-out navigation invites “Entrar”. The ranking button opens bounded local information, not a completed ranking screen. Future slices extend this shell when they can supply their full reviewable destinations.

Primary yellow actions use dark readable text, a clear pressed/hover response and a 44×44px minimum target. Secondary actions use stable outlined or quiet surface treatment. Each interactive element has visible keyboard focus; its ring must not depend on hover. A skip link goes to the main catalog. Native dialogs trap focus and Escape closes them; closing returns focus to the triggering control. Keep synthetic reviewer controls clearly separate from player content.

For a dialog with long content, put initial focus on its static heading with `tabindex="-1"` so the opening context stays visible in short windows. Normal Tab navigation then reaches its controls; keep the dialog scrollable and retain native background focus isolation and Escape behavior.

## Asset placement and exports

Give the mascot comfortable breathing room; preserve its aspect ratio, cap and controller silhouette. Do not stretch, crop off the brim, recolor its flag or add animated glow loops. The PNG retains generated alpha, including soft violet edge glow. Inspect that glow on both navy and light backgrounds and at small display size; partial alpha is intentional, not a baked black rectangle. No hard-edged rectangle may become visible behind it.

The Culebreo cover crops within a wide aspect-ratio container. Keep its face and eyes visible and leave a stable dark region for text if overlaying title. Use the smaller cover export on mobile and the 1120px export on wide displays when appropriate. Preserve original PNG masters for later exports. [assets.json](assets.json) records actual sizes, bytes, formats, relationships and approval status. Neither raster is represented as a fully editable SVG.

The compact mark is a separately drawn, self-contained geometric J, blue field, yellow/red ribbons and white spark. It supports favicon and compact identity use, without pretending to retain every mascot detail at 16px. Its 16/32/64px proof must be reviewed with the large wordmark. Keep favicon as SVG for scalable display; do not fetch web fonts from inside SVG images.

## Voice and state meaning

Use warm, understandable Venezuelan Spanish with short invitations and light local flavor. “Una partidita” and “a tu ritmo” work without making slang a prerequisite. Prefer active verbs and useful next steps. Preserve the terms and boundaries in [COPY.md](COPY.md), [STATES.md](STATES.md), the root glossary and ADR 0008.

“Ver juego” opens game information. “Ver salas para jugar” goes toward reviewing room conditions; it must not promise instant play or a prize. “A practicar” refers to solo browser-local play without entrada, prizes, balance changes or ranking effects. Existing practice routes require sign-in; they permit an unverified signed-in player. Signed-out visitors may browse but need to sign in before practice. Competing requires confirmation. Registration uses the existing single terms acceptance, never a second adult declaration. This catalog does not send verification mail or implement that future account screen.

No nonessential motion is required to understand this catalog. Keep decorative effects static, honor `prefers-reduced-motion`, and do not claim the static mockup proves full-game accessibility or rendering performance. Loading, error, empty, partial, success and unavailable are explicit synthetic demonstrations; the static loading fixture does not imply an active download. Every later ticket must add its own applicable family/state/copy/assets rather than mark unseen screens covered by this catalog.

## Owner checkpoint

Review the catalog and art proof beside both original boards. Approve or request a focused revision of the eight-star mascot master, separate snake cover, editable wordmark/compact mark, guide/token roles and Spanish catalog copy. That decision is recorded against candidate `a673820`, independently reviewed at `1b95043`: the owner accepted the first direction and deferred additional design ideas. Successors inherit this accepted baseline; unseen game samples still require their own review. Browser GREEN proves the local specimen's observable behavior; it does not approve artwork.

## #67 — rooms and lobby components

[rooms.html](rooms.html) extends the accepted shell with an overview, readable offer terms and a lobby. Yellow belongs to reserving, declaring readiness or returning to an existing match; inspecting an offer uses an outlined action. A room's four-seat SVG is editable native geometry, decorative beside textual occupancy. Numbered participant badges and explicit “Tú”, connected and ready labels make roster meaning independent of hue. Reuse the accepted cover and mascot exports; this slice needs no new generated illustration or mascot variant.

Keep available chapitas, held entradas and the committed entrada visibly distinct. In this example the same 100 moves from 500 available to 400 available/100 held; at start 400 available/0 held remains, with100 already committed to the bote. Before-start release returns 500/0. Never label that release a prize or a refund of a committed entrada. Show commission as 15% of the bote at settlement, not a fee for reserving; display entrant-dependent prize examples before reservation.

The room list and offer are different steps. A full or unavailable room can be inspected but has an explained disabled reservation action. Keep the terms, start/connection behavior and distinct reserve action readable on 320px pages. Permit vertical scrolling and wrapping; do not horizontally scroll the whole page. Payout details use a native disclosure and a wrapping three-column table. The lobby makes waiting, fixed countdown, running/rejoin and pre-start cancellation visibly different through headings, text and controls. Reviewer moment selectors sit outside the player flow and do not pretend to be game events or participant powers.

Offer a nearby native disclosure for the saved gameplay rules before reservation: score/growth, wider turns with length, paid boost, collisions and protected reappearance. Explain their player-visible effects without internal adapter keys or a new acknowledgement checkbox. Keep full source/version provenance in the reviewer controls.

Use warm player-facing headings (“Escoge tu sala”, “Tu plaza está reservada”, “Nos estamos preparando”). Explain retained conditions in supporting copy rather than presenting internal persistence labels as the invitation. Preserve that Listo can accelerate the start but is not needed at the deadline, and never implies a second payment consent. A competitive disconnect neither pauses time nor automatically refunds. Technical source/version provenance belongs in the review controls and documentation.

## #66 — Culebreo practice and game-art extension

The [practice sample](practice.html?account=unverified) reuses the accepted Culebreo cover's blue/cyan/purple head identity, with focused and relaxed facial expressions from one derived raster design. The expression is decorative character, never the only state signal. Simple flat bodies use cyan bands plus a white diamond for the owner, violet dots plus numbered badges for other participants. Color is supplementary. The owner name anchors by its bottom edge above the head/protection artwork, so wrapped lines grow upward; the scene remains centered on the owner while long/wide viewports reveal different surrounding art. A persistent legend explains the non-color cues.

Natural food is a yellow circle, worth one point of earned mass. Collision food is a pink diamond with an X and a separately rendered exact numeric value; it is not a prize or chapita. The current Impulso state uses yellow short trails, an explicit label and pressed control; temporary reappearance protection uses a white dashed ring/shield outline plus a label. They are mutually exclusive in this sample, matching the existing protected-return suppression of boost. Do not use collectible bolts/shields to explain these current states. Keep values above paths and avoid decorative bloom on bodies/food. The double yellow/dashed arena line remains visible at the portrait top/bottom and contrasts with the grid.

The art-only normalized specimen uses a 1000×650 SVG viewBox and a pictured circular boundary of radius 295 around (500,325). Body strokes are 22 units with 28-unit dark separation; the head image frame is 96×64 units at the path endpoint. These are illustration dimensions, **not saved simulation/collision parameters**. The alpha image includes soft rim/tongue detail; never derive contact geometry from its visual edge, alpha bounding box, glow or expression. Future integration must scale both expressions to the same existing saved head-contact/body geometry and anchor; no silhouette, skin or control layout may change it. SVG image frames are not collision boxes. The ring indicating reappearance protection is a state annotation, not an enlarged body. No game release or collision test is claimed by this visual specimen.

[practice-art.js](practice-art.js) exposes only deterministic presentation data and SVG drawing. `artSources` and `sceneSpecimens` are reusable by #68/#73 without application imports. Sparse has 2 participants (owner+bot), 12 natural food and 2 collision food; crowded has 12 participants, 70 natural and 10 collision food. The latter is a separate stress illustration, not ordinary Práctica or a new multiplayer/capacity requirement. Paths reach up to roughly 250 SVG units and overlap the visible crowded field; the long-name fixture uses `ArepitaConQuesoYGuasacacaDelÁvila`. CSS preserves the SVG aspect ratio and crops around its center; no Canvas backing store, animation loop, device FPS, server capacity or physical-device result is measured here.

The practical exports are 192×128 (used at 96×64 CSSpx or scene units) and 96×64 (used at 48×32 CSSpx); raster margins and rim are retained. At48×32 the eyes and blue/purple silhouette remain recognizable, while mouth/tongue details should not carry meaning. Review both alpha-on-navy and light-checkerboard proof. The owner explicitly approved this initial Culebreo sample on 2026-11-05 against corrected `7bd5c19`; see the execution record. This is representative visual approval, separate from final-package or device-performance acceptance.

The native menu exposes the existing left/right joystick and upper/lower opposite-side boost arrangements. Controls stay at least 80px here, above the 44px minimum, with safe-area insets. Instructions describe actual mouse, left/right-arrow, Space and touch inputs from the current app, while the fixed sample explicitly limits its own buttons to visual feedback. No input preferences are persisted. Initial instructions, menu, completed, reset and error panels remain scrollable in short landscape windows; active content can scroll on narrow devices. Reduced motion removes smooth anchor scrolling; the arena itself is static.

The separately labeled “Ideas de la referencia · a futuro” sheet documents the board's magnet/bolt/crown concepts without pickups, powers, skin ownership or cosmetic inventory. A future head/body appearance must preserve the neck anchor, contact geometry, owner/other patterns, food values and boost/protection signals.

## Ticket #72 — individual future-game catalog expression

Corredera and Pinta la Zona now have finished **proposed catalog identities**, replacing #65's provisional named entries. These new covers/title treatments await owner review; #65's accepted marks, mascot, cover, font and hashes remain unchanged. See [the #72 evidence](../../docs/work/spec64/issue-72.md) and per-asset approval fields in [assets.json](assets.json).

Corredera uses a coral/amber comet-like character, sculptural cobalt obstacles, a golden sweep and a forward-slanted white title with a warm yellow underline. Pinta la Zona uses a teal faceted tile spirit, broad interlocking color regions and an upright white title with a cyan stepped underline. Both inherit the navy shell, Montserrat, restrained violet/cyan rim light, rounded forms and clear yellow next action. Neither borrows Culebreo's snake or the controller mascot. Painterly cover texture is for discovery artwork, not recommended in-game geometry.

Characters, obstacles and colored regions are illustrative identity proposals. They do not define selectable avatars, abilities, movement, jumping, laps, checkpoints, paint tools, maps, scoring, participant counts, payouts or releases. Art is text-free; exact **Corredera** and **Pinta la Zona** titles remain separate editable HTML/SVG. Live text sources require the bundled Montserrat; outlined exports are self-contained per-glyph paths plus simple editable underline geometry.

The catalog retains “En proyecto”, disabled “Aún no disponible” and an enabled “Ver propuesta” information link. Each local destination repeats its concept status and explains that details remain to be defined. “Ver Culebreo” opens existing game information; it never starts play. In the synthetic unavailable state, the next-step copy also says Culebreo is unavailable. No fake play, queue, signup or notification action exists.

Use the 640×360 small cover at up to320CSSpx/2× and the1120×630 cover for approximately560–600CSSpx cards/details (roughly2×). Covers are intentionally opaque. Preserve the whole16:9 composition with centered cropping so the face and major obstacle/color silhouettes survive at288px. Place copy on a stable navy surface, never over the busy art. [The proof sheet](future-catalog-proof.html) shows both covers large and at288px, plus separate titles. Export from retained masters with `python3 design/identity/tools/export-future-catalog.py`; the default preserves manual SVG master edits. `--refresh-titles` deliberately reconstructs their live text/path sources.

## #68 — competitive composition

[competition.html](competition.html) consumes the accepted `practice-art.js` sparse fixture, local exports/fonts and shared `practice.css` control/dialog primitives. `competition.css` adds only competitive composition, safe-area context and connection/result feedback. Keep the same dark cropped own-follow arena, player diamond/bands, numbered/dotted rival, food meanings and upward-wrapping owner label. No new raster asset, art style, skin or ability is introduced; ordinary competition shows 2 participants, consistent with the room example's fixed roster rather than borrowing Práctica's bot semantics.

The compact HUD distinguishes remaining time, gameplay points and current effect. Fixed review moments are labeled as such. A textual connection/partial/error/end status and explanatory last-view notice remain visible after modal dismissal. Muted arena art during connection failure is supplementary; text communicates uncertainty. Never show unsupported network/performance measurements or treat a browser-drawn scene as a confirmed result.

A contextual native dialog focuses its static heading after opening, keeping the opening context visible in short landscape windows. The menu permits the current opposite-side control arrangements and explicitly preserves continuing competitive time. Escape dismisses only the panel, retaining the chosen state and last points/effect. Retry returns to the same match's connecting presentation. End-of-clock retains unconfirmed-result context and links to the later synthetic saved-result receipt with pending settlement. Neither the clock nor consultation establishes/persists/settles that result; it never implies a prize or automatic refund. All such new composition/state work remains subject to whole-package review.

## #73 — art rendering evidence boundary

The [lab](render-lab.html) reuses #66's accepted heads and actual editable food symbols with deterministic sparse/crowded scenes. Current-style thin geometry has reduced visual detail and is only an approximation, never an unchanged whole-game baseline. Compare repeated proposed detail with its cached version for a matched source/detail comparison; inspect subpixel cache-edge differences. Heads remain compact preloaded WebP, food remains editable SVG, body detail has no per-frame glow/blur.

Keep asset bytes, loading/decode, cache initialization, synchronous draw-call CPU, rAF intervals/stalls and draw rate separate. A completed drawing call does not prove completed GPU presentation, multiplayer freshness, heartbeat RTT or input-to-visible response. The art viewBox1000×650 differs from the runtime520-unit immersive short-side camera. Retain exact backing pixels, seed, workload, browser/graphics/headless conditions and interrupted attempts. [Protocol and judgments](../../docs/work/spec64/render-lab/protocol.md) govern interpretation; no universal image/procedural winner, new capacity,60FPS, battery or thermal promise follows. SM-T725 physical Chrome and the unspecified phone remain separate pending targets.

## #69 — result receipts, ranking/data master and prose

Use [results.html](results.html) and [ranking.html](ranking.html) for the shared data family. Retain the approved navy surfaces, local Montserrat, yellow next actions and unchanged mascot/marks. Catalog Ranking now reaches the actual local master. A result receipt separates entrada, premio and beneficio neto; its additional refund field never substitutes for a prize. The receipt and ranking are synthetic review destinations, not authorization to see another account or settle a result.

Positive, zero, loss, pending/review and refund states have signed figures or explicit pending/nonapplicable text, descriptive status wording and a shape/symbol. Do not celebrate a positive premio below entrada as profit. The full interruption refund is neutral zero net, no prize and no commission; do not include it as a gain in a ranking. A data-query failure or recovered display says nothing about whether a financial operation completed. Reviewer controls select independent moments; “Volver a consultar” retains pending rather than faking settlement.

The table/data master uses row/column headers, captions, tabular figures, wrapping public names, top-ten positions and a separate own-position panel. Tied positions occupy the same place and skip the occupied ranks. Rank by settled accumulated net, never wallet balance or gross awards. Daily/weekly dates follow America/Caracas, Monday weeks and the match finishing date once settled; fixtures label their fixed dates. Keep readable text explanations of partial content and empty own positions.

Long-form disclosures use the same font, a68ch text measure,1.8 line height and paragraph spacing. Preserve vertical scrolling and natural word wrapping at narrow widths; do not shrink away financial meaning or add terms consent. [COPY.md](COPY.md) and [STATES.md](STATES.md) record source meaning and states. No new graphics or raster variants were needed.
## #70 — account forms and access meaning

[Account specimens](account.html) consume the existing tokens, local Montserrat, outlined wordmark and unchanged mascot-small export; no new raster/vector export is needed. Pair a brief invitation with a stable navy form surface, explicit labels and44px+ controls. On narrow screens the introduction precedes the form; descriptions/errors wrap, input text scrolls within the field, and long saved identity metadata wraps visibly. Do not place form text on artwork.

Field help and errors have stable IDs in aria-describedby; validation adds aria-invalid and visible ! plus text, then focuses the first invalid field. Valid local submissions focus a meaningful sample notice. Retain input across validation and fixed submitting/error states. Submitting disables its action, sets aria-busy and explains the fixed review state outside the player feedback. Native terms/profile dialogs open at their visible static heading and restore trigger focus on close/Escape.

Preserve one terms checkbox at registration, immutable public username and the actual accepted terms version/date. Show the latest reference version separately without implying automatic acceptance or requesting another consent. Verification, normal password login, recent-access confirmation and password recovery have distinct purposes. Unverified players can sign in, browse and practice; existing room/competitive/financial gates remain. A mail error is not an access exception and never revokes existing verified status. The local sample boundary is always visible; fields are synthetic, never transmitted or saved.

[Copy inventory](COPY.md), [state inventory](STATES.md) and [ticket evidence](../../docs/work/spec64/issue-70.md) describe the exact variants and source meaning. No application auth/consent, policy, storage, external service, font or asset collection is changed.
