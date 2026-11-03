# Specification 46 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [spec #46](https://github.com/loldlm1/juegamuchachon/issues/46) and all [13 tickets #47–#59](../tickets/snake-primitive/README.md) on one integration branch. Snake primitive 0.1.0, narrow game integration, whole funding/entries, independent settings/statistics, controls, local Práctica and recovery. Final art, formal 60-FPS/latency optimization, future refinement story, native apps and real cash remain excluded. |
| Approved decisions | Owner-approved [specification](../specs/snake-primitive.md), [discussion](../plans/game-experience-discussion.md), glossary, ADRs 0009–0011 and [game standard](../agents/games.md). The owner approved the 13-ticket breakdown and confirmed PostgreSQL-backed authenticated HTTP/LiveView/Channel journeys with controlled time/randomness, focused desktop/mobile browsers, and separate real twelve-player staging evidence. |
| Authorization | Owner explicitly invoked `mattpocock-skills:implement-spec` on 2026-11-03 under `/home/loldlm/.codex/workflow/execute.md`: routine task commits, local integration merges, task pushes, issue progress and one draft PR in `loldlm1/juegamuchachon` are authorized. ECC TDD replaces Matt TDD for every worker; extra checkpoint commits remain opt-in. Final main merge, release and staging/production deployment require separate authorization; previous spec27 staging/SMTP grants do not apply to this feature. |
| Review baseline | `main` at immutable `fca48744c6aab723843178d94300b40856eb6285`, captured at startup. Do not replace on resume. |
| Working pointers | Integration `spec/46-snake-primitive` in main checkout; [draft PR #60](https://github.com/loldlm1/juegamuchachon/pull/60), base `main`. Active #53: `/tmp/jm-spec46-issue53`, `worker/spec46-issue53`; active #55: `/tmp/jm-spec46-issue55`, `worker/spec46-issue55`. #54 is eligible and queued for capacity. Completed worktrees retained until safe cleanup; accepted ticket branches/integration pushed to origin. [Progress comment](https://github.com/loldlm1/juegamuchachon/issues/46#issuecomment-6614625654). |
| Phase | Implementation/integration: #47–#52 and #57 accepted; #53 fair snake contacts and #55 reconnect/input hardening active in parallel. Final combined review and target acceptance remain outstanding. |
| Integration and validation evidence | Startup scope/hash/dependency checks matched the [publication manifest](../tickets/snake-primitive/manifest.json); approved planning work is preserved. Main/remote baseline and prior PR45 merge were reconciled. Initial application [baseline](spec46/baseline.md): **576 tests/88.86% coverage**. All accepted integrations and detailed RED/GREEN/reviews/checks are indexed in the ticket table below. Latest assembled full run (#57): **665 tests/90.08% coverage** on its frozen production revision; later test-only authority extension: seven passed. Independent #57 integration: **180 ExUnit**, 24 client/92.81% lines, six protocol, actual fractional backfill and both migration orders; compiler/assets/format/syntax/whitespace passed. Its complete owner/player browser passed. Earlier all-count/fixture/comeback evidence is linked. Extreme synthetic comeback costs exceeded 50ms and remain disclosed; no target usability claim follows. Controlled time/queues/seeds and helper-loader/coverage gaps remain documented. Final combined review and real twelve-player target acceptance remain required. |
| Blockers | No current implementation blocker. Required future twelve-player staging artifact/acceptance needs separate bounded operational authorization after the candidate and review packet are concrete; it will block readiness until verified. |
| Amendment | None. |
| Next action | Complete #53 assembled configured-contact rules and #55 reconnect/input hardening in isolated worktrees. Independently integrate each, then schedule ready #54 and unlock #58 after #55 acceptance; #56 still requires #53/#54. |

## Ticket state

A prerequisite unlocks dependents only after integration and required acceptance pass. Keep issues open until the integration PR's completion event. The coordinator alone updates shared GitHub progress.

| Ticket | State | Integration and evidence |
| --- | --- | --- |
| #47 | Integrated and locally accepted | Merge `6c55f76`, evidence `5653ec6`; [worker](spec46/issue-47.md), [independent merge](spec46/merge-47.md). Full 578/89.04%, six browsers; merged 100 public/concurrency tests. |
| #48 | Integrated and locally accepted | Merge `5a1768c5`, evidence `d351233`; [worker](spec46/issue-48.md), [independent merge](spec46/merge-48.md). Full 583/88.99%, 12 browsers; merged 136 ExUnit/43 Node. |
| #49 | Integrated and locally accepted | `1ecfec4`/`e0dcff0`, evidence `25a0a9a`; full 596/89.48%, client 10/80.36%, seven browsers, independent 138 ExUnit. [Evidence](spec46/issue-49.md), [merge](spec46/merge-49.md). |
| #50 | Integrated and locally accepted | Merge `46dc472`, evidence `e531b82`; [worker](spec46/issue-50.md), [merge](spec46/merge-50.md). Full 629/89.70%, 21 public cases, two browsers; independent 81 integration/15 transport/15 client. |
| #51 | Integrated and locally accepted | Merge `ce68319`, evidence `584aaf9`; [worker](spec46/issue-51.md), [independent merge](spec46/merge-51.md). Full 606/89.61%, real boost browser; merged 125 ExUnit, 15 client/92.48%, six protocol. |
| #52 | Integrated and locally accepted | Merge `b260054`, evidence `04a3212`; [worker](spec46/issue-52.md), [merge](spec46/merge-52.md). Full runtime 644/89.99%, post-SQL 50; independent 118 ExUnit / 18 client / 6 protocol, one browser. Synthetic timing limits disclosed. |
| #53 | Active frontier | #51/#52 accepted; fair simultaneous body/head contacts. |
| #54 | Unblocked; queued for capacity | #51 accepted; device-local desktop/touch controls. |
| #55 | Active frontier | #51/#52 accepted; reconnect and untrusted inputs, based on accepted per-game operation. |
| #56 | Blocked by #53, #54 | Browser-local Práctica. |
| #57 | Integrated and locally accepted | Merge `de94679`, evidence `c972b43`; [worker](spec46/issue-57.md), [merge](spec46/merge-57.md). Full 665/90.08%, browser1; independent 180 ExUnit / 24 client / 6 protocol plus real migration probes. |
| #58 | Blocked by #55; #57 accepted | Update/failure recovery, history and actual image/schema admission. |
| #59 | Blocked by #56, #58 | Assembled real-game staging acceptance. |
