# Email and owner-access follow-up evidence

Source plan: [approved discussion and execution record](../plans/domain-email-owner-discussion.md). Parent [#1](https://github.com/loldlm1/juegamuchachon/issues/1), immediate tickets [#23](https://github.com/loldlm1/juegamuchachon/issues/23) and [#24](https://github.com/loldlm1/juegamuchachon/issues/24), PR [#22](https://github.com/loldlm1/juegamuchachon/pull/22). Ticket #25 is deferred to a later PR.

Follow-up review base: `c9e6f69348cfbacba63d3eb9d9d4c73d72b7a673`. Original foundation review base remains `3f3ad7b532522ff11800c28d48037d950c4ed8f6`. Work resumes on `spec/1-platform-foundation` without rewriting the prior acceptance history.

## Acceptance ledger

| Ticket | Guarantee | Local verification | Target acceptance |
| --- | --- | --- | --- |
| #23 | Configurable fake/Gmail delivery; private verified TLS credentials; recoverable delivery errors; isolated automated mail; actual received staging account mail | Pending TDD | Pending new-image staging and inbox checks |
| #24 | Confirmed owner promotion through a release-safe operation; remembered fixed fourteen-day admin grant; correct renewal/logout/recovery/revocation | Pending #23 and TDD | Pending real confirmed-owner/MFA journey |
| #25 | Automatic staging after merges and approved production promotion | Excluded | Deferred |

## TDD record

No new application behavior is yet claimed as verified. For each completed slice, record behavior, actual test target, intended RED failure, matching GREEN result and any refactor verification. Checkpoint commits are completed green slices under the existing local workflow; factual RED/GREEN evidence is retained here rather than inventing stage commits.

## Verification and known gaps

Package-manager detector: native installed ECC helper selected npm from `package.json`, consistent with the lockfile. The main application test runner is ExUnit; npm drives Playwright, not the Elixir test suite. PostgreSQL local development service is running on its existing loopback-only port.

Baseline command: `bin/mix-local test test/juegamuchachon_web/live/user_live/registration_test.exs test/juegamuchachon_web/deployment_configuration_test.exs` — 16 passed in 2.1 seconds before production changes. This is environment/regression preflight, not RED evidence for the new mail behavior.

Application coverage, dependency/security checks, independent diff review and new-image target acceptance remain pending. Private credentials are present in ignored local configuration; availability and shape do not establish Gmail authentication or receipt. No production operation, public mailbox, paid service or deployment automation is authorized by this follow-up.
