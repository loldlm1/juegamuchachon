# Project art-director tickets

Status: **owner-approved tickets published; primary and independent verification passed**. The owner answered “Looks great!” to the proposed four-ticket granularity and blocking edges. Source: [specification #111](https://github.com/loldlm1/juegamuchachon/issues/111) and its [local mirror](../../specs/project-visual-art-director.md). The four issues are native sub-issues with `ready-for-agent`. Parent body/title/state/labels/comments remain unchanged; the native child relationships are the approved structural additions.

## Published slices

| Ticket | Issue | Blocked by | Complete, verifiable outcome | Primary parent stories |
| --- | --- | --- | --- | --- |
| [T01 — Make the project art-director workflow usable](01-usable-art-direction-workflow.md) | [#112](https://github.com/loldlm1/juegamuchachon/issues/112) | None | Invoke the real configured role and rewritten skill on existing material with correct routing, portable guidance and caller-selected reasoning. | 1–33, 62, 64–65, 71–73 |
| [T02 — Create the initial ¡Qué Bolas! identity concept](02-initial-que-bolas-concept.md) | [#113](https://github.com/loldlm1/juegamuchachon/issues/113) | #112 | One original landscape candidate with actual inspection, independent review, provenance and a handoff pending paired owner review. | 34–35, 38–39, 42–44, 54–60 |
| [T03 — Create the initial Rebulú identity concept](03-initial-rebulu-concept.md) | [#114](https://github.com/loldlm1/juegamuchachon/issues/114) | #112 | One distinct original landscape candidate with the same complete initial-review handoff, independent of T02. | 36–37, 41, 51, 53 |
| [T04 — Resolve owner feedback and finalize the reference-art handoff](04-owner-feedback-and-final-handoff.md) | [#115](https://github.com/loldlm1/juegamuchachon/issues/115) | #113, #114 | Paired owner review, any permitted focused revisions and a final traceable creative-workflow/artwork handoff. | 40, 45–50, 52, 61, 63, 66–70, 74 |

All 74 stories have one primary ticket owner in the [manifest](manifest.json). Shared identity, production, rights, inspection and truthful-review requirements apply to both image tickets even when one carries their primary story mapping. Every slice checks its own deliverable; T04 is the owner-feedback-to-final-output journey, not a bucket for deferred checks.

## Dependency rationale

- T01 is a complete agent-workflow slice, including actual supported invocation and a useful result on existing material. Configuration, skill rewrite, routing, reference portability and validation belong together; separate horizontal setup tickets would not produce a usable creative workflow. No additional application prefactor is necessary.
- T02 and T03 genuinely require T01 because they must exercise the new installed role and rewritten skill. Neither image depends on the other. Shared inventory edits require integration coordination, not a blocking edge.
- T04 requires both initial reviewed candidates so the owner can assess them together and request at most one focused revision per image. Initial-candidate delivery does not confer owner acceptance. The configured workflow and each concept's own evidence must already be complete before T04.
- The graph has four direct edges: T01 → T02, T01 → T03, T02 → T04 and T03 → T04. T01 is the initial frontier; T02 and T03 become parallel work after it. No redundant transitive blocker is needed on T04.

## Preserved scope and validation

Keep the approved identity baseline, other engineering skills, global orchestration and existing game/financial/access contracts. The two concepts remain planned-game reference artwork; no application/catalog integration, full artwork redesign, asset pack, game adaptation, model migration or deployment is delivered here. The larger design upgrade is already scheduled separately in the forward handoff.

Use the owner's confirmed validation seams: actual role/skill trials and launch reasoning evidence, direct configuration/link/provenance checks, real landscape/mobile-card inspection, independent visual review and owner artwork review. No prose tests, new test framework, broad application suite or timing qualification is required solely for these artifacts. Missing required runtime/tool/owner evidence stays pending.

## Approval and next action

Draft validation passed: four issue-template bodies, 30 acceptance criteria, exact single-owner coverage of all 74 stories, four acyclic direct blocking edges, body hashes, local links, formatting and no specific implementation paths/code in issue bodies. Independent review found no material issues in slice completeness, ownership, scope or dependencies. These checks validate the proposed tickets, not implementation of their deliverables.

The owner approved this granularity and all four direct edges. Issues #112–#115 are published OPEN, unassigned and solely `ready-for-agent`, with the exact native parent and dependency relationships. Primary readback verified complete titles/bodies, all direct and reverse edges and unchanged parent content/state/comments. The [publication receipt](publication-verification.json) and [manifest](manifest.json) preserve the actual result and unchanged approved source hashes.

The four local source bodies retain their approved textual T01–T04 blockers. The [published bodies](published-bodies/01-usable-art-direction-workflow.md) retain those descriptions while omitting textual blocker sections from T02–T04 because GitHub owns their native blocking edges. No acceptance criteria were changed.

Independent live publication audit passed with no material issues, confirming the complete published bodies, all direct/reverse relationships, exact child set, unchanged sources and preserved parent content/state/comments. Local publication checks also passed.

The initial frontier is **#112**. After it completes, #113 and #114 can proceed independently; #115 waits for both. Ticket publication is complete. The owner subsequently selected `mattpocock-skills:implement-spec`; follow the [execution record](../../work/spec-111.md) for its authorized integration, commits, actual validation and owner-review state. Final target merge, release and deployment remain separately authorized.
