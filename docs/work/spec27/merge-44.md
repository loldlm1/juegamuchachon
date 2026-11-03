# Ticket #44 — independent local integration review

Reviewed [ticket #44](https://github.com/loldlm1/juegamuchachon/issues/44), the approved specification, glossary/ADRs, [worker evidence](issue-44.md), the exact artifact packet and independent operator/security reviews. The immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Clean worker `a0001de37dc055a4622a3759181730953109e78e` contained integration `aed70f7abd8262f29e6f8b855770ccbb42b8f2d4`; ordinary no-ff integration completed without conflicts as **`f95db5885b9a08c392d0a6f1ca914e174bc6798d`**. A test-fixture review correction followed as **`66501f9f6f7777d5f59008082259fb5bba278d50`**.

**Local integration and verification are complete. Full #44 acceptance remains incomplete: target deployment/mail evidence and the coordinator's final combined Standards/Spec review are separate gates.** No target write, real mail, owner reset, production action, push or final target-branch merge occurred in this review.

## Independent review and correction

Applied installed ECC security-review and verification-loop guidance; ECC TDD replaces delegated Matt TDD for the review correction. No nested orchestration or optional checkpoint commits were used.

- Checked the exact format-three source/schema/history contract, ancestry and artifact/report binding. Historical artifacts are retained facts only: startup, import, rollback, confirmation and default/explicit restore-image resolution cannot execute them. Read-only predecessor identity/health remains available for guarded shutdown.
- Checked durable new selection before migration; exact ordered migration-prefix recovery; strict full-schema health and known-good restart; identity-based handling of unhealthy forward selections; guarded abort, bounded repair and retention. Confirmation checks the actual immutable running image before accepting its source revision/schema health. The independently resolved wrong-image regression and its actual RED/GREEN logs match the reviewed source hashes.
- Checked submitted registration-field/base/terms feedback, exact public-username session proof, accepted POST operation identities, sensitive diagnostic suppression, and cleanup paths. The practice-draining test holds delivery of real already-authorized Worker bytes across mode closure while preserving new-request rejection, original timeout, input and completion assertions.
- Reviewed the final local-rehearsal changes: only the gateway joins a second owned bridge, its published endpoint is explicitly loopback, and app/database endpoints remain internal-only with no published ports. Both owned networks are cleaned up. Private-email inspection is scoped to the visible account email form. The actual final report covers these checks; neither helper correction changes application/operator behavior.
- **Resolved test-fixture finding:** merged Node verification actually passed 39/40 and failed the enrollment readiness test because its isolated page rendered only `Administración` while `bootstrap.enroll` awaited `Resumen`. The worker's earlier 40/40 log was not proof of this final helper/fixture combination. The smallest correction updates three fixture/selector strings in `test/benchmark/acceptance_readiness.test.mjs`, preserving delayed JavaScript/LiveView readiness, native GET-before-ready and POST/logout assertions. Focused **2/2** and complete **40/40** reruns passed. This is a fixture compatibility RED, not a newly discovered product defect. The issue record now states the evidence provenance accurately.

No unresolved concrete source finding remains in this scoped review. This does not replace the final combined review against the original baseline.

## Artifact and evidence binding

The artifact source remains **`56e55c4659d27d564f9d8cd576d3ffcacdcd21fd`**, image **`sha256:38a2e3caeac733f1d50f9abcb523bb7301f118fb083d2bfe017957becb3b50c4`**. The exact tuple is in the [manifest](issue-44-artifact.json); the [handoff](issue-44-handoff.md) names the prepared, untransferred packet.

Independently replayed `compatibility.prepare` in the clean worker using the original floor, three historical manifests, final manifest and actual report with `spec27_forward=True`. Its returned four-artifact format-three contract exactly equals the committed/prepared contract. Source ancestry and all exact committed migrations passed the real preparer.

A separate read-only reviewer parsed/hashed the packet and archive contents:

- All nine target files and `SHA256SUMS` match [committed checksums](issue-44-checksums.json); committed artifact/report/contract/review copies equal the actual files, and operator/support copies match source.
- The full report hash is `3e81a355b5a4645ee386df68c4428e1f1c54c9d52d405ce4f26ec26f0fc49574`; contract hash is `f95187b89fe99f542fac2d4dc0ff11fbf07721032384a91932479d30a5dfeb34`. The contract binds that entire report and exactly three retained histories plus the final candidate. All 22 migration hashes match source and schema `86396dfb1088d0e02bcbf79298d6f8393990851b8b57a70a68b488f26f77fda0`.
- Both gzip archives contain the expected OCI descriptor/config bytes. The historical predecessor's unavailable original gzip and separately verified re-export hash/size difference are explicitly disclosed; the original historical manifest was not replaced.
- The embedded actual report equals `local-rehearsal.json`: all eight phases, success and scoped cleanup are true. The separate embedded negative report equals the clearly labelled eleven-denial operator fixture with zero subprocess calls. It is not presented as image/database execution.

The actual rehearsal log/report were read, not rerun by this merger: preserved account/password/consent/session/MFA records; no manufactured proof/username/finish history; legacy and pending-owner completion; old equal-prize/new winner receipts; four accepted HTTP operation replays; 20,400 wallet + 600 house = 21,000 issued minor units with zero pot/reserved/incoming; actual new-image restart; exact owned cleanup. Synthetic proof stays labelled `test_protocol` and establishes no SMTP receipt.

`git diff 56e55c4..66501f9` contains only ticket evidence and the one Node test fixture above. Built application, operator, migration, dependency and acceptance-helper bytes are unchanged. The test-only correction therefore does not substitute a new artifact or invalidate the measured artifact rehearsal. Evidence-only changes from this record do not change that boundary.

## Executed merged validation

Heavy checks were serialized under the coordinator's explicit grant, with `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_merge44` and pinned Node 24.16.0.

```sh
bin/mix-local test test/juegamuchachon_web/account_journey_test.exs \
  test/juegamuchachon_web/shared_interface_test.exs \
  test/juegamuchachon_web/live/user_live/registration_test.exs \
  test/juegamuchachon_web/admin_mfa_test.exs
bin/mix-local compile --warnings-as-errors
MIX_ENV=test bin/mix-local compile --warnings-as-errors
bin/mix-local format --check-formatted
node --test test/benchmark/acceptance_readiness.test.mjs
node --test test/benchmark/*.test.mjs
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=test/operations:. python3 -m unittest \
  test_spec27_forward test_release_compatibility test_pending_owner_compatibility \
  test_staging_release.ReleaseTests test_staging_release.DrainCleanupTests \
  test_staging_release.DockerBoundaryTests
npm run test:e2e -- --list
git diff --check aed70f7..HEAD
```

**Command-scope correction from the final review:** the nonexistent operand `test/juegamuchachon_web/shared_interface_test.exs` above was actually passed, not merely transcribed incorrectly. Installed Mix 1.20.5 silently omitted it. The preserved 36-pass log therefore covers only `account_journey_test.exs` (16), `registration_test.exs` (8), and `admin_mfa_test.exs` (12). No separate shared-interface ExUnit suite ran; `test/e2e/shared_interface.spec.ts` has separate browser evidence. See the [exact invocation and source-based clarification](merge-44-command-clarification.md). The original command and observed count are retained unchanged.

Results:

| Check | Actual result |
| --- | --- |
| Effective PostgreSQL account/registration/MFA tests at `f95db58` | **36/36 passed**, 9.5 seconds; nonexistent fourth operand ignored as explained above |
| Development/test compiler and formatter at `f95db58` | Passed; warnings-as-errors enabled |
| Node suite before review correction | **39/40**, expected stale-heading fixture failure recorded above |
| Corrected readiness fixture / full Node suite | **2/2** / **40/40 passed**, then committed unchanged as `66501f9` |
| Scoped operator suite at `66501f9` | **69/69 passed**, 20.555 seconds |
| Python AST / Node syntax / shell syntax | Passed for five changed Python files, six relevant `.mjs` helpers/probes/tests, and `staging-restore.sh` |
| Browser discovery at `66501f9` | Loaded **38 tests in 20 files**; discovery only, not a browser journey rerun or a TypeScript typecheck |
| Source/evidence diff checks | Passed; no conflicts or unrelated changes |

Local logs: `/tmp/jm-spec27-merge44-{tests,dev-compile,test-compile,format,node,readiness-green,node-green,operator,browser-list}.log`. `node.log` intentionally preserves the failing pre-correction result. Compiler/application checks preceded the test-only correction; relevant Node/operator/syntax checks followed it. No application source changed afterward, so unaffected checks were not repeated.

## Reused measurements and remaining limits

Independently inspected raw final worker logs and parsed the operator coverage JSON during preflight: **570/570 application tests, 88.83% overall coverage**; **38/38 browser journeys plus 1/1 final strengthened inspection**; actual wallet restart and three-crash match recovery; and **44 related public operations tests**. The existing application 80% threshold remains unchanged. The final scoped operator measurement is **586/693 = 84.56%**, not application coverage; eight additional actual PostgreSQL drain tests are recorded separately and are outside that measurement. This merger reran the 69 operator tests without generating a replacement coverage measurement. Unmeasured operator paths remain the disclosed real drain/CLI/abort paths.

The passing worker asset build and dependency audits apply to unchanged inputs; Hex reported no advisory/retired packages and npm zero vulnerabilities. No dependency or lockfile changed. No standalone TypeScript checker is configured. Full application/browser coverage and actual-image rehearsal were not duplicated after this conflict-free merge and test-only correction.

**Target acceptance remains NOT PERFORMED.** Final artifact deployment, bounded confirmation/resend/reset receipt and received sender/HTTPS/SPF/DKIM/DMARC/placement/one-use/expiry evidence require the separate staging approval. Prior standalone SMTP receipt cannot satisfy them. Preserve existing owner credentials/MFA/history and deployed keys, restore fake mail after any authorized check, and keep production inactive. PR draft/QA readiness and parent closure remain coordinator decisions after all required evidence. Next action: coordinator runs the final combined Standards/Spec review and resolves the separate target-acceptance gate.
