# Domain, transactional email and owner onboarding

Status: continuing #23/#24 with ECC TDD under the owner-approved fake-mail staging amendment below; SMTP support is no longer a staging QA dependency. #25 remains deferred to a later PR. This is the single follow-up plan/status artifact; [publication verification](../evidence/domain-email-owner-publication.json) and [execution/TDD evidence](../evidence/domain-email-owner.md) preserve the factual record.

Requested by the owner on 2026-11-02 using `grill-with-docs`, following [PR #22](https://github.com/loldlm1/juegamuchachon/pull/22). Inspected local PR branch `spec/1-platform-foundation` at `c9e6f69348cfbacba63d3eb9d9d4c73d72b7a673`. Answered decisions below amend that PR's immediate scope; separately identified future implementation questions remain in ticket #25. Existing approved product exclusions remain in force.

## Existing boundaries

- Preserve the [platform discussion](platform-architecture-discussion.md), the root glossary and [ADR 0003](../adr/0003-nonredeemable-simulation-balances.md): free, nonredeemable **Saldo de prueba** only; real money remains a separate future activation.
- The owner explicitly deferred external staging email in the foundation implementation. PR #22 states this exclusion and has isolated account-email tests. This follow-up would add new capability rather than retroactively invalidate that accepted scope.
- Production deployment remains deferred pending approved staging acceptance and separate promotion authorization.
- The requested owner email is `loldlm1@gmail.com`. No account was provisioned in this discussion. The password posted in chat is exposed and is neither reproduced here nor proposed for reuse, source control, environment-based seeding or issue bodies. The owner should enter a fresh unique app password privately.
- Answers through Q11 make zero cost mandatory, select two immediate child tickets under #1 within PR #22 and one deferred deployment ticket, replace the 20-minute administrator window with a fixed 14-day policy, and accept 300 account emails/day as sufficient. The owner selected Gmail sending from `juegamuchachon@gmail.com`, initially real in staging and later real in production with staging fake. Deliberate bounded real-email staging checks remain allowed after production launches, returning to fake afterward.

## Facts established from the current implementation

| Area | Current behavior | Consequence for follow-up |
| --- | --- | --- |
| Web hostname | `config/runtime.exs` requires exact DuckDNS hostnames for staging and production. Deployment, health and acceptance scripts also refer to them. | Setting a different `PHX_HOST` alone is rejected. A web-domain migration needs code/configuration, TLS/origin checks and updated operational acceptance. |
| Email delivery | Release configuration forces `Swoosh.Adapters.Local`; notifier sender is `no-reply@juegamuchachon.invalid`. | A provider cannot be enabled just by adding credentials. Sender and adapter configuration need implementation. |
| SMTP dependency | `gen_smtp` is absent from declared/locked dependencies; Swoosh's SMTP adapter requires it. | SMTP transport needs the appropriate dependency; an HTTP provider adapter is an alternative to decide later. |
| Outbound network | The app joins only `internal: true` proxy/database networks; only the gateway joins the external web network. | Configuration indicates no ordinary app-provider egress. A narrowly scoped network change and an actual target delivery check are needed; connectivity was not tested in this discussion. |
| Test delivery | `Benchmarks.Verification` requires a Local/Test mailer for every command, including snapshot/cleanup. Deployment tests assert Local delivery. | Preserve fake-address workflows with isolated mail. Plan a separate bounded real-email acceptance path; do not simply enable external delivery for fixture recipients. |
| Owner setup | `Admin.promote_owner/1` promotes an existing confirmed account and enforces one owner. Seeds create no owner password or MFA secret. The Mix task starts the whole application; `Release` has no owner-promotion wrapper. | Use normal registration/confirmation and private password setup, followed by an explicit operator action and MFA enrollment. Plan a release-safe invocation; do not start a second full application VM against live state just to promote an owner. |
| Authenticator | Local TOTP enrollment produces a manual setup key and app URI, then eight one-use recovery codes. | No Google OAuth client, Google API key or Google sign-in is required. Current UI does not render a QR image. |
| Sessions | Ordinary database session tokens last 14 days and HTTP requests can renew them after seven days. Optional remembered login uses a 14-day cookie. | Remembered login can avoid ordinary repeated login within those limits. It does not grant permanent administrator access. |
| Admin freshness | Protected admin actions require normal authentication and MFA proof each newer than 20 minutes, tied to the session and credential version. | Admin access periodically needs fresh authentication/MFA. A new login needs a fresh code, not ordinary re-enrollment. This policy is implemented already. |

Relevant sources: `config/runtime.exs`, `deployment/staging/compose.yml`, `lib/juegamuchachon/accounts/user_notifier.ex`, `lib/juegamuchachon/benchmarks/verification.ex`, `lib/juegamuchachon/admin.ex`, `lib/juegamuchachon/accounts/user_token.ex`, `lib/juegamuchachon_web/user_auth.ex`, `lib/mix/tasks/admin.promote.ex`, `lib/juegamuchachon/release.ex`, and `lib/juegamuchachon_web/controllers/admin_html.ex` at the inspected commit.

No external email, payments or Google API key is missing from the accepted current PR scope. Its deployments still require private operator-generated database, session-signing, MFA-encryption and staging-gateway secrets. Their generation/provisioning is already covered by existing operations; they are not third-party API accounts. Do not casually replace encryption keys while retaining encrypted MFA records or backups.

## Domain and email research

Research date: 2026-11-02. Published free quotas are not a guarantee of account approval, future availability or inbox placement. No registration, domain availability check, purchase, provider signup or real email occurred.

Domain registration, DNS hosting, outbound email delivery and receiving mail are separate services. An owned domain can use free DNS and a free transactional-email allowance, while domain registration/renewal normally has an annual cost. A sender such as `no-reply@<owned-domain>` does not require moving the website off DuckDNS first. This last point is a technical inference: the authenticated sender domain and the links' website domain need not be identical.

DuckDNS documents address updates and a TXT value shared with subordinate names, rather than a full independently managed DNS zone. This makes the combination of provider ownership verification, DKIM and DMARC records awkward. It does not prove that every free subdomain service is unsuitable. Sources: [DuckDNS API](https://www.duckdns.org/spec.jsp), [DuckDNS FAQ](https://www.duckdns.org/faqs.jsp).

Previous proposal, rejected in Q1: one owned domain, with production and a staging subdomain, plus free DNS hosting. [Cloudflare Registrar](https://www.cloudflare.com/domains/) offers registry-cost registration with free DNS; [Porkbun](https://porkbun.com/about/porkbun-faq) was an alternative. Annual registration is outside the owner's current budget. No domain name, price, registrar or country/payment eligibility has been selected or verified.

| Provider | Published ongoing free allowance | Assessment for this project |
| --- | --- | --- |
| Brevo | 300 emails/day; unused allowance does not roll over; SMTP and API available. | Previous candidate, not selected. Transactional activation and sender-domain authentication are required. Email-policy acceptance for the actual project and a Venezuelan operator remains unconfirmed. |
| Resend | 3,000 emails/month, capped at 100/day; SMTP and API available. | Its acceptable-use policy prohibits gambling services/products. Do not assume compatibility with future paid games or silently select it without resolving applicability. |
| SMTP2GO | 1,000 emails/month, capped at 200/day; SMTP and API available. | Signup requires work/own-domain email; Gmail is not accepted for that provider account. Terms restrict casino/sweepstakes and gambling promotional use, so future suitability is unresolved. |

Primary sources:

- Brevo: [free-plan limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan), [SMTP integration](https://developers.brevo.com/docs/smtp-integration), [transactional activation troubleshooting](https://help.brevo.com/hc/en-us/articles/115000188150-Troubleshooting-Issues-with-Brevo-SMTP), [domain authentication](https://help.brevo.com/hc/en-us/articles/17286219877778-FAQs-About-domain-authentication-Brevo-code-DKIM-DMARC), [anti-spam overview](https://help.brevo.com/hc/en-us/articles/209405205-What-is-the-anti-spam-policy-of-Brevo).
- Resend: [pricing](https://resend.com/pricing), [SMTP](https://resend.com/docs/send-with-smtp), [sender domain](https://resend.com/docs/add-a-domain), [acceptable use](https://resend.com/legal/acceptable-use).
- SMTP2GO: [free plan](https://support.smtp2go.com/hc/en-gb/articles/223087947-Free-Plan), [signup requirements](https://support.smtp2go.com/hc/en-gb/articles/12747932085145-Quick-Start-Guide), [verified senders](https://support.smtp2go.com/hc/en-gb/articles/115004408567-Verified-Senders), [terms](https://www.smtp2go.com/terms/).
- Google: [Authenticator setup and use without a Google Account](https://support.google.com/accounts/answer/1066447?hl=en). The application's TOTP implementation, rather than Google's sign-in APIs, establishes the lack of a Google API-key requirement here.

Research limit: Brevo's complete linked anti-spam legal page could not be read through the available web fetcher; a direct fetch was denied. Do not infer email eligibility from Brevo's unrelated SMS, WhatsApp or Payments restrictions. Provider acceptance is an unresolved prerequisite before committing to it, particularly for any later real-money activation. No provider has been contacted.

## Additional zero-cost research after Q1

An eligible existing consumer Gmail account is the simplest candidate for the revised budget. Keep both DuckDNS web hosts; authenticate to `smtp.gmail.com` with an app password over port 587/STARTTLS or 465/implicit TLS. Use the actual Gmail mailbox as the sender, with a platform display name. This does not require purchasing a domain, verifying DuckDNS as an email sender, a Gmail API key or a Google Cloud project. It does not authorize sending as an arbitrary DuckDNS address.

Google-account 2-Step Verification must be enabled before creating an app password. This is separate from the application's existing local Authenticator enrollment. Some account configurations cannot use app passwords, including Advanced Protection and some security-key-only or managed-account configurations. Never request or paste an app password in chat; provision a dedicated credential through the existing private deployment mechanism during authorized execution. In Q8 the owner reports creating and selects the dedicated sender mailbox `juegamuchachon@gmail.com`. The owner's application-account email remains `loldlm1@gmail.com`; the sender mailbox is a different role. Mailbox ownership, app-password eligibility and actual authentication have not been verified by the agent.

Owner preparation guide:

1. Sign into the dedicated sender's [Google Account security settings](https://myaccount.google.com/security) and enable [2-Step Verification](https://support.google.com/accounts/answer/185839?hl=en).
2. Open [App Passwords](https://myaccount.google.com/apppasswords) and create one named `Juega Muchachon staging`. Keep the generated credential privately; do not use the Gmail account's main password for SMTP.
3. During implementation, provision that credential through the protected VPS configuration. The connection will use the full Gmail address, `smtp.gmail.com`, port 587 with STARTTLS and certificate verification. No Google API project is required for this SMTP approach.
4. For production promotion, use a separately named production app password for the same mailbox. Remove the staging credential from the deployment and revoke it when real staging delivery is no longer needed. Deliberate later real-email checks can use their own private credential. Google documents that app passwords are shown once and are revoked if the Google account password changes.

Google's documented consumer threshold is 500 emails/day, with possible temporary sending blocks. It is an upper published threshold, not a delivery guarantee or reserved 300-message allowance. Other use of the mailbox shares its limits, and account policy/abuse controls still apply. A bounded real test must establish this account's app-password eligibility, VPS connectivity, successful authentication and inbox arrival. None has been tested in this discussion. Keep fake-recipient acceptance/stress workflows on isolated local/test delivery.

Sources: [Google SMTP protocol](https://developers.google.com/workspace/gmail/imap/imap-smtp), [app-password requirements](https://support.google.com/accounts/answer/185833?hl=en), [personal Gmail limits](https://support.google.com/mail/answer/22839?hl=en), [alternative sender ownership](https://support.google.com/mail/answer/22370?hl=en), [Gmail program policies](https://support.google.com/mail/answer/16734397). The Workspace device-setup documentation also documents SMTP transport, but its paid-account sending quotas must not be attributed to a personal Gmail account.

The owner reports that the earlier free choices exclude Venezuela. Research did not establish a blanket ordinary-email restriction across those providers; surfaced Venezuela restrictions often apply to a narrower product. Do not dismiss the owner's account experience or treat those services as available. They are not selected for this plan. Independently, [Resend requires an owned verified sender domain](https://resend.com/docs/dashboard/domains/introduction), while its [default test sender reaches only the account's own address](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain), and [SMTP2GO does not accept Gmail/Yahoo signup](https://www.smtp2go.com/blog/smtp2go-questions-answered/). Existing Gmail avoids those new-provider prerequisites if the Google account is eligible.

For completeness, [Dynu documents free third-level-hostname TXT, CNAME, MX and SPF support](https://www.dynu.com/FAQ/Dynamic-DNS-Service), and [FreeDNS documents TXT/DKIM record support](https://freedns.afraid.org/faq/type.php). These are DNS capabilities, not included SMTP service or confirmed provider acceptance. No regional/account availability has been established for either; changing DNS alone does not solve outbound mail. [deSEC's free dedyn.io registrations](https://desec.io/signup?domainType=dynDNS) are expressly for residential dynamic addresses and restrict some IPs, making them an unsuitable assumption for this VPS without further eligibility evidence.

## Administrator duration: implementation facts that affect the decision

The owner rejected the existing 20-minute administrator window. Q9 clarifies the desired result: successful owner login plus MFA should permit ordinary administration for 14 days, then password/MFA may be requested again. Record this as a fixed 14-day administrative window; normal use and automatic token renewal must not force a challenge at minute twenty or day seven, or silently extend the administrative deadline. Logout, account recovery, credential/role revocation and password changes can end access earlier. New explicit login still requires MFA. No further duration confirmation is needed.

Use the existing "Iniciar sesión y recordar este dispositivo" password-login action for persistence across ordinary browser restarts on the owner's trusted device. The separate "solo esta vez" action does not request the persistent remember cookie. Neither protects against intentionally clearing cookies or session revocation.

Changing only `Admin.@proof_seconds` would leave the separate 20-minute `Accounts.sudo_mode?/1` gate in place. Ordinary HTTP login also reissues a token after seven days without copying MFA fields. The old token remains valid, and logout currently deletes the current token only. Any change must cover renewal, logout and already-open admin tabs together; merely copying a long-lived proof could retain administrative access on a predecessor token after logout.

Preserve ordinary account-settings protections: the settings screen currently asks for authentication within ten minutes and email/password writes use a twenty-minute freshness check. These are ordinary-user sensitive-account checks, separate from repeatedly entering administration. Preserve role/version validation, transaction-time authorization, password-change revocation, all-session MFA recovery revocation and five-minute enrollment/recovery grants.

Required focused acceptance if implemented: admin access after minute twenty; day-seven browser renewal without an unwanted challenge or accidental deadline extension; the chosen day-fourteen boundary; remember-me and open tabs; fresh explicit login requiring MFA; logout after renewal; role/credential/password/recovery revocation; stale forms/direct requests; authorization expiry or revocation while an admin write waits for its database lock. Existing implementation tests were inspected for these boundaries, not executed or changed during discussion.

## Decision tree and answered first round

Already settled: requested owner email, Authenticator-compatible MFA rather than Google federated login, simulation-only money, staging before production, zero-cost constraint, replacing the current short admin window, and sufficient initial volume of 300 emails/day.

| Question | Owner answer | Consequence |
| --- | --- | --- |
| Q1 | No paid registration; free choices reportedly exclude Venezuela. | Treat zero cost as mandatory; investigate an eligible existing-mailbox SMTP route. |
| Q2 | Keep a small selected ticket set in the current hierarchy/PR. | Do not require a separate follow-up PR; clarify whether these are child tickets of #1. No issues have been published. |
| Q3 | Use 14 days like ordinary accounts. | Replace the 20-minute admin policy; clarify fixed maximum versus ordinary renewal continuity. |
| Q4 | Prove real staging delivery, then disable it when production. | Actual received email is required for staging; clarify which environment is meant to stop sending. |
| Q5 | 300/day is sufficient. | Use this as an initial sizing target, not a promise of vendor capacity or inbox placement. |

## Answers to the second round

| Question | Owner answer | Consequence |
| --- | --- | --- |
| Q6 | Initial staging proves real email; production waits for approved staging. Later PRs should update staging automatically for human QA, then approved production uses real email and staging uses fake delivery. | Accept the lifecycle direction; distinguish desired automation from today's manual staging operator and dormant production. Clarify current-PR automation scope. |
| Q7 | Yes: new child tickets under #1, changes in PR #22. | Preserve this tracker/PR choice; do not require a new parent or separate PR for the agreed email/admin slices. |
| Q8 | Yes: keep DuckDNS and use newly created `juegamuchachon@gmail.com`, first staging then production. Owner requests setup guidance. | Provide Google 2SV/app-password instructions. Verify real delivery during authorized execution; retain owner application email separately. |
| Q9 | No password prompts every twenty minutes; account ready for fourteen days, then password and Authenticator may be requested. | Fixed fourteen-day admin window selected, including correct renewal/revocation behavior. |

## Release workflow findings and proposed direction

The user's workflow is sound: review an identifiable staging version, require human QA, and promote that same immutable image only with the applicable production approval. Runtime mail configuration can differ without rebuilding the image. For the first promotion, staging proves Gmail delivery; production gets real SMTP configuration; staging returns to fake delivery and its unneeded sending credential is removed. Fake delivery means no message leaves staging for an external recipient. This sequence does not authorize production deployment now.

Current capabilities are narrower:

- No tracked GitHub Actions workflows or hosted status checks exist. Staging builds and SSH delivery currently use manual off-host release operations.
- `deployment/staging/release.py` intentionally accepts staging only. Production has dormant configuration examples, not an operational production deployer.
- An awaiting-verification staging candidate blocks another image import. Future automation must serialize the shared QA slot and invalidate an approval if the tested artifact changes.
- The current gateway binds ports 80/443 and routes staging only. A production stack cannot simply copy those bindings; the planned common proxy routing for both environments needs implementation.
- Staging is normally stopped. Shared-host stress/restore drills require their maintenance/drain rules; ordinary automatic staging QA must not run those drills indiscriminately against live production resources.

Evidence: `docs/architecture/platform.md:92–100`, `docs/evidence/platform-foundation.md:390`, `deployment/staging/README.md`, `deployment/staging/RELEASES.md`, `deployment/staging/release.py`, `deployment/staging/compose.yml`, and `deployment/staging/Caddyfile`. These facts were checked read-only. GitHub still reports #1 and PR #22 open, with PR head `c9e6f69348cfbacba63d3eb9d9d4c73d72b7a673`.

Two focused child tickets remain sufficient for the mail/admin changes: (1) real account email with protected configuration, isolated tests and received-message staging evidence; (2) owner onboarding with a release-safe promotion operation and complete 14-day admin-session behavior. Onboarding acceptance depends on the email journey. No domain-migration ticket is needed. Building automatic staging deployment and approval-bound production promotion now would be a distinct third scope with its own acceptance, rather than a hidden email environment-variable change.

Once staging normally fakes email, existing confirmed QA accounts can exercise ordinary journeys. Initial account registration/email recovery in a human QA session cannot demonstrate inbox delivery while outbound mail is fake. The owner accepted deliberately bounded real-email checks when that boundary changes, returning staging to fake afterward. No private-mailbox UI was added to the scope.

## Final answers and published ticket set

| Question | Owner answer | Consequence |
| --- | --- | --- |
| Q10 | Yes: two immediate tickets now, automation in a later PR; create the required small set of tickets. Asks whether staging can deploy after merge and whether that is free or requires Codex running. | Publication explicitly authorized. Track merge-to-main Actions automation as a third deferred ticket. Once implemented, the workflow runs independently of Codex; cost depends on actual included account allowances and spending controls. |
| Q11 | Yes: fake staging mail and confirmed QA accounts by default, deliberate real-email tests when required. | Include bounded canary activation, private staging credentials, approved recipients, cleanup and honest QA evidence in the mail workflow. |

| Ticket | Scheduling and label | Native prerequisites |
| --- | --- | --- |
| [#23 — Verify Gmail account email in staging with selectable fake delivery](https://github.com/loldlm1/juegamuchachon/issues/23) | Immediate scope of PR #22; implementation published, `needs-info` for provider SMTP access | Existing foundation; real staging receipt still required |
| [#24 — Provision the owner with remembered fourteen-day admin access](https://github.com/loldlm1/juegamuchachon/issues/24) | Immediate scope of PR #22; `ready-for-agent`; not implemented | #23 |
| [#25 — Automate staging after main merges and gate production promotion](https://github.com/loldlm1/juegamuchachon/issues/25) | Later PR; `needs-triage`; not implementation-ready | #23 and #24, plus readiness decisions inside #25 |

All three are native children of parent #1. The parent received an amendment comment; PR #22 describes #23/#24 as pending rather than treating the previous foundation evidence as acceptance of them. Its original twenty child-closing references remain, while the parent-closing reference was removed because deferred #25 must keep its parent open. The new immediate tickets are related scope links, not premature completion claims. The [publication receipt](../evidence/domain-email-owner-publication.json) records body hashes, native relationships, labels and preservation checks.

Independent review clarified the owner boundary: fresh normal authentication plus MFA establishes the original fourteen-day deadline; starting enrollment/recovery or issuing a new grant still needs fresh authentication. Routine administration uses the existing grant for fourteen days. This distinction is explicit in #24.

## Cost and runtime ownership

The repository is private, verified through GitHub. Automatic deployment can run after merges to `main` using GitHub Actions once #25 is implemented, without an active Codex session. Until then, staging release operations remain manual. Preparing these tickets does not install that automation.

Official current [Actions billing documentation](https://docs.github.com/en/billing/concepts/product-billing/github-actions) distinguishes free public-repository standard runners from private-repository included compute/storage. GitHub Free currently includes $12/month of compute usage and 500 MB of artifact storage; these are included allowances, not a promised bill or verified subscription for this owner. The account API did not expose the active plan, and remaining quota, payment methods and budget settings were not checked. Use of eligible standard hosted runners and bounded storage can avoid additional service cost, but unlimited free private usage is not established. #25 requires checking actual access/allowances and safely stopping or deferring when zero-cost capacity is unavailable; no billing settings were changed.

[Required deployment reviewers and environment features have plan/repository restrictions](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments). A free manual/operator approval path must remain possible, rather than assuming a paid protected-environment feature or holding a billable runner idle for human QA. Builds stay off the game VPS; no self-hosted general build runner was installed.

## Private setup readiness

The owner supplied credentials in ignored `.envrc` and reports running `direnv allow .`. Tool processes did not inherit its four variables. The file was read with a nonexecuting assignment parser; all four supplied assignments are nonempty, identity fields match the discussed owner/sender and the SMTP app password has the expected normalized length. Values were not displayed, copied into tickets or added to the receipt. Variable names are `ADMIN_USER`, `ADMIN_PASSWORD`, `GMAIL_SMTP_APP` and `STAGING_SMTP_PASSWORD_APP`.

The file is excluded by both Git and Docker ignore rules. Its mode was tightened from 0664 to 0600 without changing content. These checks establish private input availability only: Google eligibility, SMTP authentication, VPS reachability and actual inbox delivery remain untested. No owner account was created, credential provisioned to the VPS, real message sent or application source changed during publication.

Changing application code requires a new identifiable staging image and affected acceptance checks; the foundation's existing accepted image receipt does not prove the new mail or session behavior. Preserve prior evidence and add accurate new results when execution is authorized. Production deployment remains separately gated.

No new glossary terms or ADRs are warranted: this discussion introduced no new project-specific business term or decision meeting all ADR criteria.

## Execution record

- Authorization: the owner requested alignment with Matt's ticket conventions where necessary, then explicitly authorized implementation with `ecc:tdd-workflow`. The existing authorization covers completed-slice commits on the integration branch and required staging acceptance; production remains deferred.
- Integration branch: resume `spec/1-platform-foundation`, already used by PR #22. Preserve original foundation review base `3f3ad7b532522ff11800c28d48037d950c4ed8f6`; the immutable follow-up review base is `c9e6f69348cfbacba63d3eb9d9d4c73d72b7a673`. Do not reset either when resuming.
- Working tree at handoff: only the approved uncommitted discussion and publication receipt. Commit these with the execution handoff before creating isolated worker worktrees. Preserve existing unrelated worktrees and ignored private configuration.
- Matt alignment: retain the approved three-ticket granularity, titles, native parents/blockers and labels. Generalize one local credential filename and one internal authentication-helper reference; normalize #25 headings. This changes no approved guarantee and does not promote #25 to implementation readiness.
- Execution graph: #23 is ready; #24's complete owner-onboarding acceptance waits for #23's integrated implementation and actual mail acceptance. #25 is excluded from this run. Existing foundation prerequisites are present on the integration branch with recorded local/staging acceptance; the original GitHub issues remaining open does not mean their work is absent.
- Work allocation: isolate delegated code changes in worktrees from the committed integration head, merge completed work and rerun affected checks before dependent acceptance. Local development of independent setup/testing support is allowed; do not claim #24 complete before #23's target check passes.
- Testing: primary runner is ExUnit through the reviewed `bin/mix-local` wrapper and existing PostgreSQL sandbox. Browser runner is Playwright through npm; package detection confirms `package.json` and npm lockfile. Native deployment checks use existing Python unittest and Node test runners. Use focused RED/GREEN cycles first, then affected broader checks and measured application coverage against 80%.
- Boundaries: actual Gmail messages go only to operator-owned approved addresses and bounded staging checks. Fake-recipient unit/E2E/fixture/stress tests remain isolated. Preserve application/database port privacy, current proxy trust, provider secrecy, single-owner enforcement, existing account-settings freshness and five-minute enrollment/recovery grants.
- Review/verification: use independent review plus ECC security review, E2E guidance and verification loop for the affected authentication/email boundaries. Evidence must distinguish local results from the new identifiable staging image, received inbox mail and real owner onboarding. Previous foundation receipts remain historical.
- Current phase: #23 implementation is integrated and locally verified; target acceptance is blocked. Planning committed as `29158d7`; minimal convention alignment is published with unchanged acceptance counts, labels and native edges. Mail operations are integrated as `f695fe1`; application mail/error handling as `c1da70e`, with the independently reviewed reserved-domain fix in `f183f9c`. Full application 418/418 at 85.43%, browser 4/4, affected ops 8/8, compile/format/advisory checks and private-value exclusion pass. A stale optional-dependency build-cache failure is preserved separately from its diagnosed successful rerun. No automatic production workflow is part of this run.
- Target prerequisite: repeated VPS IPv4 SMTP connections to ports 587/465 time out while Google HTTPS and IMAP succeed; visible host rules allow outbound traffic. The owner identified WasabiHosting and its Gcore-backed firewall dashboard. WasabiHosting's official policy explicitly blocks SMTP ports by default and requires a justified support request; the owner has been given the outbound-587 request. Do not bypass this provider restriction. Continue independent #23 work and recheck once the provider enables access.
- Private Google credential preflight: verified STARTTLS and SMTP authentication from the development machine succeeded with status 235, with zero messages sent. This does not establish VPS transport or staged inbox acceptance. The advertised Gmail connector is unavailable at runtime; no inbox contents were read.
- Release prepared: exact source `f183f9c2ef3dddd418fb15a464a226160f634453`, image `sha256:c941983f35c08570fe18d624c4a216229b5c856e1b96d4ce513f7717695c4f59`, distinct configuration `sha256:cad1bfb389c1ab359f204a0059153b4be512218f16a51f4e1face7afb757ccb5`. Actual local old→new→old image/data compatibility and new-image MIME encoding pass; sixteen migrations remain unchanged. All local fixture containers/networks are removed. The image is prepared, not installed on the VPS; [receipt](../evidence/domain-email-owner-release.json) separates those claims.
- Admission preparation: read-only target inventory confirms current known-good B and retained known-good A2, stopped with no candidate/retired release. Both actual B→new→B and A2→new→A2 local rehearsals pass. The existing admission tool generated a three-artifact contract from explicit composite evidence so installing it later will preserve both retained identities. This contract is prepared locally, not installed on the VPS.
- Publication: completed #23 code and evidence are pushed to the existing integration branch/PR. [Issue #23's progress comment](https://github.com/loldlm1/juegamuchachon/issues/23#issuecomment-6578003415) and PR #22 distinguish local success from the provider-blocked target check. #23 is `needs-info`, #24 stays blocked by #23, and #25 remains deferred/`needs-triage`. Parent #1 was not modified during convention alignment or this execution update.
- #24 remains gated by #23's required integration/target acceptance; no dependent production code has started. Read-only preflight identifies a migration-free implementation using existing token fields: retain the original `mfa_verified_at` grant origin, accept a valid grant independently of twenty-minute normal-auth freshness, and require nonfuture fresh normal authentication for setup/recovery/new grants. Preserve the ordinary ten-minute account-settings gate.
- #24 renewal preflight: rotate at successful grant creation so the normal token cannot expire up to twenty minutes before a full fourteen-day grant. Automatic day-seven rotation should transactionally preserve the original proof time/version and revoke the predecessor, then disconnect predecessor sockets after commit; explicit login remains unapproved. Respect existing user→token→credential locking and post-lock authorization. Keep recovery's existing 1,201-second fresh-auth denial; update only routine-grant expiry tests to fourteen days. The release-safe promotion wrapper can reuse repo-only startup without a full second application VM.
- Next permitted action: WasabiHosting enables outbound TCP 587; retest VPS/app connectivity, install the exact admitted new staging image with preserved credentials/data, and prove approved-recipient inbox delivery. Do not bypass provider restrictions or infer #23 acceptance from local Gmail authentication. Complete #24 only after #23's required acceptance passes; retain #25 for its later PR.


## Approved staging unblock amendment — 2026-11-02

Approval source: after the proposal to use fake staging mail, add a narrow private QA link handoff, remove the external SMTP dependency from #24 and retain real delivery as a production-launch gate, the owner answered: “That sounds better, so then lets continue with no blockers please”. This authorizes the concrete amendment and its implementation, not a waiver of security or target acceptance.

- Continue staging deployment and human QA in `MAIL_DELIVERY_MODE=fake`. Keep #23 open for actual received confirmation/access/recovery/email-change acceptance after WasabiHosting enables outbound SMTP. No real-mail receipt is claimed from fake delivery.
- Add a staging-only, operator-only handoff of ordinary newly issued account confirmation/access links for explicitly approved QA identities, initially the requested owner identity. Use a private output artifact, normal browser token consumption and privately chosen passwords. No public mailbox/UI, public helper endpoint, direct confirmation-state update or seeded password/MFA secret. The handoff proves the staging workflow, not external mailbox ownership.
- #24 may start from the already integrated and locally verified #23 implementation. Remove its native #23 blocker and replace its real-email staging prerequisite with the approved fake-mail handoff; preserve every authentication, owner, MFA and revocation requirement. Complete and verify the fixed fourteen-day admin behavior with controlled time tests.
- Build a committed immutable staging image and verify affected local checks, retained-image/data compatibility and actual staging HTTPS/access/accounts/MFA/financial/release checks. A candidate is only confirmed known-good after those checks genuinely pass. Finish staging usable for bounded human QA within the existing shared-VPS policy.
- Real SMTP remains a production-launch gate and unfinished #23 work. After provider approval, privately configure SMTP credentials and staging recipient restrictions, use the normal drained restart, prove actual received messages on that image and return staging to fake afterward. The same release supports both modes without domain changes or a rebuild unless a defect is found.
- #25 stays deferred to its later PR. No production activation, main merge, paid services or SMTP restriction bypass is authorized.

Execution graph after amendment: integrated #23 implementation → parallel #24 fixed admin access and private fake-mail QA tooling → integration/security/local checks → immutable build and retained-image compatibility → actual fake-mail staging acceptance/human QA. External provider approval → remaining #23 real inbox acceptance → eventual separately approved production promotion. Original foundation base `3f3ad7b532522ff11800c28d48037d950c4ed8f6` and follow-up base `c9e6f69348cfbacba63d3eb9d9d4c73d72b7a673` remain unchanged. Earlier blocked records above are historical, superseded only for the SMTP staging dependency.

Current execution phase: approved amendment recorded; private QA tooling and #24 pending implementation. Existing new-image local mail evidence remains valid for its recorded source, not the forthcoming image. Next: align existing tracker descriptions/dependencies, work independent slices in isolated worktrees, integrate and verify them, then deploy/verify staging in fake mode.

Continuation checkpoint: private QA helper integrated as `8c1cc9a` (9/9 focused integration), fixed14day owner work as `3de1191` (88/88 worker affected tests). Prior SMTP blocking record remains historical; no new target acceptance claimed yet. Combined verification, exact-image retained compatibility and fake staging deployment are next. The independent reviewer identified a concurrent cookie overwrite; executed final RED/GREEN covers the fix, with final review confirmation pending.
