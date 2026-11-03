# Spec 27 — final combined-review corrections

Scope: the two [Standards findings](final-standards-review.md), the [Spec finding](final-spec-review.md) for story 55, and the [merge-command clarification](merge-44-command-clarification.md). Findings were reviewed at `fd8ea1e446a45fcb38cd1c531ea0e72099eef6ee`; the immutable original baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker `worker/spec27-final-review-fixes` uses `/tmp/jm-spec27-review-fixes`; current integration `dfe7824` was merged without conflicts as `08b24c2` before final verification. The coordinator owns shared execution/GitHub records.

Used ECC `tdd-workflow` as the sole implementation/test cycle, replacing delegated Matt TDD, with ECC security-review, e2e-testing and verification-loop. No nested orchestration or optional checkpoint commits. Routine local source/evidence commits and the isolated actual-image rehearsal are authorized; target writes, real SMTP, owner reset, production and final main merge remain unapproved.

## Corrections and actual RED/GREEN

- **Standards — benchmark readback:** executed the actual previous `amountMatches` function in a bounded Node VM, without running the benchmark driver. Zero, whole, singular whole and negative whole display failed; grouped fractional and hundredth display passed. Extracted the helper to `deployment/benchmark/amounts.mjs` and parse Spanish whole/fractional/grouped/signed text with `BigInt`, rejecting ambiguous/malformed content and unsafe numeric expectations. Focused `node --test test/benchmark/amounts.test.mjs`: **2/2 PASS**, including exact integers beyond floating-point precision. The actual wallet browser journey also exercises this helper against rendered `10 chapitas` and `0 chapitas`; no load/capacity benchmark was run or claimed.
- **Standards — frozen conditions:** the local existing future-room browser journey now starts a short two-player offer, then changes future settings to four players and 90 seconds. Its original removed-label assertion failed at the intended `fixture-rules-short-v1` check. Both this journey and `deployment/acceptance/workflow.mjs` now assert visible frozen **10 seconds / minimum 2 / maximum 2**. New quotes separately show 90 seconds / maximum 4; original reservation and commission persist. The broad historical target workflow was not executed.
- **Spec — both wallet fields:** new public POST → connected LiveView tests initially failed **4/4** at missing associated errors. The controller now passes only bounded numeric correction text and a valid operation UUID through the existing flash redirect; both fields render linked inline errors through the existing input component. Successful correction clears errors and later success starts an empty form. Validation events have no financial effect. The exact domain parser, HTTP routes/admission, CSRF, request limits, wallet/operation identity and replay logic are unchanged. Initial focused wallet/withdrawal/integrity/concurrency run: **26/26 PASS**. Added explicit actual CSRF and 20-attempt checks for both forms, plus malformed nested/oversized state: **6/6 validation tests PASS**.
- **Additional focused security review:** malformed top-level raw validation payload could crash only its caller's view. Public `render_hook` list-payload reproduction failed both correction tests (**4/6 PASS, 2 errors at `WalletLive.handle_event/3`**). A map guard and known-event no-op preserve existing form state for this payload. Identical focused rerun: **6/6 PASS**. No financial or authorization bypass was observed.
- **Evidence accuracy:** [merge-44.md](merge-44.md) retains its original actual command and 36-pass count, explicitly disclosing Mix 1.20.5 ignored the nonexistent fourth file. The effective three files comprise 16 account, 8 registration and 12 MFA tests. Separate browser evidence is not counted as ExUnit coverage.

The six selected browser journeys passed before the final outer-event shape guard: frozen future-room changes; both wallet forms at **320, 375 and 1280 px** with retained identity, accessible error descriptions, five-second persistence, correction and light/dark contrast; mobile registration; and ordinary recharge/withdrawal completion with actual compact amount readback. The guard only changes malformed raw event handling; its public-event regression is verified separately. Sensitive traces/screenshots/video remain disabled. The full 38-journey, restart and load suites were not duplicated because their unchanged paths are outside these corrections; the new actual image still receives the required full preservation/restart rehearsal below.

## Verification and artifact boundary

All work uses pinned Node 24.16.0, `ERL_FLAGS='+S 4:4'`, test partition `spec27_review_fixes`, and the owned browser database `juegamuchachon_e2e_spec27_review_fixes` on port 4057. Browser and full-coverage workloads are serialized.

Final full application run `bin/mix-local test --cover`: **576/576 PASS, 88.88% overall coverage**, 186.0 seconds. The configured 80% gate passed unchanged. Generated module coverage: WalletForm 83.33%, WalletLive 92.21%, WalletController 95.45%; the new invalid-UUID fallback is not separately exercised, while valid preserved UUID correction and conflicting/duplicate financial identities are covered. These are actual Mix module measurements, not a separate browser or source-line coverage claim. Expected deliberately induced mail-failure and ledger-constraint logs accompanied passing tests.

The independent [wallet security review](final-wallet-security-review.md) has no unresolved finding; all seven recorded source hashes were verified locally. Its reviewer inspected source and tests without executing them. The final **6/6** focused GREEN and full coverage above were completed by this worker after that report.

Final remaining checks passed: `node --test test/benchmark/*.test.mjs` **42/42**; development and `MIX_ENV=test` `bin/mix-local compile --warnings-as-errors`; `bin/mix-local format --check-formatted`; `bin/mix-local assets.build`; Node syntax for the changed helper/driver/acceptance workflow and local rehearsal; `git diff --check`. `bin/mix-local hex.audit` found no advisory or retired packages; `npm audit --json` reported zero vulnerabilities. No dependency/lockfile changed. No standalone TypeScript checker is configured or claimed.

The final focused commands were:

```sh
bin/mix-local test test/juegamuchachon_web/wallet_validation_test.exs \
  test/juegamuchachon_web/wallet_journey_test.exs \
  test/juegamuchachon_web/withdrawal_journey_test.exs \
  test/juegamuchachon_web/wallet_integrity_test.exs \
  test/juegamuchachon_web/withdrawal_concurrency_test.exs
bin/mix-local test test/juegamuchachon_web/wallet_validation_test.exs
npm run test:e2e -- test/e2e/admin_room_settings.spec.ts \
  test/e2e/shared_interface.spec.ts test/e2e/wallet.spec.ts
```

The first focused run passed 26 tests before the two new budget/CSRF cases; the later six validation tests and complete 576-test coverage run cover the final version. Browser RED selected `--grep 'future quotes|320px'` on the first two browser files, yielding exactly the two intended failures. A clean task commit will freeze these source bytes before the replacement actual image build; the artifact packet is recorded below after actual completion. The wallet production change supersedes artifact source `56e55c4`; its earlier report remains historical and cannot prove this corrected build. Unchanged auth, migration and release-operator source retains its prior scoped review evidence; current wallet review is recorded separately. The original predecessor archive identities remain immutable, with the already disclosed re-export proof reused for the same exact predecessor image.

Local logs: `/tmp/jm-spec27-review-{wallet-red,wallet-green,wallet-guards,wallet-shape-red,wallet-shape-green,browser-red,browser-green,amount-red,amount-green,coverage,dev-compile,test-compile,format,hex-audit}.log`; npm audit is `/tmp/jm-spec27-review-npm-audit.json`. RED logs are deliberately retained separately from later GREEN evidence.

**Target acceptance remains NOT PERFORMED.** No local result or prepared configuration grants target deployment or proves received mail. The coordinator must verify the fixes and the replacement artifact packet before any separately approved final-artifact staging/mail window. Keep #27/#44 open and the PR in draft until required acceptance is established.
