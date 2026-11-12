# Ticket113 — ¡Qué Bolas! initial reference concept

Implements the initial production slice of [#113](https://github.com/loldlm1/juegamuchachon/issues/113) within [specification111](../../specs/project-visual-art-director.md). The worker handed off the image with owner and independent visual review pending. The subsequent [independent initial-candidate review](review-113.md) passed; **owner review remains pending**. [#115](https://github.com/loldlm1/juegamuchachon/issues/115) owns paired owner feedback and at most one focused revision per image. No revision or extra alternative has been generated.

The clean isolated worker `worker/spec111-113` began at integration `cb33298`, preserving immutable review baseline `28784a19ae3674bd3dc4279b87941b34ac2dc2f6`. The explicit implement-spec authorization permits this scoped routine task commit/local integration; the coordinator alone owns shared execution-record and GitHub changes. The worker merged current integration `e79bce20109965886fbc27f770a7b9f7adc17ec4` before its final validation/commit. No target merge, release or deployment.

## Brief, native direction and tool use

The [proportional brief](evidence/113/brief.md) gives the audience, purpose, landscape/card/mobile presentation, inspected reference roles, material/light/composition and production boundary. **¡Qué Bolas! → Bubbo Bubbo** remains the public/source mapping. Colored-ball shooting/matching is the confirmed premise; the cyan cluster and separate incoming sphere are an illustration metaphor. They select no controls, rules, competitive conditions or runtime geometry.

The worker used the rewritten local [identity skill](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/.agents/skills/juegamuchachon-identity/SKILL.md) and its conditional creative-production guidance, canonical package/tokens/inventory/provenance, and the installed art director's [preliminary concept direction](concept-direction.md). That native combined direction call exceeded its bound before a final handoff; its useful sphere-volume/tension observations are applied here without claiming a completed end-to-end trial. Accepted configured-role/xhigh/max proof remains in [#112](issue-112.md); this ordinary implementation worker is not presented as a separately native-role-loaded director. Paired actual-output workflow review remains #115.

Used the `imagegen` skill and built-in `image_gen__imagegen` for **one successful original raster call**, `transparent_background:false`, with both image-reference arguments omitted. The [exact prompt](evidence/113/prompt.txt) and [generation receipt](evidence/113/generation.json) preserve actual tool arguments, observed start/end, native output lineage and source roles. No tool model, quality setting, price, cost, quota, license or per-call receipt was exposed; none is guessed from agent reasoning. No paid/API/CLI fallback, key, new dependency or local model was used.

The platform board, original Culebreo cover and current Pinta la Zona cover were viewed before production for platform context, right-side hierarchy/navy space and light/material respectively. None was attached to generation or treated as an edit target. The owner infographic/archive remain process references; the infographic was not visually consulted by this worker or attached as a style target. Read-only inspection of the pinned upstream aiming/projectile code and README confirmed mechanical context and the restricted Figma-art boundary. No upstream artwork was viewed, traced or reused.

## Actual artifact and presentation

[Original master](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/masters/que-bolas-concept-master-v1.png): **1672×941 opaque RGB PNG, 1,450,875 bytes**, SHA-256 `9a78e44bce521438591812ad846f527b29c09f38557cb9f051d4edd97a6edb3c`. The repository file is byte-identical to the exact returned native original, which remains intact. [Artifact metadata](evidence/113/artifact.json) records the observed dimensions/format/bytes/hash. No raster editing, resizing, repainting, filter, crop, upscale or regenerated variant changed this master. It is a concept bitmap, not editable vector, runtime art, screenshot, atlas or playable game.

The existing ephemeral Playwright proof helper embeds original bytes and actual canonical tokens/local Montserrat, using only CSS scale/centered 16:9 cropping. Its token/font bytes matched this worktree. Actual browser: Chromium156.0.8078.4 through existing Playwright1.64.1, headless, DPR1. The worker viewed the original using `view_image` at original detail, then both [landscape proof](evidence/113/landscape-proof.png) and [mobile proof](evidence/113/mobile-proof.png). [Size facts](evidence/113/size-proof.json) retain viewport/image geometry and no-overflow observations. The exact public title is editable HTML text outside the raster, with Spanish pending-concept caption.

| Inspected presentation | Actual image display / finding |
| --- | --- |
| Original | 1672×941; navy upper-left, clear cyan triangular focal group and separated incoming sphere; no embedded lettering or interface |
| 1280×1100 browser | Full artwork880×495.25; centered cards320×180 and288×162; complete spherical focal arrangement remains visible |
| 390×844 mobile browser | Full artwork350×196.96875; same320×180/288×162 cards stacked; no horizontal overflow; title/caption wrap naturally |

These are local static browser proofs, not physical-device, application, gameplay, performance or release acceptance. The raster's aspect ratio differs very slightly from16:9; centered cover cropping removes less than one source-pixel row in the tested cards. No master bytes were cropped.

## Producer self-review

- **Recognition/hierarchy:** the three front cyan balls form a compact dominant triangle; the separate incoming cyan ball and two restrained trailing strokes communicate a shot toward the matching group. Cobalt/violet backing spheres and one coral ball stay secondary. The upper-left remains quiet navy. The circle/overlap rhythm is intentionally distinct from Rebulú's planned angular cascade; actual sibling comparison is for paired review.
- **Material/light/finish:** broad highlights consistently face upper left; side reflections and darker contact seams give the spheres weight. Smooth edge finish and limited atmosphere remain clear at card size. No stray generated letters, malformed faces/limbs, unrequested props, HUD or reward imagery are visible.
- **Small-size limitation:** same-color spheres join into a compact cyan mass at288px, though highlights and contact seams preserve its three-part form. The very glossy surface is deliberately simple/abstract; the owner's preference for this expression remains untested.
- **Crop limitation:** the cluster's top/right margins are tight (roughly2%/1% of the original). All tested landscape/card views retain it, but a square/tighter crop or zoom could cut the outer violet sphere. Keep the whole16:9 composition and separate native title; do not infer untested crop approval. No regeneration is justified before owner feedback.

## Actual verification — 2026-11-08

Used `ecc:tdd-workflow` as the sole implementation/test provider, explicitly replacing delegated Matt TDD, and applied `ecc:verification-loop` proportionally. This ticket adds artwork, documentation and metadata only; executable behavior is unchanged. RED/GREEN/refactor, line/branch coverage and build/type/lint/application/performance suites are **not applicable**. No tests asserting prose, extra checkpoint commits, production browser code or new test machinery were introduced.

The [machine-readable direct-check receipt](evidence/113/validation.json) retains actual counts and artifact fingerprints.

| Direct check | Actual result |
| --- | --- |
| Original/copy bytes and PIL decode/metadata/hash | PASS: native copy byte-identical; decoded1672×941 RGB PNG; inventory/artifact/generation facts agree |
| JSON parse and canonical inventory | PASS: all evidence JSON parses;46 inventory paths resolve; existing45 asset records and all non-assets root fields unchanged; one additive pending concept record |
| Actual browser size proofs | PASS: original decodes in both viewports; no horizontal overflow; sizes above; source master hash unchanged before/after |
| Proof source bytes | PASS: canonical token/font bytes match worker checkout; ephemeral helper SHA-256 retained in generation receipt |
| Local Markdown references and new inventory evidence path | PASS:67 local Markdown links and the new inventory evidence path resolve from their containing files; external links are source attribution, not claimed network availability checks |
| Scope/newline/secret-pattern/diff checks | PASS: scoped art/provenance/evidence only, LF/final newlines, no credential findings, `git diff --check` clean |

[Canonical inventory](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/assets.json) and [provenance](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/design/identity/PROVENANCE.md) add the exact master and pending status without changing existing approvals. Current marks, Montserrat, token values, application/catalog availability, game code and financial/access contracts remain unchanged. No shared execution record was edited by the worker.

Next gate: present both independently reviewed initial concepts for owner feedback under #115. The [independent receipt](review-113.md) records this candidate's integration and remaining limits; required paired-workflow and owner evidence remain pending.
