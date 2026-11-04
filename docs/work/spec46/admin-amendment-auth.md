# Spec46 admin amendment: authentication slice

Scope: the owner-approved [bounded amendment](admin-amendment.md), same spec46 /
PR60. Worker `spec/46-admin-auth-amendment` started at integration83d0a13;
original immutable review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`. Root owns canonical record, GitHub,
integration, artifacts and target operations. No target account was created by
this worker. ECC TDD replaced delegated Matt TDD; no checkpoint series or nested
orchestration was used.

## Result

One new migration removes the global admin index and extends the existing
proof-shape constraint for the exact dedicated technical admin. All27 prior
migration bytes and their formatter are unchanged. New migration
`20261104010000_allow_multiple_administrators.exs` SHA256:
`6880223cdb7cd9a2f604b348c9c254c44bea5aa441f49b9ef2b9e4e5732b13a6`.
Canonical text comparisons avoid citext widening, and the technical branch
explicitly rejects NULL usernames.

Configured-owner bootstrap locates its configured email and preserves existing
password/MFA/sessions alongside other admins. Trusted promotion permits several
verified admins; public signup still cannot choose roles. The default-off,
Repo-only `Release.provision_staging_agent/0` accepts bounded exact
`{email,password}` private stdin and returns only a redacted status. Staging,
flag, configured canonical identity, admin role, proof address and dedicated
provenance are checked consistently in memory and SQL. Owner/foreign/player
collisions or password mismatches fail closed. Technical proof is separate
from SMTP and is never accepted by public mail-token flows. Provisioning leaves
terms and normal MFA pending; matching retries preserve all authority rows.

The stable [agent contract](../../agents/staging-agent.md), project instruction
pointer, ADR0012, glossary and existing operator guides describe the nonsecret
identity and persistent Codex-home private-file path. The reusable helper checks
current-user0700/0600 ownership/permissions, file shape, no symlinks and no Git
ancestor, locks the whole login/operation, uses ordinary password/TOTP, persists
the consumed period, and checks the actual admin identity/source view. Existing
`loginOwner` remains compatible through generic `loginAdmin`.

## TDD and independent review

Private raw logs/evidence:
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/admin-amendment-auth/`.

| Guarantee | Actual RED | Actual GREEN |
| --- | --- | --- |
| Several explicit admins and configured owner coexist, including real PostgreSQL promotion races | `red-multiple-admins.log`:4/26 intended failures, second promotion/bootstrap/release returned old `owner_already_assigned` | Initial focused33/33; final focused37/37 in `green-auth-final.log`, new owned `admin_amendment_final` database |
| Private provisioner validates identity/collisions/flags and preserves pending terms + genuine independent MFA/session state | New API references executed and failed as undefined in `red-staging-api.log`; one mixed-key test setup error is excluded from behavior RED and was corrected | Same final37/37, including public role/proof injection denial, production/config denial, owner/MFA preservation and actual SQL admission |
| Technical access is visibly distinct from mailbox proof | `red-technical-label.log`: expected dedicated label, got generic test verification | Included in final37/37 and actual browser identity check |
| Canonical identity/proof must agree in SQL and memory | `red-exact-identity.log`:2/7 failures exposed citext widening and uppercase proof-address acceptance | Final37/37, real-PG foreign/case/partial-proof rejection |
| Nullable username cannot pass the technical DB CHECK as UNKNOWN | `red-null-username.log`:1/7 failure accepted usernameNULL | Final37/37 with explicit non-NULL guard |
| Persistent credentials stay private and serialized outside Git | `red-private-helper.log`: intended missing-module API RED; `red-outside-git.log`:1/6 runtime failure exposed disguised inside-checkout path | `green-private-helper-reviewed.log`:10/10 Node cases including historical bootstrap tests; isolated helper coverage rerun6/6 |

Independent read-only security review resolved exact-case/NULL and outside-Git
findings and passed the final source/helper/operator docs. Peer evidence is
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/admin-auth-security.md`. It did not
claim browser, full-suite, artifact or target acceptance.

## Executed validation

- Final focused command: `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=admin_amendment_final mix test` with owner bootstrap, admin concurrency/release/MFA, new staging agent/input and benchmark verification targets:37 passed. Fresh partition applied the exact final migration.
- `node --test test/benchmark/staging_agent.test.mjs test/benchmark/acceptance_bootstrap.test.mjs`:10 passed. `node --experimental-test-coverage --test-coverage-include=deployment/acceptance/staging-agent.mjs --test test/benchmark/staging_agent.test.mjs`:6 passed;84.75% lines,87.80% branches,88.89% functions. The uncounted successful helper browser path is separately exercised below; no combined JS coverage percentage is claimed.
- Actual Chromium `test/e2e/staging_agent.spec.ts`:1 passed in1.3minutes on owned local4036 / `juegamuchachon_e2e_admin_amendment`. Ordinary scoped-owner registration and dedicated isolated test-protocol verification, owner normal TOTP, independent private agent CLI creation, wrong-password refusal, actual terms/TOTP, owner row/session preservation digest, idempotent retry and subsequent serialized helper login/source check all passed. Test-only browser factory explicitly mapped the helper's fixed identity to loopback HTTP; this is local behavior evidence, not trusted target HTTPS. No screenshots/traces/video or raw credential outputs; generated private state and exact owned users were cleaned; server stopped and actual exit observed.
- Separate isolated CLI boundary probes:4 passed (copied production flags, disabled flag, missing identity and owner-email collision). Each returned exit1 with only expected redacted error; no account creation. `isolated-cli-boundaries.json` records booleans only.
- Static/build: final `mix format --check-formatted`, explicit new-migration formatting, `mix compile --warnings-as-errors`, Node syntax and diff whitespace checks passed. `assets.build` passed during actual browser setup.
- Frozen full `MIX_TEST_PARTITION=admin_amendment_cover mix test --cover`, seed529211: actual exit2 after493.0s,742/743 passed,90.38% overall; new `Admin.StagingAgent`96.15%. The only failure was unchanged SMTPTest:162, where the500ms delivery-timeout assertion passed but the expected socket-accept notification did not arrive within the existing100ms assertion. The fixture later observed a closed listener during cleanup. This is observed as timing-sensitive local notification behavior; an external cause is not established. `final-backend-cover.log` retains the failure and coverage. Existing Release module measured34.92% in this ExUnit cover run; its successful isolated bootstrap/provisioning branches are separately covered by actual CLI/browser evidence, without an invented combined percentage.
- Unchanged SMTP file under cover (`mix test --cover --export-coverage smtp-deadline-focused test/juegamuchachon/mail/smtp_test.exs`, seed707272):9 passed in2.8s, actual exit0. No deadline/assertion/source changes. Final same-seed529211 rerun on new `admin_amendment_cover_retry` partition completed with actual exit0:743 passed,90.41% whole-backend coverage, provisioner96.15%,451.3s. `final-backend-cover-retry.log` is the final successful full-run source. No code, assertion or timeout changed between full runs. Unchanged N12 completed in3.910643s (N2:0.397374s,N3:0.645183s).
- `npm audit --audit-level=high`:0 vulnerabilities, actual exit0. `mix hex.audit`: actual exit1, dependency audit FAIL. Ecto3.14.2 has HIGH `EEF-CVE-2026-118391` / `CVE-2026-118391` / `GHSA-cxjx-vmm2-qr8r`, unbounded query-cache growth from interpolated JSON paths/splice lists. The [maintainer advisory](https://github.com/elixir-ecto/ecto/security/advisories/GHSA-cxjx-vmm2-qr8r), confirmed by the coordinator, identifies3.14.3 as patched. The locked dependency is unchanged from the baseline, and this auth slice adds no interpolated JSON-path or splice-list query; that does not convert the audit to PASS. The coordinator owns a separate bounded dependency patch before any immutable build. No dependency mutation or extra full run was performed in this frozen slice. The prior evidence-only62b49e4 incorrectly anticipated audit success before inspecting the actual result; this correction records the real failure.

The initial whole-backend development diagnostic was intentionally interrupted
by TERM to its verified owned VM after the known virtual `accept_terms` test
comparison failed and source/test reconciliation was underway. The VM/session
actually exited; graceful exit0 is **not** a test PASS. No complete coverage or
count is claimed. That diagnostic database was left alone. The final full run
uses a fresh owned `admin_amendment_cover` partition after all source/tests and
migration were frozen and peer review passed. Original5-second unchunked N12
caller/test remains unchanged; no concurrent browser or game-heavy work runs.
The first frozen full run's actual N12 completed in3.878465s (N2:0.411599s,
N3:0.675560s), within the original caller deadline; this does not turn its
unrelated SMTP failure into a full-suite PASS.

## Handoff state

Implementation commit `b077cdd`; worker merged current integrationc7e18c3 as
`f0edf6d`, with source/tests unchanged (only canonical approval/preflight docs).
The final full run and source security manifest apply to those identical code
bytes. Worker branch was pushed; no extra PR or shared GitHub status was
created. Final evidence update is docs-only. Working tree is clean at handoff;
all owned browser/full-test/audit sessions actually exited. Heavy-check ownership
was released directly to the independent merger after final full exit0.

Authentication build/test/security checks PASS; dependency audit FAIL as recorded
above. No combined release readiness is claimed. Target acceptance NOT PERFORMED
by this worker. The independent merger may accept the frozen auth slice, while
the coordinator's separate dependency patch remains required before artifact
build and release acceptance.

## Remaining integration and target work

This slice does not modify release-policy/artifact/rehearsal code. The root must
independently integrate it, pin the accepted new migration/schema, build/rehearse
the actual amended artifact and perform the separately authorized staging
rollout plus genuine agent enrollment and actual-artifact N12 proof. All
historical990/f9 evidence keeps its old attribution. Persistent live agent
credential generation/provisioning is root-owned after deployment. Main merge,
production, cash and SMTP remain outside authorization.
