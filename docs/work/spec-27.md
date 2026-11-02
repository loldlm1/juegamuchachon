# Specification 27 execution record

| Field | Current state |
| --- | --- |
| Objective and selected scope | Implement [spec #27](https://github.com/loldlm1/juegamuchachon/issues/27) and all [17 tickets #28–#44](../tickets/manual-qa-improvements/README.md) on one integration branch. Real cash integration, production activation and final branding remain excluded. |
| Approved decisions | Owner-approved [specification](../specs/manual-qa-improvements.md), [discussion](../plans/manual-qa-improvements-discussion.md), glossary and ADRs 0007/0008; public HTTP/LiveView/Channel journeys with PostgreSQL, browser behavior tests and separate bounded staging mail receipt evidence. |
| Authorization | Owner explicitly invoked `mattpocock-skills:implement-spec` on 2026-11-02. The installed `/home/loldlm/.codex/workflow/execute.md` hybrid contract authorizes routine task commits, integration merges, task pushes, issue progress and one draft PR in `loldlm1/juegamuchachon`. Owner subsequently authorized a standalone VPS SMTP check and one message to the selected owner mailbox, then confirmed Inbox receipt and instructed continuing the existing plan. No application-wide SMTP, deployment, final main merge, release or production activation grant follows. No extra ECC checkpoint commits selected. |
| Review baseline | `main` at immutable `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`; local and remote main matched at startup. |
| Working pointers | Integration `spec/27-manual-qa-improvements` in the main checkout; [draft PR #45](https://github.com/loldlm1/juegamuchachon/pull/45). Active #38 worker and next #43 worker use `worker/spec27-issue<N>` in `/tmp/jm-spec27-issue<N>`; completed task worktrees retained pending safe cleanup. Historical unrelated worktrees preserved. [Startup issue progress](https://github.com/loldlm1/juegamuchachon/issues/27#issuecomment-6588502374). |
| Phase | Implementation under the installed hybrid execution contract. |
| Integration and validation evidence | Startup reconciliation verified all 17 live ticket body hashes/titles and 19 blocker edges against the approved manifest. Original baseline: 458 tests, 0 failures, 85.13% coverage. #28/#29/#30/#31/#32/#33/#35/#37/#41 integrated and independently reviewed. Latest full application checkpoint: #33 worker **524 tests, 0 failures, 87.71% coverage** on exact source `ef1da8a`; its integration adds evidence only. Independent #33 merge passed 306 focused PostgreSQL tests, 39 Node tests and compiler/formatter/syntax checks with no blocking review findings. Nineteen distinct selected account/admin/browser journeys pass across the initial run and affected rerun; the last malformed-identifier guards have public server/full-suite coverage and are disclosed in the browser evidence. Detailed results below; final all-ticket assembled checks remain pending. Heavy builds/tests/browsers are serialized on this four-CPU host. Standalone host SMTP receipt passed; final-artifact receipt/deployment evidence remains outstanding. |
| Blockers | No initial local implementation blocker. #44 requires actual bounded staging receipt evidence on the final artifact under separately applicable operational authorization; fake/local tests cannot replace it. |
| Amendment | None. |
| Next action | Finish #38 administrator browser validation and implement #43 daily/weekly ranking with authoritative finish times. |

## Ticket state

Dependencies are satisfied for execution only after prerequisite code is integrated and its required acceptance evidence passes. Issues remain open until their completion event through the integration PR.

| Ticket | State | Integration and evidence |
| --- | --- | --- |
| #28 | Integrated and locally verified | `70ebc5d`; [worker evidence](spec27/issue-28.md), [independent merge review](spec27/merge-28.md). Merged 161 tests, compiler/formatter pass; worker browser 4/4 and admission coverage 100%. |
| #29 | Integrated and locally verified | `c1b3246`; [worker evidence](spec27/issue-29.md), [independent merge review](spec27/merge-29.md), [protocol](../accounts/email-verification.md). Merged 260 PostgreSQL/22 Node tests plus compile/format pass; worker 14 distinct browser journeys pass. Genuine SMTP proof remains distinct from guarded isolated synthetic protocol and historical confirmation. |
| #30 | Integrated and locally verified | `65d0e4b`; [worker evidence](spec27/issue-30.md), [independent merge review](spec27/merge-30.md). Worker 485 tests/85.53% coverage/14 browser journeys; merged 178 focused tests and compile/format pass. |
| #31 | Integrated and locally verified | `d68fd80`; [worker evidence](spec27/issue-31.md), [independent merge review](spec27/merge-31.md). Merged 157 tests, compile/format pass; worker 7 browser tests pass. Stale login email-label assertions corrected and passing in #28's merged 161-test run. |
| #32 | Integrated and locally verified | `c4132f5`; [worker evidence](spec27/issue-32.md), [independent merge review](spec27/merge-32.md). Worker 535/535 full tests, 87.62% coverage and mobile legacy verification/reset browser journey pass; merged 176 focused tests plus compile/format/syntax pass. Purpose-bound fifteen-minute reset revokes sessions, preserves MFA and fences stale password login; public legacy entry remains reachable. |
| #33 | Integrated and locally verified | `72592e9`; [worker evidence](spec27/issue-33.md), [independent merge review](spec27/merge-33.md). Full 524/524 tests with 87.71% coverage; merged 306 focused tests/39 Node checks plus compile/format/syntax pass. Nineteen selected browser journeys pass with the documented final-boundary limitation. Password signup and one remembered login replace all public magic access; malformed password/identifier guards, legacy setup, mail limits and fixed MFA protections are preserved. |
| #34 | Pending | Spanish mobile interface |
| #35 | Integrated and locally verified | `390a8f8`; [worker evidence](spec27/issue-35.md), [independent merge review](spec27/merge-35.md). Merged 110 tests and compile/format/syntax pass; five browser journeys with strengthened reruns pass. Five-second HTTP/LiveView notices pause on hover/focus; emission identity preserves newer notices; MFA checks precede dismissal. Notices source coverage 15/15; assembled coverage remains pending. |
| #36 | Pending | Local Authenticator QR |
| #37 | Integrated and locally verified | `07f973d`; [worker evidence](spec27/issue-37.md), [independent merge review](spec27/merge-37.md). Merged 96 server/Money tests, 39 Node and 4 verifier tests plus compile/format/syntax pass. Fifteen selected browser journeys pass; source Money coverage 15/15. Exact chapita display and truthful simulation wording preserve parser, stored currency and all financial identities. |
| #38 | Implementing | Private overview/search/detail worker passed 59 focused admin tests; final browser validation on integrated #33 is in progress |
| #39 | Pending #38 | Read-only movement traceability |
| #40 | Pending | Juegos settings |
| #41 | Integrated and locally verified | `2e0d1a2`; [worker evidence](spec27/issue-41.md), [independent merge review](spec27/merge-41.md). Merged 65 ExUnit/17 Node tests plus compile/format/syntax pass; worker browser winner/loser journey passes. Legacy saved contracts preserved; old binaries are not automatically compatible with new contracts. |
| #42 | Unblocked | Discoverable staging game; #31/#41 prerequisites satisfied |
| #43 | Selected next | Daily and weekly ranking; #31 prerequisite integrated and verified, #41 payout facts available |
| #44 | Pending final frontier | Assembled validation and target receipt |

## Evidence conventions

Workers record concise actual RED/GREEN, commands, outcomes, coverage/gaps and scoped review in `docs/work/spec27/issue-<number>.md`. The coordinator alone updates this record and shared GitHub progress. ECC `tdd-workflow` replaces Matt TDD for every implementation/fix worker; final combined Standards/Spec review remains Matt-owned. No deployment or mail receipt is claimed by local success.

## Standalone SMTP preflight

At the owner's explicit request, a strict-host-key SSH probe from the staging VPS on 2026-11-02 reached `smtp.gmail.com:587`, negotiated certificate/hostname-verified TLS 1.3 and authenticated successfully (SMTP 235). [Authentication receipt](spec27/smtp-preflight.json). After the owner selected the receiver, exactly one plain-text message was submitted (SMTP 250) and the owner confirmed it arrived in Inbox. [Message receipt](spec27/smtp-message-preflight.json). An initial command source-quoting failure was reconciled as a parse error before SMTP execution, then corrected; it did not cause a duplicate message.

Live read-only inspection confirmed the staging app is running source `1c2fb9cb1205faafeb9d2952ce34906c2ff7228d`, with both configured/runtime fake mail and its mail-egress network present. No app configuration/deployment changed. The Gmail connector was unavailable, so receipt placement is explicitly owner-reported; authentication headers were not inspected. This establishes current host connectivity, staging credentials and this bounded delivery, not final-build account mail, production activation or permanent delivery reliability. #44 retains its separate required final-artifact evidence. The approved one-time verification policy is unchanged.
