# Published snake primitive tickets

Status: the owner approved the 13-ticket breakdown, and all children are published under [specification #46](https://github.com/loldlm1/juegamuchachon/issues/46). Issues **#47–#59** are open with `ready-for-agent`; all **17 native blocking relationships** and their reverse relationships passed live read-back. The parent's body, title, labels, comments and open state are unchanged; only the requested child associations were added.

This is one primitive scope divided into **13 implementation slices**, covering all **118 specification stories**. The future refinement remains for a later new thread after primitive approval/merge.

## Published vertical slices and direct blockers

| Key | GitHub issue | Approved source body | Direct blockers | Source user stories |
| --- | --- | --- | --- | --- |
| T01 | [#47](https://github.com/loldlm1/juegamuchachon/issues/47) | [Preserve existing Partidas behind an explicit game integration boundary](01-explicit-game-integration.md) | None | 103, 104, 105, 106, 107, 117 |
| T02 | [#48](https://github.com/loldlm1/juegamuchachon/issues/48) | [Use whole Recargas and Entradas without losing fractional balances](02-whole-funding-and-entry-inputs.md) | None | 80, 81, 82, 83, 84 |
| T03 | [#49](https://github.com/loldlm1/juegamuchachon/issues/49) | [Complete an isolated snake duel from catalog to wallet result](03-complete-snake-duel.md) | [#47](https://github.com/loldlm1/juegamuchachon/issues/47) | 1, 2, 3, 5, 7, 8, 9, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 28, 29, 30, 31, 32, 33, 34, 35, 36, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 75, 76, 90, 104, 109 |
| T04 | [#50](https://github.com/loldlm1/juegamuchachon/issues/50) | [Play 2–12-player Salas with exact adaptive premios and ties](04-all-rosters-adaptive-prizes-and-ties.md) | [#49](https://github.com/loldlm1/juegamuchachon/issues/49) | 6, 10, 22, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 85, 97, 110 |
| T05 | [#51](https://github.com/loldlm1/juegamuchachon/issues/51) | [Use boost as a visible earned-mass tradeoff](05-earned-mass-boost.md) | [#49](https://github.com/loldlm1/juegamuchachon/issues/49) | 17, 18, 21, 23, 24, 25, 26, 27, 108, 109 |
| T06 | [#52](https://github.com/loldlm1/juegamuchachon/issues/52) | [Recover from boundary collisions with timed retention and protected return](06-boundary-comeback-and-food.md) | [#49](https://github.com/loldlm1/juegamuchachon/issues/49) | 28, 29, 30, 31, 33, 34, 35, 36, 40, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 62, 63, 108 |
| T07 | [#53](https://github.com/loldlm1/juegamuchachon/issues/53) | [Resolve snake-body and head contact fairly during boosted play](07-fair-snake-contact.md) | [#51](https://github.com/loldlm1/juegamuchachon/issues/51), [#52](https://github.com/loldlm1/juegamuchachon/issues/52) | 35, 37, 38, 39, 40, 41, 42, 48, 49, 50, 51, 54, 55, 57, 62, 63, 108, 109 |
| T08 | [#54](https://github.com/loldlm1/juegamuchachon/issues/54) | [Play with customizable desktop and touch controls](08-device-local-controls.md) | [#51](https://github.com/loldlm1/juegamuchachon/issues/51) | 13, 15, 16, 91, 92, 93, 94, 95 |
| T09 | [#55](https://github.com/loldlm1/juegamuchachon/issues/55) | [Resume interrupted control without resetting the Partida](09-reconnect-and-untrusted-input.md) | [#51](https://github.com/loldlm1/juegamuchachon/issues/51), [#52](https://github.com/loldlm1/juegamuchachon/issues/52) | 13, 41, 58, 59, 60, 61, 62, 63, 94, 107, 108, 109 |
| T10 | [#56](https://github.com/loldlm1/juegamuchachon/issues/56) | [Learn the complete snake game in browser-local Práctica](10-browser-local-practice.md) | [#53](https://github.com/loldlm1/juegamuchachon/issues/53), [#54](https://github.com/loldlm1/juegamuchachon/issues/54) | 4, 16, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95 |
| T11 | [#57](https://github.com/loldlm1/juegamuchachon/issues/57) | [Operate each Juego with independent conditions and statistics](11-per-game-operation-and-statistics.md) | [#48](https://github.com/loldlm1/juegamuchachon/issues/48), [#50](https://github.com/loldlm1/juegamuchachon/issues/50) | 4, 5, 6, 10, 65, 81, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105 |
| T12 | [#58](https://github.com/loldlm1/juegamuchachon/issues/58) | [Preserve one financial outcome through updates and failures](12-update-recovery-and-history.md) | [#55](https://github.com/loldlm1/juegamuchachon/issues/55), [#57](https://github.com/loldlm1/juegamuchachon/issues/57) | 75, 76, 77, 78, 79, 83, 84, 85, 99, 100, 102, 103, 104, 105, 106, 107, 108, 109 |
| T13 | [#59](https://github.com/loldlm1/juegamuchachon/issues/59) | [Verify the assembled primitive with a real twelve-player baseline](13-real-game-staging-acceptance.md) | [#56](https://github.com/loldlm1/juegamuchachon/issues/56), [#58](https://github.com/loldlm1/juegamuchachon/issues/58) | 110, 111, 112, 113, 114, 115, 116, 117, 118 |

## Dependency graph

```mermaid
flowchart TD
    T01["T01 / #47"]
    T02["T02 / #48"]
    T03["T03 / #49"]
    T04["T04 / #50"]
    T05["T05 / #51"]
    T06["T06 / #52"]
    T07["T07 / #53"]
    T08["T08 / #54"]
    T09["T09 / #55"]
    T10["T10 / #56"]
    T11["T11 / #57"]
    T12["T12 / #58"]
    T13["T13 / #59"]
    T01 --> T03
    T03 --> T04
    T03 --> T05
    T03 --> T06
    T05 --> T07
    T06 --> T07
    T05 --> T08
    T05 --> T09
    T06 --> T09
    T07 --> T10
    T08 --> T10
    T02 --> T11
    T04 --> T11
    T09 --> T12
    T11 --> T12
    T10 --> T13
    T12 --> T13
```

The initial frontier is [#47](https://github.com/loldlm1/juegamuchachon/issues/47) and [#48](https://github.com/loldlm1/juegamuchachon/issues/48). A ticket becomes available when its direct blockers are done; shared-file overlap alone is not a dependency. Every branch reaches T13, and the direct graph has no cycles or redundant edges.

## Why this decomposition

- T01 is the necessary first game-path prefactor, demonstrated by the existing complete owner/fixture/player/receipt journey. It opens fixed selection seams while retaining behavior; it is not a standalone schema/API/framework queue. T02 can proceed independently through existing wallet and owner forms.
- T03 is the first complete real-game tracer: a legitimate duel from catalog/quote through valid steering/food and final wallet result, including equal/all-zero 85/85 outcomes. It uses a distinct immutable isolated candidate profile; fixture-owner settings do not become snake settings. T04 expands the same journey to the full supported roster and configurable adaptive/tied rewards. There is no standalone payout-helper ticket or invented extra fixture game.
- Boost, comeback, real snake contact, controls and interrupted input each have their own observable game behavior and tests. Local Práctica waits for completed mechanics and controls; owner operation waits for full prize validation and whole-entry policy.
- T11 owns the complete per-game owner/settings/statistics change, including any necessary migration/backfill and safe global gate preservation. T01/T03 introduce only the identity/contract support actually needed before it, not a second competing settings implementation.
- Each slice owns its relevant public-boundary, concurrency and browser evidence. T13 is the bounded actual-game staging/owner-review gate; mechanics, financial or security tests are not deferred to a final test dump.

## Compatibility and scope boundaries

All tickets inherit the parent specification, glossary, selected ADRs, confirmed test boundaries and current simulated-credit/operational restrictions. Preserve unrelated working-tree changes, existing operator/account/financial history and private fixture compatibility. Use ECC TDD for later meaningful implementation; no application implementation or tests occurred in this ticket-publication stage.

Intermediate snake milestones are explicitly incomplete development/test previews. They may use normal authenticated workflows inside the existing isolated harness, but must not be advertised as the completed 0.1.0 release or opened for ordinary admission before the assembled acceptance conditions are satisfied. Do not add a separate preview service, public winner/score selector or new production fixture bypass to make a slice demoable.

The accepted game/version/condition boundaries evolve together through the existing platform. Preserve the aggregate admission/financial lock gate and ordering when adding per-game data, and retain exact once-only settlement. Release labels alone do not establish runtime/read compatibility.

No final asset work, formal 60-FPS/latency gate, generic engine, new game, native app, real-cash activation, production promotion or future-refinement issue is added. Completing/publishing these tickets does not authorize implementation, commits, pushes, merges or deployment by itself.

## Coverage and publication record

The [publication manifest](manifest.json) maps all 118 source stories, the pre-publication parent snapshot, approved local hashes, canonical issue identifiers and direct blockers. Overlapping story mappings identify cross-slice acceptance rather than extra scope.

The local source bodies retain their approved review-time T-keys and wording. Execution preparation removed only extra blank EOF lines to satisfy Git whitespace checks; the manifest retains the original approved hashes as `approved_source_sha256` beside the current local hashes. Published bodies are unchanged. GitHub is the canonical tracker. Published bodies remove draft-only wording and the textual blocker section because blockers are native relationships, and resolve remaining ticket references to canonical GitHub links.

The owner explicitly authorized publication after reviewing the breakdown: “That is looking neat, go ahead and creates the tickets please”. Authenticated `gh` created the children in dependency order with native parent/blocking relationships. Primary and independent live audits verified all 13 exact bodies, titles, labels, open states, parent links, 17 blocker edges and 17 reverse edges. Both confirmed the parent's content and state remained unchanged. The independent audit made 55 read-only GitHub API requests and reported no findings. The [verification receipt](publication-verification.json) and manifest record this evidence. Source hashes, full story coverage, graph structure, local links and whitespace also passed; no application tests or coverage measurement occurred.

The first available tickets are [#47](https://github.com/loldlm1/juegamuchachon/issues/47) and [#48](https://github.com/loldlm1/juegamuchachon/issues/48). The owner explicitly selected implementation on 2026-11-03. Follow the current [execution record](../../work/spec-46.md) for implementation, integration and verification state; the publication record above remains historical evidence.
