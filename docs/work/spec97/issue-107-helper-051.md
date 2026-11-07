# #107 exact0.5.1 helper and all-call controller summaries

This is a measurement-only continuation of reviewed camera source `c7015698376aae6234413f9cc74e63f4a522fc81`. It grants no quality pass or new timed run. All historical fixed limits, strict-visible qualification, failed packets and upper-coverage requirements remain binding.

The new explicit `feedback-0.5.1` selection uses `snake12-camera`; original0.2 and saved feedback0.5 retain their exact selections/readers. Manifest duration300000ms,12actors,12seats,input5Hz,rules,owned database bounds and all v6 controller inputs are unchanged. Unknown selectors/profile names fail closed. Current default offers cannot silently open under an older release label: the private opener checks the exact expected release before writing its owned manifest. Saved N12/N2 readers validate their own release and exact ledger/unused-account conditions.

A Node-only fixed main/peer summary aggregates the already measured `decision_compute_ms` after the existing callback end-clock read. Controller, retirement, guard, requested metadata and mouse dispatch remain in the same order; no new clock, callback, await or input is added. Existing Histogram supplies19fixed buckets; reports retain count/sum/max/tails, return detached arrays and store no per-call states, IDs or intents. The new `controller_decisions` snapshot is appended after the previous generator metric snapshot; all old active-play client fields remain unchanged. `protocol.mjs`, the actual Histogram source, is now included in the helper inventory (current candidate19files,original18); this does not retroclaim earlier inventories.

| Executed check | Actual evidence |
| --- | --- |
| Exact Node selection | RED3/4(.184s),unrecognized0.5.1; GREEN4/4 after exact mapping. Old/new manifests cannot relabel; controlled fields are identical. |
| Private PostgreSQL policy | RED0/1,1.3s,seed92775: missing profile returned `invalid_profile` instead of required pre-provision `policy_mismatch`; no actors/room created. |
| Actual controller counterexample | Valid v6 main/peer intents,state,retirement300→140→300 and24dispatch entries pass before RED0/1(.349s),missing all-call count undefined≠6. GREEN1/1; six calls per role reconcile sums21/42 and maxima6/12 using unit-only declared durations. |
| Final serial PostgreSQL | **13/13PASS,22.7s,seed934714**,`issue107-camera-helper-cohort`; genuine finite new0.5.1/saved0.5/original0.2 N12/N2 exact ledger/readback and negative unused-fund/altered-award cases. |
| Final Node affected group | **43/43PASS,25.513s**,eight targets,concurrency1; policy source100%lines/92.31%branches. Imported application/other helper coverage remains partial. |
| Exact-original portability | **9/9PASS,5.669s** in separate original-source worktree at818bf4a plus only five Node.mjs files/three tests; actual old parser/preferences/renderer sources retained. Original-only timeline fake-clock equivalence and v6 controller summaries pass. Product `lib/assets/config/priv/mix.exs/mix.lock` stays exact immutablee3fbde0; original baseline sibling818 remains clean. No original PG/app build or timed quality is claimed. |
| Checks | Test warning-error compile,global test-env format,bash syntax,driver Node syntax,diff checks PASS. |

Two retained execution/test corrections are not product REDs or performance evidence. A default-dev formatter continued dependency compilation while the first focused PG GREEN was accidentally started; that functional attempt's timing is excluded. After the formatter actually exited,the complete13-case group ran serially. The first Node affected group passed42/43 because a new test incorrectly expected20 Histogram bins; canonical existing19bins were preserved,the test was corrected,and the full group rerun passed43/43. No timed quality window was active during either correction.

Current commands:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_issue107 bin/mix-local test --cover --export-coverage issue107-camera-helper-cohort test/juegamuchachon/benchmarks/snake_cohort_test.exs
env -u DISPLAY -u WAYLAND_DISPLAY node --experimental-test-coverage --test --test-concurrency=1 test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/snake_protocol.test.mjs test/benchmark/snake_observer.test.mjs test/benchmark/snake_visible_timeline.test.mjs test/benchmark/culebreo_browser_environment.test.mjs test/benchmark/culebreo_resource_growth.test.mjs test/benchmark/culebreo_local.test.mjs
# Separate exact-original worktree, Node-only helper copy:
env -u DISPLAY -u WAYLAND_DISPLAY SNAKE_TIMELINE_ORIGINAL_ONLY=1 node --test --test-concurrency=1 test/benchmark/culebreo_candidate_policy.test.mjs test/benchmark/culebreo_controller_cost.test.mjs test/benchmark/snake_visible_timeline.test.mjs
```

No renderer,game mechanics,controller route/guard,Collector25histograms/10counters,control policy,old timing arithmetic,numerical ceiling or strict-visible endpoint changes here. New v6 actual-Canvas cost metadata is a separately selected next diagnostic and needs its own RED/GREEN/freeze before any paired resource run. Owner response-definition approval remains pending; no supplemental visible endpoint is implemented.
