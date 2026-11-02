# Specification 27 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [spec #27](https://github.com/loldlm1/juegamuchachon/issues/27) and all [17 tickets #28–#44](../tickets/manual-qa-improvements/README.md) on one integration branch. Real cash integration, production activation and final branding remain excluded. |
| Approved decisions | Owner-approved [specification](../specs/manual-qa-improvements.md), [discussion](../plans/manual-qa-improvements-discussion.md), glossary and ADRs 0007/0008; public HTTP/LiveView/Channel journeys with PostgreSQL, browser behavior tests and separate bounded staging mail receipt evidence. |
| Authorization | Owner explicitly invoked `mattpocock-skills:implement-spec` on 2026-11-02. The installed `/home/loldlm/.codex/workflow/execute.md` hybrid contract authorizes routine task commits, integration merges, task pushes, issue progress and one draft PR in `loldlm1/juegamuchachon`. Owner subsequently authorized a standalone VPS SMTP check and one message to the selected owner mailbox, then confirmed Inbox receipt and instructed continuing the existing plan. No application-wide SMTP, deployment, final main merge, release or production activation grant follows. No extra ECC checkpoint commits selected. |
| Review baseline | `main` at immutable `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`; local and remote main matched at startup. |
| Working pointers | Integration `spec/27-manual-qa-improvements` in the main checkout; [draft PR #45](https://github.com/loldlm1/juegamuchachon/pull/45). Active #35 worker and next #32 worker use `worker/spec27-issue<N>` in `/tmp/jm-spec27-issue<N>`; completed task worktrees retained pending safe cleanup. Historical unrelated worktrees preserved. [Startup issue progress](https://github.com/loldlm1/juegamuchachon/issues/27#issuecomment-6588502374). |
| Phase | Implementation under the installed hybrid execution contract. |
| Integration and validation evidence | Startup reconciliation verified all 17 live ticket body hashes/titles and 19 blocker edges against the approved manifest. Original baseline: 458 tests, 0 failures, 85.13% coverage. #28/#29/#30/#31/#41 integrated and independently reviewed. Last completely passing full-suite checkpoint: #30 worker 485 tests, 85.53% coverage. Latest #29 merged regression: 260 PostgreSQL tests, 22 Node checks, compile/format/syntax/diff pass; worker 14 distinct browser journeys pass. Its source-specific coverage was 85.88% with 505/506 passing; the stale wording assertion was corrected and passes in merged checks. #41's 87.00% measurement came from 490/491; its unchanged timing failure passes separately and in merged checks. Neither partial run is claimed as an assembled full pass. Detailed evidence below. Full coverage/browser startup now serialized on this four-CPU host. Standalone host SMTP receipt passed; final-artifact receipt/deployment evidence remains outstanding. |
| Blockers | No initial local implementation blocker. #44 requires actual bounded staging receipt evidence on the final artifact under separately applicable operational authorization; fake/local tests cannot replace it. |
| Amendment | None. |
| Next action | Implement #32 password recovery/legacy setup and #35 notice lifetimes using the integrated proof policy. |

## Ticket state

Dependencies are satisfied for execution only after prerequisite code is integrated and its required acceptance evidence passes. Issues remain open until their completion event through the integration PR.

| Ticket | State | Integration and evidence |
| --- | --- | --- |
| #28 | Integrated and locally verified | `70ebc5d`; [worker evidence](spec27/issue-28.md), [independent merge review](spec27/merge-28.md). Merged 161 tests, compiler/formatter pass; worker browser 4/4 and admission coverage 100%. |
| #29 | Integrated and locally verified | `c1b3246`; [worker evidence](spec27/issue-29.md), [independent merge review](spec27/merge-29.md), [protocol](../accounts/email-verification.md). Merged 260 PostgreSQL/22 Node tests plus compile/format pass; worker 14 distinct browser journeys pass. Genuine SMTP proof remains distinct from guarded isolated synthetic protocol and historical confirmation. |
| #30 | Integrated and locally verified | `65d0e4b`; [worker evidence](spec27/issue-30.md), [independent merge review](spec27/merge-30.md). Worker 485 tests/85.53% coverage/14 browser journeys; merged 178 focused tests and compile/format pass. |
| #31 | Integrated and locally verified | `d68fd80`; [worker evidence](spec27/issue-31.md), [independent merge review](spec27/merge-31.md). Merged 157 tests, compile/format pass; worker 7 browser tests pass. Stale login email-label assertions corrected and passing in #28's merged 161-test run. |
| #32 | Selected next | Password reset and legacy setup; #29/#31 prerequisites satisfied |
| #33 | Pending #32 | Registration and login cutover; #30 prerequisite satisfied |
| #34 | Pending | Spanish mobile interface |
| #35 | Implementing | Notice lifetimes |
| #36 | Pending | Local Authenticator QR |
| #37 | Pending | Chapita presentation |
| #38 | Unblocked | Admin overview and user search |
| #39 | Pending #38 | Read-only movement traceability |
| #40 | Pending | Juegos settings |
| #41 | Integrated and locally verified | `2e0d1a2`; [worker evidence](spec27/issue-41.md), [independent merge review](spec27/merge-41.md). Merged 65 ExUnit/17 Node tests plus compile/format/syntax pass; worker browser winner/loser journey passes. Legacy saved contracts preserved; old binaries are not automatically compatible with new contracts. |
| #42 | Unblocked | Discoverable staging game; #31/#41 prerequisites satisfied |
| #43 | Unblocked | Daily and weekly ranking |
| #44 | Pending final frontier | Assembled validation and target receipt |

## Evidence conventions

Workers record concise actual RED/GREEN, commands, outcomes, coverage/gaps and scoped review in `docs/work/spec27/issue-<number>.md`. The coordinator alone updates this record and shared GitHub progress. ECC `tdd-workflow` replaces Matt TDD for every implementation/fix worker; final combined Standards/Spec review remains Matt-owned. No deployment or mail receipt is claimed by local success.

## Standalone SMTP preflight

At the owner's explicit request, a strict-host-key SSH probe from the staging VPS on 2026-11-02 reached `smtp.gmail.com:587`, negotiated certificate/hostname-verified TLS 1.3 and authenticated successfully (SMTP 235). [Authentication receipt](spec27/smtp-preflight.json). After the owner selected the receiver, exactly one plain-text message was submitted (SMTP 250) and the owner confirmed it arrived in Inbox. [Message receipt](spec27/smtp-message-preflight.json). An initial command source-quoting failure was reconciled as a parse error before SMTP execution, then corrected; it did not cause a duplicate message.

Live read-only inspection confirmed the staging app is running source `1c2fb9cb1205faafeb9d2952ce34906c2ff7228d`, with both configured/runtime fake mail and its mail-egress network present. No app configuration/deployment changed. The Gmail connector was unavailable, so receipt placement is explicitly owner-reported; authentication headers were not inspected. This establishes current host connectivity, staging credentials and this bounded delivery, not final-build account mail, production activation or permanent delivery reliability. #44 retains its separate required final-artifact evidence. The approved one-time verification policy is unchanged.
