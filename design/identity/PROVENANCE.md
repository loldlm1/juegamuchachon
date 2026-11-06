# Asset provenance and generation record

Current design status: the owner accepted the assembled local artwork, Spanish copy and mockups as initial frontend design **0.1.0** on 2026-11-05, including #72 catalog concept covers/titles. Original #65/#66 approvals and generation history below are preserved; physical/full-target and art-performance acceptance remain pending. This design approval does not establish reference rights, an application/game release or deployment. See [the acceptance update](../../docs/work/spec64/design-0.1.0-acceptance.md).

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

The owner checkpoint reviews the selected master/cover, marks and actual catalog at its committed revision. The owner accepted candidate `a673820` (reviewed integration `1b95043`, presented PR head `b058043`) as the first direction. The later #66 representative-sample approval is recorded below; the assembled local design 0.1.0 approval is summarized above. Physical/full-target and art-performance acceptance retain their separate gates.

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

The owner explicitly approved this initial gameplay-art/practice sample on 2026-11-05: “Approve this initial Culebreo sample”, against corrected code/art candidate `7bd5c19` (independent integration `ef09b807`,35/35 browser checks). See the [current execution record](../../docs/work/spec-64.md) for approval scope and [ticket66 evidence](../../docs/work/spec64/issue-66.md) for the original delivery history. This satisfies #74’s representative game-sample gate and preserves that exact initial approval. Later local compositions are included in the design 0.1.0 acceptance summarized above; physical/full-target and art-performance acceptance remain separate.

## Ticket #72 — historical0.1 future-game catalog concepts

This section preserves original prompts, input roles and approval. #93 supersedes the two current cover/title families; exact original [masters/exports/title sources/recipe](https://github.com/loldlm1/juegamuchachon/tree/37b79f005547bb4852176cfb1f9a0a2ffeb03d07/design/identity) remain in Git. Raw captured hash/count packets are historical, not current inventory requirements.

Generated on 2026-11-05 with the native `image_gen__imagegen` tool, one opaque cover per proposal; no CLI/API fallback, API key, paid design service, model install or dependency was used. Both strongest bundled owner PNG boards were first inspected with `view_image`. **They were visually consulted by the agent, not attached as image inputs to these two calls.** Prompts below carry the observed style constraints. Native output dimensions were1672×941 RGB for each master. These are detailed raster illustrations, not editable vector game art. Exact names remain separate HTML/SVG layers. Their covers and title treatments are now owner accepted as initial design 0.1.0 catalog concepts; neither game becomes playable or defined by this approval. #65's exact original approval and all original asset bytes remain unchanged.

The tool completed in about20seconds per call. It exposed no per-call price, model identifier, usage balance or receipt; none is inferred. Selected tool outputs were copied into the portable repository masters and their default originals left intact. Prompts and local export recipes reproduce the intended process but do not guarantee identical future hosted outputs. Rights of owner-supplied boards were not independently established; no trademark, originality, availability, publication or legal-clearance claim is made.

### Corredera — exact native prompt

`transparent_background: false`; neither `referenced_image_paths` nor `num_last_images_to_include` was supplied. Original master: [`masters/corredera-cover-master-v1.png`](https://github.com/loldlm1/juegamuchachon/blob/37b79f005547bb4852176cfb1f9a0a2ffeb03d07/design/identity/masters/corredera-cover-master-v1.png).

```text
Use case: stylized-concept.
Asset type: one finished wide 16:9 illustrated catalog COVER MASTER for Corredera, an unavailable obstacle-race game proposal within Juegamuchachón.
Primary request: create rich original polished game-key-art, expressing forward momentum and navigating around obstacles in an abstract conceptual space. This is concept illustration, never a gameplay screenshot or a defined course.
Reference observations: the owner's accepted identity boards show bold friendly silhouettes, confident violet contours, glossy hand-painted dimensional highlights, electric blue and warm Venezuelan yellow against deep navy. Match that refined illustrated finish and welcoming energy; do not reuse their snake or controller mascots.
Subject: one charming original short coral-and-amber rounded comet-like runner character with expressive alert eyes, a confident smile and small grounded sneaker-like feet, leaning into motion around a few enormous abstract rounded blocks. Keep both feet near the same implied surface, no leaping pose. The abstract shapes indicate generic obstacles only.
Scene/backdrop: deep navy-to-electric-blue atmospheric studio-like space, large sculptural cobalt blocks with soft rounded edges, restrained cyan and violet rim highlights, a broad sweeping golden motion ribbon behind the subject. No recognizable course, track, lanes, arena floor grid or specific map.
Composition/framing: landscape, character readable in the central-right region, generous breathing room, major shapes remain visible inside a centered 16:9 crop, clean silhouette recognizable in a 288px-wide card. Large enough to retain refined details when expanded to 560px. No typography; titles will be editable separately.
Lighting/mood: warm energetic friendly competition, premium clean game illustration with depth, controlled glow and carefully finished materials.
Color palette: deep navy, cobalt, golden yellow, coral; limited cyan/violet accents connecting to the shared platform.
Constraints: no snake, controller, cap, flag, crown, trophy, collectible, power-up, weapon, jumping, race laps, start or finish line, checkpoint, scoreboard, tools, interface, numbers, lettering, logo, watermark or embedded text. Not a new proposed mechanic or promised playable layout. Opaque background.
```

### Pinta la Zona — exact native prompt

`transparent_background: false`; neither image-reference parameter was supplied. Original master: [`masters/pinta-la-zona-cover-master-v1.png`](https://github.com/loldlm1/juegamuchachon/blob/37b79f005547bb4852176cfb1f9a0a2ffeb03d07/design/identity/masters/pinta-la-zona-cover-master-v1.png).

```text
Use case: stylized-concept.
Asset type: one finished wide 16:9 illustrated catalog COVER MASTER for Pinta la Zona, an unavailable territory-capture game proposal within Juegamuchachón.
Primary request: rich original polished conceptual game-key-art about colorful territory and making a place your own. Create a sculptural playful mosaic of broad irregular interlocking color regions gathering around one charismatic teal jewel-like geometric tile spirit with expressive welcoming eyes. This is conceptual cover illustration, never a gameplay screenshot, a map or a demonstration of a rule.
Reference observations: the owner's accepted Juegamuchachón boards use polished hand-painted dimensional game illustration, bold readable silhouettes, dark violet contours, luminous cobalt/cyan highlights, warm yellow accents and deep navy contrast. Carry that finish and inviting Venezuelan casual-game energy into an individual new game expression, without copying snake or controller characters.
Subject: a friendly squat faceted turquoise tile spirit, more like a rounded polished gemstone with curious eyes and a small grin than an animal, no arms or tools. It nestles among large organically rounded sculptural patches of turquoise, magenta, coral and cobalt, separated by clean deep-violet seams. Areas overlap as an expressive abstract composition, without a regular grid, marked cells, borders defining a playable arena, scores or conflict effects.
Scene/backdrop: deep navy atmospheric void, restrained luminous purple and cyan edges, a few small abstract highlights. Broad colored regions in the foreground feel tactile like polished clay or enamel, with detailed painterly shading and purposeful reflections.
Composition/framing: landscape, main tile spirit near central-right, broad colored shapes sweeping diagonally through the center; generous dark breathing space near upper edges, preserve the face and key color shapes in a centered 16:9 crop. Recognizable at 288px wide and refined at 560px. Opaque background.
Lighting/mood: colorful, inviting, clever and playful; premium detailed game-key-art with controlled glow and clear separation of shapes.
Constraints: no snake, controller, running flame/comet, cap, flag, crown, trophy, paintbrush, roller, spray can, bucket, hand tools, weapons, movement trails, arrows, capture percentage, opponents, fixed tile board, route, playable map, specific mechanics, interface, lettering, logo, watermark or text. Exact title is a separate editable layer.
```

### Source/export roles and inspection

The Corredera illustration has a grounded coral/amber comet-like runner among rounded cobalt obstacles; it does not portray leaping, a defined course, laps or checkpoints. Pinta la Zona has a smiling teal faceted tile spirit among broad irregular colored regions; it has no paint tool, playable map, regular tile grid, capture metric or rule demonstration. Both characters are illustrative identity concepts, not promised selectable avatars or abilities. Neither reuses the snake/controller mascot. Their rich painterly finish belongs to catalog artwork, not a prescribed gameplay renderer.

Both masters are intentionally opaque: no alpha/cutout is needed for full-bleed16:9 cards. The export recipe uses retained masters with ImageMagick resize, `-strip`, WebP method6,1120px quality86 and640px quality84. Widths are not upscaled beyond original masters. Each source/export relationship, actual size, bytes and hash appears in `assets.json`.

Each title is an original local Montserrat Black900 composition with a dark contour and a separate simple path underline: forward-slanted/golden for Corredera; upright/cyan with a stepped accent for Pinta la Zona. `masters/*-title-text.svg` retains actual live text; install the retained font before editing. `masters/*-title-outlined.svg` has one editable SVG path per glyph plus an independently editable accent. `exports/*-title.svg` copies that outlined source and is self-contained. No SVG embeds a raster, depends on remote fonts or claims raster editability. Existing FontTools reads the unchanged retained licensed font; no font source/license/export is replaced.

The [original #72 export recipe](https://github.com/loldlm1/juegamuchachon/blob/37b79f005547bb4852176cfb1f9a0a2ffeb03d07/design/identity/tools/export-future-catalog.py) rebuilt those historical exports/title compositions. The maintained recipe now exports #93, whose current roles and exact generation record are below. The initial accepted `export-assets.py` remains unchanged. [The future proof sheet](future-catalog-proof.html) and [ticket evidence](../../docs/work/spec64/issue-72.md) retain the actual small/large render and export observations. These catalog samples are included in the accepted design 0.1.0 baseline. Full-game art/mechanics remain separate work; physical-target and art-performance acceptance remain pending.

## #74 — portable assembly

No image was generated, edited or re-exported for the handoff. All39 inventory asset bytes, source relationships, font files/notices and per-asset approvals are preserved. The reviewer index/skill route to these originals and existing recipes. The [README](README.md#portable-setup-editing-and-export) distinguishes viewing, lettering edits, export prerequisites, host capability discovery and hosted allowance/API billing boundaries. Earlier prompts and approval history above remain unchanged.

## Design 0.2.0 selected direction — ticket 84

The owner selected A · Ilustración viva at PR #96/head `7f1cc5b75bf555fc58d54cca52ac7f0bc4a564c3`, containing actual art source `803aebe0fe77572f950604b8a9a08fa4c522576e`. The [historical selected seed](https://github.com/loldlm1/juegamuchachon/tree/cb4f2df57a242ba0d8d31c2623e8958b8cfd4779/design/identity/treatments) reused unchanged approved raster cover/head bytes and locally authored SVG kit art; the maintained main catalog now consumes the refined shared kit directly. [Selection evidence](../../docs/work/spec83/selection-84.md) preserves scope and requested #85 neck/halo refinement; no new raster was generated, edited or re-exported in this retirement step. Existing prompts, reference roles, Montserrat/OFL and all 0.1 approval records remain unchanged.

B's unused master/export and renderer branch were retired after selection/reference review. Their truthful native-vector provenance remains at the exact [original master](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/masters/clean-art.svg), [export](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/exports/clean-art.svg) and [comparison source record](https://github.com/loldlm1/juegamuchachon/blob/803aebe0fe77572f950604b8a9a08fa4c522576e/design/identity/treatments/README.md). Original captured review-packet bytes/hashes and pending-at-capture owner selection remain unchanged. Current selection does not approve unseen refinements or final artwork/package/target acceptance.

## Ticket 85 straight-neck siblings and current kit

On 2026-11-05 the native built-in `image_gen__imagegen` was callable and completed four edit calls. The identity skill, original focused/relaxed and cover masters were read/viewed first; each local follow-up target was also inspected. All calls used `transparent_background:true` and explicit local `referenced_image_paths`; no CLI/API fallback, key, separately paid service, model installation, raster painting/filtering/cropping or dependency was used. The tool exposed no model, quota/cost or receipt; none is inferred. Call durations were approximately22.5/26.2/25.1/28.6seconds, not a cost or future-availability guarantee.

The [owner direction](../../docs/work/spec83/owner-direction.md) selected A and delegated subsequent design choices. New candidates began pending at creation; the coordinating agent reviewed the actual joined navy/light browser proof and accepted the direction under that delegation. Final asset status is **agent-reviewed-under-owner-delegation**, not invented direct owner approval. Existing v1 originals, prompts, per-asset human approvals, original39 records and historical comparison/acceptance images remain unchanged.

### 1 · Focused native edit

Image1: masters/culebreo-head-focused-v1.png — edit target. Image2: masters/culebreo-cover-master-v1.png — approved identity/material reference only.

Exact prompt:

```text
Use case: precise-object-edit. Asset: one transparent Culebreo gameplay head+short inline neck sprite. Image1 is the edit target; Image2 is the approved character/material reference only. Preserve Image1's right-facing three-quarter blue/cyan/purple snake, golden eyes, focused brows, grin, tongue, face proportions, position, overall apparent size and 1536×1024 framing. Change only the rear neck shape and uncontrolled exterior bloom. Replace the curled lower-left neck lobe with one short, straight, horizontal cylindrical neck joining from the LEFT on the head's horizontal centerline. It must read as one continuous character. The rear attachment is an open flush cross-section for continuation by a matching native body: no rounded terminal bulb, collar, ring, seam outline, dark vertical closing edge, dangling lobe or hole. Continue glossy cobalt material, cyan upper-light and restrained purple underside through the neck. Keep the thick dark top/bottom silhouette contour and contained highlights; eliminate diffuse exterior halo, especially behind and below the neck. Use the same canvas and face framing; within a normalized 96×64 frame the intended head origin is (42,32), neck rear cut about (18,32), neck centerline y32, skin diameter22, outer contour diameter28. These are attachment guides, not decorative graphics; do not draw guides. Genuine transparent alpha, no background/backdrop/shadow plane, no text/UI/props/power-ups, one head only. Preserve face identity and features; no extra body beyond this short neck.
```

Native output: `/home/loldlm/.codex/generated_images/01a1ae7d-441f-7983-b92e-2d4be4c152c6/exec-291ffc60-c8a0-4778-a618-ef950ee7a237.png`. Inspected; discarded: straight neck too low/narrow, rounded rear cut.

### 2 · Focused attachment revision

Image1: output of call1 — edit target.

Exact prompt:

```text
Use case: precise-object-edit. Image1 is the only edit target: this Culebreo snake head. Preserve the exact face, golden eyes, eyebrows, tongue, cobalt/cyan/purple glossy material, face position and 1536×1024 canvas. Correct only the attachment and alpha. The short straight neck must be centered at source y512, with its straight upper contour at y336 and lower contour at y688, beginning at a flush vertical rear cut x288. It currently sits too low and is too narrow. Widen and move that short neck upward to those coordinates, blend naturally into the head. Keep dark contour only along top and bottom; rear cut has no dark vertical closing line, rounded end, collar or ring. Remove ALL diffuse exterior glow around the entire sprite; everything outside the crisp dark silhouette must be fully transparent, including behind the neck and below the chin. Keep brilliant glossy lighting strictly INSIDE the silhouette. Do not draw a background or shadow, do not shift or alter the face, and do not add a body or guides. Actual transparent alpha required.
```

Native output: `/home/loldlm/.codex/generated_images/01a1ae7d-441f-7983-b92e-2d4be4c152c6/exec-89392f69-4048-4ca2-adb0-14b496d79cb7.png`. Selected as masters/culebreo-head-focused-v2.png, SHA256 5a383be5d5bdf334a349c6187ea3bf77559bdc45501ea56c95044acf90f8750d. Actual dimensions reconciled by measurement rather than forcing requested guide coordinates.

### 3 · Alpha-only follow-up

Image1: selected focused call2 — edit target.

Exact prompt:

```text
Use case: background-extraction. Image1 is the edit target. This is a gameplay sprite needing a CLEAN CUTOUT. Preserve the existing snake silhouette, face, eyes, expression, short straight left neck, canvas, exact placement and all colors INSIDE the silhouette. Remove every pixel of diffuse colored exterior halo/bloom and floating haze around the entire object, including at the flush left neck cut. Outside the hard dark outline must be truly transparent alpha, with only a narrow antialiased edge. No glow or cast shadow outside the contour. Do not change any anatomy or composition. Keep glossy light inside the object. Transparent background, no backdrop, no text, no additional objects.
```

Native output: `/home/loldlm/.codex/generated_images/01a1ae7d-441f-7983-b92e-2d4be4c152c6/exec-595ade96-d85c-4664-9e97-e8df743e5aef.png`. Inspected; discarded because it introduced a vertical dark closing edge. Raw RGB bloom seen in the viewer is mostly alpha0 in selected call2; actual navy/light browser composition is clean.

### 4 · Relaxed matching sibling

Image1: masters/culebreo-head-relaxed-v1.png — edit target. Image2: selected focused call2 — exact neck/material/framing reference, not expression reference.

Exact prompt:

```text
Use case: precise-object-edit. Asset: relaxed sibling of the Culebreo inline-neck gameplay sprite. Image1 is the relaxed edit target; Image2 supplies the revised neck silhouette, attachment axis, material, exterior-alpha behavior and framing that must match. Preserve Image1's friendly wide golden eyes, lifted brows, closed small smile and retracted tongue, face proportions, same identity and right-facing three-quarter view. Replace only its old curled rear-neck lobe with Image2's straight centered short cylindrical neck and clean alpha. Keep identical 1536×1024 canvas, head-center anchor, silhouette scale, rear cross-section and flush continuation geometry as Image2. Neck rear cut x290; neck horizontal top about y380 and bottom y675. No dark vertical line on the rear cut, separate end bulb, collar, dangling lobe, floating shadow or diffuse exterior halo. Preserve rich cobalt/cyan/purple glossy interior shading, face identity and position; no flat-vector simplification. Genuine transparent background with crisp antialiasing. One head only; no body extension, guides, props, text, UI or watermark.
```

Native output: `/home/loldlm/.codex/generated_images/01a1ae7d-441f-7983-b92e-2d4be4c152c6/exec-133a1d4f-6c70-4639-8d5a-564fec2a3625.png`. Selected as masters/culebreo-head-relaxed-v2.png, SHA256 46bce4801d5e28dd9a7df81cd82fb3fbf2a7c1f38a16a58679db612e6d6db070.

### Measurement, sources and current exports

Both retained1536×1024 masters have alpha0–254. Focused alpha≥128 bounds inclusive(289,228)–(1183,797); relaxed(289,226)–(1181,771). At source x300 the alpha≥240 neck spans focused y378–674 and relaxed381–672. The shared declaration uses frame96×64, center(42,32.9375), rear(18.125,32.9375), forward+X, outer18.75/skin17.25 illustration units. Requested guide dimensions were approximate prompts; actual measured output informed the declaration. These are art-local coordinates, not saved game geometry, collision bounds or alpha-derived contact.

Pixels200,500 and280,500 in selected focused source are fully transparent; the actual composited navy/light,96/48,focused/relaxed,own/rival and four-heading straight/tight proof resolves the raw-RGB preview concern. Small residual antialiasing/low-alpha pixels are measured, not manually erased. See [measurements](../../docs/work/spec83/evidence/85/art-measurements.json) and [joined proof](../../docs/work/spec83/evidence/85/joined-kit.png).

Masters→versioned practical WebP exports preserve full framing/margins/alpha. Existing ImageMagick resize192×128 or96×64, metadata strip, quality88 only; exact recipes in [kit source guide](culebreo-kit.md#editing-and-export). `practice-art.js` is the one native SVG kit; current practice, competition and catalog consumers use it. The retired treatments adapter remains linked at its exact source in the preview handoff. The v2 elements and separate future-item/cosmetic plate are original locally authored editable SVG shapes/paths/gradients, not generated rasters or substituted Unicode glyphs. No raster is disguised as a vector. Concepts are future-only with no new availability/ownership/power/inventory claim. [assets.json](assets.json) records sources, dimensions, hashes and per-asset review scope.

Original v1 assets remain for historical proofs/previous source contracts. The duplicate selected-arena renderer was retired to a compatibility adapter; no historical master, font, notice or original review packet was removed. The maintained rendering lab now consumes #94's bounded equivalent Canvas adapter with the shared ribbon/material/mapping and current elements; [measurement guide](render-measurements.md) records exact revised sources and separates historical results. This artwork review establishes no physical-target, collision, GPU/FPS or performance acceptance.

The attachment/material checkpoint explicitly accepted corrected cyan-top/violet-underside material against shared source SHA256 e401722adcc66174e6f07e48a4af61398c4b28025c205a01cd369e7358f8a631 and joined proof SHA256 f2f01511d3a5e35264d6ea53dd204830fc07f71b8890ad562c6b71b330b8be25. This supersedes earlier prototype proof 11f85233bd99f2da4bee55f011ea3b286969fa6cac88582b9fdaba8b72749144, which covered direction/underlap before the material-normal correction. The selected raster masters are unchanged between those proofs. [Native call input/output hashes](../../docs/work/spec83/evidence/85/generation.json) preserve all four actual calls, selected copies and discarded-output reasons. No direct human approval, physical or performance acceptance is inferred.

A final proof-only layout correction now fixes each240×180 scene plot at240CSSpx. Screen-matrix checks for all32 tiles at all5 established viewports verify exact96/48CSS head-frame scales (maximum float error2.84e-14). Final coordinating-agent review accepted current joined/size proof SHA256 09452195704c1f79d7ceaa825870bc47a44c971e1780b2b7d2844a21be483e1c, proofCSS f606ac1c00e9db8267bfc23bd8f7227a3691f091a4d314ee897d0b8092ff9d59, unchanged renderer e401722adcc66174e6f07e48a4af61398c4b28025c205a01cd369e7358f8a631. Previous f2f01511 capture is historical pre-size-correction material evidence, not actual-size proof. The final [frame measurements](../../docs/work/spec83/evidence/85/actual-frame-sizes.json) and current proof supersede it for size acceptance.


## Ticket86 — bounded preview composition

The actual main catalog/expanded information composes the unchanged reviewed #85 kit with original local bounded native SVG translations, using `catalog-preview.js` and pure `catalog-preview-model.mjs`. No new raster, vector-wrapped raster, generated asset, filtering, recoloring or export was created. Original cover/mascot/marks/font bytes and approval remain unchanged; their reuse in the new stable navy composition and fallback was agent-reviewed under the owner's delegation. See [composition and exact workload](catalog-preview.md), [inventory](assets.json) and [actual evidence](../../docs/work/spec83/issue-86.md). The old seed adapter/controller/CSS were reference-reviewed and retired with exact historical links, preserving earlier proof hashes and native image-generation history.

## Ticket #87 — selected A room geometry and badges

[rooms.js](rooms.js) is the editable source for112×80 native seat geometry (84×60 narrow): + and dashed outline for free, person in solid circle for occupied, crossed circle for closed. [rooms.css](rooms.css) supplies the44×44 shaped initial badges with public name/Tú and noncolor state labels. These are functional presentation vectors/HTML, not generated illustrations or game/avatar mechanics. No raster was generated, edited, wrapped, resized or re-exported; existing accepted wordmark/compact mark, Culebreo cover, mascot and Montserrat/OFL are unchanged. [The #87 record](../../docs/work/spec83/issue-87.md) preserves exact sources, hashes, actual-size captures and delegated agent review. The [old #67 source](https://github.com/loldlm1/juegamuchachon/tree/7397594a8fcfbec40fad067218653678ead8c799/design/identity) remains historical, not a second current component package.

## Ticket #88 — selected A competitive composition

[competition.html](competition.html), [competition.css](competition.css) and [competition.js](competition.js) are editable HTML/CSS and bounded fixed reviewer state. They reuse the exact #85 current raster heads/native body/background/food through practice-art.js and culebreo-art-model.mjs. No image generation, raster edit, vector asset, copied game renderer, font change, conversion or new export recipe was required. The former owned inline background is replaced by shared renderArenaBase; the obsolete click-to-toggle input helper is replaced by bounded held/released/cancel/blur feedback, independent of selected last-known snapshot art. The original #68 source/evidence remains at its exact historical revision, without changing asset approvals or measurements.

The owner's selected A direction and delegated subsequent design choices authorize agent review of the new composition; unseen competition artwork is not directly owner approved. [The #88 record](../../docs/work/spec83/issue-88.md) identifies actual reviewed hashes/captures/checks and pending physical/runtime/performance evidence. The practice/competition HTML crop is corrected to the shared logical head525/325, with actual screen-transform RED/GREEN evidence under #88; original #85 checks are not rewritten. Existing masters, licenses, per-asset approvals and original native prompts remain unchanged.

## #89 — calm result receipt composition

[results.html](results.html), [results.css](results.css) and [results.js](results.js) are the sole maintained receipt component, replacing the original #69 composition in place. Reused wordmark, compact mark, mascot-small and local Montserrat bytes, masters, licenses and their per-asset approvals are unchanged. No raster/vector asset was generated, edited, recolored, resized or exported; the revision is HTML/CSS layout, exact existing fixtures and per-field saved-result/financial-finality presentation. [The #89 record](../../docs/work/spec83/issue-89.md) identifies source fingerprints, actual browser captures/checks and agent review under owner delegation. Original #69 source remains available at [immutable baseline7397594](https://github.com/loldlm1/juegamuchachon/tree/7397594a8fcfbec40fad067218653678ead8c799/design/identity), with its purposeful arithmetic/evidence retained. No direct owner review of these unseen captures or physical/performance acceptance is inferred.

## #93 — revised static future-game families

On2026-11-06 the native built-in `image_gen__imagegen` completed two independent edit calls in one42.2-second batch. The identity/imagegen skills and both old local masters were read/viewed first. Each corresponding old cover was the **sole attached edit target**; no other image or owner board was attached to these calls. Both used `transparent_background:false` and local `referenced_image_paths`. There was no CLI/API fallback, key, paid-service request, model installation, manual raster painting/filtering or new dependency. The tool did not expose model, per-call pricing, quota or receipt; none is inferred.

[Exact prompts](../../docs/work/spec83/evidence/93/prompts.json) and [generation record](../../docs/work/spec83/evidence/93/generation.json) retain every actual input/output hash, role, default native path and byte-identical selected repository copy. Both outputs are genuine1672×941 opaque RGB PNGs. Current masters are `masters/corredera-cover-master-v2.png` and `masters/pinta-la-zona-cover-master-v2.png`. The originals remain at their native generated-image paths outside the package; selected copies are fully portable. Hosted prompts preserve process intent, not deterministic regeneration. Existing reference rights remain unverified; neither original generation nor this revision establishes legal/trademark clearance.

Corredera's revised full coral/amber character has coherent attached limbs, a friendly confident expression, three cobalt edge forms and quiet navy space. Pinta's revised teal faceted character has a calm integrated face, a clear silhouette and broad magenta/coral/teal/amber abstract planes. Controlled local material highlights/contact shadows replace crowded bloom. These are static identity/background compositions, with no maps, paths, pickups, tools, abilities, ownership or playable status. No preview/controller/kit asset changed to animate them.

Exact title lettering is **separately authored native vector/text**, never generated into the PNG. The current recipe uses retained OFL Montserrat850,76-unit text, no kerning and−.6-unit tracking,4-unit dark contour; Corredera has a4-degree slant and amber/coral accents, Pinta upright type and three color accents. Live `masters/*-title-text.svg` permits spelling changes with the retained font; `masters/*-title-outlined.svg` has real per-glyph paths plus editable accents; `exports/*-title.svg` is its self-contained copy. These sources replace the old900-weight title composition in place, preserving its exact predecessor in Git rather than retaining dead alternate local sources.

Existing ImageMagick exports the full master framing to1120×630 quality86 and640×360 quality84 WebP, metadata stripped, method6; resizing and practical encoding only. The default recipe preserves manual title master edits; `--refresh-titles` deliberately rebuilds the current title composition. No bitmap is wrapped as SVG. Both covers remain opaque. Current inventory hashes/bytes/dimensions/source chains are in [assets.json](assets.json).

The coordinating agent viewed both exact new native masters and accepted the direction, then reviewed the [composed proof and actual card/detail captures](../../docs/work/spec83/evidence/93/visual-review.json). Status is **agent-reviewed-under-owner-delegation**, never direct owner approval or inherited0.1 approval. [#93 evidence](../../docs/work/spec83/issue-93.md) preserves actual checks and review hashes. The original two owned raster inputs were retired only after reference/inventory/recipe/historical approval repair; old titles/exports were replaced in place. No old-version folder remains. Raw #72/#94 history packets keep their original file/hash/count strings. #94 timing remains tied to its earlier inspected revision/resources; #93 static catalog-resource changes do not retime or validate current page-wide load. Physical SM-T725/phone, actual-size/touch and art-performance acceptance remain pending.

## #91 — selected A chapitas and activity composition

This utility revision reuses unchanged outlined wordmark, compact icon and bundled Montserrat/font notice. The older mascot decoration is removed from this surface; it remains maintained for other families. No new raster/vector export, generation call, remote font, provider or dependency was needed. [#91 evidence](../../docs/work/spec83/issue-91.md) identifies the local composition and source hashes. The owner selected A and delegated later design choices; current revision review is agent review under that grant, not direct owner approval or physical/application/payment acceptance. [Exact historical #71 composition](https://github.com/loldlm1/juegamuchachon/blob/7397594a8fcfbec40fad067218653678ead8c799/design/identity/chapitas.html) and its earlier approval remain preserved.
