# Ticket 100 independent merge review

Disposition: **accepted for the local ticket #100 contract**. [Approved ticket](../../tickets/backend-alignment/published-bodies/03-weekly-culebreo-ranking.md), [worker contract/evidence](issue-100.md), [shared execution record](../spec-97.md). This establishes the weekly Culebreo backend/minimal-interface slice; the remaining specification, full design integration and combined staging/physical acceptance remain pending.

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | Original `main`, `e3fbde0dcb579cf3cadfff2155c006240542526c`; unchanged. |
| Integration before review | Clean `spec/97-backend-alignment` at `3de8090bfd2aa040be633e143cccdfe1f38a9364`. |
| Reviewed worker | `worker/spec97-issue100`, `ccfeb7b2af1f078074f0eaa6a9a5e8f541081a7f`, already containing that integration tip. |
| Local merge | `a1d688e7b6f5535e1eb456fef28d9e6451077ac1`, `--no-ff`, no conflicts. |

## Independent review

The reviewer read project/hybrid execution instructions, the exact published ticket, approved parent stories/decisions/testing seams, worker delta/receipt, ECC security and verification guidance, and the repository identity guidance and ranking-family semantics. No application or test fix was required. The two production files extend the existing Rankings boundary and ordinary LiveView, without schema, index, dependency, cache, background task or financial-command changes.

One joined PostgreSQL statement supplies all candidate match/room/participation/operation facts, IANA Caracas period bounds and statement/snapshot metadata. Supported saved profile, authoritative outcome, exact finite finish, settlement chronology, payout/receipt and parent-linked completed simulated-operation checks then run purely over those facts. Signed integer Premio-minus-Entrada totals precede the positive public filter, bounded leaders, full distinct X/Y and private own result. No second commission is subtracted. Stable saved `snake-primitive` identity includes proven old/current releases without a new release-label whitelist or current verification gate. Internal fixtures, Práctica, pending/review/refunded results and incomplete or invalid provenance are excluded.

Scope-derived own selection ignores query/event identities. The public HEEx projection renders escaped public name, rank and net only; internal operation/user identifiers and emails are not rendered. Database values are bound parameters; allowed game/period decisions are constant. The read path has no funding, withdrawal, settlement, refund, account/wallet initialization or credential use. Failure handling catches database availability errors and retains only confirmed same-period data, with unknown initial failure, stale and recovered states. Period reads and manual refresh are synchronous, so no asynchronous response queue or polling is introduced.

Persisted journeys cover more than ten accounts, repeated participation, gains followed by larger losses, exact fractional tied prizes/stable ordering, positive own outside ten, zero/loss/absence, old/current saved releases, current verification changes, Caracas bounds independent of session timezone, delayed settlement/correction, actual finite Culebreo completion, fixture/corruption exclusion, caller/session privacy, financial invariance and real database outage/retry. A real independent-connection settlement transaction is held before commit to prove complete old/new snapshots. Replaced legacy tests asserted the obsolete fixture/negative-public ranking; finite runtime timing, old receipt readability and refund/read-only coverage are retained, with actual qualifying Culebreo coverage added. The accelerated recovery clock is aligned with durable finish time; Práctica comparison excludes only per-read cutoff/time/snapshot metadata and retains financial facts.

The worker receipt preserves actual ECC intended RED and GREEN, and distinguishes corruption/setup/repair-fixture failures from feature RED. No checkpoint commit or new behavior was added during review. The actual 390px [capture](evidence/100/weekly-ranking.png) was independently inspected: readable Spanish, truthful empty/simulation state, no horizontal clipping. It uses the existing shell as authorized; this is not full visual integration. SHA256: `e8799c5362c6e0d802cba50aa563435f266a604786074ab0262c5d03954cbbb1`.

## Postmerge verification

After the coordinator explicitly released the separate #104 Chrome host window, the reviewer ran:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge100 bin/mix-local test test/juegamuchachon_web/weekly_ranking_test.exs test/juegamuchachon_web/ranking_test.exs test/juegamuchachon_web/weekly_ranking_concurrency_test.exs test/juegamuchachon_web/snake_recovery_journey_test.exs test/juegamuchachon_web/snake_practice_journey_test.exs
```

**23/23 PASS**, seed `650729`, 44.7 seconds, exit 0. The independent small-cohort cost sample was 16 matches/17 accounts/32 evidence rows: execution **3.073ms**, planning **4.617ms**, **279 shared-hit blocks**, Ecto telemetry total **23.885ms**. One evidence SELECT is asserted. This does not measure production-scale history; provenance validation and the lower bound currently scan available qualifying history.

| Check | Actual result |
| --- | --- |
| `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec97_merge100 bin/mix-local compile --warnings-as-errors` | PASS, exit 0. |
| Same environment, `bin/mix-local format --check-formatted` | PASS, exit 0. |
| `node --check test/e2e/ranking.spec.ts` | PASS, exit 0. No standalone TypeScript typecheck/lint script is configured. |
| `git diff 3de8090 HEAD --check` and scoped security/diff review | PASS. |
| Worker-to-merged production, affected test and evidence source comparison | PASS, empty diff; coverage/browser evidence below remains attributed to its actual worker runs. |
| Current combined full-suite/overall coverage gate | Pending #109/final integration; not rerun for this focused ticket acceptance. |
| Target acceptance | Local backend/minimal-interface scope only; combined staging and physical acceptance NOT PERFORMED, intentionally deferred. |

The worker's identical source passed **23/23** with coverage export, seed 50320, 54.9s. Its measured Mix source-line coverage is **Rankings 101/101 (100%)** and **RankingLive 47/48 (97.92%)**, above 80% for both changed modules. The reviewer checked the installed unchanged Mix `gather_coverage/2` policy: generated line 0 is excluded, source lines are deduplicated and any covered entry covers its source line. The remaining gap is the legacy name-completion link; branch/function coverage and browser JS coverage are unmeasured. No authored application client module changed. These are worker measurements, not a second independent coverage run. The older roster **808/808, 90.80%** result belongs to its covered roster revision `8cdb3e3`; #100 changes the application/tests, so that historical result is not a current full-suite/overall coverage claim.

The worker's actual Chrome journey passed **1/1**, 12.1s test/55.2s command, exercising the real mobile weekly view, simulation/counts, daily/back navigation, disabled Histórico, authenticated own absence despite foreign parameters, one manual refresh/no polling and unchanged 200-chapita balance. Its guarded local application/assets build also passed. Source identity and inspected capture were sufficient for this independent review; Chrome/full-suite work was not repeated without a demonstrated concern. Histórico and its presentation remain #101; #109/final integration owns the complete cross-ticket checks and handoff.

All issues remain open. This reviewer made no push, GitHub write, main merge, deployment, SMTP or credential action. The coordinator owns publication, the now-available #101 prerequisite and remaining combined Standards/Spec review.
