# Manual QA improvements discussion

Status: scope and testing boundaries confirmed; specification [#27](https://github.com/loldlm1/juegamuchachon/issues/27) and its [seventeen implementation tickets](../tickets/manual-qa-improvements/README.md) are published and verified with ready-for-agent labels. Requested on 2026-11-02 using `mattpocock-skills:grill-with-docs`, then explicitly advanced by the owner to to-spec and to-tickets. All questions Q1–Q21 have answers, reconciled below. Application implementation, target verification, commits and deployment remain unperformed.

## Confirmed consolidated scope

This section is the current decision set. Later answers supersede conflicting historical proposals below, especially the abandoned SMTP-outage bypass and all-time ranking.

1. **Simple accounts:** register with username, email, password and one terms checkbox. Username is unique ignoring case, 3–20 ASCII letters/digits/underscores, fixed initially and public in games/results/rankings. Email stays private; username/email identify the same account and wallet. Existing users choose a username before competitive participation/ranking without changes to their balance, password or MFA; public names never fall back to email.
2. **Simple login:** username or email plus password, one Iniciar sesión button, automatically remembered under the established player-session policy. Remove public magic-link login and the two persistence choices. Retain the fixed fourteen-day administrator MFA window and all normal revocation.
3. **Verification:** confirm registration email once to unlock competitive play, recharge and financial actions. Unverified users can sign in, browse and practice. Verified status persists for the unchanged address. Dedicated verification-only links are single-use and valid for seven days, with Reenviar verificación if lost/expired. No outage bypass: verified password users are independent of SMTP; unverified users await delivery while retaining browsing/practice.
4. **Password reset:** Olvidé mi contraseña accepts username or email and sends a distinct single-use fifteen-minute reset link to the previously verified email. After success revoke previous sessions, preserve MFA and return to normal login. Generic responses protect account existence. A forgotten username needs no extra mail journey because email login is supported. Verification resend never resets a password or logs someone in.
5. **Signup terms:** one acceptance once for the account, retaining accepted version/time. Remove separate adult declaration/identity-warning UI and repeated terms requirements for playing, recharging or withdrawing. Do not fabricate age proof, auto-accept future terms or reopen onboarding merely because the current terms version changes.
6. **Lightweight UI:** consistent Spanish forms/navigation, spacing, mobile behavior and clear primary actions, with final brand identity deferred. Success/info alerts disappear after five seconds, pausing on hover/focus; form errors stay inline, actionable failures/connection status remain visible. Authenticator setup renders a local QR with manual fallback and existing recovery controls.
7. **Simple administration:** Resumen, Usuarios and Juegos, with searchable users and a user-detail page showing available/reserved balance, operations/statuses, match results and the source of each movement. Financial records are read-only; retain existing game/room controls. No new arbitrary balance edits, administrator history system or winner override.
8. **Chapitas:** two-decimal game credits, with compact whole-number display where appropriate. Staging uses free, nonredeemable simulated chapitas with a one-for-one Bs reference; test credit never converts to real value. Future production purchases/redemption at 1 Bs per chapita are agreed as a separate cash product, not enabled by this QA change set or by hiding simulation wording.
9. **Ranking and staging game:** daily default, weekly option, America/Caracas (week starts Monday), top ten plus the signed-in player's position, usernames only. Rank net match gains, using match-finish period attribution and only settled competitive results; ties share rank with stable username display order. Recargas, withdrawals, practice and cancelled matches contribute nothing. Reuse the staging-only finite fixture with understandable player labels; highest score wins the pool after the configured fee, tied highest scores split it, cancellation refunds the entry. Preserve older saved payout contracts and exact two-decimal conservation.
10. **Transactional email:** keep the selected authenticated Gmail SMTP relay, verified TLS, private configuration and staging recipient allowlist. Send a confirmation for deliberate signup and send verification/reset again only after a deliberate request; do not send from page refresh, validation, login, game activity or periodic reminders. Suppress duplicate concurrent submissions; no automatic resend/retry loop. Apply the accepted recipient cooldown (one/minute), recipient hourly cap (five/hour) and shared staging cap (one hundred/day) across verification/recovery, surviving restarts. A failed resend must not invalidate a still-valid existing link. Keep automated tests fake and real staging receipt checks bounded and separate. Production sending volume is deferred to its own rollout.

## Implementation acceptance boundaries

- ECC TDD and the project's existing runner/checks apply when implementation is separately selected. Verify public HTTP/LiveView/Channel workflows with PostgreSQL and relevant browser journeys, then use security review and the verification loop. Preserve the 80% coverage policy and report measured results and gaps, not inferred coverage.
- Exercise new/existing accounts, username collisions/private email handling, passwordless legacy setup, stored consent without forced repeat prompts, and genuine verification versus historical fake/manual confirmation. Preserve the existing owner's password, role, MFA and fourteen-day window; no automatic resets or invented mailbox proof.
- Enforce verification consistently on competitive/financial server paths, including raw queries. Test unverified browsing/practice, verified login/play during mail failure, and the absence of any outage bypass.
- Exercise verification/resend/reset purpose separation, wrong/expired/replayed links, email scanner/prefetch GET behavior, concurrent duplicate submissions, transport failure, quota exhaustion, recipient/global limits across restarts alongside retained IP limits, and session revocation without MFA bypass. Opening an email link alone must not perform a state-changing action.
- Exercise concurrent movements, prize/fee conservation, split-prize remainder handling, historical match readability, user-detail traceability and ranking date boundaries/ties. Financial aggregates must use actual committed outcomes and distinguish available/reserved balances, operation stages, prizes and net gains.
- Real email acceptance must separately check actual received sender/HTTPS links, SPF/DKIM/DMARC results and observed inbox/spam placement from approved recipients. No permanent inbox/reputation guarantee follows. Port enablement and SMTP acceptance alone do not prove receipt.
- Application code is unchanged in this discussion. Documentation received direct whitespace/link validation and an independent read-only consistency review, not application test execution. Commits, tickets/PRs, staging delivery and production activation remain unperformed.

## Baseline and continuity

- Inspected clean `main` at `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. GitHub confirms [PR #22](https://github.com/loldlm1/juegamuchachon/pull/22) merged on 2026-11-02. These requests need a new change set after the discussion; historical open-PR status in prior records is stale.
- Preserve the root [glossary](../../GLOSSARY.md) and the current QA simulation boundary in [ADR 0003](../adr/0003-nonredeemable-simulation-balances.md). The third-round Q13 answer selects the future purchased/redeemable chapita model in [ADR 0007](../adr/0007-test-and-purchased-chapitas.md); it does not activate real funds or convert test credit.
- Preserve the already approved fixed fourteen-day administrator window, normal MFA and credential/session revocation. See [prior decision](domain-email-owner-discussion.md#administrator-duration-implementation-facts-that-affect-the-decision). Some older operational text still describes twenty minutes; current code uses fourteen days.
- [Issue #23](https://github.com/loldlm1/juegamuchachon/issues/23) was closed as deferred after merge. The owner now reports SMTP egress approval and proposes staging mail testing. Port approval is owner-reported; this discussion has not connected to the VPS, enabled delivery or proved receipt.
- The discussion authorized local discussion/domain documentation, not implementation or infrastructure changes. The owner's subsequent explicit to-spec invocation authorized specification creation and publication as issue #27. No commit, account change, email delivery, infrastructure operation or deployment was performed.

## User proposals

1. Dismiss ordinary alerts automatically.
2. Register with username, email and password, with simple terms acceptance and less alarming copy; remove the separate adult declaration.
3. Use one username-or-email/password login and automatically remember the device; remove magic-link login and the two persistence buttons.
4. Show a QR for admin Authenticator enrollment.
5. Provide a simple administration dashboard for users, games and traceable balance activity to support players.
6. Show usernames in games and a ranking of player gains.
7. Improve usability and consistency while deferring the final visual identity.
8. Provide an explicit email-based forgot-password journey.
9. Validate secure, abuse-resistant transactional SMTP and actual staging receipt under the provider's permitted use.
10. Reuse or introduce a lightweight temporary staging game to test rooms and related journeys.

## Facts that affect the decisions

| Area | Current evidence | Implication |
| --- | --- | --- |
| Registration | `accounts/user.ex` has no username; registration collects email and two declarations, with password set later. | Public usernames need uniqueness and an existing-account migration policy. Removing the adult declaration changes an accepted requirement. |
| Confirmation and recovery | `Accounts.login_user_by_magic_link/1` rejects ordinary unconfirmed password accounts; recovery currently uses access links and settings. | Password signup needs a revised confirmation flow; a dedicated password-reset journey cannot simply delete the current access UI. |
| Persistence | Player sessions/cookies last fourteen days, with token renewal after seven days. Admin proof has its own fixed fourteen-day deadline. | A single remembered-login button can preserve the established duration and revocation rules. |
| Alerts | Flash component has no timer; connection notices use the same component. | Transient success/info notices and ongoing connection/errors need separate lifetimes. |
| MFA | Enrollment already produces a local `otpauth:` URI, a manual key and one-use recovery codes. | Render the QR locally; preserve manual fallback and do not disclose the secret to an external QR service. |
| Admin | Minimal overview and existing game-mode/room settings; financial operations, ledger entries and results already exist. | Distinguish displaying financial history from adding administrative action history or new balance-changing powers; dedicated administrative audit history was previously excluded. |
| Ranking | Participation stores prize and net amount; glossary defines net benefit as prize minus entry. | A gains ranking must choose a metric, period, eligible matches and tie handling; wallet balance and deposits are not match performance. |
| Temporary game | Internal finite fixture has movement, scores, ranks, reconnect and settlement, gated to staging/test. Rewards currently split equally after fees regardless of score. | Reuse is possible, but a meaningful gains leaderboard needs an explicit reward decision. |
| Mail | Existing authenticated Gmail SMTP relay has verified STARTTLS, bounded delivery and fake/test isolation. There is no independent recipient-only cooldown or enforced daily application sending cap. | Keep the selected sender/relay unless reopened; add proportional abuse controls and measure actual received-message authentication. Port access alone proves neither delivery nor inbox placement. |

Implementation references: `lib/juegamuchachon_web/live/user_live/`, `lib/juegamuchachon/accounts.ex`, `lib/juegamuchachon/accounts/user_token.ex`, `lib/juegamuchachon_web/user_auth.ex`, `lib/juegamuchachon_web/components/core_components.ex`, `lib/juegamuchachon_web/controllers/admin_html.ex`, `lib/juegamuchachon/admin.ex`, `lib/juegamuchachon/games/finite_fixture.ex`, `lib/juegamuchachon/settlements.ex`, `lib/juegamuchachon/mail/` and `lib/juegamuchachon_web/account_guards.ex`.

## Decision tree: first-round proposals

| Question | Recommended decision | Decisions unlocked by the answer |
| --- | --- | --- |
| Q1: Value model | Keep this release strictly simulation-only. | Age/terms treatment, balance terminology, audit semantics and ranking/reward rules. |
| Q2: Confirmation | Create the password account at signup; permit browsing/practice while pending, with confirmed email required for competitive play and balance operations. | Username rules, account migration, confirmation/reset journeys and failure cases. |
| Q3: Dashboard powers | Begin with overview, searchable users, user activity/balance history and existing game/room controls; financial history is read-only. | Exact metrics, filters, traceability and any later administrative change-history requirement. |
| Q4: Feedback | Success/info dismiss after five seconds, paused on hover/focus; actionable errors and connection status remain visible; form errors stay inline. | Accessible shared UI behavior and page-level acceptance checks. |
| Q5: Staging game | Reuse the internal finite fixture with a small understandable player screen and staging-only discovery. | Room journey, score/reward rules, QA accounts and removal/replacement boundary. |
| Q6: Mail abuse protection | Add a recipient cooldown and shared sending budget to confirmation/reset requests, retaining existing IP limits and generic responses. Preserve the already selected Gmail relay, staging recipient allowlist and fake automated tests. | Specific sending limits, reset-token behavior and bounded target acceptance. |

## First-round answers

| Question | Owner's answer | Recorded result |
| --- | --- | --- |
| Q1 | Yes for staging; proposes replacing Bs/Saldo with chapas or chapitas, with equal amounts in Bs and credits. | Simulation remains the existing boundary. The proposed name and one-for-one scale are not settled; clarify whether Bs funding is simulated and distinguish any future purchased/redeemable credits. Do not infer live payment authorization or supersede ADR 0003. |
| Q2 | Yes, but confirmation must not prevent play when SMTP is unavailable. | Email-confirmed play is conditional. Recommend an explicit staging policy that can permit unconfirmed QA play; never infer mailbox verification or automatically broaden access because a delivery fails. Environment scope and transition behavior await confirmation. |
| Q3 | Yes; should stay non-complex. | Accept overview, searchable users, read-only player financial/activity history and existing game/room controls. No new balance-changing administrator powers or administrative change-history system accepted. |
| Q4 | Yes. | Accept five-second success/info notices with hover/focus pause, inline validation, and persistent actionable errors/connection status. |
| Q5 | Yes, including the recommended detail for now. | Accept reusing the staging fixture and net match gain as the ranking metric. A score-based prize distribution has not yet been selected. |
| Q6 | Yes. | Accept recipient cooldowns and a shared sending budget alongside existing IP limits and generic responses. Numerical limits and recovery details remain open. |

The accepted net-gain ranking concept is in the [glossary](../../GLOSSARY.md). At the end of this round the credit name and production value semantics were still open. The second round below settles the name; no new ADR is accepted yet.

## Decision tree: second-round proposals

| Question | Recommended decision | Decisions unlocked by the answer |
| --- | --- | --- |
| Q7: Credit name and value boundary | Use chapitas, with an example one-for-one simulated Bs scale on staging; keep them free and nonredeemable and describe the holding as saldo de chapitas. | Canonical glossary definition, decimal/display rules, simple terms/age treatment and any separate future real-money proposal. |
| Q8: Confirmation fallback | Use an explicit operator-selected staging QA policy when mail is unavailable, without setting confirmed_at. Delivery failures never automatically bypass confirmation; ordinary production confirmation and administrator MFA remain required. | Existing pending accounts, later confirmation transitions, resend and reset behavior in unavailable-mail mode. |
| Q9: Public usernames | One unique username ignoring case, 3–20 unaccented letters/digits/underscores, fixed initially; existing accounts choose privately before competitive play/ranking while retaining email login. Never derive public names from email. | Migration and validation acceptance checks and display behavior. |
| Q10: Ranking scope | Global within each environment, weekly by America/Caracas from Monday plus all-time; show top ten and the signed-in player's position. Equal net gains share a rank; usernames provide stable display order. Include only settled competitive matches and keep zero/negative results. | Date boundary, eligibility and tie acceptance examples. |
| Q11: Temporary-game rewards | Highest score wins the pool after the configured fee; tied highest scores share it, with published rules and full refunds for cancelled matches. Preserve historical fixture payout rules. | Score ties/rounding, staging QA and ledger/settlement checks. |
| Q12: Initial mail budget | Real staging mail: one message per recipient per minute, five per recipient per hour and one hundred total per day, shared across confirmation/recovery and retained across restarts. Fake tests do not consume real budget. | Delivery rejection UX, token policy, exact target acceptance and later production budget. |

## Second-round answers

| Question | Owner's answer | Recorded result |
| --- | --- | --- |
| Q7 | Yes; only staging should say simulated, and production should drop that wording. | Accept chapitas as the credit unit and one-for-one simulated Bs scale in staging. Production wording/value intent reopens ADR 0003's initial-production boundary; clarify future purchase/redemption and this change set's delivery scope before replacing that decision. Do not merely hide simulation wording around a fake payment adapter. |
| Q8 | No to the staging-only exception: SMTP failure must not stop people playing or recharging chapitas in staging or production. | The availability requirement applies to both environments. Remove the proposed production-only mandatory verification assumption. Recommend consistent optional player email verification, with genuine proof retained separately from access eligibility; that exact policy still needs confirmation. Admin MFA remains independent. |
| Q9 | Yes; username should appear as the player's in-game label. | Accept unique case-insensitive usernames, 3–20 unaccented letters/digits/underscores, fixed initially, plus existing-user completion without public email fallback. Names appear on player characters and in game results/rankings. |
| Q10 | Yes, but daily first, then weekly for simplicity. | Accept daily default and weekly option using America/Caracas, retaining the agreed net-gain metric, top ten plus own position, tied ranks and match-finish attribution. Drop the proposed all-time view from this version. |
| Q11 | Yes for the example game/testing. | Accept highest-score prize pool after the configured fee, shared by tied highest scores, with full entry refunds on cancellation. Keep this rule confined to the temporary staging game; preserve saved older payout contracts. |
| Q12 | Yes for now. | Accept the proposed staging mail budget and recipient limits. Production numerical sending budget is not selected by this answer. |

At this point the glossary included Chapita, Chapita de prueba and Nombre de usuario. The third round below settles future purchase/redemption and adds its separate domain concept and ADR.

## Third-round questions

- Q13: Confirm whether future production chapitas are bought with real Bs and redeemable back into Bs at one-for-one value, while this QA change set uses staging simulations and leaves real funding/payout integration and activation to separately approved work. Changing words alone cannot turn the current mock-payment implementation into real funding/payout.
- Q14: Confirm consistently optional player email verification in both environments, keeping play/recharges independent of SMTP availability and recording genuine mailbox proof separately from eligibility. Existing QA/manual confirmation is not proof of real mailbox ownership. Administrator MFA remains independent.
- Q15: Confirm automatic email recovery only through an already verified recovery email, with a single-use fifteen-minute link, revocation of existing sessions and normal login afterward. When mail is unavailable, play/existing logins continue and email recovery reports temporary unavailability; no username-only recovery or automatic administrator override is introduced. Unverified users can play/recharge but need voluntary ownership verification before relying on email recovery.
- Q16: Confirm two-decimal chapita amounts for entries, fees and split prizes, keeping monetary arithmetic exact and the one-for-one reference scale.

## Third-round answers

| Question | Owner's answer | Recorded result |
| --- | --- | --- |
| Q13 | Yes, exactly. | Accept future real Bs purchases and Bs redemption at 1:1, without conversion of test balances. Keep this QA change set on simulated transactions and separate actual cash integration/activation, as proposed. Record the consequential boundary in ADR 0007. |
| Q14 | Normally verify email before play/recharge, but SMTP failures must not prevent those actions. Player MFA is considered too complex for now. | Reject consistently optional verification. Normally require genuine email verification, with an outage exception in both environments. No player MFA in this version. The exact outage activation/restoration policy remains open. |
| Q15 | Asks whether linking a username to one email is simpler, and requests a simple, scalable, safe recommendation. | Recommend one account with one unique username and one unique email, a stable account identity owning the wallet/history, and a dedicated reset to the previously verified email. Do not treat this request for advice as acceptance of the proposed recovery policy. |
| Q16 | Yes; decimals are acceptable to match Bs. | Accept two decimal places for chapitas and exact fee/prize arithmetic, with compact whole-number display where appropriate. |

## Facts relevant to the remaining account flow

- Already confirmed players who have a password or a valid session do not call SMTP to log in, play or recharge. Password checks use the database/hash; eligibility checks read account/declaration state. The former proposed outage exception would chiefly have affected new/unverified users; the fourth-round answer below replaces it. Existing passwordless users still need a safe one-time password-setup path; do not assume all old accounts already have a password.
- Verification currently appears in shared eligibility and explicit game/room/settlement queries. The selected account changes must remain consistent across admission, reconnect, settlement and result access rather than only changing the signup form.
- Fake/manual staging confirmation is not genuine proof that a person controls a mailbox. Keep mailbox proof, access eligibility and administrator MFA distinct.
- Email verification/reset never transfers or merges accounts, wallets or history. A claimed email alone must not authorize taking over the username and chapitas of another account.
- Practice is currently confirmation-gated in both routing and the practice context. The fourth-round browse/practice allowance is a real change: remove that confirmation gate for practice while preserving authenticated access and all competitive/financial gates. Current confirmation mail is a fifteen-minute login token; implement a distinct verification-only token instead of lengthening a login credential to seven days.

## Fourth-round proposals

- Q17: Normally require email verification; permit an explicit operator-controlled mail-outage mode in staging or production for unverified play/recharge. Do not activate it from a single failed request or mark users verified. After recovery preserve current matches/balances and require confirmation before new competitive entries/recharges. Confirmed password users remain unaffected, and administrators retain MFA.
- Q18: Adopt one account with one unique username and email, login by either identifier/password, and dedicated recovery to the previously verified email. Use one-use fifteen-minute reset links, revoke old sessions and require normal login after reset. Unverified players admitted during an outage have no automatic email recovery until ownership is safely established; an unavailable SMTP service cannot perform email recovery. Do not add player MFA or an improvised administrator password-reset bypass.
- Q19: Use a single terms checkbox and concise truthful test-credit terms for this simulated QA release, removing the separate adult declaration/identity warning from that flow. Keep actual cash-product terms and age eligibility in the separately agreed cash work; do not infer that renaming credits resolves those requirements.

## Fourth-round answers

| Question | Owner's answer | Recorded result |
| --- | --- | --- |
| Q17 | Only players who confirm their email once may play/recharge/use the financial features. Unverified players browse and practice. Proposes a verification link that never expires. | Accept the clarified verification boundary; it replaces the earlier outage admission exception in both environments. Verified status persists. During SMTP failure verified password users continue and unverified users retain browsing/practice while waiting for confirmation. Distinguish permanent verified status from the as-yet undecided token lifetime. |
| Q18 | Asks whether recovery means password reset, username reminder, or resending verification. | Clarify these purposes without inventing a separate account-recovery journey. Recommend the requested forgot-password feature, with either username or email as input and reset mail sent only to the verified address. Forgotten username needs no extra journey because email login remains available. Verification resend is its own simple action. No final reset-policy acceptance inferred yet. |
| Q19 | Yes; one simple terms acceptance once for the account, with no further adult/terms prompts in funding or payout. | Accept one signup checkbox and remove the separate adult declaration/identity warning; do not add later transaction-time terms prompts. Store the terms version/time actually accepted; existing accounts are not blocked merely because a newer version exists. This does not claim automatic consent to arbitrary future changes or legal sufficiency for a cash launch. |

These consequential account access/consent decisions are recorded in [ADR 0008](../adr/0008-registration-verification-and-consent.md). Do not add or build the previously discussed outage switch.

## Fifth-round proposals

- Q20: Permanent account verification, with a single-use registration confirmation link valid for seven days and a simple Reenviar verificación action if lost/expired. The owner proposed no expiry; seven days is a recommendation awaiting acceptance, not an OWASP-mandated duration. Resending creates a fresh link without changing the account/password; ordinary page visits and email scanners must not consume proof or log users in.
- Q21: Dedicated Olvidé mi contraseña journey: input username or email, send to the already verified address, use a one-use fifteen-minute token, choose a new password, revoke old sessions and sign in normally. Preserve administrator MFA. Unverified users receive verification guidance, never an automatic reset through an unproven address; responses must not reveal account existence. Verification resend is not password reset, and email login covers forgotten usernames.

## Fifth-round answers

| Question | Owner's answer | Recorded result |
| --- | --- | --- |
| Q20 | Accepts the recommendation. | Accept dedicated single-use seven-day verification links and a simple resend action; verification status itself persists. |
| Q21 | Yes; emphasizes avoiding repeated no-reply emails and Gmail/VPS reputation problems. | Accept the dedicated fifteen-minute single-use password-reset journey, session revocation and normal login afterward. Apply the previously accepted sending limits and deliberate-action-only email policy, with duplicate suppression and no automatic resend loops. No unconditional spam/delivery guarantee is inferred. |

The design frontier is empty. No new product question remains. The owner explicitly confirmed that the consolidated checklist captures the plan and invoked to-spec. Existing account/password/MFA data, passwordless legacy setup and actual staging receipt proof are acceptance boundaries, not reasons to reopen settled product choices.

## Specification publication

- Selected stage: explicitly invoked to-spec; the owner subsequently answered Keep the approved testing boundaries to the skill's focused seam check. Retain public HTTP/LiveView/Channel workflows with PostgreSQL, browser behavior checks and separate bounded staging SMTP receipt acceptance.
- Local specification: [manual QA improvements](../specs/manual-qa-improvements.md), with all seven required template sections and one hundred numbered user stories. Implementation decisions contain no specific file paths or code snippets.
- Published issue: [#27 — Simplify player accounts, administration and chapita game workflows](https://github.com/loldlm1/juegamuchachon/issues/27), created at 2026-11-02T20:47:18Z in the verified owner repository loldlm1/juegamuchachon. GitHub reports OPEN with ready-for-agent.
- Read-back verification proves the published body exactly matches the local specification, SHA256 aa83380117089d3e724364d69346e5922ac8d6ccbf418f143b34ba159866c4eb. Direct document checks validate the template, story sequence/format, absence of implementation file paths/snippets, body size and whitespace. Independent scope and testing-seam reviews completed; identified wording/verification-migration clarifications were applied before publication. No application tests or coverage measurement were run for this documentation-only stage.
- The issue is standalone follow-up scope after merged PR #22. No closed foundation/SMTP ticket was reopened, no child tickets or PR were created, and no application code, commit, mail activation or deployment occurred.

## Approved ticket publication

- The owner selected to-tickets and then explicitly approved the complete seventeen-ticket breakdown and edges: "Thats great! You can continue with those tickes please". The [published index](../tickets/manual-qa-improvements/README.md) maps T01–T17 to issues #28–#44 and covers all one hundred parent stories.
- All seventeen issues are native children of #27, open and labeled ready-for-agent. Nineteen direct native blocker edges match the approved acyclic graph; every feature branch reaches final acceptance #44. Shared mail safeguards precede new email paths; verified recovery and legacy setup precede retirement of magic-link login.
- Two pre-publication reviews checked vertical slicing, green compatibility, coverage and exclusions. Primary read-back plus a separate independent live audit then checked actual issue titles/bodies/labels/state, parent and forward/reverse dependency relationships, approved hashes, complete coverage and absence of duplicate or missing tickets.
- The [publication manifest](../tickets/manual-qa-improvements/manifest.json) preserves approval, canonical issue identifiers, source/published body hashes, graph, parent snapshot and actual verification results. Parent #27 body/title/labels/state/comments remain unchanged; only the requested native child associations were added. No parent summary comment, closure or content edit was performed.
- The initially unblocked issues are #28, #30, #31, #34, #35, #36, #37, #40 and #41. Publishing them does not start implementation or authorize commits, mail activation, staging deployment or production promotion.

Next action: await the owner's selection of the next stage. Ticket publication is complete; no implementation workflow is automatically invoked.

## Email research

Checked on 2026-11-02 against [Google sender guidelines](https://support.google.com/mail/answer/81126?hl=en), [Google's received-mail authentication guidance](https://support.google.com/mail/answer/180707?hl=en), [Gmail sending limits](https://support.google.com/mail/answer/22839?hl=en), [Yahoo sender guidance](https://senders.yahooinc.com/best-practices/?is_listing=false) and the actual [WasabiHosting AUP](https://wasabihosting.com/legal/acceptable-use) and [terms](https://wasabihosting.com/legal/terms). Authentication, TLS, abuse controls and recipient acceptance can be verified; they cannot guarantee permanent inbox placement or prevent every provider restriction. With the selected Gmail sender and authenticated relay, Google owns the sender-domain DNS and outbound delivery infrastructure. No DuckDNS mail-authentication changes are implied. Target acceptance must inspect received headers and placement, rather than equating port approval or SMTP acceptance with inbox delivery.

Recovery reference: [OWASP Forgot Password Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) recommends consistent account-existence responses, per-account abuse controls, securely generated/stored single-use expiring reset tokens, and no account changes before a valid token is presented. [OWASP email-verification guidance](https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html) separately recommends single-use, time-limited confirmation tokens. Neither prescribes our seven-day confirmation or fifteen-minute reset durations; the owner accepted those product choices in Q20/Q21.
