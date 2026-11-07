# Ticket 106 independent merge review

Disposition: **accepted for this local encounter/control milestone**. [Approved ticket](../../tickets/backend-alignment/published-bodies/09-responsive-gameplay-feedback.md), [worker contract and actual RED/GREEN](issue-106.md), [portable observations](issue-106-observations.json), [original baseline/budgets](merge-98.md), [coiling boundary](merge-105.md), [shared execution record](../spec-97.md). Final measured selection and whole-application acceptance remain #107/#109.

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | `e3fbde0dcb579cf3cadfff2155c006240542526c`, unchanged. |
| Integration before review | Clean `spec/97-backend-alignment` at `0eba5aabc9dc121750a1de8592320d36a212d554`. |
| Reviewed worker | Clean `worker/spec97-issue106` at `2c7ee7c9c2264c77ec664e99859e738a99a51e4d`, including that integration. |
| Local merge | `99028973e71c300b52102cea6e09e0087f06ced3`, `--no-ff`, no conflicts; its whole tree exactly equals the worker. Application/configuration/test/dependency source equality was rechecked after validation. |

Read project/hybrid/native coordinator instructions, approved specification/stories121–130 and ticket, glossary/relevant ADRs, identity guidance, implementation/tests and receipts. Applied ECC security-review/verification-loop. No blocking application finding or correction was required; the merger does not reenact the worker's attributed ECC-only RED/GREEN cycle.

## Contract and review

Immutable game0.5.0 selects `snake-configured-feedback-rules-v1`, `snake-configured-feedback-v1` and `feedback_version=encounter-v1`. It inherits saved0.4 `coil-radius-v1`, finite1-radian keyboard lead, prepaid500ms Impulso and90/150 world-unit speeds. Existing swept/simultaneous opponent contacts, harmless own crossing, food/loss/drop/protection, finite clock, capacity and financial authority remain intact. Saved0.2/0.3/0.4 profiles, four historical parity fixtures, shared steering/contact modules, dependencies/locks and configuration remain byte-identical.

The own `encounter={user_id,cause,retained_mass}` uses the existing authoritative boundary/contact sets without another collision scan or opponent identifier. Cause is null before collision, otherwise boundary/opponent/both; retained mass is the postloss score at the latest collision, independent of later spending. Existing public own count/loss/drop/time/protection supplies the rest. The Channel derives identity through existing authenticated admission; only personalized own snapshots/broadcasts receive context. Fixed readers require the exact bounded own fields and coherence, and reject foreign/private player fields. Local worker parity preserves exact resources/context and raw angles to1e-12; only displayed geometry permits the already disclosed one0.001 wire quantum.

Candidate-only Menu toggles reset held input and guard new keyboard holds while open. Actual native evidence establishes unprotected boosting before release, sent/authoritative false afterward, retained positive unused credit and advancing time. Blur/touch cancellation/reconnect use the existing epoch/ACK/rate/stale-input boundaries. Menu is not a pause. Spanish return feedback is visible outside Menu, includes Reaparición count for identical repeat losses, writes its polite live-region node only when text changes, changes once on protection expiry, and clears or becomes explicitly unconfirmed on lifecycle transitions. `dibujos/s` means submitted drawing calls; RTT means heartbeat round trip, and Práctica says Local.

Forward migration `20261106030000` adds the exact0.5 release/rules pair while retaining saved offers and advances only future settings. `down/0` deliberately raises; compatible forward readers/draining remain required. Scoped security review found no introduced secret, unsafe DOM/eval/debug path, authority change or widened input bound. UI feedback uses textContent; no score/settlement decision moves into the browser.

## Evidence attribution

Independently reconstructed **27 source hashes**, **4 capture hashes** and **26 raw-log hash/byte records**. Named final actual Chrome156 cases remain separate worker runs: competitive **1/1 PASS,52.3s** and native-touch Práctica **1/1 PASS,25.5s**. They are source-identical evidence, not an invented combined2/2 or independent browser replay. Coordinator inspection of opponent/boundary/mobile captures confirms readable authoritative cause/count/loss/retained/drop/protection outside Menu and precise labels. The measured candidate-practice panel clears the complete fixed footer by8.015625px at390×844/DPR3 and844×390; native actions remain unforced.

The receipt retains every failed/diagnostic attempt, including the unknown earliest competitive trace, later demonstrated late cold-page mount, invalid Space-on-focused-summary observer, actual mobile Menu/footer regression, wallet read-timestamp oracle and unpaced Channel observer. Their corrections do not relax game/input/rate/time rules. Baseline0.4 Menu RED proves continuing sent boost=true; sampled protection means it does not prove paid consumption. Functional terminal clock advancement verifies finality, not a new real300s quality run. No headless window-manager, physical-device, GPU-completion, one-way-latency, fairness or new capacity acceptance is claimed.

## Independent verification

Executed at merge `9902897`, using trusted private `.env.dev` through `bin/mix-local`, preserved PostgreSQL127.0.0.1:55476, `ERL_FLAGS='+S 4:4'`, and isolated `MIX_TEST_PARTITION=spec97_merge106`. No raw `.envrc`, dependency install, server or browser was used. Private0700 `/tmp/jm-spec97-merge106-private` contains0600 logs/helper/coverage provenance.

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge106 bin/mix-local test test/juegamuchachon_web/snake_feedback_journey_test.exs test/juegamuchachon/games/snake_feedback_profile_test.exs test/juegamuchachon_web/per_game_settings_test.exs test/juegamuchachon_web/per_game_settings_concurrency_test.exs test/juegamuchachon_web/snake_practice_journey_test.exs test/juegamuchachon/games/snake_steering_offers_test.exs test/juegamuchachon_web/snake_steering_journey_test.exs test/juegamuchachon_web/snake_reconnect_journey_test.exs test/juegamuchachon_web/snake_coiling_journey_test.exs:146 --cover --export-coverage issue106-independent
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge106 bin/mix-local test test/juegamuchachon/games/snake_comeback_test.exs --cover --export-coverage issue106-independent-comeback
node --experimental-test-coverage --test --test-concurrency=1 assets/js/snake/*.test.ts
ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
```

| Check | Actual result |
| --- | --- |
| Focused real PostgreSQL/HTTP/LiveView/runtime/Channel group | **31/31 PASS**, seed55745, **40.3s**, six explicitly excluded unchanged long-coil cases. |
| Existing return geometry/protection/expiry edges | **9/9 PASS**, seed863512, **2.1s**. |
| Current full Snake client | **134/134 PASS**, zero failed/skipped, **25.091s**; **95.53% lines /90.19% branches /89.88% functions**. New feedback/helper100% in all three measures. Existing typeless-package Node warnings persist. |
| Build and direct checks | Warning-free test/dev compiles, assets build, global format, seventeen changed JS/TS syntax checks, both new JSON files, whitespace, security/source/historical/dependency/configuration guards PASS. No standalone TypeScript checker/linter is configured. |
| Browser/target | Reviewed worker named passes above; no repeat Chrome needed. Combined staging/physical NOT PERFORMED, intentionally deferred. |

Direct `node --check` initially rejected the type-only TypeScript file because that checker path does not strip types. Built-in `node:module.stripTypeScriptTypes` followed by module syntax checking passed all seventeen changed JS/TS files. This was checker setup, not an application failure or intended RED; no source/dependency change was made.

Only the two passing independent coverdata exports contribute below. Verified **168 source/BEAM hashes** unchanged between exports, imported both using standalone `Mix.ensure_application!(:tools)`, deduplicated source lines, omitted generated line0, and counted a line covered when any call count was positive. Percentages are recomputed from that union, never averaged.

| Module | Covered/source lines | Measured coverage |
| --- | --- | --- |
| Feedback profile |17/18|94.44%|
| Snake |206/216|95.37%|
| SnakeComeback |146/149|97.99%|
| Game settings |28/32|87.50%|
| Unchanged Session |121/171|70.76%|
| Integration alternate readers |25/41|60.98%|
| Practice alternate launch paths |5/10|50.00%|
| GameHTML |31/44|70.45%|
| PracticeHTML |19/24|79.17%|

Raw independent log SHA256: PostgreSQL `2d6383c64d1493d630ef5639bad561e7608853647f0adac1aa2c5f898ee9b4f3`; comeback `a6f0f47f08caa28e3b36c25a8112546b55d1a7d92b7f916e362690d36eb1889a`; client `5313b2516e2d6f5c28e52631c02b6896e582c412d91e3620efc72add44ab1c65`. Union JSON hash `fcedbff9663f416c88da8bd9feda5459357c3ca8ddc8041c26fe376acc51ebac` exactly reproduces the worker's source denominators/results. Whole-application coverage is not claimed; partial alternate/unchanged paths and final combined >=80% remain #109/final.

## Remaining work and handoff

No merger-owned BEAM/browser process remains; the heavy-resource lease was explicitly released before receipt work. All issues remain OPEN; root alone owns pushes/GitHub/shared publication. No main merge, readiness, release, deployment, staging, credential, SMTP/provider or physical operation occurred. #107 still owns original-source workload/cohort extension, measured budgets, final cost/curve/release and independent platform0.1/current versus0.2/target selection. #109 still owns full current coverage, combined Standards/Spec review and handoff. Next: root publishes this acceptance and resumes #108 browser verification against accepted0.5 while coordinating #107.
