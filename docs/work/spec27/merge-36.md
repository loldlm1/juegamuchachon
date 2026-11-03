# Ticket #36 — independent integration review

Reviewed [ticket #36](https://github.com/loldlm1/juegamuchachon/issues/36), the [approved local ticket](../../tickets/manual-qa-improvements/09-local-authenticator-qr.md), the specification and [worker evidence](issue-36.md). The immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker `fb0d31780f894111c806cb32211d0721e5a0cad9` contained integration `e8636c7f50021dc069fcfb87bc874302a3f8947a` and merged without conflicts as `0582193a8784729abd66443bbd9f84ab7b663e32`.

## Independent review

No blocking correctness, scope or security findings. ECC security-review and verification-loop guidance were applied. No implementation fix or additional TDD cycle was needed; the worker's intended missing-QR RED and subsequent GREEN evidence remain in its record.

- The only production-code change is in `AdminHTML`: fixed SVG options encode the existing enrollment URI locally and place its base64 image in an escaped image attribute. The manual key and app link use the same unchanged setup. Rendering does not create, rotate or persist an enrollment or introduce an endpoint or external QR service.
- Inspected the downloaded EQRCode 0.2.1 encoder and SVG source: input becomes matrix bits, SVG attributes come from fixed options and numeric matrix positions, and the invoked path does not perform networking, write files or interpolate the enrollment text into SVG markup. The locked package has no runtime dependencies. jsQR 1.4.0 is an independently implemented, development-only decoder with no runtime dependencies.
- Existing authenticated-owner/CSRF routes, session binding, five-minute expiry, invalid/replayed-code rejection, one-use recovery, explicit-login challenge, fixed fourteen-day MFA deadline, renewal/revocation and owner credential preservation remain authoritative. Enrollment responses retain private/no-store and no-referrer headers, and credential parameters remain filtered from logs.
- Browser assertions decode actual rendered pixels in memory, compare the decoded URI privately with the existing link/manual key, and use its secret to complete enrollment. The longest tested ASCII email, 360px viewport, refresh identity, local requests, manual enrollment, replacement/recovery and player denial are covered. No secret-bearing image is written to disk.
- Inspected the pinned Playwright 1.64.1 snapshot implementation: `PLAYWRIGHT_NO_COPY_PROMPT` disables automatic page snapshots, cleared `errorContext` removes matcher ARIA context, and URI/image/code redaction protects remaining error strings. Screenshots, traces and video are disabled for this sensitive file. The inspected worker artifact directory contained only `test-results/.last-run.json`. Targeted changed-source scanning found no private-key, populated enrollment-URI or populated QR-image literals.

## Merged validation

Read-only review preceded slot release. All dependency changes and Mix validation started only after the coordinator confirmed #42 had committed and all its processes had exited. Commands ran in the integration checkout at `0582193a8784729abd66443bbd9f84ab7b663e32` with `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_merge36` and Node 24.16.0 / npm 11.13.0.

```sh
bin/mix-local deps.get --check-locked
npm ci --ignore-scripts --no-fund
bin/mix-local compile --warnings-as-errors
MIX_ENV=test bin/mix-local compile --warnings-as-errors
bin/mix-local test \
  test/juegamuchachon_web/admin_mfa_test.exs \
  test/juegamuchachon_web/admin_lifetime_test.exs \
  test/juegamuchachon_web/admin_recovery_test.exs \
  test/juegamuchachon_web/admin_session_renewal_concurrency_test.exs \
  test/juegamuchachon/admin_recovery_concurrency_test.exs \
  test/juegamuchachon/admin_concurrency_test.exs \
  test/juegamuchachon/owner_bootstrap_test.exs \
  test/juegamuchachon_web/owner_onboarding_test.exs
bin/mix-local format --check-formatted
node --check test/e2e/admin.spec.ts
bin/mix-local hex.audit
npm audit
git diff --check e8636c7..HEAD
git diff --exit-code worker/spec27-issue36 HEAD -- lib test mix.exs mix.lock package.json package-lock.json
```

Result: **49/49 PostgreSQL tests passed**, zero failures, 19.6 seconds, seed 139504. Development/test application compilation, whole-project formatter, browser-file syntax and diff checks passed. Locked installs left both lockfiles unchanged. Hex found no retired/security-advisory packages; npm reported zero vulnerabilities. No standalone TypeScript typecheck is configured or claimed.

Cold dependency compilation reproduced the two disclosed upstream Elixir 1.20 deprecation warnings at `deps/eqrcode/lib/eqrcode/encode.ex:55`, once for each environment. They concern unpinned bitstring-size variables in the unused custom-pattern `encode/3`; this application calls `encode/1`. Application `compile --warnings-as-errors` passed without suppression or dependency patching.

Independently imported the worker's `cover/issue36.coverdata` through OTP `:cover`, loading `:tools`, and analyzed both raw modules and source lines (excluding generated line zero and deduplicating source-line entries):

| Module | Source coverage | Raw module coverage |
| --- | --- | --- |
| Changed `AdminHTML` | 29/30, 96.67% | 29/41, 70.73% |
| Unchanged `AdminController` | 46/53, 86.79% | 49/66, 74.24% |

`AdminHTML`'s uncovered source entry is line 1; the QR helper is covered. Controller gaps are existing challenge/recovery redirect/render branches at lines 38, 41, 44, 46, 49 and 51 and secret-unavailable handling at line 130. These are focused measurements, not a whole-application coverage pass; the unchanged 80% assembled gate remains #44 work.

The merged implementation, tests and dependency locks exactly match the reviewed worker. Its final two browser journeys, asset build and scoped checks pass; no merge conflict, changed behavior or unresolved browser concern justified duplicating those runs. Physical camera scanning and launching an installed mobile Authenticator were not automated. The residual private-response helper in `admin_room_settings_test.exs` remains assigned to #40/#44 as recorded by the worker; existing `docs/operations/admin-mfa.md` also needs its stale twenty-minute session wording reconciled during the final documentation sweep.

Local ticket acceptance is satisfied. Final combined Standards/Spec review, assembled coverage and any separately authorized target acceptance remain coordinator/#44 work. No deployment, real mail, owner reset, production activation or final target-branch merge was performed.
