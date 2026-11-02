# Email and owner-access follow-up evidence

Source plan: [approved discussion and execution record](../plans/domain-email-owner-discussion.md). Parent [#1](https://github.com/loldlm1/juegamuchachon/issues/1), immediate tickets [#23](https://github.com/loldlm1/juegamuchachon/issues/23) and [#24](https://github.com/loldlm1/juegamuchachon/issues/24), PR [#22](https://github.com/loldlm1/juegamuchachon/pull/22). Ticket #25 is deferred to a later PR.

Follow-up review base: `c9e6f69348cfbacba63d3eb9d9d4c73d72b7a673`. Original foundation review base remains `3f3ad7b532522ff11800c28d48037d950c4ed8f6`. Work resumes on `spec/1-platform-foundation` without rewriting the prior acceptance history.

## Acceptance ledger

| Ticket | Guarantee | Local verification | Target acceptance |
| --- | --- | --- | --- |
| #23 | Configurable fake/Gmail delivery; private verified TLS credentials; recoverable delivery errors; isolated automated mail; private fake-mail QA handoff; actual received staging account mail | Mail integrated: 418/418 at 85.43%, browser 4/4, ops affected 8/8 for recorded mail source; private handoff in progress | Fake-mail staging acceptance now proceeds independently; real SMTP remains pending provider support and a production-launch gate |
| #24 | Confirmed owner promotion through a release-safe operation; remembered fixed fourteen-day admin grant; correct renewal/logout/recovery/revocation | TDD in progress on integrated mail implementation; external SMTP dependency removed | Pending new-image normal confirmation/password/MFA staging journey using approved private fake-mail handoff |
| #25 | Automatic staging after merges and approved production promotion | Excluded | Deferred |

## TDD record

Checkpoint commits are completed green slices under the existing local workflow; factual RED/GREEN evidence is retained here rather than inventing stage commits.

| Slice / guarantee | Actual RED | Matching GREEN / integration | Evidence and limits |
| --- | --- | --- | --- |
| Explicit fake defaults, restore-fixture isolation and app-only outbound mail topology | `python3 -m unittest discover -s test/operations -p test_staging_mail.py -v`: 6 tests failed for missing behavior, including `AssertionError: None != 'fake'`; an earlier module-import error is excluded from RED | Initial 6/6, refined 8/8 in worker; 8/8 rerun on integration in 1.682s | Worker `cdbda503381ae4718170bdaaec94fb5e559a4d5c`, integrated `f695fe1`; unchanged private app/DB ports and exact proxy trust |
| Reject database external-network leakage in target verifier | Same focused command: 8 tests, 2 failures because invalid database topology was accepted | Same command: 8/8 passed after validation fix | Negative network/privacy regressions are exercised; no firewall policy was changed |
| Runtime mail modes, staging recipient policy, secure transport and configured sender | Configuration/SMTP target 0/12 before implementation; notifier target 0/1 ignored configured sender | Matching targets green, then all 418 integrated tests pass | `test/juegamuchachon/mail/` includes actual loopback protocol checks; fake/Test isolation and fixed configuration errors retained |
| Account delivery failures remain recoverable and truthful | Registration MatchError on failed send, settings success claim and guaranteed public-login receipt text; UI target 0/3 | Final affected target 67/67; integrated full suite includes final refinements | `test/juegamuchachon_web/mail_delivery_failure_test.exs`; existing register/login/settings tests retained |
| Blocked transport and abandoned callers cannot leave unbounded workers | Caller-exit test received no worker DOWN within its controlled deadline | Focused SMTP target 9/9 after integration | Independent timer, monitored sensitive worker, bounded cleanup, no automatic retry; SMTP without STARTTLS and invalid/untrusted TLS cannot send AUTH |
| Public login does not disclose existence through new SMTP latency | Controlled 100 ms case returned in 61 ms, below the 90 ms lower assertion; expired absolute deadline still attempted delivery | Same timing/deadline targets pass | One shared deadline covers lookup, delivery and response padding; fake/Test paths stay fast; no background queue added |
| Failed-send cleanup tolerates a concurrently consumed token | `token_failure_test.exs`: Ecto.StaleEntryError when freshly inserted row disappeared before failed delivery returned | Same test green; root full suite passes | Delete only the inserted ID, tolerate zero rows, retain older successful links |
| A failed email-change resend does not retain an earlier success flash | Repeated settings submission left old success text; UI target 4/5 passed | Final affected target 67/67 passes | Clear opposing flash while preserving the account and normal retry behavior |
| Reserved fixture descendants cannot enter real transport | `fixture@sub.example.com` incorrectly passed the real-recipient policy | Configuration plus SMTP targets 15/15, then root full suite 418/418 | Exact reserved domains and their descendants rejected in configuration/transport policy |

Worker reports: `/tmp/juegamuchachon-mail-ops-evidence.md` and its actual RED/GREEN logs. Broader native operations: `python3 -m unittest discover -s test/operations -v` — 76/76 in 140.106s, including isolated real PostgreSQL/backup/proxy/release checks; the final narrow DB-verifier refinement was subsequently rerun in the focused 8/8 target. Syntax and diff checks passed. Operations coverage is reported separately: generator 97%, new isolation validator 14/14 executable lines, entire existing external verifier 30%, combined selected tools 45%. This does not meet an 80% whole-tools claim and is not substituted for measured application coverage.

Application worker commits `4b86f80` and `70ef871` are integrated as `c1da70e` and `f183f9c`. Detailed actual command logs are indexed by `/tmp/followup-mail-report.md`; sensitive real credentials were never available to the worker. No automatic RED checkpoint commits were created; completed green slices and their preserved RED/GREEN history follow the agreed local workflow.

## Verification and known gaps

Package-manager detector: native installed ECC helper selected npm from `package.json`, consistent with the lockfile. The main application test runner is ExUnit; npm drives Playwright, not the Elixir test suite. PostgreSQL local development service is running on its existing loopback-only port.

Baseline command: `bin/mix-local test test/juegamuchachon_web/live/user_live/registration_test.exs test/juegamuchachon_web/deployment_configuration_test.exs` — 16 passed in 2.1 seconds before production changes. This is environment/regression preflight, not RED evidence for the new mail behavior.

Final integrated command `bin/mix-local test --cover` passed 418/418 at **85.43%** overall coverage, against the unchanged 80% application gate, in 227.2 seconds. Mail configuration is 100%, SMTP 88.89%, Accounts 98.21% and the affected UserLive views 100%. Browser command `npm run test:e2e -- test/e2e/account.spec.ts test/e2e/catalog.spec.ts` passed 4/4 in 2.7 minutes using isolated fake mail. Application compile with warnings-as-errors, format check, Hex advisory audit and diff checks passed; npm audit reports zero vulnerabilities. No separate project type-checker is configured. Supplied private values were checked against the committed diff without displaying them.

The first integrated coverage attempt was **415/418**, with three real-loopback tests failing before connecting. This was diagnosed as a stale local Swoosh MIME helper compiled before optional `gen_smtp` existed, yielding `BadMapError` with the newer MIME parameter shape. It is an environment-cache failure, not new behavioral RED evidence. `MIX_ENV=test bin/mix-local deps.compile swoosh --force` repaired that cache; the unchanged SMTP tests passed 9/9 and the unchanged full suite passed 418/418. No test was skipped, weakened or relabeled to hide the original failure.

Independent security review found one reserved-subdomain exclusion gap; it was reproduced and fixed. No remaining concrete code finding was identified in the reviewed mail scope. Synthetic loopback TLS fixtures are deliberately test-only and excluded from the release build context. Actual new-image staging acceptance remains pending. No production operation, public mailbox, paid service or deployment automation is authorized by this follow-up.

## Prepared release and local immutable-image compatibility

[Release receipt](domain-email-owner-release.json) records the complete manifest and actual local rehearsal. The off-host build succeeded from clean committed source `f183f9c2ef3dddd418fb15a464a226160f634453`:

- Image/manifest identity `sha256:c941983f35c08570fe18d624c4a216229b5c856e1b96d4ce513f7717695c4f59`; distinct OCI configuration digest `sha256:cad1bfb389c1ab359f204a0059153b4be512218f16a51f4e1face7afb757ccb5`.
- Compressed archive 46,821,067 bytes, SHA256 `f0bea39ee4192e57e0b881080fadeec4a249599fab8ba4eaeaf86d17f75e675c`. Sixteen unchanged migrations, schema fingerprint `d6e365b1572b7f70515bc05023b2f3b0754304752331040ad2bf97ec7519eefd`.
- Actual local old `22ad261` → new `f183f9c` → old `22ad261` checks passed on one uniquely owned, internal-only, temporary PostgreSQL database. They used public contexts, fake mail and synthetic private accounts, without starting the application supervisor or exposing ports.
- Old passwords/MFA/session state remained valid in the new image. New password/session revocation, fresh MFA and original-ID recharge/withdrawal replay remained correct after rollback. New-era auth/financial fingerprints matched rollback exactly; the final fixture had two users, one wallet, four operations and eight balanced ledger rows. No fixture resources remain running.
- The actual new image's SMTP MIME helper encoded synthetic text successfully, independently of the repaired host cache. This was encoding only; no SMTP message was sent. Public HTTPS/browser, real Gmail inbox receipt and staging installation are not proved by this local rehearsal.

The prepared image has not been installed or activated on the VPS. Its receipt is not staging acceptance and does not authorize production promotion.

Read-only target release-state inspection confirms current known-good B `22ad261` and retained known-good A2 `c7b6fba`, stopped with no candidate or retired image. Because the release operator validates all retained identities, a new two-artifact contract would omit A2. An additional actual local A2→new→A2 rehearsal passed with the same public-context/data invariants and full scoped cleanup. The existing admission tool then generated a three-artifact contract from the explicit AND of both successful local component runs, preserving all sixteen migration hashes and the accepted floor. The receipt records the composite evidence, source scopes and contract hash. No contract was installed remotely.

Completed #23 source/evidence is published in PR #22. [Issue #23](https://github.com/loldlm1/juegamuchachon/issues/23#issuecomment-6578003415) is `needs-info` for provider SMTP approval; its acceptance remains incomplete, #24 remains pending and #25 is deferred. No parent issue or production state was changed by this execution-status update.

## Target and credential preflight

Executed read-only strict-host-key SSH probes against `82.39.186.45` before deploying changes. Staging directory/private configuration exists; only the healthy staging gateway is running. Host has about 33 GiB free and 2.8 GiB available memory at this check; no capacity claim follows from that inventory.

- VPS DNS resolves `smtp.gmail.com`; IPv4 TCP 587 and 465 each time out after approximately six seconds. Alternate Google SMTP hostname also times out. These connection prerequisites are FAILED; SMTP authentication/messages were not attempted from the VPS.
- VPS Google HTTPS TCP/TLS succeeds with normal certificate verification; IMAP 993 TCP succeeds. Host UFW reports outgoing allowed and OUTPUT policy ACCEPT. This narrows the symptom without claiming complete packet-path diagnosis.
- Development machine connects to SMTP 587/465 and IMAP 993. Using the supplied private sender credential, verified STARTTLS plus SMTP authentication succeeds (235). **Zero messages sent**. This is credential preflight, not staging acceptance or inbox receipt.
- The owner identified WasabiHosting. Its [official acceptable-use policy](https://wasabihosting.com/legal/acceptable-use) explicitly blocks SMTP TCP 25/465/587 by default and requires support approval with valid justification. The owner received a request for outbound TCP 587 to Gmail and return traffic for account-only mail. No provider ticket was sent by the agent, no firewall policy changed, and no restriction bypass was attempted.
- The advertised Gmail connector returns an unknown-tool error at runtime. No inbox was searched or read through it. A later approved-inbox receipt check must use an available authorized path and keep message tokens/links private.

Next target action: provider enables outbound 587, then repeat reachability from the VPS/new app network, verify Gmail authentication and actual received staging account mail on the new identifiable image. #24 acceptance remains gated by #23; production is unchanged.


## Fake-mail staging continuation — approved 2026-11-02

The owner approved the amendment in the canonical plan. SMTP delivery remains NOT VERIFIED and #23 remains open, but no longer blocks #24 or fake-mail staging QA. This continuation starts at `a94b259d398c82230865d0614f3d077915435e0f` with a clean integration tree. Prior bases and executed results are preserved. New RED/GREEN, coverage, security and exact-image target results will be recorded here as executed; no new check is claimed yet.

Tracker amendment executed: #23 and #24 bodies now distinguish fake staging QA from unfinished real-inbox acceptance; #24 native open-blocker count verified zero. PR22 status preserves original twenty child closing references and no parent-closing claim. [Parent amendment comment](https://github.com/loldlm1/juegamuchachon/issues/1#issuecomment-6578580826) records the changed graph; #25 remains deferred with its existing dependencies. Target read-only inventory found only the gateway running, about33GiB free, existing exact internal proxy `10.250.17.0/28`, internal DB bridge and web bridge; no network/configuration has been changed yet.

Private QA slice `3782ad9` integrated as `8c1cc9a`. Actual focused RED was 0/8 for missing QA module/functions; initial implementation was7/8, with one assertion corrected to the existing password form selector. Final worker9/9 and integrated `bin/mix-local test test/juegamuchachon/staging/qa_test.exs`9/9 (4.5s) pass, including new-token rollback/private-output cleanup and prior-link survival. The helper only allows the explicitly approved owner after normal registration/consent, requires staging+Local+mock payments, writes0700/0600 and exposes no public route or token output. Isolated no-start execution proved Repo-only startup/cleanup without the full application. Compile/format/diff checks pass; final combined coverage and target check are still pending. Worker detail: `/tmp/jm-private-staging-qa-evidence.md`.

Independent admin review identified a concurrent day-seven renewal race: a losing old-token request could clear cookies written by the successful rotation. A deterministic PostgreSQL lock-wait regression and a fail-closed response that suppresses stale cookie writes are being added before integration. No expired predecessor is retained as an authentication alias.

### Fourteen-day admin TDD integration

Worker green commit `0865757` integrated as `3de1191`. No migration/dependency changes; the sixteen-migration contract remains unchanged.

| Guarantee | Executed RED | Matching GREEN |
| --- | --- | --- |
| Routine use after20minutes, fixed14days, future timestamps and explicit-login revocation | Lifetime target1/8 before source; six semantic failures. The separate missing-cookie BadMapError is setup/assertion evidence, not an independent behavioral RED. | Lifetime/release11/11, then final affected88/88 |
| Repo-only owner promotion | Release target0/2: missing wrapper UndefinedFunctionError | Included in11/11 and88/88 |
| Previous admin socket cannot share a newly issued HTTP MFA grant | Refined lifetime target8/9: new session ID incorrectly equaled old ID | New-row/delete-old atomic issuance passes stale-view authorization denial, included in88/88 |
| Concurrent day-seven requests cannot overwrite winning cookies | Final deterministic PostgreSQL overlap target1/3: both loser Set-Cookie assertions fail, including remember-only restoration | Same target3/3, including password revocation while renewal waits; final88/88 |

`bin/mix-local test` over lifetime, release, renewal-race, MFA/recovery/settings/modes, UserAuth and both authorization concurrency files passed88/88 in29.3s. Compile warnings-as-errors, format and diff checks pass. The initial concurrency attempt missed transitive queued PostgreSQL blockers and failed two harness wait assertions; it is explicitly NOT valid behavioral RED. An intermediate transport-monitor assertion and six old fixture-session setup failures were corrected without weakening production authorization. Detailed actual logs and classification: `/tmp/juegamuchachon-owner-fourteen-report.md`, `/tmp/admin-renewal-race-red-2.log`, `/tmp/admin-refresh-row-red.log`, `/tmp/admin-fourteen-final-green.log`.

Routine proof lasts14days independently of fresh20minute normal authentication. New grants/enrollment/recovery still require fresh nonfuture authentication; original proof timestamp/version survive day-seven renewal, expired predecessor sessions are deleted, explicit login carries no MFA and postcommit disconnects close old sockets. The failed concurrent request denies authorization and suppresses stale session-cookie writes; no predecessor authentication alias is retained. Five-minute setup/recovery and ordinary account settings freshness remain unchanged. Browser entry points use new rotating grant APIs; trusted existing context APIs retain their return/token shape for the actual-image compatibility checks.

Current phase: both slices integrated; final combined coverage/browser/security checks and new-image build/compatibility/target acceptance are pending. No new image has been deployed yet.
