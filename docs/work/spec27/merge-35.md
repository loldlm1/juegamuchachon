# Ticket #35 independent integration review

Reviewed [ticket #35](https://github.com/loldlm1/juegamuchachon/issues/35), its [acceptance criteria](../../tickets/manual-qa-improvements/08-notice-lifetimes.md), and [worker evidence](issue-35.md). Immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. The reviewed delta is integration `5f11e40461621901b8dba68aabf6837abb89578e` to worker `81f02be9fa7039afcc5e0d894014b4c2c0a12a40`.

Independent review using ECC security-review and verification-loop found no blocking correctness, security, regression or scope finding. No implementation fix or new RED/GREEN cycle was needed; the worker's actual ECC TDD evidence remains linked above. The clean integration branch received a conflict-free non-fast-forward merge at `390a8f8584b61991a38ecc56ab4cd16a88b21cd8`.

## Reviewed guarantees

- The shared initializer covers controller pages and LiveView updates. Ordinary info notices receive five seconds of active time; hover and focus independently pause the remaining duration, including overlapping interactions. Native labeled buttons retain keyboard dismissal. Info uses `status`, errors use `alert`, and inline validation remains beside its fields.
- Each LiveView emission receives separate metadata while preserving the existing string flash value. Browser callbacks check element ownership and emission identity; server dismissal clears only the matching current notice. Repeated identical messages receive fresh identities, and unrelated updates cannot resurrect a dismissed notice. Controller flashes use a stable content identity for their page lifetime.
- Replaced or detached nodes release their listeners and timer; page exit disconnects observation and clears state. Cached-page restoration initializes observation again. Connection/server notices are excluded from ordinary expiry and dismissal; the existing transport lifecycle controls their visibility.
- Notice handling is attached once after the initial render, after router and module-level authorization mounts. Inspected the installed Phoenix LiveView public `attach_hook`/`detach_hook` documentation and lifecycle implementation: hooks append in order, and `after_render` retains the returned socket. Thus the administrator credential guard runs before notice dismissal. The new revoked-credential regression exercises that behavior.
- AccountGuards passes only the exact `dismiss_notice` event to the shared validator. That validator accepts only `info`/`error` and a bounded string identity, ignores malformed/stale input, and changes no account or authorization state. Existing escaping remains in place. No credentials, logging, dependencies, deployment configuration, mail policy or authentication permissions were introduced.

## Integration verification

Executed on merged `390a8f8` in the main checkout with `MIX_TEST_PARTITION=spec27_merge35 ERL_FLAGS='+S 4:4'`, the existing real PostgreSQL service, and pinned Node 24.16.0. The coordinator released the heavy slot before these commands; no browser or full-coverage workload overlapped.

- `MIX_ENV=test bin/mix-local compile --warnings-as-errors`: passed.
- `bin/mix-local test` targeting `test/juegamuchachon_web/live/notice_test.exs`, `live/user_live`, `controllers/user_session_controller_test.exs`, `user_auth_test.exs`, `account_limits_test.exs`, `admin_mfa_test.exs`, `admin_lifetime_test.exs`, and `admin_recovery_test.exs` under `test/juegamuchachon_web/`: **110 passed, 0 failures**, seed `363013`, 15.3 seconds. This covers notice identity/malformed dismissal and shared account, administrator authorization, MFA lifetime and recovery regressions.
- `MIX_ENV=test bin/mix-local format --check-formatted`: passed.
- Pinned `node --check` for `assets/js/app.js`, `assets/js/notices.js`, and `test/e2e/notices.spec.ts`: passed. No standalone TypeScript checker or JavaScript lint script is configured.
- `git diff --check 5f11e40..HEAD`: passed. Scoped added-line security inspection found only synthetic test credentials and existing credential-handling test references; no secret finding. Main checkout was clean before merging and after validation.

## Evidence limits

This merger did not repeat browser journeys, application coverage, dependency audits or asset builds. Worker evidence records five passing browser journeys plus final reruns of the three strengthened cases; managed browser asset builds passed. Its focused server coverage is **15/15 executable source lines (100%)** for `JuegamuchachonWeb.Notices`, not whole-application coverage. Browser JavaScript coverage was not numerically instrumented. No new issue justified repeating those checks here; final assembled coverage and target acceptance remain #44 requirements.

No deployment, real mail, SMTP activation, owner credential reset or final main merge was performed. The coordinator owns shared record/GitHub updates and subsequent ticket scheduling. The heavy validation slot is released; the main checkout is released after this evidence commit.
