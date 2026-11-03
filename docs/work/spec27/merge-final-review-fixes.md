# Final review corrections — independent integration evidence

Integrated worker `87beacc08ec2a6f22166bc295ec0078e71406f7b` into `spec/27-manual-qa-improvements` by ordinary no-ff merge **`bbdadea252c8d3ab12d3b26cd83f3c0b289be5cb`**. The worker already contained integration `dfe7824929bc2f0dda532b700d532d43f5ae01aa` through `08b24c2`; the merge had no conflicts and its complete tree equals the final worker tree. The immutable original review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.

Scope is the two [Standards findings](final-standards-review.md), the story-55 [Spec finding](final-spec-review.md), and the [actual merge-command clarification](merge-44-command-clarification.md). Read project instructions, installed hybrid execution/recovery guidance, approved specification/tickets, glossary and relevant ADRs. Applied ECC security-review and verification-loop guidance. This merger made no additional application or test change; the worker's ECC RED/GREEN evidence is preserved in [final-review-fixes.md](final-review-fixes.md). The coordinator granted exclusive integration checkout and heavy slot before executable verification. Shared execution/GitHub records remain coordinator-owned.

## Independent review

No additional actionable correctness, security or scope finding was identified in the final corrections.

- Benchmark `amountMatches` now accepts the compact whole, fractional, grouped, signed and singular/plural Spanish display emitted by `Money.format`, converting exact minor units with `BigInt`. Its driver integration is unchanged apart from extraction/import. Focused cases include zero and unsafe numeric expectations; the worker's normal wallet browser journey also checks actual rendered 10/0 chapitas. No load or capacity claim follows.
- The acceptance helper now checks public frozen 10-second duration and minimum/maximum 2 after future settings change. Its existing local administrator/browser regression separately proves new offers use 90 seconds/maximum 4 while the original reservation and commission remain fixed. The broad historical target workflow was not executed.
- Both wallet forms render linked accessible amount errors, retain bounded correction text and the original valid operation UUID, and clear resolved errors without financial work during validation. The malformed outer-event map guard/no-op preserves the caller's view. Existing exact parser, authentication/proof policy, CSRF, budgets, owner/kind/amount conflict checks and transactional replay protection remain unchanged. HEEx escaping, fixed form keys and bounded numeric/UUID flash state avoid reflecting arbitrary request structures. All seven source hashes in the independent [wallet security review](final-wallet-security-review.md) matched during preflight; final source/tests also match the preflight snapshot.
- The corrected [merge-44 record](merge-44.md) retains the actual nonexistent Mix operand and observed 36-pass result. Mix ignored that operand; the effective counts remain 16 account journey + 8 registration + 12 MFA. No separate shared-interface ExUnit file is claimed.

## Checks executed by this merger

All executable application checks below ran in the main integration checkout at `bbdadea252c8d3ab12d3b26cd83f3c0b289be5cb`, using `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_merge_final` and pinned Node 24.16.0. No dependency or lockfile changed.

```sh
export ERL_FLAGS='+S 4:4'
export MIX_TEST_PARTITION=spec27_merge_final
export PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH
bin/mix-local test test/juegamuchachon_web/wallet_validation_test.exs \
  test/juegamuchachon_web/wallet_journey_test.exs \
  test/juegamuchachon_web/withdrawal_journey_test.exs \
  test/juegamuchachon_web/wallet_integrity_test.exs \
  test/juegamuchachon_web/withdrawal_concurrency_test.exs
node --test test/benchmark/amounts.test.mjs
bin/mix-local compile --warnings-as-errors
MIX_ENV=test bin/mix-local compile --warnings-as-errors
bin/mix-local format --check-formatted
for task_file in deployment/benchmark/amounts.mjs deployment/benchmark/driver.mjs \
  deployment/acceptance/workflow.mjs test/benchmark/amounts.test.mjs \
  test/e2e/admin_room_settings.spec.ts test/e2e/shared_interface.spec.ts \
  test/e2e/wallet.spec.ts; do
  node --check "$task_file" || exit "$?"
done
git diff --check dfe7824..HEAD
```

| Check | Actual result |
| --- | --- |
| Five existing/new wallet PostgreSQL targets | **28/28 PASS**, 7.5 seconds, seed 954487 |
| Exact benchmark amount tests | **2/2 PASS** |
| Development/test compiler, warnings as errors | PASS, both exit 0 |
| Whole-project formatter | PASS, exit 0 |
| Seven changed JavaScript/TypeScript syntax checks | PASS; no standalone TypeScript checker is configured or claimed |
| Diff whitespace check | PASS |

The integrity suite deliberately logs a rejected unbalanced ledger operation; its check-violation log accompanied the passing 28-test run. Logs are `/tmp/jm-spec27-merge-final-{tests,node,dev-compile,test-compile,format}.log`. No test setup failure or application correction was needed during integration.

## Replacement artifact independently reconciled

The image source is **`59023d521c9e7320362565dcd49b3bac8c5878c5`**. Only seven evidence files differ from that source commit at the tested merge; application, migrations, assets, tests, dependencies and operator bytes are identical. The old `56e55c4` artifact is historical and was not reused as evidence for the changed wallet code.

Read the refreshed [manifest](issue-44-artifact.json), [actual report](issue-44-forward-report.json), [format-3 contract](issue-44-compatibility.json), [checksums](issue-44-checksums.json) and [handoff](issue-44-handoff.md). Independently verified:

- All **nine** files in `/tmp/jm-spec27-review-packet/target` pass `sha256sum -c SHA256SUMS`; all six referenced evidence hashes and the checksum-list hash agree. The six operator/support files equal the reviewed repository bytes.
- The archive is exactly **46,989,225 bytes**, SHA-256 `92c4fd25ee5e234481a04108698a3babeca9e69c3fbb565c9fb7a2546171ce2a`. Streaming inspection, without extraction or Docker execution, verified all **seven content-addressed blobs**, the OCI index/descriptor/config binding and the source-revision label. Image `sha256:5d71747d97d2b1da9655fff9c07d4a4ef55faa334b196835bb9711893d614e67` and config `sha256:ef0734ad5e293f6587863ded5b0ee8e86f0c5f7dc51e81b2a37023081329325b` match the manifest/report/contract.
- All **22 migration file hashes** match committed image source. Format 3 retains the original review floor and the three exact historical artifact records, including their original archive identities. Its evidence hash binds the new report: `c057ec46ec466c771e2984dbcd9f7ef20bc93f2459bb98437691bc2c617a173d`.
- The combined report's actual-image measurements equal the worker's preserved local rehearsal receipt. Its exact new-artifact identity, **eight phases**, success and scoped cleanup agree with the rehearsal log. The **11 denials / zero subprocesses** record equals the separate negative fixture and remains explicitly distinguished from actual image/database execution. Neither record claims target deployment or mail acceptance.

The independent local checker was `/tmp/jm-spec27-merge-artifact-check.py`, SHA-256 `2b17221629239a34c7a2f7d064bec04af1d2c358ac93482ef6a18fb09480b941`, exit 0. It read files/Git and inspected the archive; it did not run images, the operator, or the staging workflow. Actual compatibility execution remains the worker's recorded rehearsal, not a second run by this merger.

## Reused evidence and limits

Reviewed the worker's actual logs: **576 application tests PASS, 88.88% overall coverage**, above the unchanged 80% gate; **42 Node tests PASS**; six selected browser journeys PASS; final malformed-event regression **6/6 PASS**. Browser execution preceded only the outer-event guard, whose public regression and final full application run cover that later change. Worker asset build and dependency audits passed. The original entire browser suite and restart evidence remain historical supporting context; the fresh actual image received the recorded preservation/restart rehearsal.

Existing coverage HTML independently shows WalletForm 5/6 (83.33%), WalletLive 71/77 (92.21%) and WalletController 21/22 (95.45%) executable lines covered. Remaining gaps are the new UUID-regeneration fallback and existing wallet operation/status and malformed outer recharge fallbacks. Browser JavaScript coverage is not numerically measured. No redundant full coverage, browser, image rehearsal or dependency audit was run by this merger because the merge changed no worker bytes and exposed no new concern.

Local integration review/checks are complete. The original Standards/Spec reviewers must still recheck their findings on the integrated revision. **Target deployment and received account-mail acceptance remain NOT PERFORMED** and separately require operational authorization; keep #27/#44 open and PR #45 draft. This integration performed no push, GitHub write, target/SMTP action, owner reset, production activation or final target-branch merge. Next action: coordinator resumes the two final review axes, updates the shared record, and preserves the artifact-bound target gate.
