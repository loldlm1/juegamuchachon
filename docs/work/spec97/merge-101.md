# Ticket 101 independent merge review

Disposition: **accepted for the local ticket #101 contract**. [Approved ticket](../../tickets/backend-alignment/published-bodies/04-daily-and-historical-ranking.md), [worker contract/evidence](issue-101.md), [accepted #100 reader](merge-100.md), [shared execution record](../spec-97.md). This delivers the daily/all-available Histórico extension and minimal interface; the remaining specification and combined staging/physical acceptance remain pending.

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | Original `main`, `e3fbde0dcb579cf3cadfff2155c006240542526c`; unchanged. |
| Integration before review | Clean `spec/97-backend-alignment` at `023d1a7847b26f59dd6792407094f236e7c4528f`. |
| Reviewed worker | `worker/spec97-issue101`, `f52bdd88f16bf31f088f3d90cf67b2a77857de71`, already containing that integration tip. |
| Local merge | `1f6fd4308e862b19b98d7f6f0fd70dad17d083f3`, `--no-ff`, no conflicts. |

## Independent review

The reviewer read project/hybrid execution instructions, the published ticket, approved parent policy/testing seams, #100 acceptance, the complete worker delta/receipt, ECC security/TDD/verification guidance and the repository identity/ranking-family guidance. **No material scoped finding or application/test fix was required.** ECC TDD remains the sole implementation cycle; no extra checkpoint commit was opted in or introduced during review. The worker receipt preserves intended missing-history/anchor RED and later GREEN separately from setup, seed and browser sequencing failures.

The existing single joined PostgreSQL evidence statement supplies requested/current Caracas bounds, saved finish dates, cutoff, successful statement time and snapshot. Pure validation retains the unchanged saved-profile/contract/outcome/receipt/operation eligibility policy. Only qualified evidence determines earliest/latest history; pending, corrupt and future evidence cannot invent a lower bound. Histórico includes qualified finishes through the accounting cutoff inclusively; day/week boundaries remain inclusive-start/exclusive-end. This endpoint distinction is explicit in the working frontend contract.

Canonical parsed ISO hints are bound parameters, clamp to genuine history/current Caracas periods, and select a day/week rather than changing the accounting cutoff. Adjacent links remain within those bounds; empty intervening periods remain known empty. Effective selections supply their own labels and result bounds. Successful daily/weekly selections pin the effective anchor for deliberate refresh across midnight/Monday. Scope changes discard the previous selection's rows and recovery state; failures retain only confirmed same-selection data. Reads remain synchronous, without polling or an asynchronous completion queue.

Signed sums precede the positive public filter, full X/Y and private own projection. Saved stable Culebreo identity/registered reader compatibility, simulated-money provenance and all financial validation remain unchanged from #100. Current account verification does not rewrite historical eligibility. Own identity comes from the authenticated scope; supplied identities cannot select another account. Escaped public names/ranks/net are rendered without email or operation IDs. Reads call no financial command, initialize no wallet and catch only database availability errors. No schema, index, dependency, lockfile or production configuration changed.

The launcher change honors existing strict 0/1 recovery/settlement controls only in its explicit owned local snake mode; ordinary game/recovery runs still default both workers to enabled. The actual-data helper further requires the owned spec97 database, both disabled worker controls and two unique synthetic account email shapes. It uses ordinary admission, runtime start, validated outcome and real delayed settlement; only the final atomic start uses a past fixture clock. Stored finish facts are not rewritten. Cleanup is limited to those guarded fixture accounts/rooms, and command diagnostics withhold private output. Release/production and ownership gates are preserved.

The persisted journeys cover old/current releases, more than ten positives/full counts, signed zero/loss/absence, trustworthy minimum/latest finish, Caracas midnight/Monday independent of PostgreSQL session timezone, clamped/invalid anchors, empty intervening periods, delayed settlement, controlled saved-fact repair, read-only invariance, exact-scope outage/retry and repeated selection. A real independent-connection settlement transaction is paused before commit: all daily/weekly/Histórico reads see complete old tuples, then complete new tuples.

Both final public-only captures were independently inspected: [390px](evidence/101/historical-ranking.png) and [320px](evidence/101/historical-ranking-320.png). Spanish controls, public names, exact amounts, full counts and actual-history disclosure wrap without clipping. This is the authorized existing-shell minimal UI, not full artwork/design integration. SHA256 is respectively `11a043c41eb3917e5717b2786dfd606cabef0f84fd2cbdf9eae122a9a9470311` and `dbcf35046a4a28ab62f14d0f873a5e089c970523b9a70a41d040f1dfc9e19856`.

## Independent postmerge verification

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge101 bin/mix-local test test/juegamuchachon_web/weekly_ranking_test.exs test/juegamuchachon_web/ranking_test.exs test/juegamuchachon_web/weekly_ranking_concurrency_test.exs test/juegamuchachon_web/snake_recovery_journey_test.exs test/juegamuchachon_web/snake_practice_journey_test.exs
```

**28/28 PASS**, seed `178792`, 78.7 seconds, exit 0, against the final merged source including static layout classes. Existing local PostgreSQL at `127.0.0.1:55476` and its volume were preserved. The comparable cost specimen admits/settles 28 matches over seven weeks/nine accounts; each selection reads 56 evidence rows in one statement, with no N+1 reads. Existing indexes and a small warm local dataset apply:

| Independent sample | Weekly | Histórico |
| --- | --- | --- |
| PostgreSQL execution | 4.659ms | 4.656ms |
| Planning | 4.965ms | 4.731ms |
| Shared hit blocks | 597 | 597 |
| Ecto telemetry total | 96.810ms | 31.522ms |

The retained #100 specimen also passed: 16 matches/17 accounts/32 rows, execution 5.900ms/planning 7.385ms/276 hits/Ecto 26.239ms. Both period projections scan available history for pure provenance validation and actual bounds; this is not production-scale history, latency or bounded-memory evidence. No demonstrated need justified an optimization.

| Check | Actual result |
| --- | --- |
| `ERL_FLAGS='+S 4:4' node test/probes/e2e-worker-controls.mjs` | **6/6 PASS**, exit 0. Executes the actual launcher and evaluates generated Elixir setup before application boot; no database/server is started. Covers default enabled workers, both disabled, recovery alone disabled, invalid recovery, invalid settlement and foreign-database rejection. |
| `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec97_merge101 bin/mix-local compile --warnings-as-errors` | PASS, exit 0. |
| `ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_merge101 E2E_PORT=4601 E2E_SNAKE_PREVIEW=1 bin/e2e-mix compile --warnings-as-errors` | PASS, exit 0, guarded development build. |
| Same test environment, `bin/mix-local format --check-formatted` | PASS, exit 0. |
| `node --check test/e2e/ranking.spec.ts`, `node --check test/probes/e2e-worker-controls.mjs`, `bash -n bin/e2e-mix` | PASS, exit 0. No standalone TypeScript typecheck/lint script exists. |
| `git diff 023d1a7 HEAD --check`, complete scoped diff/ECC security review and worker-to-merged implementation/test/artifact comparison | PASS; source comparison is empty. |
| `ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_merge101 E2E_PORT=4601 E2E_SNAKE_PREVIEW=1 bin/e2e-mix assets.build` | PASS, exit 0; Tailwind/application/practice assets built. No server or browser was started. |
| Current combined full-suite/overall coverage | Pending #109/final integration; historical 808/808 at roster revision `8cdb3e3` remains historical. |
| Target acceptance | Local backend/minimal-interface acceptance only. Physical and combined staging NOT PERFORMED, intentionally deferred. |

The worker's covered PostgreSQL run passed **28/28**, seed `620363`, 71.9s. Its unchanged Mix source-line policy measured **Rankings 132/132 (100%)** and **RankingLive 70/71 (98.59%)**, above 80%; only the inherited username-completion alternative was uncovered. That LiveView coverage run predates the final static readability class/format changes; executable logic is unchanged. These are attributed worker BEAM source-line results, not independent post-layout/global coverage or branch/function/client JS coverage.

Worker Chrome evidence is separately attributed: **2/2 PASS** before the final layout correction, followed by the final actual-data **1/1 PASS**, 34.9s test/1.3min command, covering the complete real-data selector/refresh journey and table/page fit at 390px and 320px. Earlier seed failures and the old-URL capture race remain recorded separately. Source equivalence and inspected captures supplied sufficient evidence to avoid another Chrome/full-suite run without a new concern. No owned browser process is active; ports 4501/4504 were independently observed free.

All issues remain open. This reviewer made no push, GitHub write, main merge, deployment, SMTP or credential action. The coordinator owns publication to draft PR #110, fresh #104 review and remaining combined Standards/Spec/coverage gates.
