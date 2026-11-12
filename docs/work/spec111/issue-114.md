# Ticket 114 — initial Rebulú concept

Status: one initial candidate produced, locally inspected and [independently reviewed](review-114.md), pending owner review. [Approved ticket](../../tickets/project-visual-art-director/03-initial-rebulu-concept.md), [specification](../../specs/project-visual-art-director.md) and [execution record](../spec-111.md) own scope. The coordinator owns shared record/GitHub writes. The production evidence below retains its historical worker-handoff state.

## Brief and production boundary

Rebulú is the planned Puzzling Potions adaptation: swap pieces, combine three or more and trigger cascades. The approved discussion's inspected source snapshot supports that premise; no screenshot, restricted Figma artwork or upstream fantasy theme is an input. This original opaque landscape illustration lets the adult arcade audience recognize angular repeated pieces and a cascade in a small card. It is neither working UI nor a playable game, runtime asset, released identifier or a claim about selected modes, powers, stakes, scoring or availability.

Apply the configured director's preliminary **angular cadence of pieces and cascades**, coherent light and clear navy space from [concept direction](concept-direction.md). That native combined direction invocation exceeded its bound before a final handoff; it remains incomplete. This ordinary implementation worker is not claimed to be a native configured-role invocation. The accepted #112 native role/effort evidence remains attributed to that trial; paired end-to-end review belongs to #115.

The proportional production choice is a compact diagonal of thick beveled enamel tiles: three repeated cyan diamonds as the focal group, with lower-contrast coral clipped squares and cobalt hexagons supporting depth. Broad faces, narrow bevels, one cool-white light from upper left, coherent navy side planes and restrained highlights protect silhouettes at 320px/288px widths. Keep the upper-left navy region quiet for a separate editable Rebulú title. This angular treatment deliberately differs from ¡Qué Bolas!'s spherical premise. It does not require new characters or impose runtime piece designs.

Canonical [tokens](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/tokens.css), [guide](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/GUIDELINES.md), [integration index](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/INTEGRATION.md), [inventory](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/assets.json) and [provenance](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/PROVENANCE.md) were read. Keep the shared navy surfaces, Montserrat and current marks unchanged; yellow remains available for the platform's primary action. The palette values in the prompt reference existing roles, not a second token system. The original raster has no lettering or marks. Proof headings use retained local Montserrat and canonical tokens, outside the raster.

## Reference roles and generation

Visually inspected before generation with the native image viewer:

| Reference | Role and bounded observation | Attached to generation |
| --- | --- | --- |
| Platform board, `design/identity/references/platform-board.png` | Existing platform identity: vivid finish, welcoming character and strong hierarchy. Canonical tokens take precedence over board swatches. No mascot/mark is copied or redrawn. | No |
| `design/identity/masters/culebreo-cover-master-v1.png` | Existing cover composition/material: dominant right-hand subject, controlled dimensional light and open navy upper-left area. No snake, food or arena is copied. | No |
| `design/identity/masters/pinta-la-zona-cover-master-v2.png` | Existing faceted illustration: separated large planes and quiet navy support. No character, face or landscape is copied. | No |
| [Owner production infographic](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/.agents/skills/juegamuchachon-identity/references/owner-visual-production.jpg) | Process reference for brief, coherent production, inspection and handoff only. Its visual appearance is not the target. | No |

The project identity skill, relevant creative-production reference, configured art-director instructions and built-in imagegen skill were read. The native `image_gen__imagegen` completed one initial call with `transparent_background:false`, no image-reference parameters and no edit target. [Exact prompt](evidence/114/prompt.txt) was passed with its final newline trimmed; its file/parameter hashes and reference fingerprints are retained in the [generation receipt](evidence/114/generation.json). No retries, revision, alternate, paid API/CLI fallback, local model, dependency or export machinery was used. The tool exposed no model identifier, price, remaining quota or rights receipt; none is inferred from reasoning effort.

The selected [original concept](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/masters/rebulu-concept-initial-v1.png) is 1672×941 opaque RGB PNG with no alpha channel, 1,419,020 bytes, SHA-256 `e01323025778d0ce15a8a9b94be276e2dd7bb8818e5303c9c41caa559823ad05`. `cmp` and SHA-256 established a byte-identical repository copy of the exact returned native output, which remains in its native generated-images directory. No resizing, editing, filtering or recompression was performed. [Inventory](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/assets.json) adds only this pending candidate; all pre-existing asset entries and approvals remain unchanged.

## Inspection and verification

Viewed the exact original at original resolution through `view_image`, then viewed both complete [landscape](evidence/114/landscape-proof.png) and [mobile](evidence/114/mobile-proof.png) browser captures. The nine tiles retain clean closed silhouettes, consistent thickness and upper-left edge highlights; cyan diamonds dominate while clipped coral squares and blue hexagons retain recognizable repeated families. There is no visible lettering, character, UI, borrowed fantasy prop, power or stake. Dark side planes and occlusion agree; no malformed or fused shape was observed. This is a deliberately simpler geometric concept than the character-led existing covers.

At 320×180 and 288×162 CSS px the three cyan silhouettes remain readable and the nine-piece rhythm survives. The upper-left navy area is quiet, with no bright streak or detail competing with future editable type. The lower-left coral piece starts inside the left third, so that lower region is not uniformly text-safe: use the upper-left space. A long diagonal grouping suggests repetition/cascade, but the lower pieces sit on a shared ground shadow and read partly as a stack. Dynamic swapping/cascade is a visual metaphor, not an illustrated instruction; the owner can judge whether the reserved single focused revision should strengthen energy. No regeneration was done to resolve taste before feedback.

The existing ephemeral `/tmp/jm-spec111-card-proof.mjs` embeds original bytes and unchanged canonical tokens/local Montserrat. Actual command: `env -u DISPLAY -u WAYLAND_DISPLAY node /tmp/jm-spec111-card-proof.mjs design/identity/masters/rebulu-concept-initial-v1.png docs/work/spec111/evidence/114 'Rebulú'`. Existing Playwright 1.64.1 launched headless Chromium 156.0.8078.4. [Size facts](evidence/114/size-proof.json) record 1280×1100 and 390×844 viewport/DPR1, wide displays 880×495.25 and 350×196.96875, and both exact card dimensions in each view. All images decoded and neither view overflowed horizontally. The card uses centered `object-fit:cover` at 16:9; the master ratio differs by under 0.1%, so this establishes near-full landscape card survival, not arbitrary portrait crops. The master hash remained unchanged. Local browser proof establishes no physical-device, touch, frame-rate or sustained-performance acceptance.

Static artwork/documentation metadata receives direct artifact, provenance and local-link checks. `ecc:tdd-workflow` is the sole selected implementation/test provider, explicitly replacing delegated Matt TDD; no behavior changes exist here, so intended RED/GREEN/refactor and code coverage are not applicable. No prose assertion tests or checkpoint commits are introduced. Root `package.json` identifies npm 11.13.0 and existing Playwright 1.64.1; no production browser/test machinery was added.

Applied `ecc:verification-loop` to the actual changed surfaces. [Direct-check evidence](evidence/114/validation.json) records the results and environment:

| Actual check | Result and limit |
| --- | --- |
| ImageMagick `identify`, direct PNG header read, byte count, SHA-256 and native/repository `cmp` | PASS: 1672×941, 8-bit RGB PNG/no alpha, opaque; selected copy exactly matches the untouched native original. |
| JSON parse, all current inventory files/bytes/hashes/source paths, prompt parameter/file and consulted reference/proof fingerprints | PASS: 46 assets checked, 45 prior entries and every other inventory field unchanged; unchanged historical GitHub source URLs remain references, not local files or newly fetched sources. |
| Actual original, complete desktop/mobile proofs and decoded card dimensions | PASS for local inspection/size/crop; strengths and the restrained-cascade limitation are recorded above. No target/device/performance claim. |
| Receipt/new provenance links, LF/final newline and credential-pattern/diff review | PASS: all new local links resolve; no credential value or scope drift observed. The validation file records the link count. |
| `git diff --check` | PASS. Existing marks, Montserrat, tokens, approved masters/exports, application/game/catalog code, dependencies and shared execution record have no worker change. |
| Build, types, behavior tests and coverage | Not applicable to this static concept/metadata scope. No result or coverage percentage is fabricated. |

An initial direct inventory check stopped because it treated an unchanged historical GitHub source URL as a local path. Corrected URL handling passed; this was validation setup, not an artifact defect or intended behavior RED.

## Continuity and next gate

Worker `worker/spec111-114` started clean at integrated accepted #112/direction tip `cb332987bf11bb9b2e32d6a8a4820881e3f16f82`. Immutable parent review baseline remains `28784a19ae3674bd3dc4279b87941b34ac2dc2f6`. Routine scoped task commit/local integration is authorized by the owner's explicit implement-spec invocation; no target merge, release or deployment is authorized. Unrelated work remains preserved.

Before final handoff, merged current integration tip `e79bce20109965886fbc27f770a7b9f7adc17ec4` by fast-forward and reran affected direct checks successfully. That integration update changed only the coordinator's shared execution record; this worker did not edit it. The only shared artwork metadata edits append this pending candidate and its provenance, ready for normal merge coordination with the independent ¡Qué Bolas! ticket.

Current handoff: [independent review and integration](review-114.md) accepted this initial candidate for paired owner feedback. #115 still owns the paired end-to-end review, owner approval and any owner-authorized focused revision. No additional image will be produced before that feedback.
