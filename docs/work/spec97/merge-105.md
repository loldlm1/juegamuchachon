# Ticket 105 independent merge review

Disposition: **accepted for this local controlled-coiling candidate milestone**. Final joint balance/workload selection and combined acceptance remain later gates. [Approved ticket](../../tickets/backend-alignment/published-bodies/08-controlled-enroscamiento.md), [worker contract/TDD/limits](issue-105.md), [portable observations](issue-105-observations.json), [fixed original baseline/budgets](merge-98.md), [accepted Impulso boundary](merge-104.md), [shared execution record](../spec-97.md).

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | `e3fbde0dcb579cf3cadfff2155c006240542526c`, unchanged. |
| Integration before review | Clean `spec/97-backend-alignment` at `e1f14ac68897df8cf270091a320a606afab69b84`. |
| Reviewed worker | `55edc1709593ccf4d3415ac994a6d09f526d2560`, based on that integration tip. |
| Local merge | `1f8f87ff59f4ee53c2f92674e584873f321b2e5a`, `--no-ff`, no conflicts. Full executable/config/test/dependency source equivalence with the worker passes. |

## Review and evidence

Read project/hybrid instructions, the approved ticket/specification/stories, glossary/relevant ADRs, accepted #98/#104 evidence, worker source/tests and raw receipts. Applied ECC security-review/verification-loop and repository presentation guidance. No material application correction was required; ECC worker RED/GREEN remains attributed to its receipt rather than being reenacted by the merger.

The immutable game 0.4.0 uses `snake-configured-coiling-rules-v1`, `snake-configured-coiling-v1` and `coil-radius-v1`. Actual locked-roster arena radius A and earned score s give `R=min(A/10,30+s/16)`, with the unchanged 90/150 speeds and 3 rad/s cap (boosted effective radius at least 50). It inherits 500 ms prepaid Impulso, existing contacts/food/loss/protection, finite default 300 s/configurable duration, admission/capacity and platform finances. The candidate-only finite 1-radian keyboard lead addresses a reproduced Chrome sustained-turn gap; historical 0.2/0.3 keep their half-radian lead. Both bounds remain below pi and key release returns to the current confirmed heading.

Fixed competitive/terminal/local-Práctica readers, entry adapters, new offers/settings and Spanish instructions/HUD select the new contract. Per-recipient own availability remains identity-derived; shared geometry/player rows carry no private credit. Strict own actor/resource/coherence validation and existing input/epoch/rate/worker/lifecycle guards remain. Practice retains its fixed local roster and no financial/admission/ranking path. Scoped added-production secret/unsafe-DOM review found no match. Existing controls/physics/financial boundaries were not widened.

Independent reconstruction verified all 16 source hashes, 3 screenshot hashes and 8 retained raw-log hashes; every numerical object in the six-scene runtime table exactly matches the final passing log, and bounded retained browser observations match the portable packet. Saved 0.2/0.3 modules and all three historical parity fixtures are byte-identical; the original steering module changes only by adding the new dispatch. Dependencies, lockfiles and runtime/configuration guards are unchanged.

Actual final competitive Chrome is separately **1/1 PASS** (2.2m case/2.9m command); full native-touch Práctica is **PASS 39.5 s** within the retained earlier **1/2** attempt. These are source-identical worker runs, not an invented consolidated 2/2 or independent replay. Competitive keyboard CW/pointer CCW and local native-touch CW/CCW each exceed four turns, approach older own trail within 0.08 units and continue alive beyond contact. The competitive case also verifies real boost, protected return, an ordinary 90-second deadline and exact 20,000 gross/3,000 fee/17,000 prizes with once-only persisted settlement. Images were independently viewed: a closed grown 40-point competitive ring and readable HUD; practice images show the early HUD and later boost states actually captured. Its old FPS wording remains #106.

Controlled seeded food earns growth through pickups rather than score/body writes; accelerated runtime scenes and selected local RNG geometry are disclosed. N6 earns 120 points/528 arc units and exercises paid boosted overlap. Browser 40-point bodies prove ordinary coils and real boost controls but are too short to prove boosted overlap; authoritative N6 plus 70-frame exact-resource/raw-turn/local-engine parity supplements that boundary. New displayed geometry alone allows one existing 0.001 wire quantum at a VM rounding midpoint; raw angles differ at most 4.44e-16, policy/resources remain exact and historical parity assertions/fixtures are unchanged. Representative control/size/mode checks do not cover every cross-product.

## Migration and rollout

Forward migration `20261106020000` expands saved-offer constraints with the exact 0.4 release/rules pair and advances only future settings. Existing offers, matches, results and receipts keep their saved interpretation. Its `down/0` intentionally raises: older-code rollback is unsupported; drain admission/runtimes and retain a compatible forward reader. No deployment/rollback was performed.

## Independent verification

Executed at merge `1f8f87f`, with the trusted local `.env.dev` runner, preserved PostgreSQL 127.0.0.1:55476, `ERL_FLAGS='+S 4:4'` and isolated `MIX_TEST_PARTITION=spec97_merge105`. The shared heavy-resource lease was respected; no server/browser was started. Private logs are under 0700 `/tmp/jm-spec97-merge105-private` with 0600 files.

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge105 bin/mix-local test \
  test/juegamuchachon_web/snake_coiling_journey_test.exs \
  test/juegamuchachon/games/snake_coiling_profile_test.exs \
  test/juegamuchachon_web/per_game_settings_test.exs \
  test/juegamuchachon_web/per_game_settings_concurrency_test.exs \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon_web/snake_impulso_journey_test.exs \
  test/juegamuchachon/games/snake_impulso_offers_test.exs \
  test/juegamuchachon/game_runtime_test.exs \
  test/juegamuchachon/benchmarks/call_timing_test.exs \
  --cover --export-coverage issue105-independent
node --experimental-test-coverage --test --test-concurrency=1 assets/js/snake/*.test.ts
ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
```

| Check | Actual result |
| --- | --- |
| Focused PostgreSQL acceptance | **47/47 PASS**, seed 441572, **116.7 s**. Injected lifecycle/sandbox connection-exit logs occurred; no assertion failed. |
| Full client Snake suite | **123/123 PASS**, zero failed/skipped, **21.94 s**; **95.40% lines /89.25% branches /89.60% functions**. |
| Test/dev compile, assets build, global format | PASS; both compiles used warnings-as-errors, pinned application/private-worker builds passed. |
| Direct checks | PASS: changed game/browser-test `node --check`, both new JSON files, whitespace, unchanged dependencies/configuration/historical profiles/fixtures, scoped security review and postmerge worker-source identity. No standalone TypeScript checker/linter is configured. |
| Browser | Source-identical reviewed worker passes above remain attributed; no repeat Chrome was warranted. |
| Combined full application suite/overall coverage | Not run here; #109/final integration remains the current combined gate. |
| Target acceptance | Combined staging/physical NOT PERFORMED, intentionally deferred. |

Passing-only `cover/issue105-independent.coverdata` analysis used `Mix.ensure_application!(:tools)`, deduplicated source lines, omitted generated line 0 and counted any positive entry as covered.

| Module | Covered/source lines | Measured coverage |
| --- | --- | --- |
| New coiling profile |17/18|94.44%|
| Shared steering |5/5|100%|
| Authoritative Snake |194/208|93.27%|
| Runtime Session |159/171|92.98%|
| Runtime facade |67/80|83.75%|
| Game settings |29/32|90.63%|
| Game instructions |37/43|86.05%|

The new profile has one uncovered source line. Unselected historical/alternate reader and page paths remain partial: Integration 21/38(55.26%), Practice 5/10(50%), GameHTML 26/39(66.67%), PracticeHTML 14/19(73.68%). These are focused denominators, not an overall 80% application claim. Normal HTTP plus identical-source worker Chrome exercise the current entry/HUD/worker; diagnostic/bootstrap/error alternatives remain client gaps. No threshold was weakened.

Raw independent PostgreSQL log SHA256: `cfc685b949905bff2ce313ac4421fcce015ec8c3a6cb7e1f50d72496b0a5c0fe`; client log: `d7a69f215b2d067176d4149f7428b3ea0b26c20c4d6586729ea80ddc216efea7`. No earlier failed export contributed to these independent percentages.

## Retained limits and next action

The receipt retains intended REDs, setup failures, earlier Chrome 0/2, 0/2, 1/2, the failed 82/83 backend export and 122/123 client attempt. They are not relabeled passes or used as passing coverage. Some raw logs had 0664 mode beneath an already 0700 private root; artifact-only normalization made owned logs 0600, directly stat-verified without changing hashes/source.

#98's fixed budgets, overloaded N12/unattributed failures and 8–37-point measured envelope remain intact. New 208–528 arc/48–119-point functional scenes do not certify ordinary distribution, 300-second regressions, fairness or higher capacity. #107 must extend the original ordinary baseline and fail-closed 0.2 cohort/candidate readers for this envelope and select final joint values. Final combined coverage/Standards/Spec review remains #109/final integration. Combined staging/physical acceptance is NOT PERFORMED and intentionally deferred. All issues remain open; root owns shared publication and #106 dispatch. No push, GitHub write, main merge, release, deployment, credentials, SMTP/provider or physical acceptance occurred here.
