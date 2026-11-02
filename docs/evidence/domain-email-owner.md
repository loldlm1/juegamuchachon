# Email and owner-access follow-up evidence

Source plan: [approved discussion and execution record](../plans/domain-email-owner-discussion.md). Parent [#1](https://github.com/loldlm1/juegamuchachon/issues/1), immediate tickets [#23](https://github.com/loldlm1/juegamuchachon/issues/23) and [#24](https://github.com/loldlm1/juegamuchachon/issues/24), PR [#22](https://github.com/loldlm1/juegamuchachon/pull/22). Ticket #25 is deferred to a later PR.

Follow-up review base: `c9e6f69348cfbacba63d3eb9d9d4c73d72b7a673`. Original foundation review base remains `3f3ad7b532522ff11800c28d48037d950c4ed8f6`. Work resumes on `spec/1-platform-foundation` without rewriting the prior acceptance history.

## Acceptance ledger

| Ticket | Guarantee | Local verification | Target acceptance |
| --- | --- | --- | --- |
| #23 | Configurable fake/Gmail delivery; private verified TLS credentials; recoverable delivery errors; isolated automated mail; actual received staging account mail | Ops slice integrated; application TDD in progress | Blocked by provider SMTP access before new-image inbox checks |
| #24 | Confirmed owner promotion through a release-safe operation; remembered fixed fourteen-day admin grant; correct renewal/logout/recovery/revocation | Pending #23 and TDD | Pending real confirmed-owner/MFA journey |
| #25 | Automatic staging after merges and approved production promotion | Excluded | Deferred |

## TDD record

Checkpoint commits are completed green slices under the existing local workflow; factual RED/GREEN evidence is retained here rather than inventing stage commits.

| Slice / guarantee | Actual RED | Matching GREEN / integration | Evidence and limits |
| --- | --- | --- | --- |
| Explicit fake defaults, restore-fixture isolation and app-only outbound mail topology | `python3 -m unittest discover -s test/operations -p test_staging_mail.py -v`: 6 tests failed for missing behavior, including `AssertionError: None != 'fake'`; an earlier module-import error is excluded from RED | Initial 6/6, refined 8/8 in worker; 8/8 rerun on integration in 1.682s | Worker `cdbda503381ae4718170bdaaec94fb5e559a4d5c`, integrated `f695fe1`; unchanged private app/DB ports and exact proxy trust |
| Reject database external-network leakage in target verifier | Same focused command: 8 tests, 2 failures because invalid database topology was accepted | Same command: 8/8 passed after validation fix | Negative network/privacy regressions are exercised; no firewall policy was changed |

Worker reports: `/tmp/juegamuchachon-mail-ops-evidence.md` and its actual RED/GREEN logs. Broader native operations: `python3 -m unittest discover -s test/operations -v` — 76/76 in 140.106s, including isolated real PostgreSQL/backup/proxy/release checks; the final narrow DB-verifier refinement was subsequently rerun in the focused 8/8 target. Syntax and diff checks passed. Operations coverage is reported separately: generator 97%, new isolation validator 14/14 executable lines, entire existing external verifier 30%, combined selected tools 45%. This does not meet an 80% whole-tools claim and is not substituted for measured application coverage.

Application worker has executed intended RED targets for missing runtime/transport behavior, registration delivery failure, settings false success, public-login wording and configured sender. Same-target GREEN and full integration evidence will be recorded after its code is committed and integrated.

## Verification and known gaps

Package-manager detector: native installed ECC helper selected npm from `package.json`, consistent with the lockfile. The main application test runner is ExUnit; npm drives Playwright, not the Elixir test suite. PostgreSQL local development service is running on its existing loopback-only port.

Baseline command: `bin/mix-local test test/juegamuchachon_web/live/user_live/registration_test.exs test/juegamuchachon_web/deployment_configuration_test.exs` — 16 passed in 2.1 seconds before production changes. This is environment/regression preflight, not RED evidence for the new mail behavior.

Application coverage, dependency/security checks, independent diff review and new-image target acceptance remain pending. Private credentials are present in ignored local configuration; availability and shape do not establish Gmail authentication or receipt. No production operation, public mailbox, paid service or deployment automation is authorized by this follow-up.

## Target and credential preflight

Executed read-only strict-host-key SSH probes against `82.39.186.45` before deploying changes. Staging directory/private configuration exists; only the healthy staging gateway is running. Host has about 33 GiB free and 2.8 GiB available memory at this check; no capacity claim follows from that inventory.

- VPS DNS resolves `smtp.gmail.com`; IPv4 TCP 587 and 465 each time out after approximately six seconds. Alternate Google SMTP hostname also times out. These connection prerequisites are FAILED; SMTP authentication/messages were not attempted from the VPS.
- VPS Google HTTPS TCP/TLS succeeds with normal certificate verification; IMAP 993 TCP succeeds. Host UFW reports outgoing allowed and OUTPUT policy ACCEPT. This narrows the symptom without claiming complete packet-path diagnosis.
- Development machine connects to SMTP 587/465 and IMAP 993. Using the supplied private sender credential, verified STARTTLS plus SMTP authentication succeeds (235). **Zero messages sent**. This is credential preflight, not staging acceptance or inbox receipt.
- The owner identified WasabiHosting. Its [official acceptable-use policy](https://wasabihosting.com/legal/acceptable-use) explicitly blocks SMTP TCP 25/465/587 by default and requires support approval with valid justification. The owner received a request for outbound TCP 587 to Gmail and return traffic for account-only mail. No provider ticket was sent by the agent, no firewall policy changed, and no restriction bypass was attempted.
- The advertised Gmail connector returns an unknown-tool error at runtime. No inbox was searched or read through it. A later approved-inbox receipt check must use an available authorized path and keep message tokens/links private.

Next target action: provider enables outbound 587, then repeat reachability from the VPS/new app network, verify Gmail authentication and actual received staging account mail on the new identifiable image. #24 acceptance remains gated by #23; production is unchanged.
