# Specification 117 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [#117](https://github.com/loldlm1/juegamuchachon/issues/117) and all eleven approved native tickets [#118–#128](../tickets/pixi-puzzle-game-adaptations/README.md) on one integration branch. Rebulú first, then ¡Qué Bolas!; solo practice, authoritative finite competition, rooms/admin, live provisional standings, exact results/recovery/rankings and active Culebreo presentation retirement. Full standalone design/artwork upgrade and its subsequent application binding are later priorities. |
| Approved decisions | Owner accepted the [discussion](../plans/pixi-games-backend-discussion.md), [specification](../specs/pixi-puzzle-game-adaptations.md) and exact eleven-ticket/ten-edge package with "Looks great, go ahead!". Three-minute matches/minute stages, 60-second lobby, connected-only start, six-player ceiling, initial two rooms/game/four aggregate with bounded admin expansion, 100 test-chapita entry/15% adaptive payout, participant-only Neto provisional and browser-local solo practice. Original simple functional presentation; focused lightweight QA and bounded Pixi MCP trial. |
| Authorization | Owner explicitly invoked `mattpocock-skills:implement-spec` in the current conversation, selecting the installed hybrid contract at `/home/loldlm/.codex/workflow/execute.md`. Routine scoped commits, worker integration, branch pushes, progress updates and one draft PR are authorized in `loldlm1/juegamuchachon`. Final target merge, releases and deployment are not authorized. No deployment in any environment/hosted preview before the later reviewed-design/frontend/backend binding is finalized locally, and separate authorization afterward. ECC is the sole TDD provider; extra RED/GREEN checkpoint commits are not opted in. |
| Review baseline | Original `main` at immutable `fd99041df35790d87107f0240b1e9cd1f1a6a899`, captured before any implementation. Never replace on resume. |
| Working pointers | Integration `spec/117-pixi-puzzle-adaptations` in the original checkout. Initial frontier T01/#118 and T02/#119. Worker branches/worktrees are isolated beneath `/home/loldlm/.local/share/codex-worktrees/juegamuchachon/spec117/`. Read-only tracker snapshot/context: `/home/loldlm/.local/state/juegamuchachon/spec117/`. First functional merge `12a03ae645e6d101c07c5c1f7cd9fd5127b79764`; single [draft PR #129](https://github.com/loldlm1/juegamuchachon/pull/129), head `spec/117-pixi-puzzle-adaptations`, base `main`. Unrelated historical worktrees are preserved. |
| Phase | T01/#118 functionally reviewed and integrated as draft work; T02/#119 continues and will reconcile the new integration tip. Upfront actual art direction is retained; the same named director completed independent [final output inspection](spec117/director-output-review.md): PASS for T01 functional presentation, with unseen states/owner/device/capacity acceptance explicitly unclaimed. Required coverage acceptance remains open, so T03 is not unlocked. |
| Integration and validation evidence | T01 worker `3b5672f2ba56d2a42c2567edb41d6d2b253f1b1a`, ordinary independent merge `12a03ae645e6d101c07c5c1f7cd9fd5127b79764`. Postmerge Node15/15 (94.03% lines on measured rules/session/DOM/utility), PostgreSQL12/12 (2.3s, `_spec117_m118`/107117), locked npm audit0, assets.build/scoped format/app.js parse pass. Actual source/browser/provenance/MCP evidence and limits: [T01 receipt](spec117/issue-118.md). One public-license EOF blank found by independent diff check is corrected in this coordination update; `git diff --check fd99041df35790d87107f0240b1e9cd1f1a6a899` now passes. No whole-application80%, native scene coverage, sustained capacity, device, deployment or owner acceptance claimed. |
| Blockers | Required affected-module80% evidence remains open: T01 shared-module percentages are below target and native scene is unmeasured; changed-line95.24% does not substitute. Integrate T02, select focused combined checks and resolve meaningful gaps before dependent-ticket acceptance/readiness. Named director scoped output review passed; owner/device/capacity acceptance remains separate. No external access or human answer is currently required. |
| Amendment | None. Preserve the agreed standalone-design/application-binding distinction and deployment gate. |
| Next action | Integrate T02 after current-source review, then close scoped combined coverage evidence before unlocking T03. Draft PR #129 remains in progress; a read-only explorer is locating the smallest existing source-mapped native coverage seam without adding a test framework. |

## Execution conventions for this specification

- Every implementation/fix worker uses `ecc:tdd-workflow`, explicitly replacing the delegated Matt `tdd` call. No nested ECC orchestration or excluded ECC frontend/design skills. Use existing tests/runners and appropriate security/verification support.
- Each worker owns its ticket scope and ticket receipt under `docs/work/spec117/issue-<number>.md`; the coordinator owns this record, shared tracker/PR progress and publication manifests. Workers are not alone and preserve others' changes.
- Keep test/build/browser workloads small and serialize substantial jobs through the shared local lock `/home/loldlm/.local/state/juegamuchachon/spec117/verification.lock`. Use owned database partitions and browser ports. The trusted existing launcher may read the private ignored development configuration; never print/copy its values or touch owner/staging identities.
- Reuse isolated build caches/dependency sources where safe; do not share mutable build output between concurrent workers. Existing unrelated database volumes, processes and worktrees remain untouched.
- A dependency unlocks only after code is integrated and its required acceptance evidence passes. Issues remain OPEN until the expected PR completion event. No final merge is selected; a partial PR must not promise parent closure.
- Keep each ticket's actual intended RED, GREEN, meaningful coverage/gaps and short native/Pixi checks in its receipt. Controlled clocks prove rules, not sustained native capacity. Do not run a long legacy Canvas or comparative speed campaign.

## Ticket graph and current evidence

| Ticket | Dependencies | State and evidence |
| --- | --- | --- |
| T01 / #118 — Rebulú solo Práctica | None | Functional merge `12a03ae` from `3b5672f`; [receipt](spec117/issue-118.md). Named director output PASS; required coverage reconciliation pending, not an overall acceptance claim. |
| T02 / #119 — Culebreo retirement/history | None | Worker ongoing; focused compatibility/security/browser results reported, current-tip integration/review pending. |
| T03 / #120 — Rebulú timed practice | #118 | Waiting for integrated prerequisite. |
| T04 / #121 — Authoritative Rebulú/result | #120 | Waiting for integrated prerequisite. |
| T05 / #122 — Rebulú room operations | #121 | Waiting for integrated prerequisite. |
| T06 / #123 — Rebulú live standings | #122 | Waiting for integrated prerequisite. |
| T07 / #124 — Rebulú recovery/rankings | #123 | Waiting for integrated prerequisite. |
| T08 / #125 — ¡Qué Bolas! solo Práctica | #124 | Owner-selected Rebulú-first delivery gate. |
| T09 / #126 — ¡Qué Bolas! timed practice | #125 | Waiting for integrated prerequisite. |
| T10 / #127 — Authoritative ¡Qué Bolas!/result | #126 | Waiting for integrated prerequisite. |
| T11 / #128 — Combined journeys/handoff | #127, #119 | Waiting for integrated prerequisites. |
