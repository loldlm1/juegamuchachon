## Problem Statement

Players encounter unnecessary friction in the current Spanish platform: signup postpones password setup, sign-in mixes emailed access links with two password-login choices, notices stay on screen indefinitely, and registration presents separate declarations instead of one simple terms acceptance. Players have no public username, straightforward password-reset screen, or daily ranking. Unverified players cannot currently practice even though practice has no competitive or financial effects.

The owner has to configure Authenticator from a manual key and inspect a minimal administration page without searchable users or a readable account history. The existing staging game exercises transport and accounting but pays everyone equally regardless of score, limiting manual testing of winners, losses and rankings. Repeated account emails could also damage sender reputation, so the simpler account flow must deliberately minimize mail and prove delivery separately from local tests.

The platform foundation is already merged. This specification defines a new, bounded QA improvement release rather than reopening the completed foundation or activating real payments.

## Solution

Provide username/email/password accounts, one registration-time terms checkbox, one remembered password-login action, and explicit email verification and password reset. Players verify their registration email once before competitive play or chapita financial actions; unverified players can sign in, browse and practice. Confirmation links work once for seven days, reset links work once for fifteen minutes, and resending is a deliberate, limited action. Verified password users continue using the platform during mail outages without an access-policy bypass.

Use chapitas as the game-credit unit, improve the shared Spanish interface without selecting a final brand identity, render Authenticator setup as a local QR, and add simple Resumen, Usuarios and Juegos administration. Show public usernames in games and a daily-first, weekly-optional Ranking de ganancias. Reuse the lightweight staging game with score-based prizes to test complete room, result and balance journeys.

Staging chapitas remain free, simulated and nonredeemable, with two-decimal amounts and a one-for-one Bs reference. Future production purchases and redemption at one Bs per chapita are an agreed separate product direction. Actual cash integration, production activation and conversion of test credit are outside this release.

## User Stories

1. As a new player, I want to register with a username, email and password, so that my account is ready for ordinary password login immediately.
2. As a new player, I want one concise terms checkbox at registration, so that signup is understandable and quick.
3. As a player, I want my actual terms acceptance recorded once, so that I do not repeat it for matches, recharges or withdrawals.
4. As a player, I want a later terms-version change to preserve my recorded acceptance, so that it does not unexpectedly reopen onboarding or block my account.
5. As a new player, I want signup without a separate adult-declaration checkbox or identity-warning message, so that the interface follows the agreed simple consent flow.
6. As a player, I want to read the terms before creating an account, so that I understand what I am accepting.
7. As a player, I want a username of three to twenty ASCII letters, digits or underscores, so that it is easy to enter and recognize in games.
8. As a player, I want usernames to be unique regardless of capitalization, so that two accounts cannot claim the same public identity.
9. As a player, I want username validation to explain a conflict or invalid input clearly, so that I can correct the form without losing my other work.
10. As a player, I want my username to identify me in games, results and rankings, so that other players recognize me without seeing my email.
11. As a player, I want my email to remain private, so that public game screens and rankings do not expose my contact address.
12. As an existing player, I want to select a username before competitive participation or ranking display, so that my existing account joins the new identity model safely.
13. As an existing player, I want my password, balance and history preserved while completing the new account information, so that this release does not create a replacement account or lose my progress.
14. As an existing passwordless player, I want a safe one-time password-setup journey, so that I can adopt the new login flow without an invented or administrator-reset password.
15. As a player, I want to sign in with either my username or email and my password, so that I can use whichever identifier I remember.
16. As a player, I want one Iniciar sesión button, so that I do not choose between confusing email-link and persistence options.
17. As a player, I want my device remembered automatically under the existing session policy, so that I do not sign in repeatedly during ordinary use.
18. As a player, I want logout and credential revocation to end remembered access, so that remembering a device does not prevent me securing my account.
19. As a player, I want to verify my registration email once, so that competitive play and chapita financial actions become available.
20. As a verified player, I want my verification to remain recorded for the same email address, so that it does not expire when an old message link expires.
21. As an unverified player, I want to sign in and browse the platform, so that I can explore before confirming my email.
22. As an unverified player, I want to use Práctica subject to its normal availability, so that I can try the game without competitive or balance effects.
23. As an unverified player, I want clear verification guidance when attempting a restricted action, so that I understand how to unlock competitive play and recharges.
24. As a player, I want a registration confirmation link valid for seven days, so that I have a convenient period to finish signup.
25. As a player, I want confirmation links to work only once and only for confirmation, so that they cannot become reusable login or password-reset credentials.
26. As a player, I want a simple Reenviar verificación action after a lost or expired message, so that I can finish signup without creating another account.
27. As a player, I want opening a link to avoid unintended account changes, so that email scanners or previews do not consume my confirmation.
28. As a verified password user, I want login, play and recharges to continue during SMTP failure, so that mail availability does not interrupt actions that no longer need email.
29. As an unverified player during an SMTP failure, I want browsing and Práctica to remain available, so that I can use those features while waiting for confirmation delivery.
30. As a player who forgot a password, I want an Olvidé mi contraseña screen accepting username or email, so that I can start recovery using either identifier.
31. As a verified player, I want reset instructions sent to my verified email, so that password recovery returns me to my existing account and chapitas.
32. As a player, I want a password-reset link valid for fifteen minutes, so that I can complete a short recovery flow.
33. As a player, I want password-reset links to be single-use and distinct from verification links, so that one email action cannot authorize another.
34. As a player, I want to choose a new password and then sign in normally, so that recovery has an obvious completion point.
35. As a player, I want a successful password reset to revoke previous sessions, so that an older remembered browser cannot keep using my account.
36. As an administrator, I want password reset to preserve Authenticator and its recovery protections, so that email recovery does not bypass the second factor.
37. As a player who forgot a username, I want email login to remain available, so that I do not need a separate username-reminder email flow.
38. As a player, I want invalid, expired or already-used links to offer clear next steps, so that I can request the correct message without exposing account details.
39. As a new player, I want one confirmation email from my deliberate signup, so that duplicate form submissions do not flood my inbox.
40. As a player, I want verification resends and reset messages only after my deliberate requests, so that navigation or ordinary gameplay does not generate mail.
41. As a player, I want repeated clicks and concurrent duplicate requests suppressed, so that one intended action does not create repeated messages.
42. As a player, I want a failed resend to preserve a still-valid earlier link, so that transport failure does not make an existing message unusable.
43. As a player, I want truthful, bounded retry guidance after mail failure or a sending limit, so that I am not told that a message arrived when delivery is unproved.
44. As an account owner, I want public recovery responses not to reveal whether an account exists, so that my email registration is not exposed.
45. As the operator, I want verification and reset to share recipient and global sending limits, so that switching actions cannot bypass the mail budget.
46. As the operator, I want at most one account message per recipient per minute and five per recipient per hour, so that repeated requests are controlled.
47. As the staging operator, I want a shared limit of one hundred real account messages per day, so that staging checks remain bounded.
48. As the operator, I want sending limits to survive application restarts and concurrent requests, so that restarting or racing callers does not reset the protection.
49. As the operator, I want retained IP limits, authenticated Gmail transport and staging recipient restrictions, so that the simpler account flow preserves existing mail controls.
50. As a player, I want consistent Spanish navigation and forms, so that I can find the catalog, account, chapitas and available games easily.
51. As a mobile player, I want usable layouts, labels and primary actions at small widths, so that I can complete the main journeys on my phone.
52. As a player, I want one obvious primary action on each form, so that competing buttons do not make ordinary tasks confusing.
53. As a player, I want ordinary success and information notices to disappear after five seconds, so that they do not accumulate until I dismiss them.
54. As a player interacting with a notice, I want its dismissal paused while hovered or focused, so that I have time to read or use it.
55. As a player, I want field errors beside the relevant input, so that I can fix the actual problem.
56. As a player, I want actionable failures and connection status to remain visible while relevant, so that automatic dismissal does not hide an unresolved problem.
57. As a player using a keyboard or assistive technology, I want labeled controls and understandable feedback, so that the simplified interface remains usable.
58. As an administrator, I want a scannable Authenticator QR generated locally, so that enrollment does not require typing a long key or sending that secret to another service.
59. As an administrator, I want the manual key and supported app-opening fallback retained, so that I can enroll when scanning is unavailable.
60. As an administrator, I want the existing one-use recovery codes, enrollment expiry and fourteen-day verified-session behavior preserved, so that the QR improvement does not weaken access protection.
61. As an administrator, I want Resumen, Usuarios and Juegos sections, so that the dashboard covers daily support without becoming complex.
62. As an administrator, I want a concise overview of users, competitive activity and balances, so that I can understand the current platform state.
63. As an administrator, I want searchable user records with bounded result lists, so that I can find a player without loading all account history at once.
64. As an administrator, I want a user detail view showing the username, relevant account state and private contact information, so that I can support the correct account.
65. As an administrator, I want available and reserved chapitas shown separately, so that I do not mistake an active reservation for missing funds.
66. As an administrator, I want recharge and withdrawal operations with their statuses, so that I can distinguish pending, completed and failed work.
67. As an administrator, I want each movement linked to its source operation or Partida, so that I can explain how the player received or used chapitas.
68. As an administrator, I want Entrada, Premio and Beneficio neto shown accurately for match outcomes, so that I do not confuse a prize with a profit.
69. As an administrator, I want coherent operation and result history, so that reservation, commitment, settlement and refund stages are not counted as unrelated spending.
70. As an administrator, I want financial inspection to be read-only, so that opening a support page cannot create a wallet or change a player's balance.
71. As an administrator, I want existing room, capacity, entry, fee and mode controls retained in Juegos, so that the improved dashboard preserves agreed operating controls.
72. As an administrator, I want settings changes to retain their existing future-offer and draining behavior, so that interface changes do not alter current match conditions.
73. As an ordinary player, I want administrator pages protected by role and MFA checks, so that another player cannot inspect my private financial history.
74. As a player, I want the game-credit unit called chapitas consistently, so that balances, entries and prizes use one recognizable name.
75. As a player, I want exact amounts with up to two decimal places, so that entries, fees and shared prizes match the agreed Bs reference without rounding loss.
76. As a player, I want whole chapita amounts displayed compactly when appropriate, so that common balances are easy to read.
77. As a staging tester, I want test chapitas clearly identified as simulated, free and nonredeemable, so that testing does not imply a real purchase or payout.
78. As the owner, I want staging credit kept separate from future purchased chapitas, so that test balances never become real player liabilities.
79. As the owner, I want the future one-Bs-per-chapita purchase and redemption model recorded separately, so that this QA release does not silently activate cash handling.
80. As a player inspecting a movement, I want the chapita amount and its actual test status presented honestly, so that a production flag alone cannot disguise a simulated transfer.
81. As a player, I want a daily Ranking de ganancias by default, so that I can compare current results.
82. As a player, I want a weekly ranking option, so that I can compare a longer recent period without a more complex ranking screen.
83. As a Venezuelan player, I want ranking days and Monday-start weeks defined in America/Caracas, so that the periods match the intended audience.
84. As a player, I want ranking based on summed Beneficio neto from settled competitive Partidas, so that deposited chapitas or gross prizes do not determine performance.
85. As a player, I want match results attributed to their finish period even when settlement is delayed, so that payment timing does not move performance into another day or week.
86. As a player, I want the top ten and my own position, so that the ranking is useful even when I am outside the leading group.
87. As a player, I want equal net gains to share a rank with stable username ordering, so that tied results are displayed consistently.
88. As a player, I want zero and negative results represented accurately, so that the ranking does not imply everybody profits.
89. As a player, I want recharges, withdrawals, Práctica and cancelled Partidas excluded from gains, so that only completed competitive performance counts.
90. As the operator, I want staging and production rankings kept separate, so that test results do not appear as production performance.
91. As a staging tester, I want a clearly identified lightweight test game discoverable through normal staging navigation, so that I can exercise Salas without a private transport-only interface.
92. As a staging player, I want public username labels and understandable movement/scoring feedback, so that I know who is playing and how the example game works.
93. As a staging player, I want the entry, configured fee, prize rule and start conditions explained before joining, so that I understand the temporary game's conditions.
94. As a staging player, I want the highest score to win the prize pool after the configured fee, so that test results can produce meaningful winners and losses.
95. As a staging player, I want tied highest scores to share the pool with exact, reproducible remainder handling, so that every hundredth of a chapita is accounted for.
96. As a staging player, I want a cancelled Partida to refund the full Entrada without a house fee, so that testing cancellation does not consume credit.
97. As a player with an older result, I want its saved payout rules and receipt preserved, so that a new test-game prize rule does not reinterpret history.
98. As a staging player, I want reconnect, settlement and recovery to retain their existing guarantees, so that the visible test game exercises the real platform journey.
99. As the owner, I want public-workflow, browser and financial regression evidence with measured coverage, so that readiness rests on observed behavior rather than a visual review alone.
100. As the staging operator, I want bounded actual account-email receipt and authentication checks kept separate from fake automated tests, so that a local pass is never reported as proof of Gmail delivery.

## Implementation Decisions

### Scope and existing architecture

- Extend the existing Phoenix/LiveView application and PostgreSQL-backed Accounts, authentication, Admin, Wallets, Rooms, Games, Settlements, Recovery and Mail boundaries. Reuse the present adapter contracts, browser-rendered game architecture, finite match lifecycle and once-only financial operations. No service decomposition or new infrastructure is selected.
- The latest consolidated discussion is authoritative over historical alternatives. There is no SMTP-outage admission bypass, no consistently optional player verification, no player MFA, and no all-time ranking in this release.
- ADR 0007 revises the earlier simulation-only future production model while retaining simulated QA. ADR 0008 selects one-time registration consent and verification, and separates confirmation from reset and login. Existing game, recovery, practice-isolation and environment-separation decisions continue unless explicitly amended here.
- Specification publication does not implement code, publish an application branch, activate SMTP, deploy staging or promote production. The changes described here are acceptance requirements for the separately selected implementation stage.

### Accounts, consent and compatibility

- Add a persisted public username with a case-insensitive uniqueness constraint and validation of three to twenty ASCII letters, digits or underscores. Keep the existing private, unique email and stable account identity; both login identifiers resolve to that same account, wallet and history. Usernames are fixed initially.
- Collect and hash the password at registration using the existing secure password policy. Reject role injection, malformed input and duplicate identifiers without weakening account limits or creating duplicate accounts under concurrency.
- Require one explicit terms acceptance at signup and retain the actual accepted version and time. Remove the separate adult-declaration and identity-warning gates, including their direct database predicates. Do not manufacture an age declaration, rewrite past consent or automatically accept later terms for the player. A later current-version change alone must not force another acceptance or block existing use.
- Existing accounts complete username selection before competitive admission or public ranking. Preserve balances, operations, match records, passwords, roles, MFA enrollment, recovery state and valid access guarantees. Public identity must never fall back to email. Legacy passwordless accounts need a safe ownership-proving password-setup path rather than a generated password or operator reset.
- Historical fake-mail and explicitly authorized manual staging confirmation are not evidence of real mailbox ownership. Preserve factual history and distinguish test-protocol confirmation from genuine mailbox proof for both competitive/financial eligibility and reset authority; a pre-existing confirmation timestamp alone must not become invented proof. Establish any missing genuine ownership through normal authorized verification while retaining isolated test workflows. Do not reset or silently reprovision the existing owner.

### Authentication, verification and reset

- Replace the public mixed login screen with username-or-email plus password and one automatically remembered login action. Preserve the existing fourteen-day player-cookie/session validity and normal renewal/revocation behavior; administrator MFA retains its separate fixed fourteen-day deadline without a sliding extension.
- Remove public magic-link login and its alternative persistence buttons. Verification-only and password-reset credentials must have distinct purposes and lifetimes; neither may be accepted as the other or as a normal login credential. Align isolated fixtures and any retained staging-only QA helpers with these purposes without creating a release mailbox or general login bypass.
- Require email confirmation for competitive participation, recharges and other financial actions. Unverified authenticated users retain browsing, account completion and Práctica, subject to ordinary authentication, game-mode and environment rules. Enforce the distinction on server-side HTTP, connected LiveView, socket/channel and direct operation boundaries rather than only hiding controls.
- A verified account remains verified for its unchanged email. Ordinary password login, play and recharge must not send mail or contact SMTP. During a mail outage these verified actions continue; new unverified players wait for confirmation and may still browse/practice. Do not implement a global or per-player outage bypass.
- Use secure random, purpose-bound, single-use verification credentials valid for seven days. Reenviar verificación deliberately creates a new message under the sending policy. An expired link does not expire the account or erase its information. Successful verification consumes applicable outstanding proof without logging the player in or changing the password.
- Keep email-link opening and inspection free of state changes; email scanners, previews or GET prefetches must not confirm an account, consume proof or reset a password. Verification must bind the intended mailbox to the correct password account without transferring or merging another account, wallet or history. Preserve normal protection when changing the registered email.
- Olvidé mi contraseña accepts either identifier and sends a dedicated single-use fifteen-minute reset link only to the previously verified address. The successful reset changes the password once, revokes prior sessions and outstanding applicable recovery credentials, preserves MFA, and returns the player to normal login. Do not auto-login or add a separate username-reminder journey.
- Unknown-account, unverified-address, exhausted-budget and transport-failure responses must remain truthful and must not expose account existence through message content or avoidable timing differences. An unverified claimed address alone is not recovery authority. No administrator password-reset bypass or player recovery-code setup is added.

### Transactional mail and sending control

- Retain authenticated Gmail SMTP submission using the selected Gmail sender, required certificate/hostname-verified TLS, bounded transport deadlines and sanitized error handling. WasabiHosting provides VPS egress; it is not a newly selected mail relay. No direct-to-recipient VPS mail server, DNS migration or arbitrary sender domain is introduced.
- Confirmation is triggered by deliberate successful signup; resend/reset is triggered only by a deliberate request. Suppress duplicate submissions, including concurrent callers and retries of the same intended action. Page rendering, validation, login, gameplay and periodic reminders must not trigger mail. Do not create an automatic resend/retry loop on rejection, timeout or uncertain acceptance.
- Retain existing IP protection and add shared recipient/global budgets across verification and recovery: at most one account message per recipient per minute, five per recipient per hour, and one hundred real account messages per day on staging. Consume/check budgets atomically and persist them across application restart; a process-local counter alone is insufficient. Do not imply that the staging cap is a reserved Gmail quota or a selected production volume.
- Preserve an existing valid link if a subsequent send fails. Bound token and sending state, avoid credential/provider-response leakage, and provide controlled retry guidance. Sending-window mechanics must be documented and tested at boundaries without allowing action switching, concurrency or restarts to exceed the accepted caps.
- Keep fake/Test delivery for automated tests, fixtures, benchmark activity and isolated restores. Real staging mail uses the existing private configuration mechanism and exact approved recipient allowlist during a bounded operator check, then returns to fake. Never shell-source or execute the raw defaults file; use the established allowlisted private-defaults provisioning mechanism. No secret is embedded in an image, printed, committed or included in an issue.
- Delivery success, inbox placement and reputation are separate from configured mode, an open port, SMTP authentication and provider acceptance. Record only redacted results from actual received mail; do not promise that authentication or these controls prevent every spam classification or provider restriction.

### Shared interface and Authenticator

- Improve Spanish navigation, form grouping, mobile layout, labels, spacing and primary actions using existing interface patterns. Keep the visual direction restrained and defer final branding. Do not expose internal transport, deployment or schema details in ordinary product flows.
- Ordinary success/info notices dismiss after five seconds with hover/focus pause and a usable dismiss action. Inline field validation remains near the input; actionable failures and connection/server status remain visible while relevant. Browser timers and reconnect behavior must not prematurely erase those persistent states.
- Render Authenticator setup QR locally from the existing enrollment URI. Keep the manual setup key, supported app-opening fallback, enrollment expiry, one-use recovery codes and all current role/MFA checks. No external QR service may receive an enrollment secret, and no credential may appear in retained screenshots, traces, logs or issue evidence.

### Administration and financial traceability

- Provide Resumen, Usuarios and Juegos with a concise overview, searchable bounded user lists and user detail. Detail includes relevant private account state, available/reserved chapitas, operation kinds/statuses/times, sources and linked Partida outcomes. Restrict all private views to the existing authorized administrator/MFA policy, including connected-event rechecks and revocation.
- Financial inspection is read-only and must not create missing wallets, initiate settlement, replay transfers or mutate history. Aggregate committed state accurately: pending, completed, failed and released operations have different effects; reservation and commitment are stages of the same journey. Payout-capacity headroom is not spendable or reserved player balance.
- Trace recharges, withdrawals, reservations, commits, prizes, refunds and fees to their actual operation or match source. Display Entrada, Premio and Beneficio neto distinctly; do not assume a settlement operation's nominal amount is the prize or wallet credit.
- Preserve existing future-room settings, capacity bounds, entry/fee rules, competition/practice availability, quoted offers and normal draining semantics. The dashboard does not add arbitrary financial edits, winner overrides, game-code publishing or a dedicated administrative action-history system.

### Chapitas, ranking and the temporary game

- Display game amounts as chapitas with exact two-decimal accounting and Spanish presentation, using compact whole-number display when appropriate. Keep integer minor-unit arithmetic and preserve existing financial identities; a label change must not reset amounts or reinterpret historical operations.
- Staging uses free non-purchasable, nonredeemable test chapitas with the one-for-one simulated Bs reference. Never convert test credit into future purchased chapitas. Future real purchases/redemption at one Bs per chapita require their separate cash integration and launch work; do not hide simulation wording merely because an environment is called production while its transfers remain mocked.
- Add a global ranking within each environment, daily by default with a weekly option. Use America/Caracas local calendar days and Monday-start weeks, deriving boundaries from durable authoritative finish times. Include a result only after successful settlement, attributing delayed settlement back to its finish period rather than the time of payment.
- Rank the sum of Beneficio neto, defined as Premio minus Entrada, with top ten plus the signed-in player's position. Include zero and negative results, shared positions for equal net gain and stable username ordering within ties. Exclude recharges, withdrawals, practice and refunded/cancelled matches; never expose email or mix environment data. No all-time view or speculative additional filters are selected.
- Reuse the finite lightweight fixture for a clearly identified, replaceable staging test game reached through normal staging navigation. Keep server-authoritative scoring, finite matches, existing room/start conditions, reconnect, once-only settlement and crash/refund recovery. Do not enable the fixture or its outcome controls in production.
- Freeze a new supported prize contract for the staging example: highest score receives the pool after the existing configured house fee; tied highest scores share that pool. Allocate residual hundredths by a deterministic documented rule, preserving the whole pool exactly. Cancelled matches refund the full entry without a fee.
- Preserve older frozen rules, payout versions, receipts and result readability. Choose settlement behavior from the saved contract rather than replacing a global payout interpretation. House fee, player net loss and prize must remain distinct: a player's entry minus prize is not independently the house's commission. Aggregate ledger conservation and the once-charged configured pool fee must hold for winners, losers and ties.

## Testing Decisions

### Confirmed boundaries and prior art

- The user explicitly confirmed keeping the approved testing boundaries during specification: public HTTP/LiveView/Channel journeys with PostgreSQL, browser tests for visible behavior, and separate staging SMTP receipt checks. This is confirmation of existing seams, not a new requirements interview.
- Use the authenticated public platform workflow as the primary seam, backed by real PostgreSQL. Exercise behavior as ordinary player and administrator accounts with the existing controlled clock, game and payment adapters and fake mail. A good test observes responses, durable outcomes and security/financial invariants; it does not mirror helper functions, count internal calls or depend on private process state.
- Reuse existing Accounts and account-journey tests, UserLive registration/login/confirmation/settings tests, mail configuration/SMTP/notifier/failure tests, account-limit tests, wallet/withdrawal/room/game-transport journeys, practice journeys, Admin MFA/lifetime/recovery tests and settlement/recovery/concurrency suites. Their current passwordless signup, magic-link recovery, adult/current-terms gates, unverified-practice rejection and equal-prize fixture expectations are prior art to update deliberately, not proof that the proposed behavior already works.
- Use the existing browser account, owner-bootstrap, admin, catalog, room, practice, game, settlement and wallet journeys for behavior that genuinely lives in the browser. Cover single remembered login, mobile forms/navigation, public username labels, ordinary-alert timing with hover/focus pause, persistent failures/connection state, local QR/manual fallback, user search/detail and ranking-period selection. Keep sensitive token/MFA artifacts out of traces, screenshots and logs.
- Retain controlled loopback SMTP transport/configuration tests and fake recipient fixtures for deterministic delivery failure and TLS behavior. They do not prove actual Gmail receipt. Reuse existing owned-backend restart probes and independent PostgreSQL concurrency patterns for durability and race evidence rather than adding a new test service.

### Required behavioral coverage

- Cover fresh signup, malformed and concurrent duplicate usernames/emails, case-insensitive login, role injection, public email privacy, existing-account username completion, passwordless legacy setup, factual consent migration and owner password/role/MFA/balance/history preservation. Explicitly distinguish genuine mailbox proof from historical fake/manual confirmation across competitive/financial admission and password-reset authority; preserve isolated test workflows without claiming real receipt or ownership.
- Cover unverified browsing/practice and denied competitive/financial operations through HTTP, connected events and Channels, including direct database eligibility paths. Cover verified password access while SMTP fails and demonstrate the absence of any outage bypass or repeated terms gate.
- Cover verification/reset purpose separation, correct account binding, seven-day/fifteen-minute boundaries, invalid/wrong-purpose/replayed credentials, harmless scanner/GET visits, one-time consumption, email-change protection, failed-resend preservation, prior-session revocation and retained administrator MFA. Use controlled time rather than long sleeps.
- Cover deliberate-action-only sends, duplicate concurrent requests, retained IP controls, recipient/global caps shared between verification/recovery, boundary/reset semantics, exhausted durable state, application restart and transport rejection/timeout. Assert absence of mail from ordinary login, page refresh, validation or game actions, and absence of real-recipient traffic from automated fixtures.
- Cover unauthorized and revoked administrator access, local QR secrecy, read-only inspection without wallet creation, bounded search, correct operation-stage aggregates and provenance of each movement. Verify available/reserved values separately from incoming payout headroom and match prize separately from entry/net.
- Cover authoritative winner/tie results, exact fee/pool/remainder conservation, cancelled-match full refunds, concurrent financial activity, duplicate settlement/recovery, and readability of older frozen contracts. Cover daily/weekly Caracas boundaries, Monday week start, delayed settlement attribution, zero/negative totals, tie ordering, top ten/own position, private email exclusion and omission of nonmatch activity.
- Keep Práctica browser-local, without competitive or wallet effects, and verify that the temporary fixture and its controls remain unavailable in production. Preserve the current tested room/population budget; do not claim that a new UI proves greater capacity or the future real game's capacity.

### Verification and target evidence

- Later implementation uses ECC TDD with focused intended RED, complete GREEN and refactoring evidence, then independent review where useful, security review for auth/mail/admin/financial paths and the project verification loop. Retain the measured 80% overall application coverage gate and disclose remaining gaps without weakening tests.
- Run the applicable existing compile-with-warnings-as-errors, formatter check, application tests/coverage, asset build, relevant browser journeys, affected restart/operations checks and dependency audits through the established Mix/npm runners. There is no configured standalone TypeScript type-checker to claim as a passing check. Broaden testing when changed behavior or failures justify it.
- Test schema/account/payout compatibility against preserved fixture records and the preceding known-good release where affected. Migration and image rollback are distinct from restoring data; do not promise that a new schema is automatically reversible.
- During a separately authorized bounded staging check, prove actual received confirmation, resend and reset mail using approved recipients and the identifiable artifact. Inspect visible sender, intended staging HTTPS links, received SPF/DKIM/DMARC results, once-only/expired-link behavior and observed inbox/spam placement. Preserve redacted evidence only; then restore fake delivery. An open SMTP port or a local/loopback pass cannot satisfy this target check.
- No application tests, coverage measurement, real delivery, migration or target deployment have been performed by writing this specification. Publication and the ready-for-agent label mean the scope is ready for implementation, not that target acceptance or production readiness has been achieved.

## Out of Scope

- Implementing, committing/pushing application changes, creating implementation tickets/branches/PRs, deploying, enabling live mail or promoting production solely because this specification is published.
- Real bank-transfer acceptance, payment-provider integration, actual purchases/payouts, conversion of test balances, live cash launch or a claim of legal/compliance readiness for that separate product.
- Final frontend brand identity, the real first game's mechanics or production prize design, extra public games, higher capacity, spectators, automatic queues or competitive bots.
- Player MFA, phone/SMS recovery, a separate username-reminder email feature, administrator password-reset bypasses, SMTP-outage admission exceptions and public release mailbox/helper endpoints.
- Arbitrary balance editing, manual winner/award overrides, game-code publishing, bulk exports and a dedicated administrative action-history system.
- Repeated adult/identity declarations or per-match/recharge/withdrawal terms acceptance, invented age or mailbox proof, and automatic consent to later terms versions.
- Paid domains/mail providers, DNS migration, a direct-to-MX VPS mail server, marketing campaigns, automatic reminder/retry loops, permanent inbox-placement guarantees and selection of production sending volume.
- All-time rankings, final public-game capacity claims, changes to the approved owner session duration, automatic owner reprovisioning or resets of existing passwords/MFA/secrets.

## Further Notes

- This specification synthesizes the confirmed manual-QA discussion and its twenty-one answered questions; the latest consolidated choices supersede earlier alternatives. The user confirmed both the final scope and the retained testing boundaries and explicitly invoked to-spec to publish the result.
- The baseline is merged [platform foundation PR #22](https://github.com/loldlm1/juegamuchachon/pull/22), with the earlier [foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1) retained as historical context. Publish this as a new specification in the owner's repository, not an amendment to the merged PR or an automatic reopening of the closed SMTP follow-up.
- Apply ready-for-agent with no additional triage. Ticket decomposition, implementation coordination and release operations remain separately selected stages; do not invoke them automatically.
- Domain decisions ADR 0007 and ADR 0008 distinguish future purchased chapitas from test credit and record one-time verification/consent. This specification is self-contained about those decisions so an issue reader does not need a chat transcript to determine accepted behavior.
- The owner reports WasabiHosting SMTP egress approval. Connectivity, authenticated transport and actual received mail remain facts to establish during the bounded target check; credential presence is not permission to activate a service or replace deployed configuration.
- The seven-day verification and fifteen-minute reset lifetimes and the staging sending caps are accepted product choices. Primary [OWASP email-verification guidance](https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html) and [password-reset guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) support purpose-bound, single-use, expiring credentials and abuse controls, not a universal prescribed duration or guaranteed inbox result.
