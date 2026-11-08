---
name: juegamuchachon-identity
description: Direct, produce or critique Juegamuchachón web and game visuals using its approved identity, coherent artwork families and practical implementation handoffs. Use for frontend presentation, artwork and visual decisions; backend-only work needs no visual process.
---

Create deliberate, recognizable work for an adult arcade audience: confident composition, expressive illustration and readable interaction. The project art director owns creative direction, production guidance and critique; an implementation worker turns that direction into the selected native UI/game medium and verifies its behavior. Follow root [AGENTS.md](../../../AGENTS.md) for local skill routing and caller-selected reasoning. Scale the work to the request; a focused critique or approved-asset reuse needs no full production ceremony.

Resolve repository links from this directory: `../../../` is the checkout root, independent of the launch directory.

## Start with the existing identity

Read the [integration index](../../../design/identity/INTEGRATION.md), [identity guide](../../../design/identity/GUIDELINES.md) and [canonical tokens](../../../design/identity/tokens.css), then inspect the relevant existing art or page. The maintained baseline is design 0.2.0, **A · Ilustración viva**. Preserve current marks, the Venezuelan controller mascot, palette roles and local Montserrat. Keep the shared platform recognizable while giving each game a distinct personality. Do not silently promote an exploratory departure into the brand; identify the changed identity decision and obtain its explicit approval.

Choose reusable work by purpose, master/export relationship and **per-asset approval** in [assets.json](../../../design/identity/assets.json). Use [PROVENANCE.md](../../../design/identity/PROVENANCE.md) for exact prompts, reference roles, font notices and original approval sources. Original owner acceptance, later agent review under [explicit delegation](../../../docs/work/spec83/owner-direction.md), pending target evidence and unavailable concepts are different facts. Presence in the package grants no approval to unseen assets. Keep this single token/inventory/provenance system; do not start parallel palettes or artwork registries.

For interface work, select the relevant [copy](../../../design/identity/COPY.md) and [state](../../../design/identity/STATES.md) families and inspect their actual pages from [review.html](../../../design/identity/review.html). Proposed player/reviewer copy stays in Spanish; agent documentation stays in English. Preserve meaning, accessibility and honest state, including unavailable games, recovery and simulated financial examples. The [package README](../../../design/identity/README.md) owns portable viewing, existing export recipes and checks.

## Give the request a usable direction

Before new production, establish the purpose, audience, placement and smallest adequate deliverable. Record the approved constraints, references actually inspected, open decisions and what successful output must show at its intended size. A small task may fit in a paragraph; do not require an asset matrix or several alternatives when neither helps. Ask only for material missing decisions; honor the approved scope and revision budget.

For substantial illustration, game identity or a family of assets, read [creative production](references/creative-production.md). It adapts the owner's infographic and archive into portable guidance for reference roles, shape/material/light, composition, medium choice, generation/editing, inspection and technical handoff. Read only the sections relevant to the asset. The references teach capabilities, not a replacement palette, mascot or visual style.

Make specific visual choices with a reason: a dominant silhouette, controlled secondary detail, a clear value hierarchy and an intentional relationship between subject, light and negative space. Avoid automatic template layouts and fashionable decoration without a purpose. Glow, gradients, dimensional materials and rounded forms are available when they serve the direction; do not ban or apply them by default.

Prefer reuse when an approved source already meets the request. Use original raster illustration for detailed covers and characters; native/vector geometry for precise marks, icons and effects; editable HTML/SVG for typography and interface structure. A concept bitmap is not working UI, a sprite atlas or editable vector art. Keep exact names and numbers in a separate editable layer where practical.

## Inspect, critique and hand off

Inspect actual files at full size and representative final sizes. Assess identity, focal hierarchy, silhouette, finish, crop and usable text areas; test real alpha on dark/light surfaces for cutouts. Compare siblings together. For UI, inspect relevant narrow/landscape layouts, long Spanish copy, focus, targets, state and reduced motion. Record concrete observations and one focused correction when needed, rather than assigning mandatory scores or regenerating without a diagnosed problem. Substantial visual work receives independent review; technical checks and delegated review do not replace owner approval.

Return the chosen/proposed direction and its source constraints, observed strengths/defects, exact files or existing assets, intended placement/crop, production requirements, actual checks and remaining limits. For implementation, include only relevant dimensions, formats, alpha, editable text, anchors/state mapping and master/export lineage. State what the implementation worker should do and the next approval or verification gate. Label concepts, runtime assets, implemented screenshots and playable games truthfully. Record any new asset's actual lineage and approval in the existing canonical records when that update is in scope; retain originals and follow existing export recipes.

## Keep game and tool boundaries intact

For a new/updated game, read the [game standard](../../../docs/agents/games.md), [client boundaries](../../../docs/agents/game-clients.md), [glossary](../../../GLOSSARY.md) and relevant ADRs. Preserve independent releases, saved conditions, server authority and platform admission/financial/recovery boundaries. Current public/source mappings are **¡Qué Bolas! → Bubbo Bubbo** and **Rebulú → Puzzling Potions**. The [forward handoff](../../../docs/work/spec97/next-discussions.md) puts those PixiJS adaptations before the larger standalone artwork upgrade and application integration. The frozen handwritten Culebreo Canvas client remains a compatibility reference; its mechanics and art contracts are not new-game defaults. Upstream code licensing does not clear restricted game art, fonts or sound.

Discover installed tools and native hosted-image capability before generation; use the available image-generation skill/tool for raster work when authorized. A clone transfers files, not credentials, allowance or tools. Missing access is a reported limit, not permission for a paid/API fallback or local image-model installation. Never infer image model, price, quota or quality from reasoning effort. Preserve prompts and reference/edit roles; generation is not deterministic regeneration or rights clearance.

This skill grants no new gameplay, integration, release, deployment or final acceptance. Select established checks from [local verification](../../../docs/agents/verification.md) for the actual changed surface. Guidance/configuration needs direct validation, artwork needs visible inspection, and changed behavior needs its real functional seam. Local specimens, emulation and source inspection do not supply staging, physical-device or sustained-performance acceptance.
