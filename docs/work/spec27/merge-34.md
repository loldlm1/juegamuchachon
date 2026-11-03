# Ticket #34 — independent integration review

Reviewed [live issue #34](https://github.com/loldlm1/juegamuchachon/issues/34), its [approved local ticket](../../tickets/manual-qa-improvements/07-shared-spanish-interface.md), the specification, glossary, relevant ADRs and [worker evidence](issue-34.md). The immutable specification review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker `feb4204768eb8a2c90513d830697cbe9c472e28e` contained current integration `e5aff7e`; it merged without conflicts as `2f6a78fa0eade407d2cd6588688c4f7f4a295308`. The merged application and tests exactly match the reviewed worker.

## Independent review

No blocking correctness, security or scope findings. Applied ECC accessibility, e2e-testing, security-review and verification-loop guidance. No implementation fix or new TDD cycle was required; ECC remains the sole selected TDD provider. One coverage-reporting label was corrected as described below, without changing measurements or tests.

- Navigation wraps using the existing layout and visual foundation, preserves routes and role-aware administration visibility, and uses `User.public_name/1` without private-email fallback. The skip link targets a focusable main region, navigation controls have usable spacing, and explicit keyboard focus remains visible. No new design system, branding or overflow clipping was introduced.
- Shared input metadata follows the existing `used_input?` filtering, appends error descriptions to caller help, and removes the error association after correction. Checkbox, select, textarea and normal input rendering retain their labels, values and existing validation. Signup keeps one consent checkbox and action; account forms and wallet inputs retain submission paths, hidden CSRF/operation/token identities and handlers.
- Normal-flow notices leave navigation usable. The unchanged notice initializer still owns five-second information expiry, emission identity, hover/focus pause and persistent errors; connection notices remain lifecycle-controlled. The strengthened browser assertion directly logs out while a notice still has pending expiry, without bypassing an overlay.
- The existing palette receives measured contrast corrections for filled and default soft controls, inline errors and information/error feedback in both themes. The browser helper includes transparent ancestor backgrounds and asserts at least 4.5:1; it checks resting, hovered and focused soft actions without triggering another verification message.
- HEEx continues escaping user/error text. No authentication, authorization, consent, financial arithmetic, game, mail-limit, MFA, schema or dependency implementation changed. Real invalid-precision recharge still leaves the balance unchanged. The owned browser specs disable screenshots/traces/video, clear matcher ARIA context and sanitize failure details. Independently verified the installed Playwright 1.64.1 `PLAYWRIGHT_NO_COPY_PROMPT` snapshot guard; the worker artifact directory contains only `.last-run.json`, reporting pass with no failed tests.

## Merged validation

Commands ran at source merge `2f6a78fa0eade407d2cd6588688c4f7f4a295308` in the integration checkout, using `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_merge34` for tests and pinned Node 24.16.0. Heavy checks used the coordinator-granted exclusive slot.

```sh
bin/mix-local compile --warnings-as-errors
MIX_ENV=test bin/mix-local compile --warnings-as-errors
bin/mix-local test \
  test/juegamuchachon_web/live/user_live \
  test/juegamuchachon_web/wallet_journey_test.exs \
  test/juegamuchachon_web/username_journey_test.exs \
  test/juegamuchachon_web/password_reset_journey_test.exs \
  test/juegamuchachon_web/email_verification_journey_test.exs \
  test/juegamuchachon_web/staging_catalog_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  test/juegamuchachon_web/live/notice_test.exs \
  test/juegamuchachon_web/controllers/page_controller_test.exs
bin/mix-local assets.build
bin/mix-local format --check-formatted
node --check test/e2e/shared_interface.spec.ts
node --check test/e2e/notices.spec.ts
git diff --check e5aff7e..HEAD
git diff --exit-code worker/spec27-issue34 HEAD -- lib test assets mix.exs mix.lock package.json package-lock.json
```

Result: **98/98 PostgreSQL-backed tests passed**, zero failures, 18.5 seconds, seed 75917. Development/test compilation with warnings as errors, asset build, whole-project formatting, both browser-file syntax checks and diff checks passed. The failed-delivery warnings come from exercised mail-failure cases. No standalone TypeScript typechecker is configured or claimed. Regression log: `/tmp/jm-spec27-merge34-regression.log`.

Reused the worker's unchanged browser evidence: **4/4** shared-interface journeys at 320/375/1280px and real mobile form correction, plus **5/5** notice lifecycle journeys. Inspected the actual assertions for navigation reachability, field descriptions/correction, private email exclusion, role visibility, exact balances, readable feedback and page reflow. The shared-interface passes precede only #40 Juegos source/tests and evidence integration; the notice lifecycle passes precede palette-only changes. The merged server checks include Juegos rendering. No conflict, application change during review or unresolved browser finding justified another browser run. These representative Chromium results are not a full screen-reader/accessibility certification or final assembled-browser gate. The worker's brief earlier scheduling overlap remains disclosed in its evidence.

## Independent coverage reconciliation

Imported `/tmp/jm-spec27-issue34/cover/issue34.coverdata` with `Mix.ensure_application!(:tools)`, `:cover.start/0` and `:cover.import/1`. The review script `/tmp/jm-spec27-merge34-coverage.exs` analyzes executable source lines with `:cover.analyse(module, :coverage, :line)`, excludes generated line 0 and deduplicates source lines; it separately obtains raw-module counts with `:cover.analyse(module, :coverage, :module)`. Output is retained in `/tmp/jm-spec27-merge34-coverage.log`.

All six worker source counts reproduce exactly. Its original column labeled raw-module coverage instead counted line-analysis rows including line 0 (for example, CoreComponents 101/145). Those rows are distinct from raw-module coverage; [worker evidence](issue-34.md) now labels the methods accurately and records the independently retrieved raw-module values:

| Module | Source lines | Raw module |
| --- | --- | --- |
| `CoreComponents` | 101/144 (70.14%) | 105/171 (61.40%) |
| `Layouts` | 22/22 (100%) | 23/37 (62.16%) |
| `UserLive.Registration` | 35/36 (97.22%) | 35/49 (71.43%) |
| `UserLive.Login` | 22/22 (100%) | 22/34 (64.71%) |
| `UserLive.Settings` | 64/72 (88.89%) | 64/85 (75.29%) |
| `WalletLive` | 31/55 (56.36%) | 31/68 (45.59%) |

These remain measurements from the worker's 90-test export, not a new merged coverage run. Source gaps are generic unused core component/animation/translation paths, failed/defensive account branches and wallet settlement/refund/status display branches outside the focused UI journeys. Browser behavior is not added to Erlang counters. Neither these scoped counts nor the merged 98-test run establishes overall application coverage; the unchanged 80% application threshold remains a final #44 gate.

Local ticket acceptance is satisfied. Final assembled verification, combined Matt Standards/Spec review against the original baseline and separately authorized target acceptance remain coordinator/#44 work. No deployment, real mail, owner reset, production activation or final target-branch merge was performed.
