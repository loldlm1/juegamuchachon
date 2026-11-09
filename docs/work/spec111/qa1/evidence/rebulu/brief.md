# QA1 Rebulú director handoff — Midnight cascade workshop

Status: completed upfront direction and exact prompt; production has not run. Written by the natively launched project art-director agent before any selected QA1 Rebulú generation. Root retains the actual configured-role/max launch evidence separately; this document or its role-source hash alone does not establish that runtime fact. Preserve the current model. Source checkout HEAD: `51861c8a90a1596b90be80825d6cdf7bd5e08c92`. Snapshot written at 2026-11-09T11:45:00.462606+00:00.

## Purpose, audience and approval

Create one original opaque landscape concept for **Rebulú → Puzzling Potions**, shown beside the reused richer ¡Qué Bolas! preview in the same PR116/spec111 QA1 review. The audience is adult arcade players choosing between distinct games within Juegamuchachón. The small deliverable is a polished, inviting piece of concept illustration plus a separate editable HTML title, not an implemented game screen or an available game. The glossary confirms exchanging pieces, combinations of three or more and cascades. The pictured arrangement illustrates that premise without setting board dimensions, rules, powers, scoring or rewards.

The approved QA1 checklist selects **budget A**: one new Rebulú job, one API invocation, at most one native fallback after a qualifying technical/access failure. Reuse of the richer ¡Qué Bolas! preview authorizes no new generation/edit of it and supplies no owner approval of that different image. No follow-up Rebulú revision before owner review. Both owner-kept original PNGs and their historical approvals remain intact. This concept has no runtime approval by inheritance.

## Inspected-reference decisions

- **Owner screenshot, 779×502 RGBA:** its Rebulú side has a tilted repeated-piece field and a strong diagonal match event, with a character making the scene feel inhabited. Its Qué Bolas side makes firing into a repeated bubble field recognizable. Carry the lesson of a readable action inside a specific place; invent our own place, frame, shapes and staging. Do not copy the witch, board, symbols, launcher, interface, lettering or assets. This is storytelling/composition guidance only, with no reuse or rights grant. It is visually consulted, never attached to generation.
- **Old Rebulú original, 1672×941 RGB:** nine beveled cyan diamonds, cobalt hexagons and coral clipped squares have clear silhouettes and coherent light, but form a grounded decorative stack on the right. There is no convincing swap, matched run or falling-through-vacancies sequence; broad empty navy dominates the left. Preserve the three recognizable shape/color families as continuity, and replace the stack composition with a specific puzzle event. Its actual inventory status is `owner-kept-reference-concept-only`, `productionUse:false`; it remains unchanged and is not an edit target.
- **Richer Qué Bolas preview, 1536×1024 RGB:** the populated bubble wall, central cannon and cyan shot/contact make its particular action immediate. Trusses, rooftop depth and city horizon give scale and anticipation. Match the confidence of its focal hierarchy, coherent materials and sense of place; give Rebulú a completely different interior world and action. Tiny left cabinet signs contain pseudo-lettering. Disclose that existing defect; do not reproduce signs or silently approve it. Inventory status is `pending-owner-reference-review`, `productionUse:false`. It is visually consulted, never attached or edited.
- **Canonical platform board, guide and tokens:** the platform remains welcoming, energetic and legible. Preserve current marks, Venezuelan controller mascot and local Montserrat in the surrounding proof; the new artwork does not redraw or add a mascot variant. Canonical deep navy supports saturated blue/cyan and selective coral. Yellow remains the shell's primary action/selected-emphasis role; the painting's restrained warm lamplight is environmental light, not a second UI palette. Use the existing token/inventory/provenance system. No ECC frontend/design skill applies.

All references are for director inspection only. **Zero attachments, edit targets or supporting image inputs** go to this new generation. No upstream game/Figma character, board, art, font or sound is reused.

## One chosen concept and craft decisions

**Midnight cascade workshop:** an ingenious ceramic potion workshop is animated by a spectacular matching cascade. A substantial scalloped porcelain puzzle rack is the dominant silhouette. It is filled with repeatable shapes in clear sockets, then interrupted at its center by a visible cyan/coral exchange, an aligned cyan match and tiles falling into dark vacancies. Liquid sparks sweep from that event into a broad glass vessel below. This gives the cover a memorable cause-and-effect rhythm and invites the viewer to imagine the satisfying next move.

Choose the workshop itself to carry personality. No character is selected for this image: the stepped rack, rounded alcoves and liquid sweep carry the idea while leaving the puzzle event large. This is a decision for this concept, not a prohibition on characters or boards in the wider project. The vessel and channels are visual metaphor, with no claim of a playable mixing system, power or collectible.

Use close three-quarter staging that shows the rack's face clearly enough to read aligned runs. Place the swap/match in the middle of the frame; keep the glass vessel below it and subordinate the surrounding alcoves. Use one sweeping cascade rhythm rather than effects scattered evenly. Intact cyan diamonds next to the breaking edge preserve recognition; a few large droplets communicate motion better than a cloud of tiny sparkles. Dark, legible empty sockets and the descent above them establish cascade direction.

The finish is a hand-painted dimensional arcade illustration, with confident contours, shaped value masses and deliberate edges. Satin porcelain, brushed brass and liquid glass must look materially different. Upper-left practical lamplight gives one coherent shadow direction, with the brightest cool emission localized at the match. A low bench, overlapping rack/vessel and softer shelves supply foreground/middle/background separation. Depth comes from overlap, scale, contact shadow and reduced background contrast. Avoid homogeneous plastic gloss, blown bloom and indiscriminate microtexture. Detail earns its place through action, warmth or material craft.

Composition uses the whole 3:2 frame. There is no mandatory empty panel or fixed quiet-space percentage. Exact Rebulú typography belongs outside the raster in editable local Montserrat on a stable navy surface. Keep primary action, vessel rim and rack silhouette comfortably inside the frame, with peripheral shelves permitted to continue beyond the edges. Do not reduce this handoff to a generic floating-tile heap, product shot or recolored sibling scene. Material changes in action, medium, composition or light return to the director before generation.

## Production contract and additive paths

Director outputs now:

- Brief: `brief.md`.
- Exact prompt: `prompt.txt`.
- Prompt UTF-8 bytes/submitted-text SHA-256: `d43756f092b86e2a2a0e296d794c54e1e4ce879b491bed4885cc229f647e11d5`; 251 words, 1760 bytes. The file has no trailing newline or leading/trailing whitespace, so the helper's `.strip()` does not change its payload.

Root should retain this brief and the exact prompt in the existing spec111 QA1 evidence before the producer calls generation. Proposed additive master destination: `design/identity/masters/rebulu-qa1-concept-v2.png`. Do not overwrite `design/identity/masters/rebulu-concept-initial-v1.png` or the existing Qué Bolas masters. Register actual new lineage/approval only in canonical `design/identity/assets.json` and `PROVENANCE.md`, within root's approved scope, after real output exists. This temporary handoff is not another asset inventory.

Selected route: the existing installed imagegen Images API CLI through the isolated runtime already authorized by project guidance. Explicit controls: `--model gpt-image-2.6-sunburst --quality high --size 1536x1024 --n 1 --background opaque --output-format png --prompt-file prompt.txt --no-augment`. No attachments or edit input. **Complexity omitted; documented API default high, not explicitly submitted or observed.** PNG is opaque and 1536×1024 is 3:2, not 16:9. No extra variant, application dependency, custom SDK runner or upstream-helper change is authorized.

On 2026-11-09 I checked the [official image-prompting guide](https://developers.openai.com/api/docs/guides/image-prompting): it supports Sunburst for detailed/layout-sensitive work and documents default high complexity when omitted. The API also documents quality settings beyond this helper's exposed low/medium/high/auto. QA1 deliberately selects **high**, independently of the director's reasoning effort. I inspected the actual installed helper's relevant argument/validation source; its model prefix acceptance does not prove model entitlement. The producer must still run the nonbillable help/dry-run preflight, compare the exact prompt/settings payload, and retain actual request/response facts. No preflight, live access, billing, model execution or generation is claimed by this brief.

The producer follows the existing private subprocess-only credential validation/loading policy; the director has neither accessed nor loaded credentials. Preserve Codex ChatGPT authentication. Do not change login, expose private state, export a key into a persistent shell or add project dependencies.

If API failure is technical/access-related, reconcile any active invocation and recover output first. Only after terminal failure with no recoverable successful output may the single authorized native fallback run, preserving this direction and prompt and honestly recording exposed-setting differences and unknown server completion/billing. A content/safety refusal is not a route-switch permission. Weak creative output is not a technical failure and authorizes neither fallback nor retry. No blind paid retry or second native attempt; exposed SDK/internal retries remain separately reported if observable. No follow-up revision is included before owner review.

## Exact final production prompt

The file above is the source of truth; copy it byte-for-byte and disable augmentation.

```text
Create an original, bold adult arcade cover illustration: a midnight potion workshop built around a magnificent tilted puzzle rack. Use a landscape 3:2 composition, hand-painted sculptural forms, confident contours and finely finished surfaces.

The rack dominates the middle, its stepped scalloped porcelain frame holding orderly, closely packed rows of repeated cyan diamonds, cobalt hexagons and coral clipped squares. At the bright central focal point, a cyan diamond slides sideways beside matching diamonds while the displaced coral square lifts toward its vacated socket. The aligned cyan run begins breaking into a few large luminous liquid sparks; pieces directly above descend into clearly visible dark gaps. Make this swapping, matching and falling cascade immediately readable, with intact matching silhouettes beside the dissolving edge.

Curve the falling liquid into a broad glass mixing vessel below, creating one sweeping visual rhythm through the scene. Rounded ceramic alcoves, curved brushed-brass channels and a few plain glass vessels establish an inviting, ingenious workshop. Layer a low foreground bench, substantial puzzle rack and softly receding shelves. Keep the action large and central, with comfortable margins and engaging detail across the frame.

Use deep navy atmosphere, saturated cobalt, turquoise and selective coral. Upper-left lamplight gives warm ceramic edges, cool glass refraction and grounded shadows; concentrate the brightest glow at the match. Differentiate satin porcelain, brushed metal and liquid glass. Preserve clear silhouettes at small card size. Keep every surface free of lettering, numerals, logos, signage and pseudo-text; no HUD, characters, rooftop or cannon. Titles will be separate editable text.
```

## Actual inspection and output acceptance gates

Completed now: read the updated role, selected identity/creative/API guidance, approved QA1 checklist and relevant canonical identity/provenance/game boundaries; visually inspected all three requested actual images at original size plus the canonical platform board; verified source image dimensions/modes/byte hashes; inspected helper argument/validator source; checked current official model/settings documentation; directly checked the exact prompt's word count and bytes. This is static art direction, so no behavior tests, RED/GREEN or coverage claim applies. No generation, credential access, repository mutation, Git/GitHub mutation or agent delegation was performed by this director.

The **produced output has not yet been seen**. The following are required observations, not passed checks:

1. At actual 1536×1024, verify a genuinely new opaque PNG and retain original dimensions/mode/bytes/hash, exact prompt and route/model/settings. Inspect all corners and background vessels for lettering, pseudo-text, labels, numerals, logos and accidental HUD. Check every active-piece contour/socket, repeated shape, perspective, shadow and material join. Do not retouch defects silently.
2. Inspect the entire uncropped 3:2 artwork at **320px wide** (about 213px tall) and **288px wide** (192px tall). The matching cyan run and at least one falling piece/dark vacancy must remain recognizable at those actual sizes. The swap should be identifiable through displaced adjacent pieces, not solely an effect ribbon. The vessel and rack must retain different silhouettes, and shelves must recede. Do not call an unintelligible bright splash a cascade pass.
3. In the **390px mobile viewport** and the existing paired desktop proof, render the full 3:2 master with the actual local Montserrat title/status outside the painting. Record actual image CSS dimensions. Keep Rebulú, concept/unavailable meaning and any reviewer navigation readable without horizontal overflow. Inspect the pair side by side: Rebulú must read as swapping/matching/cascading in a warm ceramic interior; Qué Bolas as firing/matching in an open rooftop setting. Shared navy/saturation/finish should connect them without making them interchangeable. Retain and disclose Qué Bolas cabinet pseudo-lettering.
4. Default placement preserves the **whole 3:2 frame**. A forced 16:9/square/portrait crop is not approved by this brief. If another crop is proposed, inspect its actual reduced display and retain that separate result before approval. Do not stretch. Alpha-edge tests are not relevant to the selected opaque master; confirm actual opacity instead.
5. Root obtains independent visual/technical review of the actual result and paired size proofs, then the owner reviews the new Rebulú concept and reused Qué Bolas preview. Local Chromium/emulation is not physical-device/performance or runtime acceptance. Initial brief, production receipt, later director critique, independent review and owner verdict are separately attributed.

Visible failure criteria: generic isolated/glossy tile pile; aligned pieces without recognizable swap/cascade; uniformly packed decorative board with no legible vacancies/falling; action reduced to bloom/confetti; incidental bottle clutter dominating the match; muddy/fused material edges or impossible sockets; illegible matching silhouettes at 288px; copied reference character/board motifs or Qué Bolas rooftop/cannon; accidental text/pseudo-text anywhere; clipped main event/vessel; or a composition that leaves the scene weak and uninviting despite correct tokens. Diagnose the actual failed feature and retain successful strengths. Budget A provides no automatic correction attempt; a focused future revision proposal must wait for the owner's review and any added authorization.

**Next gate:** root retains this completed handoff, the production worker verifies the exact dry-run payload then executes the one approved image job, and the actual output returns for full-size and paired small/mobile inspection. New art remains pending its own owner review and runtime approval. No application/gameplay integration, rules/financial change, release, deployment or final main merge follows.

## Source fingerprints retained at handoff

SHA-256s identify the actual local source bytes inspected (relevant sections where stated), not approval. Official web content is linked above; no invented web-page byte snapshot/hash is claimed.

| Source | SHA-256 | Inspected role |
| --- | --- | --- |
| `AGENTS.md` | `50a14708b79db59162fe385d157501516a172d6cbdcf684db90d9e6912828c03` | Project routing and boundaries |
| `.codex/agents/juegamuchachon-art-director.toml` | `8c17df03d9a081ac5eabe4265987166a2c0a6798cd72484f995364101055cb1d` | Updated configured role source; runtime proof separately retained by root |
| `.agents/skills/juegamuchachon-identity/SKILL.md` | `29a27ebc17e5ddd3c1a3a007ce0929556d1feff2d492cbdfa8f4ef4c71d63616` | Selected project creative authority |
| `.agents/skills/juegamuchachon-identity/references/creative-production.md` | `5ef4e16261a9f28e216f02cb7fca832a54f9d66d1d2bf1a05ff5e125cdd9fecc` | Director-before-production and visual inspection guidance |
| `.agents/skills/juegamuchachon-identity/references/image-api-production.md` | `b6310fec0191ac74940f6ac41a9367ed15fa52ca57581c7f690f23e1b38967a6` | Selected route, settings and bounded fallback |
| `docs/work/spec111/qa1-art-direction-checklist.md` | `ddb00a0c36d14e35cac1065a4e76d50f570c3ffc4d3b682fcb81abba0c41475a` | Actual owner approval and budget A |
| `design/identity/INTEGRATION.md` | `622b8b4e327ffaf51e4cac1401dd0506124e1ec03abd9a97d706892647e399bd` | Canonical integration and approval boundaries |
| `design/identity/GUIDELINES.md` | `0158495c2ee530aef44d0ff78d1c9068612046df05e8d0a89cebd1e9c7083b7c` | Canonical selected A identity; relevant art/shell sections |
| `design/identity/tokens.css` | `4cd113b816c6ee26e80411cf7a343938e768b05db6907080bfd8b1fd19cc7c33` | Canonical palette roles and local font |
| `design/identity/assets.json` | `0380fdf6802690c110903d31cc84c37e51bf0e113fe01c50a127dfd32bc8a4bd` | Per-asset approval and original/export system; relevant records inspected |
| `design/identity/PROVENANCE.md` | `7432a75dc33cf2c81e9942e3adbed28003d8027e1d5bf0aa3ad810c5d2770f07` | Relevant original Rebulú and reused Qué Bolas lineage/approvals |
| `design/identity/references/platform-board.png` | `226474c4ce7291f54658f4ef3e077f8aa53d31f6b3451e4be69a0996bc863e75` | Visually inspected canonical platform identity reference; no attachment |
| `owner-provided richness/action screenshot (779×502 RGBA)` | `9752e861ca1c61284f63167ebef9f914d0af27c2194264fbad46e03e54201183` | Visually inspected owner richness/action reference; no attachment |
| `design/identity/masters/rebulu-concept-initial-v1.png` | `e01323025778d0ce15a8a9b94be276e2dd7bb8818e5303c9c41caa559823ad05` | Visually inspected owner-kept original concept; no edit target |
| `design/identity/masters/que-bolas-api-reference-v2.png` | `2c05633d2d7d46cd3fb41bd9dd491371e31e39be0c1ddf92d530b15a9af5af04` | Visually inspected reused richer sibling preview; no edit target |
| `GLOSSARY.md` | `beac010e9c9db3e5ea3f682bc95191264ccc1052baf26505b683badd2ec8afad` | Confirmed public name and swap/match/cascade premise; relevant entries inspected |
| `docs/agents/games.md` | `7041ec85b92c2f769c0705794fae4d6563b81435618e9774a85a67f3c7eca04a` | Game/platform/financial boundaries |
| `docs/agents/game-clients.md` | `607b7e515687ea2275070199331daa02060e913a27b2e8b7c134895a1ac4a70c` | Frozen Canvas and adaptation boundaries |
| `docs/work/spec97/next-discussions.md` | `d1b47c79c4b39ba8524ad1caf10c96bb2d8eb3b57aebfe1221bc3d7be9ec0bed` | Approved mappings and larger-upgrade ordering |
| `docs/adr/0001-browser-rendered-games.md` | `bdb744fcadfbf822f782f8175b9b772c9e86150ca38b30f59d183f06ed605e45` | Rendering versus server authority |
| `docs/adr/0011-independent-game-releases-and-saved-match-rules.md` | `469fc6bc6f98b3444aa2a90aa61d02207d1bbd7c2b939c50c1953e61fcf2414c` | Independent game releases and saved conditions |
| `docs/specs/project-visual-art-director.md` | `e3b3a6abb66e8c9b5fb227278576eb2fded536aa85128a7c5bb0e80a55fc5a58` | Relevant current scope and prior mechanics-research attribution |
| `installed imagegen skill (active Codex home)` | `681ddb4ad6d06a2acc78a3535b583f8d0c1ea800ecda3d56370d3310fd2cd4ba` | Actual installed imagegen skill; owner-selected CLI route takes precedence |
| `installed shared image-generation workflow (active Codex home)` | `d11aa243c744eb8a761dc135ee9f8a70de29e050c24b8da8278f0f685c1be95b` | Standing selected API route; no credential access |
| `installed imagegen CLI helper (active Codex home)` | `b4345cf835e5b593b97df6bb2b70bda493b8a97eee4cabbc99b2fa57dba9b448` | Relevant installed helper validators and arguments inspected as source only |
