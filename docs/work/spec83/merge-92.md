# Independent integration review — ticket 92

**PASS for the local #92 candidate integration**, with one scoped review finding corrected. This does not establish complete spec83, physical-device or backend acceptance. Sources: [approved T09](../../tickets/visual-identity-upgrade/09-ranking-and-refresh.md), [stories93–117](../../specs/visual-identity-upgrade.md), [owner delegation](owner-direction.md), [worker evidence and backend matrix](issue-92.md), and [original verification packet](evidence/92/verification.json).

| Revision | Evidence |
| --- | --- |
| Immutable review baseline | `main` / `7397594a8fcfbec40fad067218653678ead8c799` |
| Task integration base / latest integration recheck | `185bb084c3b5b4baec6e8b6b5b97257ece49b74f`; no newer `spec/83-visual-upgrade` changes at handoff |
| Worker | `4f9f64d98101e128bc892831061cb41e76b7f260` |
| Ordinary no-ff integration | `31043025347288cc3a19602dd68aa0f0f4bc4b21` on `merge/spec83-92-ranking` |
| Independent correction/review | The commit containing this report; exact clean tip returned to the coordinator. No worker evidence rewritten. |

The installed hybrid execute contract, repository identity skill, and ECC TDD/verification/security/browser guidance were applied proportionally. ECC TDD replaced delegated Matt TDD; no extra checkpoint commits or orchestration workflow was introduced. Scope remains standalone identity sources, tests and evidence. No application `lib`/assets, API, schema, dependency, account, settlement, mechanic or financial rule changed.

## Correctness and source judgment

Inspected the pure model/store, constituent fixtures, reusable renderer, page wiring, receipt extraction, owned prose and actual desktop/narrow proofs. All signed account contributions precede positive filtering; A/B/C/D yields B/A and2 de4. X/Y use the full unique population beyond ten rows. BigInt preserves arbitrary-size hundredths; ties share positions and retain their marker across a visible limit. Positive/outside/zero/loss/absent own states remain separate. Both match finish and settlement must precede the same exclusive cutoff in every period; Caracas/Monday and available-history bounds are explicit.

List/count/own publish atomically from a complete matching scope. Pending work coalesces, request tokens reject A→B→A races, and cache keys include game/period/cohort/eligibility/range/available start/timezone. Invalid reads retain only an older complete logical selection with its old success/cutoff, or show unavailable without fabricated zero. Independent inline Node assertions also passed synchronous failure→successful retry, all eight logical-scope cache boundaries, and same-history failed refresh preserving its old cutoff. Synthetic reader counts establish no backend efficiency.

Confirmed the six inspected backend files still match the matrix's source revision `502f77f86b8cb0c15fe458dcae323d66d721a0cf`. Existing global daily/weekly signed sums, finish-time bounds, exact amounts, ties and authenticated own selection are reusable. Selected-game/history mapping, positive public policy, complete X/Y, cohort/completeness/cutoff metadata, coherent reads and actual query/concurrency/load evidence remain future integration work. Backend tests were inspected, not executed. The matrix distinguishes existing support, required additions, unknowns and optional performance work correctly.

## Resolved finding and actual verification

The reviewer own-account dropdown could relabel a list row as “Tú” during a name-only rerender while the loaded personal result still belonged to the old identity. The executed new browser regression reached the healthy page and failed **expected0 own rows, received1**. `ranking.mjs` now captures the applied identity when creating the store and uses it for both reads and rendering until the explicit scenario-load action. The regression verifies unchanged read count, long-name rendering, manual refresh and subsequent explicit apply. The README's entry inventory also now includes history/participation/own result. No further blocking scoped finding remains.

| Actual target/command | Result |
| --- | --- |
| `node --test --experimental-test-coverage --test-coverage-include='**/ranking-model.mjs' --test-coverage-lines=80 --test-coverage-branches=80 test/benchmark/identity_ranking.test.mjs` | Final **12/12 PASS**,100% lines,97.73% branches,100% functions; Node24.16.0/npm11.13.0 |
| `npm run test:e2e -- test/e2e/identity_ranking.spec.ts test/e2e/identity_results.spec.ts --project=chromium --output <own-raw>/playwright-results` | Independent original combined **22/22 PASS**:9 ranking +13 receipt/shared checks, including all five responsive sizes |
| `npm run test:e2e -- test/e2e/identity_ranking.spec.ts --grep 'unapplied own-account' --project=chromium --output <own-raw>/identity-red-playwright` | Intended **1/1 RED**, own-row mismatch described above |
| `npm run test:e2e -- test/e2e/identity_ranking.spec.ts --project=chromium --output <own-raw>/identity-green-playwright` | Final affected **10/10 PASS**, including the new regression; untouched receipt code retains the earlier13/13 result. No combined23-test run claimed. |
| Five runtime JS/MJS `node --check` commands; `git diff --check 185bb084c3b5b4baec6e8b6b5b97257ece49b74f` | PASS; README/report checked directly |
| Direct SHA256/byte/reference/scope/security audit |11 original source +6 proof hashes matched at merge;40 asset files and inventory unchanged;6 inspected backend sources unchanged;172 scoped local references resolved, zero missing; runtime text rendering/allowlisted periods/local GET-only checks PASS |

Every browser command used `IDENTITY_REVIEW=1`, explicit `BASE_URL=http://127.0.0.1:4192`, existing npm/Playwright dependencies and `/usr/bin/flock -x /tmp/jm-spec83-browser.lock`. A finite Python launcher acquired the lock before starting its own loopback static server, ran the test child with a timeout and cleaned only its exact child/server process groups in `finally`. No Phoenix/database harness or other server was touched; own4192 is stopped. Raw output/screenshots/traces: `/tmp/jm-spec83-92-merge-3n6rnzo_/{browser.log,native-final.log,identity-red.log,identity-green.log,static-audit.json}` and adjacent folders. The focused launches used `/usr/bin/flock -x /tmp/jm-spec83-browser.lock python3 /tmp/jm-spec83-92-merge-3n6rnzo_/run-browser.py <label> <test arguments>`. Temporary raw paths are not portable guarantees.

Two worker-packet source hashes intentionally change with the review fix; current SHA256:

```text
design/identity/ranking.mjs deaa13daeb806286946513b6fe8c5548c3a6c11a11a581cd7fcb1ecf52d8d898
test/e2e/identity_ranking.spec.ts 339307c3111fefab5d41695e8c8a4b67ced0a6964ff37db32c1644f72ada6089
design/identity/README.md 951602c9cf466aa9798cda2cc71b7757fa32b56fec9370c1ce5d318b6c9a81e3
```

The other nine packet source hashes and all six screenshot hashes remain valid. Native coverage measures the model/store only; the2.27% branch gap remains. Browser V8 executable ranges are not line/branch/byte coverage. This package configures no standalone build, tsc or lint script; none is reported as executed or passing. Security review found no runtime HTML sink, remote reads, credentials, persistence, polling or authentication/payment mutation.

The default1280 and long320 captures retain the selected A navy/yellow hierarchy, clear period/population/list/own grouping, readable exact amounts and truthful own-loss/stale wording. This is independent agent visual review under owner delegation, not a new human artwork approval. Original physical SM-T725 Chrome, unspecified phone, actual-size/touch and art-performance acceptance remain pending, as do real backend correctness/consistency/load measurements and T12 assembly. Final main merge/release/deployment remain ungranted. Next action: coordinator fast-forwards the clean review tip after recording this evidence on the existing integration PR.
