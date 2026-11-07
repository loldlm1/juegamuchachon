# Ticket 104 independent merge review

Disposition: **accepted for this local candidate milestone**. [Approved ticket](../../tickets/backend-alignment/published-bodies/07-impulso-candidate-and-availability.md), [parent specification](../../specs/backend-alignment-and-culebreo-tuning.md), [worker evidence/contract](issue-104.md), [accepted baseline and fixed budgets](issue-98.md), [shared execution record](../spec-97.md). This accepts the first 500 ms experiment and precise own availability, not final balance, sustainable capacity or target acceptance.

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | `e3fbde0dcb579cf3cadfff2155c006240542526c`; retained unchanged. |
| Integration before review | Clean `spec/97-backend-alignment` at `1c2f743`. |
| Delivered worker | `14fdb23`, integration refresh `3bef328`, visible-HUD followup `827198c`. |
| Latest-integration reconciliation | `826f0c7`, ordinary `--no-ff` merge of `1c2f743` into the worker; no conflicts or source correction. Independent checks below ran on this reconciled revision. |
| Local integration | `87fcf619eb15d22c9ca6419e92177fb5578166a5`, `--no-ff`, no conflicts. Postmerge executable/config/test/build-source equivalence with `826f0c7` passed. |

## Review and acceptance

Read the project instructions, installed hybrid execution contract, approved ticket/specification, #98 evidence/budgets and worker delta/receipt. Applied ECC security-review and verification-loop plus the repository identity skill for the necessary Spanish HUD. No material correctness, privacy, financial or scope finding required an application change.

The immutable game `0.3.0` / `snake-configured-impulso-rules-v1` / `snake-configured-impulso-v1` changes the prepaid quantum from 250 to 500 ms. Contract comparison and source review preserve 90→150 speed, saved steering/contact/food/loss/protection, payout/fee, default 300 seconds, configurable duration and participant/capacity policies. New competitive offers and Práctica select the candidate. Existing offers/running matches and historical readers retain their saved identities and 250 ms behavior.

Every public runtime read derives its own actor from the authorized identity. Subscribe/join, requested snapshots and each subscriber broadcast receive only that actor's coherent `impulso`; shared simulation snapshots and internal advance replies contain no private projection. Public player rows omit `boost_credit_ms`. Foreign/revoked identities and actor-selecting payloads are denied. The candidate browser parser checks exact own fields/identity, bounded 50 ms increments within 0–500, reason/protection/score/boost coherence and absence of opponent credit fields/maps. Existing input angle/boost/sequence bounds, leases, epochs, rate limits and server authority remain intact. DOM changes use `textContent`.

Actual PostgreSQL/Channel journeys earn collectible food before prepaying. They exercise whole-point first taps, zero-score prepaid availability, release/repress and normal reconnect retention, held exhaustion and stale release, protected suppression without credit consumption, no food from spent mass, nonnegative score, deadline finality and exact once-only settlement. Historical boost/steering and guarded local-Práctica journeys pass independently. The fixed baseline operator intentionally rejects current candidate settings before provisioning; #107 must extend the actual candidate workload before claiming matched comparison.

The snapshot-byte metric now reports the largest personalized recipient packet among sent recipients, with the shared geometry encoded once and the disjoint own object encoded separately. The existing public-payload fallback remains when no recipient is sent. A real telemetry assertion independently equates the metric to the largest authorized JSON packet. This is packet accounting, not a new transport/capacity measurement or a claim about all network framing bytes.

The candidate-only availability line is outside the closed menu, wraps in the playing HUD, becomes unconfirmed on transport loss/reset and unavailable at terminal/error/exit. The committed actual screenshot was independently viewed: mass 0 with 100 ms prepaid availability is readable. Final worker Chrome evidence remains attributed: competitive desktop +390px touch and actual private Práctica worker **2/2 PASS**, with visibility/wrapping/viewport, input/resource/reload/protection/terminal and financial-isolation assertions. Its exact application/browser-test/HUD source is unchanged after reconciliation and integration. No independent Chrome rerun or physical-device claim is made.

## Migration and rollout boundary

`20261106000000_allow_snake_impulso_offers.exs` expands the existing fixed PostgreSQL offer constraints with the exact new release/rules pair and advances only future `game_room_settings`. It does not rewrite rooms, matches, results or receipts. Independent persisted tests accept historical and candidate offers and reject forged/mismatched release/rules/quantum combinations. The normal test alias applied the forward schema in the isolated PostgreSQL partition.

This migration is deliberately **one-way**: `down/0` raises rather than deleting support for saved 0.3.0 offers. Returning to older code is not a supported rollback after it runs; drain admission/runtimes and retain a compatible forward reader. Source inspection establishes this boundary; no rollback or deployment was executed. The wallet worker's separate `20261106010000` migration remains outside this integration. This is local release preparation, not external publication.

## Independent verification

Executed in the reconciled worker checkout with the existing trusted `.env.dev` runner, local PostgreSQL `127.0.0.1:55476`, preserved volume, `ERL_FLAGS='+S 4:4'`, isolated `MIX_TEST_PARTITION=spec97_merge104`. Resource hold was respected until explicit coordinator release. No browser or timed performance window was used.

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge104 bin/mix-local test \
  test/juegamuchachon_web/snake_impulso_journey_test.exs \
  test/juegamuchachon/games/snake_impulso_offers_test.exs \
  test/juegamuchachon/game_runtime_test.exs \
  test/juegamuchachon/benchmarks/call_timing_test.exs \
  test/juegamuchachon_web/snake_boost_journey_test.exs \
  test/juegamuchachon_web/snake_steering_journey_test.exs \
  test/juegamuchachon/games/snake_steering_offers_test.exs \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon/benchmarks/snake_cohort_test.exs \
  --cover --export-coverage issue104-independent
node --experimental-test-coverage --test --test-concurrency=1 assets/js/snake/*.test.ts
ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
```

| Check | Actual result |
| --- | --- |
| Focused PostgreSQL acceptance above | **43/43 PASS**, seed `412477`, **81.0 s**. Expected sandbox connection-exit logs occurred during lifecycle/failure cases; no assertion failure. |
| Node full Snake suite | **115/115 PASS**, zero failed/skipped, **35.65 s**; **95.38% lines /89.13% branches /89.56% functions**. |
| Test/development compile, assets build, global format | PASS; both compiles used warnings-as-errors. Existing pinned Tailwind/esbuild built application and private worker. |
| Direct checks | PASS: `node --check` for changed game entry/candidate and practice browser tests; candidate parity JSON; whitespace; unchanged lockfiles and historical parity JSON; scoped added-production secret/unsafe-DOM review (no matches); worker/browser-source identity. |
| Postmerge source equivalence | PASS: `git diff --exit-code worker/spec97-issue104 HEAD -- lib assets priv test config bin mix.exs mix.lock package.json package-lock.json` at `87fcf61`. No merge-produced application change warrants repeating the same suite. |
| Combined full suite/overall application coverage | Not run here; current combined gate remains #109/final integration. Historical roster **808/808,90.80%** remains attributed to `8cdb3e3`. |
| Target acceptance | NOT PERFORMED; combined staging and physical acceptance are intentionally deferred. |

Passing-only BEAM export `cover/issue104-independent.coverdata` was analyzed using the installed OTP tools, excluding generated line 0, deduplicating source lines and treating any positive call count as covered. The initial analysis command omitted `Mix.ensure_application!(:tools)` and failed before import because `:cover` was unavailable; the corrected command imported only this passing export. No application/test change or rerun was needed.

| Current module | Covered source lines | Line coverage |
| --- | --- | --- |
| Immutable Impulso profile |16/18|88.89%|
| Authoritative Snake |194/208|93.27%|
| Runtime Session |159/171|92.98%|
| Runtime facade |67/80|83.75%|

Residual profile gaps are defensive non-map validation and unused schedule delegation; Session alternatives include duplicate subscription and slow/skipped/dead delivery paths. This is focused coverage, not a whole-application 80% claim. Existing render alternatives remain outside the selected denominator (GameHTML26/39,66.67%; PracticeHTML14/19,73.68%); normal HTTP placement, identical worker Chrome and Node lifecycle checks cover the new HUD. Node own text/protocol have100% line coverage; worker/bootstrap/diagnostic branches remain partial. No threshold, dependency or lockfile was changed.

## TDD provenance, limits and next frontier

The worker used ECC TDD as the sole cycle, replacing delegated Matt TDD; this merger needed no behavior fix or new test. [The worker receipt](issue-104.md) preserves intended PostgreSQL/Node/keyboard/privacy/packet-size/HUD RED→GREEN and actual setup/fixture/browser failures. In particular, the post-refresh86-case attempt was **84 passed/2 failed**, followed by the documented7/7 cohort and4/4 contract reruns; it is not relabeled86/86. Its failed coverage export is excluded. Final visible Chrome2/2 is distinct from earlier functional-only2/2 and the visibility attempt1/2 whose avoidance sequencing was corrected without changing food/clock/timeout policy.

#98's fixed numerical budgets and measured8–37-body-point envelope remain unchanged, with the overloaded N12 host, unattributed failures and unavailable general state-to-draw/physical evidence retained. The short functional candidate observations and exact250/500ms arithmetic are not #107's mandatory matched300-second quality, tactical pursuit/escape, fairness, geometry/resource or final joint-selection evidence. #107 must preserve saved0.3.0 and prior0.2.0 identities, extend candidate measurement-policy/workload support and explicitly add its next immutable reader/HUD gates.

The prerequisite for #105's controlled Enroscamiento is locally accepted. Coordinator publication and the remaining approved tickets continue; all issues remain open. This review made no push, GitHub write, final target-branch merge, deployment, SMTP/payment-provider activation, operator-credential inspection/reset or physical-device claim. Original checkout ownership returns to the coordinator after the committed receipt/shared-record handoff.
