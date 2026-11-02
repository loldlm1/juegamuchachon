# Ticket 35 — Notice lifetimes

Scope: [issue #35](https://github.com/loldlm1/juegamuchachon/issues/35), [approved ticket](../../tickets/manual-qa-improvements/08-notice-lifetimes.md), and [specification #27](../../specs/manual-qa-improvements.md). Original review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker starts at `a69e103` and includes #29 integration plus its evidence through `5f11e40`.

## Behavior

- One browser initializer handles both ordinary HTTP/controller pages and LiveView patches. Success/info notices expire after 5,000 ms; hover and keyboard focus independently pause the remaining time, including overlapping interactions. Native labeled close buttons support keyboard dismissal.
- Info notices use `status`; actionable errors use `alert`. Inline errors remain with their fields. Connection/server notices remain controlled by disconnect/reconnect and cannot be accidentally dismissed.
- Each LiveView emission receives a distinct ID, including repeated identical text. Existing flash message values remain strings; small separate flash metadata identifies the emission. Timer callbacks and the server's bounded dismissal handler check identity. Controller-origin flashes have a stable fallback identity. Qualified LiveView flash writers use the same wrapper.
- Removed or replaced nodes release timers/listeners. Page exit disconnects the observer and releases state; restored cached pages initialize again. Unrelated updates do not resurrect a dismissed notice.

## TDD evidence

ECC `tdd-workflow` supplied the sole implementation cycle, replacing delegated Matt TDD. No optional checkpoint commits were selected.

Environment: own worktree/build/dependencies, Node 24.16.0/npm 11.13.0, real PostgreSQL partition `spec27_35`, isolated browser database `juegamuchachon_e2e_spec27_35` on port 4035, `ERL_FLAGS='+S 4:4'`. Browser artifacts containing account data are disabled. Fake mailbox only; no deployed environment or real mail used.

| Guarantee | Actual command / result |
| --- | --- |
| HTTP notice expires at five seconds | RED: `npm run test:e2e -- test/e2e/notices.spec.ts -g 'ordinary controller'` failed on `toBeHidden` after 4,999 + 1 ms: real logout notice was still visible. Runtime reached the intended assertion; no setup failure. |
| Conditional server dismissal and identical-text safety | RED: `bin/mix-local test test/juegamuchachon_web/live/notice_test.exs` executed 3 tests: 2 failed because the current notice was not cleared; malformed-input case passed. GREEN: same command, 3/3 pass. |
| Controller and connected notices, hover/focus overlap, keyboard, replacement, inline/actionable errors, connection recovery | GREEN: `npm run test:e2e -- test/e2e/notices.spec.ts`, all 5 journeys pass (1.6 minutes). Browser tests observe visible behavior with a controlled browser clock; connection recovery uses actual transport time. |

After complete GREEN, review strengthened navigation coverage to leave a notice with a pending timer, added explicit assistive roles, no spurious error for malformed dismissal, and a revoked-administrator dismissal regression. These additions retain all previous timing/assertion boundaries.

That regression found an actual ordering issue: 92/93 tests passed, but `dismiss_notice` ran before the administrator's module-level credential recheck. The fix attaches notice handling once after the initial render, after authorization mounts have installed their event guards, using public `attach_hook`/`detach_hook`. The same 93-test selection then passed, including the expired-credential redirect. Browser follow-up below checks the final artifact.

## Verification and review

- Scoped PostgreSQL regression: **93 passed** across `live/notice_test.exs`, `live/user_live/`, `controllers/user_session_controller_test.exs`, `user_auth_test.exs`, `account_limits_test.exs`, and `admin_mfa_test.exs` under `test/juegamuchachon_web/`.
- Focused coverage was measured in that same run with `MIX_ENV=test bin/mix-local run --no-start -e 'Mix.ensure_application!(:tools); :cover.start(); :cover.compile_beam(JuegamuchachonWeb.Notices); Mix.Task.run("test", System.argv()); IO.inspect(:cover.analyse(JuegamuchachonWeb.Notices, :coverage, :line))' -- <the six paths above>`. **15/15 executable source lines, 100%** for `JuegamuchachonWeb.Notices`, applying installed Mix's line-zero exclusion and line deduplication. The raw Erlang module aggregate also includes compiler-generated code and is not the source-line percentage. An initial instrumentation invocation omitted loading OTP `:tools`; no tests ran in that setup attempt, which was corrected without changing the test/application configuration.
- Final affected browser rerun: controller timing/keyboard/`status` and persistent error/`alert` cases pass. The strengthened pending-timer navigation case initially timed out because its still-visible toast covered the logout link while browser time was frozen. This was a test interaction issue, not intended RED. The test now uses the unobscured normal catalog link, still navigates with a pending timer, and retains every five-second assertion; the corrected case passes with `npm run test:e2e -- test/e2e/notices.spec.ts -g 'new message'` (1/1, 49.3 seconds including server startup). All three strengthened cases therefore pass on the final implementation. The two unchanged hover/focus and real reconnection cases passed in the complete five-case run above.
- `bin/mix-local compile --warnings-as-errors`, `bin/mix-local format --check-formatted`, Node syntax checks for `assets/js/app.js`, `assets/js/notices.js`, and `test/e2e/notices.spec.ts`, and `git diff --check`: **PASS**. Asset builds executed by the managed browser server also pass. No separate TypeScript checker or JavaScript lint script is configured.

Scoped security review: the new event only accepts `info`/`error` with a bounded ID matching the current socket's notice, clears no other state, and ignores malformed input. The account guard passes only this UI event to the shared validator; existing admin authorization still precedes it. No credentials, dynamic HTML, extra network service, storage, dependencies, or authentication/mail policies were introduced. All notice content remains HEEx escaped. The passing revoked-admin regression confirms event ordering.

Coverage: final combined application coverage remains ticket #44's gate. Browser JavaScript coverage is not numerically instrumented; the five actual browser journeys cover lifecycle behavior. The focused server coverage measurement does not substitute for final assembled application coverage. These are local checks, not staging acceptance or mail delivery evidence.

Delivery: all scoped local checks pass. No dependencies or deployment configuration changed. The worker includes the current integration tip `5f11e40`; next action is independent integration review, with full assembled coverage/browser acceptance retained by #44.
