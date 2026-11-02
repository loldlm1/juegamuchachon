# Ticket #29 — dedicated email verification and pending practice

Scope: [GitHub #29](https://github.com/loldlm1/juegamuchachon/issues/29), [T02](../../tickets/manual-qa-improvements/02-verification-and-practice-access.md), [implementation protocol](../../accounts/email-verification.md). Original review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. ECC `tdd-workflow` replaces Matt TDD; no extra checkpoint commits, deployment or live mail.

## Behavior and compatibility

Dedicated seven-day, single-use, address/account/purpose-bound proof is independent of historical `confirmed_at`. GET/prefetch is harmless; explicit confirmation creates no session, resets no password and preserves owner credentials/MFA/history. Password-bearing accounts require their own fresh session. Email changes require fresh authentication and explicit new-address confirmation; their proof retains provenance and all old-address email credentials are removed.

Unverified authenticated players can browse and practice under existing mode/environment gates. Competitive/financial/admin admission uses new proof at HTTP, connected LiveView, Channel, context and SQL predicates. Fake/manual history and real-address fake staging mail do not qualify; verified password access survives SMTP failure without sending mail.

The migration adds nullable proof fields and never backfills ownership. Local synthetic fixtures execute the isolated protocol; staging requires existing benchmark fixture gates, current Local/Test transport, and the exact owned benchmark/acceptance recipient patterns. Production refuses synthetic proof. `User.email_verified?/1` is the policy gate for admitted genuine or explicitly isolated protocol proof; `User.mailbox_verified?/1` reports SMTP provenance only. Downstream #32 must preserve this distinction for reset authority and its isolated tests, never upgrade synthetic provenance to SMTP.

Until #33, registration sends distinct access and verification credentials in one deliberately budgeted message. Access consumption does not create proof or discard the separate verification credential; verification does not log in. Failed delivery atomically removes only the newly issued credentials and preserves earlier proof. Resend is verification-only. Guarded private acceptance manifests contain both credentials and the browser executes each separately, honoring the shared cooldown.

## TDD and verification evidence

Commands use `MIX_TEST_PARTITION=spec27_29 ERL_FLAGS='+S 4:4' bin/mix-local` unless specified.

- Intended initial RED: `test test/juegamuchachon_web/email_verification_journey_test.exs`: 0/7 passed; missing dedicated endpoints/API and forbidden pending practice. Not a setup failure.
- Explicit email-change RED: the same journey expanded to 11 cases; GET still mutated the address (9/11 passed; another test initially targeted a nonexistent wallet event and was corrected to the actual PubSub reload seam).
- Transitional message RED: expanded public journey 11/12 passed, missing the separate verification credential in registration mail. This run used temporary isolated partition `spec27_29_red2` while the broader regression run was active.
- First GREEN: dedicated account/public journeys 11/11. Later focused account regression 115/116 passed; the sole failure was an outdated signup message assertion, corrected afterward.
- Current focused verification: proof policy, verification HTTP/concurrency, game transport and signup: **37 tests passed**. Includes independent PostgreSQL backends for once-only confirmation, controlled SMTP provenance, production/staging negative gates, failed bundled delivery preservation and seven-day cleanup.
- Exploratory broad regression: **470/491 passed**; identified legacy-proof, automatic email-change, controlled-clock and fixture assumptions. These were corrected; final assembled rerun and coverage follow after integrating #30.
- Asset build and compiler with warnings-as-errors passed before integration. Selected acceptance helper Node tests: **14 passed**. Initial real browser verification/practice suite: **5 passed** with isolated database `juegamuchachon_e2e_spec27_29`, port 4029, pinned Node 24.16.0 and fake mail. Final combined browser/coverage results follow below.
- Integrated #30 and current root `ffd7edd` in `e9ce92a`. The first combined full run on that application's exact source revision passed **503/505**, **86.03%** coverage; one old benchmark assertion still expected legacy confirmation, and an existing untrusted-certificate SMTP test timed out during concurrent browser load. The benchmark assertion now checks explicit proof; final full validation runs after browser work stops. This earlier coverage is not attributed to the subsequent staging predicate change.
- Staging-current-transport regression: intended RED **3/4** policy cases (synthetic proof incorrectly remained eligible after switching staging to SMTP), then focused GREEN **22/22** across proof policy, benchmark operator, public verification and PostgreSQL concurrency.
- Catalog guidance regression: intended RED **3/4**, then GREEN **4/4**; the unavailable-mode message now follows explicit proof independently of historical confirmation.
- Expanded browser run: **10/13 passed**. The three failures exposed old account/admin helpers (static confirmation navigation and reusing mail under the shared cooldown). Helpers now return to the catalog and use a publicly configured password for subsequent normal admin login; MFA challenge/recovery assertions remain intact. The final affected-file rerun (`test/e2e/account.spec.ts test/e2e/admin.spec.ts`) passed **5/5**, so all **13 distinct affected journeys pass** across the expanded run and focused rerun. This includes password-owner onboarding, explicit verification, practice, wallet, username, normal account access and admin MFA/recovery. Browser traces/screenshots/videos were disabled for account secrets.
- `npm audit`: **0 vulnerabilities**; `hex.audit`: **no retired or security advisory packages**. The updated acceptance driver and wallet/match restart probes pass Node syntax validation; destructive restart probes and broad staging load/backup drills were not executed in this ticket.
- Final compiler `compile --warnings-as-errors`, `format --check-formatted` and `git diff --check`: passed after integration and the final predicate/guidance changes.

## Security review

SHA-256 token storage and 32-byte cryptographic entropy; bounded public token input; CSRF protection; private/no-store/no-referrer confirmation pages; verification path excluded from request-line logs; token fields filtered from params. Issuance/consumption share account locks; transport runs outside those locks and durable budget reservation precedes transport. Account-ID plus current-address binding protects change tokens. No secret files were read or committed and no actual recipient traffic was generated. Controlled SMTP is a transport simulation, not an inbox claim.

## Remaining verification

Merge current integration, rerun affected regressions and whole application coverage, complete browser checks and independent review. Final received verification/resend/reset mail for the selected artifact remains ticket #44's separate target evidence. No deployment or application SMTP activation is claimed.
