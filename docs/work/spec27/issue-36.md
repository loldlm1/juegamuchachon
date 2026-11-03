# Ticket #36 — local Authenticator QR

Scope: [GitHub #36](https://github.com/loldlm1/juegamuchachon/issues/36), [approved ticket](../../tickets/manual-qa-improvements/09-local-authenticator-qr.md), [specification](../../specs/manual-qa-improvements.md). Worker began at integration `e8636c7`; immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.

## Behavior and dependency decision

- The existing private enrollment page renders a local black-and-white SVG data image from the same enrollment URI as its Authenticator app link. The image has an accessible label, constrained mobile dimensions and white spacing supplementing the encoder's two-module quiet zone. The manual key and app link remain usable.
- Rendering neither creates nor rotates an enrollment. Explicit preparation, the session-bound five-minute expiry, invalid-code rejection, one-time recovery, fixed fourteen-day administrator window, explicit-login challenge, session renewal/revocation and owner credential preservation continue through the existing boundaries. No new endpoint, client encoder, schema or policy change is introduced.
- ECC search-first reused the coordinator's primary-source research and inspected the actual downloaded package. [EQRCode 0.2.1](https://hex.pm/packages/eqrcode) is a pure Elixir, MIT-licensed encoder with no runtime dependencies. Its encode/SVG source operates locally on matrix bits; no URI text, external URL or arbitrary SVG options are interpolated. The fixed URI input is bounded by existing email validation. The lockfile selects 0.2.1.
- [jsQR 1.4.0](https://github.com/cozmo/jsQR) is an independently implemented Apache-2.0 decoder with no runtime dependencies, locked as a development dependency only. The test runner decodes browser-rendered pixels held in memory; no QR image is written or attached. Worker `node_modules` is independent, not a mutable shared symlink.
- EQRCode's cold compile emits two upstream Elixir 1.20 deprecation warnings for unpinned bitstring-size variables in its unused custom-pattern `encode/3` function (`lib/eqrcode/encode.ex:55`). This change calls `encode/1`. Compilation succeeds; application development/test `compile --warnings-as-errors` checks pass. The dependency was not patched or warnings suppressed.

## TDD and verification

ECC `tdd-workflow` was the sole implementation cycle, replacing delegated Matt TDD. ECC security review, e2e testing and verification guidance were applied. No checkpoint commits were selected. Commands run in the isolated worker with `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_36` and pinned Node 24.16.0.

| Check | Actual result |
| --- | --- |
| Intended RED | `bin/mix-local test test/juegamuchachon_web/admin_mfa_test.exs:118` compiled and executed the new public HTTP enrollment test: **1 failure**, expected one QR source, actual zero; 11 tests excluded. |
| Focused GREEN and regression | The eight-file command below passed **49/49**, with coverage exported as `cover/issue36.coverdata`. It includes the new QR/expiry test and existing MFA, recovery, lifetime, concurrent session renewal and owner-preservation checks. |
| Final assertion-hardening rerun | `bin/mix-local test test/juegamuchachon_web/admin_mfa_test.exs test/juegamuchachon_web/admin_recovery_test.exs test/juegamuchachon_web/admin_lifetime_test.exs`: **29/29 passed** after the private failure-output changes. Full formatter and diff checks passed again. |
| Build | `bin/mix-local assets.build`, development and test `bin/mix-local compile --warnings-as-errors` passed. |
| Static checks | Whole-project `bin/mix-local format --check-formatted`, `node --check test/e2e/admin.spec.ts` and `git diff --check` passed. No standalone TypeScript typecheck is configured or claimed. |
| Dependency advisories | `bin/mix-local hex.audit`: no retired/security-advisory packages; `npm audit`: zero vulnerabilities. |
| Browser | `env -u BASE_URL E2E_DATABASE=juegamuchachon_e2e_spec27_36 E2E_PORT=4036 npm run test:e2e -- test/e2e/admin.spec.ts`: **2/2 passed**, 2.2 minutes total; cases took 49.4s and 44.1s. |

```sh
bin/mix-local test \
  test/juegamuchachon_web/admin_mfa_test.exs \
  test/juegamuchachon_web/admin_lifetime_test.exs \
  test/juegamuchachon_web/admin_recovery_test.exs \
  test/juegamuchachon_web/admin_session_renewal_concurrency_test.exs \
  test/juegamuchachon/admin_recovery_concurrency_test.exs \
  test/juegamuchachon/admin_concurrency_test.exs \
  test/juegamuchachon/owner_bootstrap_test.exs \
  test/juegamuchachon_web/owner_onboarding_test.exs \
  --cover --export-coverage issue36
```

The new HTTP case verifies absence before explicit preparation, a local data image with accessible text, retained manual/app fallbacks, private/no-store response, unchanged image on GET refresh, retention after invalid input and removal at exactly 300 seconds. An existing reauthentication case additionally compares the complete stored credential and password hash after denied replacement.

Coverage imported from that run, excluding generated line zero for the source count:

| Module | Source coverage | Raw module coverage |
| --- | --- | --- |
| Changed `AdminHTML` | 29/30, 96.67% | 29/41, 70.73% |
| Unchanged `AdminController` | 46/53, 86.79% | 49/66, 74.24% |

`AdminHTML`'s only uncovered source entry is module line 1; the QR helper is exercised. Controller gaps are existing challenge redirect/render branches and secret-unavailable handling. The initial standalone coverage import omitted loading OTP `:tools`; adding `Mix.ensure_application!(:tools)` fixed this analysis setup error before measurement. No coverage threshold changed. These are focused module measurements, not a new whole-application result; assembled coverage remains #44.

## Security and remaining acceptance

The existing role, authenticated-session, MFA and CSRF guards remain unchanged. The enrollment URI never enters an external QR service, URL query or image endpoint; fixed SVG options and the image data context avoid raw HTML insertion. Existing no-store/no-referrer responses and filtered MFA parameters remain authoritative. No real credentials, SMTP, deployment or owner reset was used.

The sensitive browser file disables screenshots, traces and video. Installed Playwright 1.64.1 source was inspected: its automatic page snapshot is separately disabled with `PLAYWRIGHT_NO_COPY_PROMPT`, and per-error ARIA context is cleared alongside redaction of URI/image/code material in message, stack and value. Assertions compare credential-bearing values privately as booleans. Failures remain failures. This is the pinned runner's existing mechanism, not a claim of a stable cross-version API.

HTTP enrollment/recovery checks were also hardened without removing assertions: unexpected status checks precede response-body extraction, secret-bearing text checks compare precomputed booleans, and recovery-log checks never use the secret itself as an assertion argument. This covers the directly affected MFA, recovery and lifetime files. A wider existing helper in `test/juegamuchachon_web/admin_room_settings_test.exs` (the `prepare` helper, originally line 334) still extracts the enrollment response without a prior safe status check; the coordinator assigned that concrete residual to #40/#44, which will touch those settings tests.

The first browser journey uses a valid 160-character synthetic email and a 360px viewport. jsQR decodes the rendered image, checks the manual key/app URI correspondence, and its decoded secret generates the code that completes enrollment. Reload preserves the same setup; the image and white margin fit the viewport and enrollment emits no external HTTP requests. Normal login still challenges, a reused code fails, a subsequent code succeeds, an enrolled owner cannot revisit setup, and an ordinary player is denied. The second journey independently decodes both initial and replacement QR images while using the manual key to complete enrollment, proves one-use recovery/replacement, rejects old recovery codes and the old authenticator, and accepts the new authenticator after a fresh login.

Both browser cases passed on their first run. Final artifact inspection found only Playwright's nonsensitive last-run status file: no screenshot, trace, video or error-context artifact. Browser output contained no enrollment URI, QR image data or MFA key. Physical camera capture and launching an installed mobile Authenticator are not automated; the real rendered pixels and URI/manual-key correspondence establish the encoded enrollment content. Assembled acceptance and any separately authorized target checks remain coordinator/#44 work.

Final worker reconciliation ran `git merge --no-edit spec/27-manual-qa-improvements`: already up to date at integration `e8636c7`. The original immutable baseline remains an ancestor. All edits and validation were confined to the assigned worktree; no shared execution record, GitHub issue, main checkout, deployment or final target-branch merge was changed by this worker. Ticket implementation is ready for the coordinator's independent merge review.
