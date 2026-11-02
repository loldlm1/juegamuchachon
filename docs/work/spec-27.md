# Specification 27 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [spec #27](https://github.com/loldlm1/juegamuchachon/issues/27) and all [17 tickets #28–#44](../tickets/manual-qa-improvements/README.md) on one integration branch. Real cash integration, production activation and final branding remain excluded. |
| Approved decisions | Owner-approved [specification](../specs/manual-qa-improvements.md), [discussion](../plans/manual-qa-improvements-discussion.md), glossary and ADRs 0007/0008; public HTTP/LiveView/Channel journeys with PostgreSQL, browser behavior tests and separate bounded staging mail receipt evidence. |
| Authorization | Owner explicitly invoked `mattpocock-skills:implement-spec` on 2026-11-02. The installed `/home/loldlm/.codex/workflow/execute.md` hybrid contract authorizes routine task commits, integration merges, task pushes, issue progress and one draft PR in `loldlm1/juegamuchachon`. Final main merge, release, deployment and SMTP activation need separate authorization. No extra ECC checkpoint commits selected. |
| Review baseline | `main` at immutable `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`; local and remote main matched at startup. |
| Working pointers | Integration `spec/27-manual-qa-improvements` in the main checkout. Active workers `worker/spec27-issue28` and `worker/spec27-issue31` in corresponding `/tmp/jm-spec27-issue<N>` worktrees. No PR yet; open one after first ticket integration. Historical unrelated worktrees are preserved. [Startup issue progress](https://github.com/loldlm1/juegamuchachon/issues/27#issuecomment-6588502374). |
| Phase | Implementation under the installed hybrid execution contract. |
| Integration and validation evidence | Startup reconciliation verified all 17 live ticket body hashes/titles and 19 blocker edges against the approved manifest; no pre-existing ticket comments or open PR. Planning committed at `2cb33d4`. At that unchanged application baseline, `MIX_TEST_PARTITION=spec27_base ERL_FLAGS='+S 4:4' bin/mix-local test --cover` passed: 458 tests, 0 failures, 85.13% total coverage (80% gate). Worker evidence will be linked below; no target receipt or deployment evidence yet. |
| Blockers | No initial local implementation blocker. #44 requires actual bounded staging receipt evidence on the final artifact under separately applicable operational authorization; fake/local tests cannot replace it. |
| Amendment | None. |
| Next action | Implement #28 durable account-mail control and #31 public usernames in isolated worktrees, using ECC TDD and focused security checks. |

## Ticket state

Dependencies are satisfied for execution only after prerequisite code is integrated and its required acceptance evidence passes. Issues remain open until their completion event through the integration PR.

| Ticket | State | Integration and evidence |
| --- | --- | --- |
| #28 | Implementing | Durable account mail |
| #29 | Pending #28 | Verification and unverified practice |
| #30 | Pending | One-time terms |
| #31 | Implementing | Public usernames |
| #32 | Pending #29, #31 | Password reset and legacy setup |
| #33 | Pending #30, #32 | Registration and login cutover |
| #34 | Pending | Spanish mobile interface |
| #35 | Pending | Notice lifetimes |
| #36 | Pending | Local Authenticator QR |
| #37 | Pending | Chapita presentation |
| #38 | Pending #31 | Admin overview and user search |
| #39 | Pending #38 | Read-only movement traceability |
| #40 | Pending | Juegos settings |
| #41 | Pending | Versioned winner payouts |
| #42 | Pending #31, #41 | Discoverable staging game |
| #43 | Pending #31 | Daily and weekly ranking |
| #44 | Pending final frontier | Assembled validation and target receipt |

## Evidence conventions

Workers record concise actual RED/GREEN, commands, outcomes, coverage/gaps and scoped review in `docs/work/spec27/issue-<number>.md`. The coordinator alone updates this record and shared GitHub progress. ECC `tdd-workflow` replaces Matt TDD for every implementation/fix worker; final combined Standards/Spec review remains Matt-owned. No deployment or mail receipt is claimed by local success.
