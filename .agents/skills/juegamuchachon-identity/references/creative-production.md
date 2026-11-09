# Creative production when the task needs it

Use this reference for substantial illustration, game identity, asset families or a difficult visual review. Select the relevant sections; a small approved-asset change need not traverse a full pipeline. The identity skill and canonical project sources remain authoritative.

## Brief and inspected references

Describe the player/viewer, asset purpose and actual display context. A cover should help someone recognize a game; a sprite must communicate a game object/state; UI must support an honest action. Identify the focal subject, emotional tone, intended aspect ratio and crop, nominal display size, text-safe area and any alpha/anchor/animation needs. Separate confirmed mechanics from visual metaphor and unresolved product choices.

Inspect references before adopting them. For each relevant source, state its role: approved identity, character continuity, composition, material/light, gameplay observation, process guidance or edit target. Record what it supports and what it does not authorize. A process infographic does not approve its purple gradient style; a reference board does not license copied characters; a concept does not prove a feature. Inspect only enough material to resolve the current visual decision.

Set a coherent direction in concrete terms:

- **Shape and silhouette:** choose the dominant mass, proportions, edge rhythm and distinctive motif. Protect recognizable contours when reduced; subordinate small ornaments.
- **Material and light:** specify a small compatible set of surface treatments, a consistent light direction, value separation and restrained highlight/rim behavior. Avoid muddy highlights, conflicting shadows and glow that dissolves forms.
- **Composition and depth:** place the focal point, foreground/support/background relationship and intentional quiet region. Use scale, overlap and light to lead the eye; check likely landscape/card crops before investing in detail.
- **Color and typography:** use canonical palette roles for the shared shell; let each game have a deliberate expression consistent with that shell. Keep UI text readable over stable surfaces and exact Spanish names editable. Do not add a competing token set.
- **Family continuity:** agree which silhouette, outline, perspective, material, light and detail level siblings share, and which game-specific motif differentiates them. Related games should not become interchangeable recolors.

One coherent direction is enough unless the task calls for comparison or a real decision remains unresolved. For an approved-identity departure, describe the changed decision and request explicit approval before promotion. Do not impose competing variants, a fixed adjective count, mandatory scoring or a large production package.

Complete the director's concept and exact production prompt before generation, retaining the inspected-reference decisions and the intended audience response. Specify the visible action or idea that makes this particular game recognizable: for example, firing/matching in ¡Qué Bolas! and repeated pieces, combinations or cascades in Rebulú, based on inspected mechanics. Choose how to express it rather than prescribing a literal screenshot. A board, launcher, character or setting can support that idea; no blanket ban applies. Purposeful minimalism is also valid. Quiet space follows intended text placement and actual crops, without a fixed percentage. Detail earns its place through recognition, emotion or craft.

The production worker executes the director's exact prompt and reference roles. Return material changes in subject, action, composition, lighting or medium for a director decision before generating; do not simplify away the distinctive direction merely to ease production. Record approved changes in the handoff. Completed retrospective critique does not prove upfront direction. A later revision decision identifies the visible problem, the focused change and preserved strengths before any authorized edit/revision runs.

## Choose an appropriate medium

| Asset need | Production approach | Evidence needed |
| --- | --- | --- |
| Detailed cover, character or atmosphere | Reuse an approved raster master, or follow the selected Images API-first route and bounded native fallback for authorized original art/edits | Director's completed prompt, inspected file, actual route/model/settings, original resolution, crop/alpha and reference lineage |
| Precise marks, icons, frames, title lettering | Editable SVG/native geometry and retained typography sources | Real editable source, separate outlines when needed, small-size legibility |
| Interface and changing labels/numbers | Existing native web/game components using canonical tokens | Actual layout/states, readable text, keyboard/touch behavior and focused functional checks |
| Procedural effects or state-dependent geometry | Appropriate game-native graphics within separately selected implementation scope | Actual scene/state/lifecycle evidence; art footprint distinct from authoritative collision geometry |
| Sprites or animation families | Suitable approved source plus explicit frame/atlas/anchor requirements | Registration, consistent scale/bounds/alpha/orientation and actual loop/state inspection |

Do not upscale, trace or wrap a bitmap in SVG and describe it as an editable vector. Do not present a painted interface as implemented HTML/PixiJS, or a landscape cover as production sprite frames. Native geometry is useful precision, not a substitute for detailed illustration when the brief requires it.

## Produce with bounded intent

Discover the actual available generation/export capability first. For raster work, follow [API production and bounded fallback](image-api-production.md) and the installed imagegen skill. The owner's explicit API-first/native-fallback choice supersedes earlier no-implied-API restrictions for this route. Keep the selected task's current budget: specification111's original one-per-game concepts and owner-controlled revision allowance are historical; [approved QA1 budget A](../../../../docs/work/spec111/qa1-art-direction-checklist.md) permits reuse of the existing richer ¡Qué Bolas! preview and one new Rebulú job, with one API invocation and at most one native fallback after technical/access failure. It authorizes no new ¡Qué Bolas! generation, follow-up variant or additional revision before owner review. Do not install a model, change system helpers or add application dependencies.

A useful generation prompt carries the asset role, approved/proposed direction, precise subject and action, reference roles, shape/material/light/depth, focal placement, crop/text-safe area, aspect ratio, alpha and defining continuity constraints. Exclude only relevant failure risks: unintended mechanics/props, unwanted generated lettering, noise, watermarks, fake alpha or altered approved identity. For edits, identify the inspected target and the narrow change; preserve the other defining features. Use one master per real asset purpose rather than cropping an unrelated sheet into a claimed finished family. Preserve the director's exact submitted prompt; disable automatic CLI prompt augmentation or have the director review the resulting payload before generation.

Retain originals and exact prompts/tool-observed facts, including model/settings, omitted controls, route, manual invocations, exposed internal retries and failure/unknown completion or billing. Distinguish references visually consulted from references actually attached to the generation, and from edit targets. Do not invent the generator's model, cost, quota or license. New sources/exports use existing project recipes and inventory fields when their registration is in the selected scope; no second artwork registry or palette is needed.

## Review actual output and focus feedback

Inspect full-size output and representative small/card/mobile presentation. Judge visible results, not the prompt or a filename. For covers, check game specificity, recognizable action/idea, originality, emotional appeal, focal hierarchy, silhouette, composition/depth, material/light, crop survival and separation from editable titles. Ask what makes this concept memorable and inviting for this game. Generic glossy objects or interchangeable template composition warrant correction even if the palette and files are valid. For QA1 inspect actual 320px and 288px presentations and disclose pseudo-lettering or distracting/incorrect details. For cutouts, inspect true alpha on navy and a light checkerboard for mattes, edge fringe and clipping. For sprites, check registration/orientation, consistent visual footprint and frame bounds independently of collision rules.

Look for malformed or duplicated features, accidental tangencies, inconsistent perspective/light, muddy material, uneven finish, illegible generated letters and excessive texture detail. Compare sibling assets side by side for common craftsmanship and distinct personality. For UI, use the existing page and relevant state/copy contracts; inspect readable contrast, focus, target sizes, wrapping, empty/error/recovery/unavailable states and reduced motion when applicable.

Make feedback actionable: identify the exact visible problem, its effect at the intended size and the smallest correction that preserves the successful direction. Preserve rejected work as process evidence when useful, outside runtime exports. Do not repeat generation merely to chase an undefined preference. If a difficult identity conflict or unresolved visual problem appears, report it to the orchestrator for a supported `max` follow-up launch; instructions cannot change the current run's effort.

Independent review covers substantial visual changes. Report the reviewer's actual observations and scope. Owner review, existing scope-limited delegation, technical validation and physical-target acceptance stay separately attributed. Nothing unseen inherits blanket approval.

## Make a practical handoff

Give the implementation worker enough to act: source asset and approval, intended placement, crop/quiet area, output format/dimensions, alpha, text layering, anchor/state/atlas needs if applicable, existing export route and checks. Keep a matrix only when several assets or technical relationships benefit from one. Identify open rights/approval/runtime questions and the next gate. A brief or critique may simply name the existing file and a concrete placement recommendation; do not invent production measurements.

An artwork concept can be useful before runtime export approval. Label its status precisely and keep gameplay, application integration, independent game release, server/financial authority and deployment outside any ungranted scope. Follow the game standard for later implementation rather than importing Culebreo conditions or visual fixture geometry.

## Owner references and adaptation provenance

The owner supplied both sources on 2026-11-08 for specification111. They are strong **capability/process references**, not new brand assets or a license/rights determination:

- [Portable original infographic](owner-visual-production.jpg), supplied as `photo_5152628770337393944_y.jpg`. It connects art direction, visual research, coherent asset families, implementable production, quality review and technical handoff. Its example logo/palette/UI catalog is not a required deliverable set for every task.
- `visual-art-director-codex.zip`, containing only `.agents/skills/visual-art-director/SKILL.md` (19,298 bytes), inspected as text without execution. Its useful medium-selection, visual-language, technical inspection, provenance and handoff guidance is adapted above. The archive is not an agent configuration, generator, model, asset license or approved product direction.

The adaptation deliberately removes the archive's mandatory 0–5 scores, full-phase ceremony and fixed comparison requirements; replaces its stale public-name uncertainty with **¡Qué Bolas! → Bubbo Bubbo** and **Rebulú → Puzzling Potions**; and follows the owner's approved revision budget, repository-write authorization and actual per-asset approvals. Canonical marks, palette, Montserrat and asset metadata remain in their existing sources. Useful practices are retained here rather than installing a second competing skill or copying the archive's entire manual.

Source fingerprints (SHA-256, original bytes; these identify references, not artwork approval):

| Source | SHA-256 |
| --- | --- |
| Supplied infographic / portable copy | `1fc41b88fd7332e9cec690edbe52846adfd057ace8d1a7056aaa62c9918f2124` |
| Supplied archive | `eb8cd00e989be5b1d069341e03068e06c5bcf1f8da638c9492aeeb23b4189567` |
| Skill text inside archive | `5a001cd92d2e9cff05d77202b074ff34622170aa0aa700c45337e5973e770a3c` |
