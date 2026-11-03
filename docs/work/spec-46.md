# Specification 46 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [spec #46](https://github.com/loldlm1/juegamuchachon/issues/46) and all [13 tickets #47–#59](../tickets/snake-primitive/README.md) on one integration branch. Snake primitive 0.1.0, narrow game integration, whole funding/entries, independent settings/statistics, controls, local Práctica and recovery. Final art, formal 60-FPS/latency optimization, future refinement story, native apps and real cash remain excluded. |
| Approved decisions | Owner-approved [specification](../specs/snake-primitive.md), [discussion](../plans/game-experience-discussion.md), glossary, ADRs 0009–0011 and [game standard](../agents/games.md). The owner approved the 13-ticket breakdown and confirmed PostgreSQL-backed authenticated HTTP/LiveView/Channel journeys with controlled time/randomness, focused desktop/mobile browsers, and separate real twelve-player staging evidence. |
| Authorization | Owner explicitly invoked `mattpocock-skills:implement-spec` on 2026-11-03 under `/home/loldlm/.codex/workflow/execute.md`: routine task commits, local integration merges, task pushes, issue progress and one draft PR in `loldlm1/juegamuchachon` are authorized. ECC TDD replaces Matt TDD for every worker; extra checkpoint commits remain opt-in. Final main merge, release and staging/production deployment require separate authorization; previous spec27 staging/SMTP grants do not apply to this feature. |
| Review baseline | `main` at immutable `fca48744c6aab723843178d94300b40856eb6285`, captured at startup. Do not replace on resume. |
| Working pointers | Integration `spec/46-snake-primitive` in main checkout; [draft PR #60](https://github.com/loldlm1/juegamuchachon/pull/60), base `main`. Active frontier #50/#51 uses `/tmp/jm-spec46-issue50` and `/tmp/jm-spec46-issue51`, branches `worker/spec46-issue50`/`worker/spec46-issue51`; #52 is eligible and queued for capacity. Completed #47–#49/client worktrees retained until safe cleanup; completed ticket branches and integration are pushed to origin. [Progress comment](https://github.com/loldlm1/juegamuchachon/issues/46#issuecomment-6614625654). |
| Phase | Implementation/integration: #47–#49 accepted; #50 adaptive all-count prizes and #51 boost starting in parallel. Follow installed execute contract; no final review or target readiness claim yet. |
| Integration and validation evidence | Live #46/#47–#59 bodies, open states and all 17 native dependencies match the approved publication manifest; no comments or existing integration PR. Preserved existing planning changes and historical worktrees. Planning documents committed before worker branching. Local ticket-source blank EOF lines normalized for Git whitespace checks; original approved hashes retained as `approved_source_sha256` in the manifest, published bodies unchanged. Baseline passed **576/576 tests, 88.86% coverage**, exit 0; [command/environment evidence](spec46/baseline.md). #47 integrated at `6c55f765bf180196970d13dc59cd22b3f1818b20`; [worker](spec46/issue-47.md) passed 578 tests/89.04% coverage and six browsers; [independent merger](spec46/merge-47.md) passed 100 public/concurrency checks plus dev/test compile, format and whitespace, evidence commit `5653ec6`, no findings. #48 integrated at `5a1768c5a551b08ac96305d558e072b66c38e6a7`; [worker](spec46/issue-48.md) full 583/88.99%, 12 browsers and 43 Node; [independent merger](spec46/merge-48.md) passed 136 ExUnit, 43 Node, dev/test compile, format/syntax/whitespace. Evidence/current acceptance README correction `d351233`; no unresolved findings. Local and remote main match the immutable baseline; GitHub confirms prior PR45 merged at that SHA, so its old waiting record is historical. #49 implementation merge `1ecfec4e121be310ca2feddd6c4607c00ccfc7e2`, doc merge `e0dcff0`; [worker](spec46/issue-49.md), [client](spec46/issue-49-client.md), [independent merge](spec46/merge-49.md), evidence `25a0a9a`. Worker full **596/596, 89.48% coverage**, 10 client tests/80.36% TS lines, six protocol and seven browsers; merged 138 public/legacy/PostgreSQL-race tests plus compile/assets/format/shell/whitespace. Direct runtime admission and terminal-read races fixed; retained helper-loader warning and measured gaps disclosed. No unresolved local ticket finding. |
| Blockers | No current implementation blocker. Required future twelve-player staging artifact/acceptance needs separate bounded operational authorization after the candidate and review packet are concrete; it will block readiness until verified. |
| Amendment | None. |
| Next action | Implement #50 and #51 on separate branches, coordinating saved-rule/profile compatibility; independently integrate each accepted slice, then start eligible #52 comeback at the next free slot. |

## Ticket state

A prerequisite unlocks dependents only after integration and required acceptance pass. Keep issues open until the integration PR's completion event. The coordinator alone updates shared GitHub progress.

| Ticket | State | Integration and evidence |
| --- | --- | --- |
| #47 | Integrated and locally accepted | Merge `6c55f76`, evidence `5653ec6`; [worker](spec46/issue-47.md), [independent merge](spec46/merge-47.md). Full 578/89.04%, six browsers; merged 100 public/concurrency tests. |
| #48 | Integrated and locally accepted | Merge `5a1768c5`, evidence `d351233`; [worker](spec46/issue-48.md), [independent merge](spec46/merge-48.md). Full 583/88.99%, 12 browsers; merged 136 ExUnit/43 Node. |
| #49 | Integrated and locally accepted | `1ecfec4`/`e0dcff0`, evidence `25a0a9a`; full 596/89.48%, client 10/80.36%, seven browsers, independent 138 ExUnit. [Evidence](spec46/issue-49.md), [merge](spec46/merge-49.md). |
| #50 | Initial active frontier | #49 integrated and accepted; all supported rosters/adaptive prizes/ties. Independent arithmetic/seam notes outside repo at `/tmp/juegamuchachon-spec46-adaptive-notes.md`. |
| #51 | Initial active frontier | #49 integrated and accepted; earned-mass boost. Coordinate rule/profile extension with #50 without adding an artificial dependency. |
| #52 | Unblocked; queued for worker capacity | #49 accepted; boundary comeback and food accounting follows the next free slot. |
| #53 | Blocked by #51, #52 | Fair body/head contacts. |
| #54 | Blocked by #51 | Device-local desktop/touch controls. |
| #55 | Blocked by #51, #52 | Reconnect and untrusted inputs. |
| #56 | Blocked by #53, #54 | Browser-local Práctica. |
| #57 | Blocked by #50; #48 accepted | Independent per-game operation/statistics; sole mutable configuration owner. |
| #58 | Blocked by #55, #57 | Update/failure recovery and history. |
| #59 | Blocked by #56, #58 | Assembled real-game staging acceptance. |
