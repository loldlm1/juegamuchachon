# Asset provenance and generation record

Initial baseline for ticket #65, generated and owner accepted on 2026-11-05; exact revision/feedback is recorded in [the execution record](../../docs/work/spec-64.md). Both owner-supplied local PNGs were inspected with the native image viewer before any generation. Their unchanged project-relative copies are `references/platform-board.png` and `references/neon-game-board.png`; [assets.json](assets.json) records hashes and exact source/export dimensions/bytes.

The native `image_gen__imagegen` tool was callable and completed the two requested distinct artworks and one focused master correction. The user accepted hosted generation usage limits and mixed raster/SVG. No API key, CLI/API fallback, additional paid service, local model or generation package was used. The exposed tool did not provide a per-call price, remaining quota, model identifier or billing receipt; no cost/quota claim is inferred. Observed tool-call wall times were about 102 seconds for the initial controller, 56 seconds for the cover and 51 seconds for the targeted correction, excluding export/review time.

The boards were sent only as reference inputs to that authorized hosted generation path. Local review stays local. Reference ownership/license is owner-supplied and not independently established by this work; no third-party publication or legal clearance is implied. Native raster outputs are generated art, not editable vector sources. The first seven-star mascot draft is superseded by the corrected eight-star master and is not a new pose/variant. Personal tool output locations are not needed to open the package.

## Exact native prompts

Call 1, `transparent_background: true`, referenced inputs in order: the platform board, then the neon game board. Superseded master draft; retained original tool output outside the deliverable, not used in the catalog:

```text
Use case: stylized-concept. Asset type: one production mascot MASTER cutout for a Venezuelan casual browser-game platform, Juegamuchachón. Input images are VISUAL REFERENCES ONLY: Image 1 strongest platform mascot/brand direction; Image 2 supporting polished game-material rendering. Create a single smiling white game-controller character with welcoming expressive happy eyes, open joyful smile, deep violet outline and subtle soft dimensional shading. Controller has recognizable left dark-violet directional cross and four right jewel buttons yellow/cyan/red/green. It wears a very recognizable Venezuelan baseball cap: yellow crown panel, rich blue panel with a small arc of white stars, red curved brim. Follow the supplied first board closely in quality, friendly character, bold clean silhouette and cap construction; create original refined production illustration rather than copying board typography. Three-quarter front view, controller centered, no arms or legs, slightly tilted with energy, generous transparent breathing space around all edges. Clean glossy hand-painted game art with confident thick contours and polished highlights, not a photograph. No background scene, no background glow rectangle, no embedded shadows outside the cutout, no lettering, no logo text, no watermarks, no extra mascot variants. Output a genuinely transparent alpha background. Large high-quality master usable around 100-450px.
```

Call 2, `transparent_background: false`, same two reference inputs in the same order. Selected output: `masters/culebreo-cover-master-v1.png`:

```text
Use case: stylized-concept. Asset type: polished 16:9 catalog COVER MASTER for Culebreo, a friendly competitive neon-snake arena game in Juegamuchachón. The supplied images are visual references: Image 2 is the strongest reference for art style, snake silhouette, palette and neon atmosphere; Image 1 supports welcoming polish. Create one expressive blue/cyan/purple snake with a large readable charismatic head, bright alert eyes and a friendly competitive grin; slim forked pink tongue, smooth glossy blue segmented body with clean cyan bands and a restrained purple rim light, curling in a dynamic S across a deep navy arena. Make the snake character attractive and premium, matching the second board's illustrated game-art finish, not menacing or photoreal. Composition wide landscape, head on right two-thirds, body curling from lower left toward head; keep upper left mostly dark with breathing room for separate editable HTML title. Background deep navy electric-blue subtle perspective arena grid, a few small softly glowing cyan/pink/yellow food orbs, very restrained light streaks. No UI panels, no controls, no items implying extra mechanics, no crown, no typography, no text, no logo, no watermark. This is a distinct game cover, not another controller mascot. High-quality clean detailed illustration with clear silhouette at small catalog sizes; richer than flat vector shapes.
```

Call 3, `transparent_background: true`, edit target: the one initial generated controller, inspected before editing. Selected corrected output: `masters/mascot-master-v2.png`:

```text
Use case: precise-object-edit. Edit target is this single controller mascot master. Change ONLY the white star arc on the cap's blue panel from seven stars to EXACTLY EIGHT clearly separated five-pointed white stars in one evenly spaced arc, following the Venezuelan flag cue. Preserve all other character design, facial expression, controller silhouette, cap colors and brim, shading, contour, composition and materials. Preserve genuine transparent alpha background; no baked background, no additional lettering or props. This is a corrected revision of the same MASTER, not a new pose or mascot variant. Count eight white stars before finalizing.
```

## Inspected result and export policy

The corrected master has the happy white controller, legible dark directional pad/four colored buttons, cap colors and eight separated stars. It is 1536×1024 RGBA with alpha spanning 0–254; corners are fully transparent. The violet edge glow remains partially transparent and is reviewed on both navy and a light checkerboard in `asset-proof.html`. The cover is an opaque 1672×941 RGB PNG with a clear cyan/blue/purple snake and no lettering. Both preserve useful original source resolution; export dimensions do not misrepresent master resolution.

The export helper resizes via ImageMagick, strips export metadata and encodes WebP at documented settings. It preserves alpha and aspect ratio. `mascot.webp` (640px) and `mascot-small.webp` (160px) are different sizes of the **same** master. `culebreo-cover.webp` (1120px) and its 640px small export are generated from the one cover master. No raster was painted, vector-traced or wrapped in SVG to claim vector editability.

Wordmark and compact mark are original source geometry composed locally. Wordmark lettering uses retained Montserrat Black 900, outlined per glyph via FontTools; the source also includes an editable live-text SVG. Yellow/red underline strokes are separate editable paths. The compact J mark consists of a blue rounded shape, two flag-color ribbons, outlined J and a white spark. Every SVG is self-contained for image delivery. The owner accepted these marks alongside the raster master as the initial identity baseline.

The font was retrieved from the official [Google Fonts Montserrat directory](https://github.com/google/fonts/tree/main/ofl/montserrat); exact resolved revision and source URLs are recorded in `fonts/SOURCE.json`. The retained full TTF and source metadata accompany the Latin/Latin-ext WOFF2 used by the specimen. The complete `fonts/OFL.txt` notice is bundled with only one upstream trailing space removed; every notice/license word and line is preserved. Both upstream and bundled license hashes and byte counts are recorded in `fonts/SOURCE.json`. Runtime does not contact Google Fonts or GitHub.

The owner checkpoint reviews the selected master/cover, marks and actual catalog at its committed revision. The owner accepted candidate `a673820` (reviewed integration `1b95043`, presented PR head `b058043`) as the first direction. Later representative game samples and the final portable skill retain their own acceptance gates.

## #66 — Gameplay head derivatives and native vectors

Generated with the native built-in `image_gen__imagegen` on 2026-11-05, no CLI/API fallback, key, paid service or model installation. The two supplied local input images were inspected before use. Call 1 uses the accepted `masters/culebreo-cover-master-v1.png` as the identity reference and `references/neon-game-board.png` as the supporting original game-expression reference, neither as an edit target. It saves `masters/culebreo-head-focused-v1.png`. Exact prompt:

```text
Use case: stylized-concept. Asset: Culebreo transparent gameplay head master, derived from the OWNER-APPROVED snake cover (Image 1, identity reference). Image 2 is supporting original neon identity reference only. Create ONE isolated snake HEAD with a very short straight neck, pointing toward screen RIGHT, seen from a slightly elevated side/three-quarter view for a top-down arena sprite. Preserve the same blue/cyan/purple glossy character identity, large golden expressive eyes with focused playful brows, friendly confident grin and restrained short pink forked tongue. No long body. Compact readable rounded head silhouette with a dark edge, cyan highlights and subtle purple rim. Keep details clean enough to read at 48px, head centered with generous transparent margins and no clipped tongue. This is a gameplay derivative of the accepted cover, not a new character/skin. Genuine transparent background, no floor, no shadow plane, no backdrop, no UI, no lettering, no props, no power-ups, no watermark. Produce a high resolution raster master with preserved alpha.
```

Call 2 edits only that inspected local focused head, saved as the separate `masters/culebreo-head-relaxed-v1.png`; it is a bounded facial-expression sibling, not a cosmetic collection. Exact prompt:

```text
Use case: precise-object-edit. Edit target: the single Culebreo gameplay snake head. Create its relaxed/reappearance expression as a sibling asset. Change ONLY the facial expression: lift the focused brows slightly, widen the golden eyes into a friendly alert look, close the mouth into a small confident smile with the tongue retracted. Preserve the exact same blue/cyan/purple head design, proportions, short neck, facing screen right, elevated three-quarter view, glossy highlights, rim, framing and transparent background. No body, text, props, power-ups or baked backdrop. Genuine alpha. The character must clearly be the same as the supplied approved-derived head. Clean silhouette at 48px.
```

Both originals remain 1536×1024 RGBA, alpha 0–254, with soft low-alpha rim pixels; neither is an editable vector or a black-background image. Focused corner (0,0) has alpha 1, relaxed corner alpha 0. This very faint edge pixel is retained from generated source, not forcibly repainted. The proof displays the actual exports on navy and a light checkerboard; there is no visible rectangular matte at the displayed sizes. Master hashes, bytes and export relationships are measured in `assets.json`.

The exports retain aspect ratio, all source alpha/margins and expression framing. Each 192×128 WebP is displayed at 96×64 CSSpx/scene units; each 96×64 small WebP at 48×32 CSSpx. The visible face occupies part of that frame, so these are frame dimensions, not a claim that the face itself fills96px. No manual bitmap painting, tracing or cropping was used. Exact repeatable export commands from the repository root, using existing ImageMagick:

```sh
convert design/identity/masters/culebreo-head-focused-v1.png -resize 192x128 -strip -quality 88 design/identity/exports/culebreo-head-focused.webp
convert design/identity/masters/culebreo-head-focused-v1.png -resize 96x64 -strip -quality 88 design/identity/exports/culebreo-head-focused-small.webp
convert design/identity/masters/culebreo-head-relaxed-v1.png -resize 192x128 -strip -quality 88 design/identity/exports/culebreo-head-relaxed.webp
convert design/identity/masters/culebreo-head-relaxed-v1.png -resize 96x64 -strip -quality 88 design/identity/exports/culebreo-head-relaxed-small.webp
cp design/identity/masters/culebreo-elements.svg design/identity/exports/culebreo-elements.svg
```

`masters/culebreo-elements.svg` is original locally authored native vector geometry, with editable paths/circles/text/symbols for body patterns, food and signals, and no embedded raster. Its text uses an explicit generic sans-serif stack and is descriptive, not a replacement for the bundled Montserrat product typography. The HTML/CSS controls, HUD and menu consume the canonical shared tokens. No new platform mascot/brand variant was generated. Future concepts retain only the original board's magnet/bolt/crown inspiration and remain separately labeled, without gameplay activation or ownership.

The owner explicitly approved this initial gameplay-art/practice sample on 2026-11-05: “Approve this initial Culebreo sample”, against corrected code/art candidate `7bd5c19` (independent integration `ef09b807`,35/35 browser checks). See the [current execution record](../../docs/work/spec-64.md) for approval scope and [ticket66 evidence](../../docs/work/spec64/issue-66.md) for the original delivery history. This satisfies #74’s representative game-sample gate; unseen later samples, performance and final-package acceptance remain separate.
