# Design 0.2.0 ticket breakdown

Status: **owner-approved tickets published; primary and independent live verification passed** under the explicitly selected `mattpocock-skills:to-tickets`. All 12 issues **#84–#95** are native children of [specification #83](https://github.com/loldlm1/juegamuchachon/issues/83), with `ready-for-agent` and the 18 approved native blocking edges. The parent content/state/comments were preserved during publication. The owner subsequently selected implementation; follow the execution handoff below.

The published breakdown contains **12 demoable slices**, **18 direct blocking edges** and coverage of all **140 specification stories**. T-keys retain the approved review identifiers beside actual canonical GitHub issue numbers. The [manifest](manifest.json) records approved source hashes, story mappings, observed parent state and publication evidence; the [verification receipt](publication-verification.json) records actual checks.

## Published slices

| Key | GitHub issue | Approved source body | Direct blockers | Demoable result |
| --- | --- | --- | --- | --- |
| T01 | [#84](https://github.com/loldlm1/juegamuchachon/issues/84) | [Choose the visual treatment through catalog and arena samples](01-treatment-selection.md) | None | Two actual catalog/arena treatments, reusable selected shell and revision-linked owner selection before expansion. |
| T02 | [#85](https://github.com/loldlm1/juegamuchachon/issues/85) | [Refine Culebreo through Práctica and item artwork](02-culebreo-practice-and-items.md) | [#84](https://github.com/loldlm1/juegamuchachon/issues/84) | Complete practice presentation, expanded current gameplay/HUD/control art and separately labeled future item/cosmetic concepts. |
| T03 | [#86](https://github.com/loldlm1/juegamuchachon/issues/86) | [Explore Culebreo through the animated catalog and game view](03-animated-catalog.md) | [#85](https://github.com/loldlm1/juegamuchachon/issues/85) | Simplified catalog/detail actions and one local animated preview with full pause/suspension/static/failure lifecycle, consuming the actual expanded art. |
| T04 | [#87](https://github.com/loldlm1/juegamuchachon/issues/87) | [Choose rooms and follow a named lobby](04-rooms-and-lobby.md) | [#84](https://github.com/loldlm1/juegamuchachon/issues/84) | Conditions-before-reservation, revised room diagrams/badges and named readiness/connection/rejoin/release states with proposed read-contract evidence. |
| T05 | [#88](https://github.com/loldlm1/juegamuchachon/issues/88) | [Follow competition through reconnect and a pending result](05-competition.md) | [#85](https://github.com/loldlm1/juegamuchachon/issues/85) | Revised connecting/active/menu/reconnect/ended presentation and truthful pending-receipt transition using the completed game art. |
| T06 | [#89](https://github.com/loldlm1/juegamuchachon/issues/89) | [Understand result receipts and financial outcomes](06-result-receipts.md) | [#84](https://github.com/loldlm1/juegamuchachon/issues/84) | Exact entry/prize/net receipts, ties/zero/partial recovery and distinct pending/review/interruption-refund outcomes. |
| T07 | [#90](https://github.com/loldlm1/juegamuchachon/issues/90) | [Review account access and recovery](07-account-access.md) | [#84](https://github.com/loldlm1/juegamuchachon/issues/84) | Connected fictitious registration/login/verification/recovery/settings interactions preserving actual consent and access meaning. |
| T08 | [#91](https://github.com/loldlm1/juegamuchachon/issues/91) | [Review simulated chapitas and activity](08-chapitas-and-activity.md) | [#84](https://github.com/loldlm1/juegamuchachon/issues/84) | Exact simulated balances/requests/history and useful pending/failure/completeness recovery, with source-backed wallet/payment mappings. |
| T09 | [#92](https://github.com/loldlm1/juegamuchachon/issues/92) | [Read net ranking and own results with efficient refresh](09-ranking-and-refresh.md) | [#84](https://github.com/loldlm1/juegamuchachon/issues/84) | Selected game/period public positive-full-net list, complete X/Y, truthful own results and coherent efficient synthetic read/refresh/recovery behavior. |
| T10 | [#93](https://github.com/loldlm1/juegamuchachon/issues/93) | [Review the two future-game catalog concepts](10-future-game-concepts.md) | [#84](https://github.com/loldlm1/juegamuchachon/issues/84) | Original revised static Corredera/Pinta la Zona covers/backgrounds/titles and usable unavailable-concept journeys. |
| T11 | [#94](https://github.com/loldlm1/juegamuchachon/issues/94) | [Measure revised Culebreo artwork and preview costs](11-rendering-evidence.md) | [#86](https://github.com/loldlm1/juegamuchachon/issues/86) | Matched actual art/preview load/draw evidence, retained failed attempts and honest local versus physical-target limits. |
| T12 | [#95](https://github.com/loldlm1/juegamuchachon/issues/95) | [Complete the portable agent handoff and local package acceptance](12-portable-handoff-and-acceptance.md) | [#87](https://github.com/loldlm1/juegamuchachon/issues/87), [#88](https://github.com/loldlm1/juegamuchachon/issues/88), [#89](https://github.com/loldlm1/juegamuchachon/issues/89), [#90](https://github.com/loldlm1/juegamuchachon/issues/90), [#91](https://github.com/loldlm1/juegamuchachon/issues/91), [#92](https://github.com/loldlm1/juegamuchachon/issues/92), [#93](https://github.com/loldlm1/juegamuchachon/issues/93), [#94](https://github.com/loldlm1/juegamuchachon/issues/94) | Assembled journeys/detail-ranking context, portable complete evidence handoff, verified one-package cleanup and actual local owner acceptance with target gaps separate. |

## Dependency graph and frontier

```mermaid
flowchart TD
    T01["T01 / #84: actual treatment selection"]
    T02["T02 / #85: practice + game/item art"]
    T03["T03 / #86: animated catalog + detail"]
    T04["T04 / #87: rooms + named lobby"]
    T05["T05 / #88: competition"]
    T06["T06 / #89: result receipts"]
    T07["T07 / #90: accounts"]
    T08["T08 / #91: chapitas + activity"]
    T09["T09 / #92: ranking + refresh"]
    T10["T10 / #93: future static concepts"]
    T11["T11 / #94: matched art/preview costs"]
    T12["T12 / #95: assembled handoff + local acceptance"]
    T01 --> T02
    T02 --> T03
    T01 --> T04
    T02 --> T05
    T01 --> T06
    T01 --> T07
    T01 --> T08
    T01 --> T09
    T01 --> T10
    T03 --> T11
    T04 --> T12
    T05 --> T12
    T06 --> T12
    T07 --> T12
    T08 --> T12
    T09 --> T12
    T10 --> T12
    T11 --> T12
```

Initial frontier: **[T01 / #84](https://github.com/loldlm1/juegamuchachon/issues/84)**. Its actual owner treatment selection is a real gate, distinct from approving this breakdown. After T01, T02/T04/T06/T07/T08/T09/T10 can proceed independently. T03 and T05 consume T02's actual expanded art; T11 measures the actual preview completed in T03. T12 joins all branches. Adding T01/T02/T03 as direct T12 blockers would be redundant.

## Why these slices

- The existing standalone identity review, local presentation modules and pinned browser/measurement seams already support this work. No speculative prefactor or application schema/API foundation is needed. Each slice crosses the relevant artwork, UI interaction, copy/state/data mapping, evidence and verification roles inside the selected standalone scope.
- T01 makes both treatments visible in real catalog/arena samples and records actual selection. It is not an unreviewable horizontal token/art/tooling foundation. T02 expands the gameplay kit through a complete Práctica journey, so no isolated asset-library slice leaves its usability unproven.
- T03 deliberately waits for the completed expanded gameplay art. Starting preview scaffolding earlier would leave asset replacement and retesting to another slice. T05 can use that same art independently of catalog, room or receipt cosmetic completion.
- T03 owns shared-platform imagery, Culebreo's cover/catalog-background/static fallback, catalog copy and the animated catalog/detail presentation. T04 owns room diagrams/badges. T02 owns the arena background and future magnet/bolt/crown/cosmetic sheet; T02/T05 own the relevant HUD/control presentation. T10 owns the two static future-game identities.
- Result receipts and ranking are separate: the new selected ranking introduces a coherent population/snapshot/refresh invariant beyond receipt styling. T09 keeps that invariant together, including own results and error/race handling, using the existing bounded data specimen seam rather than separate arithmetic and networking layers.
- Each family maintains usable existing local destinations while independently revised siblings progress. T12 explicitly assembles T09's completed ranking/participation/own-result presentation into T03's detail context. No final provisional destination or silently missing game-detail ranking is allowed.
- T11 is a complete executable reviewer journey over actual selected art/preview, with measurements and interpreted limits. It needs neither account nor wallet nor competitive presentation completion. T12 reconciles already-complete family evidence; it does not become a deferred horizontal copy, test, accessibility or backend-investigation batch.

## Duties owned by every applicable slice

Each visible slice owns its actual artwork/components, direct Spanish, meaningful local interactions, relevant loading/empty/error/partial/success/unavailable states, long-content responsive/accessibility checks, local browser/resource evidence, current inventory/provenance and reference-safe cleanup. Use ECC RED/GREEN/refactor for meaningful behavior through the existing highest applicable seam; prose and evidence tables receive direct validation instead of tests asserting paragraphs. Record actual results, source revision, coverage and limits without inventing successor passes or confusing V8 ranges with line/branch coverage.

Each selected journey also owns its integration evidence as it is built: intended meaning/action, reusable assets/components, source revision and exact location, supported capability, required addition versus optional improvement/unknown, affected contract and data/event/unit/scope/cohort/freshness/recovery meaning, and future validation scenarios. T12 reconciles complete family records and all 140 stories. No application backend is implemented merely because its gap is documented.

T01's representative selection, subsequent revised-family reviews and T12's actual package acceptance remain distinct. Expanded-family pending review does not prevent downstream use of completed candidate art; all review statuses remain truthful and final local acceptance must identify the delivered revision. Do not start visual expansion before actual T01 selection or turn a human wait into automatic approval.

Preserve current access/consent, finite matches, authoritative simulation, saved conditions, exact money, once-only settlement/recovery, browser-local Práctica and unavailable future-game meanings. All samples remain synthetic; no Phoenix integration, schema/API change, live account/mail/payment/game action, new powers/full cosmetics, real Bs activation, game release or deployment is selected.

Keep one maintained current package. Owned superseded assets/helpers/candidates/duplicate checks are removed after actual reference review and acceptance; current sources/exports/fonts/licenses/provenance and purposeful validation fixtures remain. Historical-only evidence can move to exact committed historical links without rewriting old results or Git history. Historical game readers are outside design cleanup.

## Local versus target acceptance

Reuse the agreed standalone browser seam and matched art protocol. T11 records available actual browser/graphics conditions and preserves failures and unequal-detail comparison limits. Local artwork/behavior acceptance is separate from physical SM-T725 Chrome, unspecified-phone, actual-size/touch and art-performance gaps. Existing issue closure or old browser results do not waive those gaps, supply a universal FPS budget or establish whole-game readiness. Keep pending evidence with its resolver/next action while allowing honest local design review.

## Validation and publication evidence

The manifest records primary ownership of all 140 source stories plus shared duties; repeated mappings create no new product scope. Direct validation passes all 12 issue templates and 93 acceptance criteria, consecutive keys, hashes, source/parent consistency, local links, full story coverage and the acyclic, transitively reduced 18-edge graph with every branch reaching T12. Independent verticality/dependency and acceptance/coverage reviews pass after clarifying artwork ownership, signed-input ranking fixtures, tied positions, resize/orientation and room-art story mapping. Pre-publication read-back confirmed the protected parent fields and no preexisting native children; the final receipt verifies the published child set and preserved parent content/state/comments.

The owner explicitly approved this concrete 12-ticket breakdown with **“Approved!”**. Authenticated GitHub publication created the 12 children in dependency order using actual returned identifiers, native parent associations and 18 native blocking links with `ready-for-agent`. No parent body/title/state/label/comment was edited. Primary and independent live checks verified exact titles/bodies, approved source hashes, all 12 native parent links, all 18 blocker and 18 reverse edges, the exact child set and preserved parent fields/full comments.

Approved local source bodies are retained unchanged as review evidence, including their historical draft sentence and textual T-key blockers. GitHub is canonical: published bodies remove that draft sentence and the trailing blocker section because relationships are native; remaining T-key cross-references resolve to actual issue links. This retention documents approval rather than maintaining obsolete application/design implementations.

No implementation, artwork generation, application change, branch, commit/push, PR, release or deployment was performed. The publication documents were uncommitted at that stage; subsequent execution uses the committed record linked below. The initial frontier is [#84](https://github.com/loldlm1/juegamuchachon/issues/84); its actual representative-treatment selection and later package acceptance remain future implementation checkpoints, separate from this ticket-publication approval.

## Execution handoff

The owner explicitly selected `mattpocock-skills:implement-spec` after ticket publication. Follow the [single execution record](../../work/spec-83.md) for the immutable baseline, current branch/PR, integrated frontier, actual checks, authorization and required human artwork checkpoints. The publication evidence above is historical; it does not itself approve actual new artwork or a final merge/deployment.
