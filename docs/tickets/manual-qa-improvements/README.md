# Published manual QA improvement tickets

Source: [specification #27](https://github.com/loldlm1/juegamuchachon/issues/27). The owner approved all seventeen slices and the dependency graph. Issues #28–#44 are published as native children of #27, all open and labeled ready-for-agent, with nineteen verified native blocker edges.

T01–T17 remain local planning keys; the GitHub column gives canonical issue numbers. Local body files preserve the approved review text, including historical draft wording and human-readable blockers. Published bodies omit that draft sentence and blocker section, use native relationships, and resolve cross-ticket references to GitHub links. This directory is an index/source record, not a separate local issue tracker.

## Slicing and compatibility

- Each ticket delivers an observable account/player/admin/operator behavior with its own applicable persistence, authorized public workflow, presentation and focused tests. There are no standalone schema, API or UI work queues.
- No separate speculative prefactor is required. T01 introduces the shared sending guard through existing deliberate account actions before new email paths depend on it. Eligibility changes stay within the complete verification/consent/identity journeys.
- Keep intermediate slices compatible and green. T02 separates verification from temporary legacy access; T05 provides verified recovery/passwordless setup; T06 retires old public magic login only after those routes work. Legacy passwords, account/financial identity, owner role and MFA are preserved.
- Shared-file edits are not blockers by themselves. UX, notices, QR, chapita display, Juegos and payout branches can advance independently. Ranking can use controlled settled records before the visible test game exists; financial inspection reads versioned facts and is checked with new payout results again at T17.
- Every ticket inherits simulated staging only, no conversion of test credit, no real cash integration or production activation, no outage bypass, no arbitrary balance/winner overrides and no dedicated administrator action-history system.
- T17 is the one bounded final integration/target gate. It verifies the selected artifact and actual staging mail under applicable separate operational authorization; publishing tickets does not enable SMTP, deploy or grant production access. No broad foundation load/backup drill is added.

## Published issues and direct blockers

| Key | GitHub | Deliverable and approved source | Direct GitHub blockers | Source stories |
| --- | --- | --- | --- | --- |
| T01 | [#28](https://github.com/loldlm1/juegamuchachon/issues/28) | [Bound deliberate account emails across retries and restarts](01-bounded-account-mail.md) | None | 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49 |
| T02 | [#29](https://github.com/loldlm1/juegamuchachon/issues/29) | [Verify email once while allowing unverified browsing and Práctica](02-verification-and-practice-access.md) | [#28](https://github.com/loldlm1/juegamuchachon/issues/28) | 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 38, 42, 43 |
| T03 | [#30](https://github.com/loldlm1/juegamuchachon/issues/30) | [Accept terms once without repeated declarations](03-one-time-terms.md) | None | 2, 3, 4, 5, 6 |
| T04 | [#31](https://github.com/loldlm1/juegamuchachon/issues/31) | [Choose a unique public username without replacing the account](04-public-usernames.md) | None | 7, 8, 9, 10, 11, 12, 13 |
| T05 | [#32](https://github.com/loldlm1/juegamuchachon/issues/32) | [Reset passwords and safely finish legacy password setup](05-password-reset-and-legacy-setup.md) | [#29](https://github.com/loldlm1/juegamuchachon/issues/29), [#31](https://github.com/loldlm1/juegamuchachon/issues/31) | 14, 30, 31, 32, 33, 34, 35, 36, 37, 38, 44 |
| T06 | [#33](https://github.com/loldlm1/juegamuchachon/issues/33) | [Finish password signup and one remembered sign-in](06-password-registration-and-login-cutover.md) | [#30](https://github.com/loldlm1/juegamuchachon/issues/30), [#32](https://github.com/loldlm1/juegamuchachon/issues/32) | 1, 2, 15, 16, 17, 18, 19, 28, 37, 39 |
| T07 | [#34](https://github.com/loldlm1/juegamuchachon/issues/34) | [Simplify Spanish navigation and mobile forms](07-shared-spanish-interface.md) | None | 50, 51, 52, 55, 57 |
| T08 | [#35](https://github.com/loldlm1/juegamuchachon/issues/35) | [Dismiss ordinary notices without hiding unresolved problems](08-notice-lifetimes.md) | None | 53, 54, 55, 56, 57 |
| T09 | [#36](https://github.com/loldlm1/juegamuchachon/issues/36) | [Enroll Authenticator with a local QR and existing fallbacks](09-local-authenticator-qr.md) | None | 58, 59, 60 |
| T10 | [#37](https://github.com/loldlm1/juegamuchachon/issues/37) | [Show exact chapitas and truthful test-credit wording](10-chapita-amounts-and-wording.md) | None | 74, 75, 76, 77, 78, 79, 80 |
| T11 | [#38](https://github.com/loldlm1/juegamuchachon/issues/38) | [Inspect user summaries and search accounts privately](11-admin-user-overview.md) | [#31](https://github.com/loldlm1/juegamuchachon/issues/31) | 61, 62, 63, 64, 65, 70, 73 |
| T12 | [#39](https://github.com/loldlm1/juegamuchachon/issues/39) | [Trace player movements and match outcomes read-only](12-admin-movement-traceability.md) | [#38](https://github.com/loldlm1/juegamuchachon/issues/38) | 65, 66, 67, 68, 69, 70, 73 |
| T13 | [#40](https://github.com/loldlm1/juegamuchachon/issues/40) | [Manage Juegos through the existing safe settings workflow](13-admin-juegos-workflow.md) | None | 61, 71, 72, 73 |
| T14 | [#41](https://github.com/loldlm1/juegamuchachon/issues/41) | [Settle versioned winner and tied-winner prizes safely](14-versioned-winner-payouts.md) | None | 94, 95, 96, 97, 98 |
| T15 | [#42](https://github.com/loldlm1/juegamuchachon/issues/42) | [Play the discoverable staging example with public usernames](15-discoverable-staging-game.md) | [#31](https://github.com/loldlm1/juegamuchachon/issues/31), [#41](https://github.com/loldlm1/juegamuchachon/issues/41) | 10, 11, 91, 92, 93, 94, 95, 96, 98 |
| T16 | [#43](https://github.com/loldlm1/juegamuchachon/issues/43) | [View daily and weekly Ranking de ganancias](16-daily-weekly-net-ranking.md) | [#31](https://github.com/loldlm1/juegamuchachon/issues/31) | 10, 11, 12, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90 |
| T17 | [#44](https://github.com/loldlm1/juegamuchachon/issues/44) | [Verify the assembled QA release and received account mail](17-assembled-qa-and-mail-acceptance.md) | [#33](https://github.com/loldlm1/juegamuchachon/issues/33), [#34](https://github.com/loldlm1/juegamuchachon/issues/34), [#35](https://github.com/loldlm1/juegamuchachon/issues/35), [#36](https://github.com/loldlm1/juegamuchachon/issues/36), [#37](https://github.com/loldlm1/juegamuchachon/issues/37), [#39](https://github.com/loldlm1/juegamuchachon/issues/39), [#40](https://github.com/loldlm1/juegamuchachon/issues/40), [#42](https://github.com/loldlm1/juegamuchachon/issues/42), [#43](https://github.com/loldlm1/juegamuchachon/issues/43) | 99, 100 |

## Execution frontier

[#28](https://github.com/loldlm1/juegamuchachon/issues/28), [#30](https://github.com/loldlm1/juegamuchachon/issues/30), [#31](https://github.com/loldlm1/juegamuchachon/issues/31), [#34](https://github.com/loldlm1/juegamuchachon/issues/34), [#35](https://github.com/loldlm1/juegamuchachon/issues/35), [#36](https://github.com/loldlm1/juegamuchachon/issues/36), [#37](https://github.com/loldlm1/juegamuchachon/issues/37), [#40](https://github.com/loldlm1/juegamuchachon/issues/40), [#41](https://github.com/loldlm1/juegamuchachon/issues/41) have no blockers and can start once implementation is selected. This seventeen-ticket DAG has nineteen direct edges, no cycles or redundant direct edges, and every branch reaches T17 / #44. Shared-file conflicts are not additional dependencies.

## Publication verification

Primary read-back and an independent read-only live audit verified all seventeen titles and reconstructed bodies, open state, ready-for-agent labels, native parents, nineteen blocker edges and reverse relationships. All one hundred source stories remain covered, and a scan of all forty-three repository issues found no duplicate planned titles. Parent #27 body, title, labels, state and comments match the original snapshot; only the requested child associations were added.

[The manifest](manifest.json) records approval, issue identifiers, approved draft and published-body hashes, direct blocker numbers, the parent snapshot and actual verification results.

The ticket-publication phase is complete. No application code, commit, implementation PR, mail activation or deployment was performed. The owner selects the next stage; publication does not start implementation or close the parent.
