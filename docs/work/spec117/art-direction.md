# Spec117 — functional native Pixi art direction

Upfront handoff for T01/#118 and later T08/#125, retained before visual production. This is direction for simple original programmatic geometry, not implemented UI, new artwork approval or playable-game acceptance.

Launch: `/root/spec117_native_direction`, dispatched by `/root` as the actual project `juegamuchachon-art-director`, current model preserved and caller-selected `xhigh`. These are the received launch facts; root retains the native launch receipt. Reasoning effort implies no image-generator setting or visual-quality result.

## Purpose, inspected references and limits

Make finite solo Práctica immediately understandable for the adult arcade audience. Rebulú is first; ¡Qué Bolas! follows T07. The authorized increment includes original native pieces/balls, a simple cannon, current platform styling and essential feedback. Zero raster jobs, edits, variants, credits or sound work are allocated. The larger standalone art upgrade and later reviewed-design binding remain separate.

Actually inspected:

- Checkout `AGENTS.md`, `.agents/skills/juegamuchachon-identity/SKILL.md`, relevant brief/medium/review/handoff sections of `references/creative-production.md`; `design/identity/INTEGRATION.md`, `GUIDELINES.md`, `tokens.css`, relevant practice/catalog `COPY.md` and `STATES.md` families, `review.html`, and relevant `assets.json`/`PROVENANCE.md` records. Preserve design0.2.0 A · Ilustración viva, existing marks, local Montserrat, navy surfaces, yellow primary actions and visible focus. No excluded ECC frontend/design skill was invoked.
- Original-detail visual inspection of `design/identity/masters/rebulu-qa1-concept-v2.png` and `masters/que-bolas-api-reference-v2.png`. Rebulú's repeated contrasting shapes and falling gap clearly suggest matching/cascade; ¡Qué Bolas!'s circular field, pivoted cannon and shot path establish shooting/detachment. Carry those actions into new geometry. Do not copy or trace their illustration, workshop/rooftop, launcher, materials or decoration. Both PNGs are owner-kept **reference concepts**, `productionUse:false`, with approval in `docs/work/spec111/qa1/owner-feedback.json`; they are not runtime sprites/backgrounds.
- `design/identity/practice.html`/`practice.css` and its actual HTTP specimen at 1280×800 (instructions/focused heading) and 390×844 (active scene). Its compact header, calm HUD, stable navy text areas and separated menu/controls give useful continuity. Computed body font was Montserrat. A preliminary file-URL load lacked module drawing; HTTP rendered the scene. A later reviewer-index HTTP navigation failed with connection refused; no successful rendering of that index is claimed. These were reference inspections, not new-game QA.
- `docs/specs/pixi-puzzle-game-adaptations.md`, T01/#118, T08/#125, `docs/agents/games.md`, `game-clients.md`, relevant glossary definitions, ADR0001/0004/0011 and `docs/work/spec97/next-discussions.md`. Preserve solo practice without bots, independent game releases, renderer/authority separation, finite endings and no entrada/prize/wallet/ranking effects. Do not transplant Culebreo's mechanics or copy.
- [Upstream Match3Config.ts at research revision83b46762](https://raw.githubusercontent.com/pixijs/open-games/83b46762a5572430a94c01091353d0fa3d9909a4/puzzling-potions/src/match3/Match3Config.ts): nine rows, seven columns, four/five/six ordinary types and four special keys. This is research evidence, not the final import pin. Confirm effect handlers at the selected imported revision before binding special glyphs. Creation-match orientation does not establish a clearer's effect.

Only this external handoff is owned/edited by the director. Application, guidance, tokens, inventory and provenance remain with root/the assigned workers. Reuse accepted `exports/wordmark.svg`, `exports/compact-mark.svg` and retained `fonts/montserrat.woff2` through established paths/notices; no new mark or mascot variant.

## Chosen visual direction and family

**Rebulú: stamped puzzle counters.** A square-on upright field of distinct silhouettes makes adjacent swaps and the ensuing orderly fall satisfying and readable. Each counter has a solid matte face, crisp perimeter, large central stamp, small upper-left edge light and slight lower shadow. The memorable feature is the mix of silhouettes resolving into a cascade.

**¡Qué Bolas!: a clean shot through a hanging field.** Keep circular balls, a visible aiming axis, a bottom-center pivoted cannon and unsupported groups visibly releasing. Share the counter/stamp craft and platform shell; retain this game's different composition and action. Its invitation is the prospect of one precise shot releasing a cluster.

No texture, reflective scenery, halo or idle pulse is needed. Native minimalism is intentional. Draw original paths; do not import/vectorize referenced or upstream art. Keep shadows/highlights within the footprint so adjacent objects remain separated.

Use the following stable Rebulú mapping. Source keys identify mechanics, not imported art. References to canonical tokens are native drawing choices, not new tokens/a second palette registry; semantic UI roles stay intact. Silhouette and stamp are mandatory, hue supplemental.

| Type/source key | Outer silhouette | Central native stamp | Face token |
| --- | --- | --- | --- |
| 1 `piece-dragon` | Soft-corner diamond | Small solid diamond | `--color-cyan` |
| 2 `piece-frog` | Regular hexagon | Three short upright bars | `--color-blue` |
| 3 `piece-newt` | Rounded square | Diagonal X | `--color-danger` |
| 4 `piece-snake` | Circle | Dot in an open ring | `--color-text` |
| 5 `piece-spider` | Soft-tip upright triangle | Upward chevron | `--color-muted` |
| 6 `piece-yeti` | Broad blunt four-arm cross | Small central square | `--color-border` |

Types1–4 form stage1; type5 joins future refills in stage2; type6 in stage3. Never recolor/reassign existing pieces when stage changes. Do not present T03's exact timing as delivered during T01.

Fit silhouettes within roughly 76–82% of a cell, equalizing perceived mass. Keep a continuous readable perimeter, particularly around blue/slate on navy. Use dark canonical action ink for stamps on light/cyan/coral, soft white on blue/slate; measure actual contrast. Pale types require strong silhouette/stamp separation, not close tones alone.

For ¡Qué Bolas!, map only its actual ordinary identities to this ordered fill/stamp family, with **all outer silhouettes circular**. Use large stamps so matching groups remain unambiguous without hue. Do not transplant Rebulú's phase/type schedule or add types to fill the table. Return an actual source count exceeding this family before inventing another palette.

## Specials and essential action

Rebulú specials: dark octagonal counters, strong soft-white border, white effect glyph; distinct from ordinary counters. If source mechanics retain an ordinary identity on a special, use a small consistent inset badge; do not invent one.

| Source key | Glyph | Effect to confirm in imported handler |
| --- | --- | --- |
| `special-row` | Horizontal double arrow | Handler-defined row clear |
| `special-column` | Vertical double arrow | Handler-defined column clear |
| `special-blast` | Dot with four radiating wedges | Local blast; do not invent radius |
| `special-colour` | Open ring with four surrounding dots | Type/color clear; do not imply universal-board clear |

Enum→actual effect→glyph is a validation gate. A vertical four-match may create a row clearer under source semantics; the symbol depicts activation. Explain actual powers nearby in concise Spanish rather than relying on tiny glyphs.

Rebulú board: complete **7 columns × 9 rows**, canonical canvas background, quiet surface wells, simple border frame, subordinate grid. Selected piece has persistent brackets/double outline with a dark gap, distinct from keyboard focus and hover. Show legal swaps, invalid return, match confirmation, disappearance, gravity/refill and cascade in causal order. Invalid swap: “Ese intercambio no forma una combinación.” Use stable “Cascada ×N” from actual resolution data. Deadboard recovery: “Reorganizando el tablero…”; no reward cue or invented points/time. No perspective or crop that hides cells.

¡Qué Bolas!: preserve actual board/ball geometry and anchors. Cannon = dark base with pale perimeter, one blue barrel and a visible muzzle, rotated about its actual pivot. Keep loaded ball visible; label a legitimate revealed preview “Siguiente” only if supplied. Sparse dashed aiming guide must match supported prediction, without implying unimplemented multi-bounce accuracy. Make accepted shot travel, cluster release and unsupported-group separation visible; decorative falls/bounces never decide points.

Danger line: coral dashes plus fixed endpoint markers and “Línea de peligro”, above the cannon and distinct from aim/background. Attached/static balls crossing it end active play under selected rules; detached scoring falls do not. Later competitive early-loss copy: “Tu juego terminó · {n} puntos” and “La partida sigue. Puedes seguir la clasificación.” It implies no last place or financial loss.

¡Qué Bolas! specials remain circular, with dark face/white double perimeter: compact burst/fuse (“Bomba”), horizontal double arrow (“Limpiafila”), six-arm snowflake (“Congelación”). Confirm retained handlers and names. Freeze shows “Descenso congelado” plus snowflake/stable edge cue, while shared match/stage time continues. Do not describe board-generated powers as combo-earned.

## HUD, controls, responsive behavior and motion

Keep header, HUD, instructions, menus, error and ending in native DOM text/controls using local Montserrat. Pixi labels may support effects but cannot be the only accessible state. Exact names stay editable: “Rebulú”, “¡Qué Bolas!”. Header names game + “Práctica” and offers “Menú”. HUD shows “Puntos”, actual “Tiempo”, and “Etapa 1 de 3” when implemented, on stable navy. No finance panel in practice.

Practice copy: “Práctica a solas en tu navegador. Sin entrada, premios ni cambios en tus chapitas o ranking.” Useful states/actions: “Preparando práctica…”, “Empezar práctica”, “Volver al juego”, “Práctica terminada”, “{n} puntos”, “Volver a practicar”, “Salir de práctica”, “No pudimos iniciar la práctica”, “Volver a intentar”. Use “Terminando la jugada…” when input is closed while an accepted action resolves. Menu text must reflect actual timing; never imply competitive pause. Later connection/standings use established platform states and “Neto provisional”.

Support the actual implemented pointer/touch route and explain it honestly. Rebulú: tap two adjacent pieces and/or swipe; a coherent keyboard route uses arrows for a visible cell cursor, Enter/Space to select/request the adjacent swap, Escape to cancel. Keep selected piece, hover and focus distinguishable. ¡Qué Bolas!: actual pointer/touch aim/fire, with supported keyboard aim/fire or labelled DOM controls. One deliberate action produces one shot; a menu click must not fire.

DOM controls have 44×44px minimum targets and 3px canonical visible focus. Keep a keyboard-accessible game route, useful selected-cell/type description where practical and concise live state without frame-by-frame announcements. Reuse established dialog focus, Escape, scroll and return-focus behavior. Error/end must leave retry/restart/exit reachable.

Center the whole board; never crop required rows, cannon or controls. Aim for ≥44px Rebulú cells where feasible: at 320px, a 308px interior plus thin frame fits with small game-only gutters; prose retains normal insets. Cap size on wide screens and place HUD/instructions above or alongside. Short landscape may scroll vertically; preserve reachability, safe areas and browser zoom. Do not shrink only the glyphs. Emulation cannot establish physical touch comfort.

Reduced motion removes idle pulse, shake, long trails, particles and decorative bounce. Preserve action information with brief fades/position changes and stable labels. Selection/focus remain visible with animation off. Presentation changes never modify input cadence, score, authority, deadline or clock. No audio is required.

## Exact native production brief

> Build Rebulú's first functional Pixi scene as a complete upright seven-column, nine-row grid of original stamped counters, using the stable six silhouette/stamp/token mappings and distinct octagonal specials above. Keep faces matte and crisp with a small upper-left edge light and lower shadow on quiet canonical navy wells. Show adjacent swap, acceptance/rejection, match, gravity, refill and cascade causally. Follow actual implemented type/phase rules without recoloring existing pieces. Confirm special glyphs against imported effect handlers, never creation orientation. Preserve the existing platform marks, local Montserrat, yellow primary DOM actions, visible focus and honest Spanish states. Keep the full board/controls reachable at narrow/landscape sizes, supported pointer/touch and keyboard routes understandable, reduced motion useful, and finite ending/restart/exit clean. Separate native drawing/animation from logical mechanics, scoring and lifecycle. Use no raster, upstream art/font/audio, traced concept or concept PNG at runtime. Retain editable programmatic geometry and required code attribution. For later ¡Qué Bolas!, reuse only this craft/shell: circular stamped balls, actual board geometry, a simple bottom-center pivoted cannon, perceptible accepted shot and cluster detachment, legitimate revealed previews and a labelled danger line. Preserve its actual bomb/row/freeze effects; do not transplant Rebulú's rules/type schedule. Return material identity, medium, layout or special-meaning changes to the director before production.

## Actual checks, next gate and acceptance criteria

The direction is checked against the inspected sources, scoped per-asset approval and existing practice specimen. **No new-game output exists yet**: no new-game visual approval, contrast result, functional/device/performance acceptance is claimed. Record original native geometry/code lineage in existing spec117 evidence, not a new artwork/palette registry. Any future selected exports use the canonical inventory/provenance. Code notices do not clear source-game art.

Root passes this retained handoff and relevant canonical sources to the T01 worker **before visual production**. At the first real scene, inspect normal size, 1280×800, 390×844, 320px narrow, 844×390 landscape, visible focus and reduced motion. Check:

1. Rebulú clearly reads as swap/match/cascade; ¡Qué Bolas! as aim/shoot/detach. They remain distinct and inviting through action/composition rather than borrowed decoration.
2. Every ordinary identity survives the smallest display size and still/grayscale inspection. Pale identities do not merge; blue/slate outlines remain visible. Specials cannot resemble ordinary counters or misstate their effect.
3. Measure actual rendered contrast: normal text ≥4.5:1, large text ≥3:1, meaningful controls/outlines/focus ≥3:1 where applicable. Keep text/state off busy moving content.
4. Inspect real legal/invalid swaps, fall/refill/cascade, specials, finite ending and restart/exit/remount. T03 owns exact phase/scoring/deadboard completion. At T08 inspect real aim/shot, cluster release, detached fall and powers; T09 owns exact timed/loss/cutoff completion. Animations alone prove none of these rules.
5. No required row, cannon, danger label, menu/action or long Spanish state is clipped. Supported input, focus, selection and recovery remain usable with reduced motion. Old scenes cannot react after disposal.
6. Error/retry/exit and ending are honest; drawing cannot choose scores, finance, competitive time or private generation. Practice remains isolated from admission, results, wallets and ranking.

Use existing short scoped checks. Return observed defects with focused corrections; later critique cannot replace this upfront direction. Broader art, final design binding, owner acceptance, physical-device/native-capacity evidence and every deployment remain separate gates.
