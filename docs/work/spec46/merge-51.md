# Independent integration evidence — #51

Scope: [ticket #51](https://github.com/loldlm1/juegamuchachon/issues/51),
[approved specification](../../specs/snake-primitive.md),
[game standard](../../agents/games.md), and [worker evidence](issue-51.md).
Reviewed under the authorized 2026-11-03 hybrid execution; the coordinator owns
the shared execution record, GitHub updates and final combined Standards/Spec
review. No deployment, release, cash activation or main merge is included.

## Review and integration

- Both checkouts were clean. Integration `spec/46-snake-primitive` began at
  `a3e380cdbb66ae0d5be0b48ed4fc4d52808510e3`; worker
  `worker/spec46-issue51` was `e547b291aabca273d6337f42ff1ffc9413728bd8`
  and already included that integration tip. The immutable original main review
  baseline remains `fca48744c6aab723843178d94300b40856eb6285`. Read-only GitHub
  inspection confirmed draft PR [#60](https://github.com/loldlm1/juegamuchachon/pull/60)
  remains open from this integration branch to `main`, published at `a3e380c`.
- Read the canonical issue snapshot, parent specification, glossary, relevant
  ADRs, game standard, worker record, retained logs and all 31 changed files
  against accepted #49. Applied focused `ecc:security-review` and
  `ecc:verification-loop` guidance. No blocking correctness, security,
  regression or scope finding remained; no implementation fix was made here.
- Confirmed saved ordinary/boost speeds of 90/150 units per second and one
  integral earned point prepaying 250 ms of actual accelerated movement.
  Each 50-ms tick consumes existing credit or pays before motion; release,
  short taps, missing heartbeats and reconnect never reset unused credit.
  Unpaid ticks use ordinary speed, current score stays nonnegative, body length
  reflects current mass and spending creates no food or replacement budget.
  The runtime advances past elapsed time before accepting new input, so fresh
  commands cannot retroactively extend an expired hold.
- Confirmed the exact bounded angle/sequence/boolean command reader, inherited
  authenticated locked-roster, rate/sequence/payload/deadline gates, and no
  client-owned score, speed, cost, time or final-result authority. Desktop Space
  and touch holds release through keyup, pointer cancellation/lost capture,
  blur, disconnect and cleanup. Normalizing rounded snapshot headings before
  sending input fixes the reproduced 3.142-versus-pi boundary.
- Reviewed the coordinated #50 profile/schema/UI scaffolding: exact immutable
  contract allowlists, validated whole-entry offers, integer prize arithmetic,
  actual locked-roster arena/supply bounds, bounded client parsing and truthful
  before-commitment/result copy. Existing platform financial/admission capacity
  gates remain in use. Legacy duel contracts retain exact original spawns and
  headings, angle-only commands, snapshots and 120/50 or 85/85 awards. Both
  unreleased variants keep the approved first primitive identity `0.1.0`.
- `git merge --no-ff worker/spec46-issue51 -m 'merge: integrate authoritative earned-mass boost (#51)'`
  created `ce68319b3ac59b2873b99ab84bad6d931e56eafc` without conflicts.
  Its tree exactly matches the reviewed worker. Shared adaptive scaffolding is
  integrated, but this record does not accept ticket #50 or substitute for its
  separate final full-run review.

## Independent integration validation

In the integration checkout, ran:

```sh
ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec46_merge51 bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge51 bin/mix-local test \
  test/juegamuchachon/games/snake_boost_test.exs \
  test/juegamuchachon/games/snake_geometry_test.exs \
  test/juegamuchachon/games/snake_adaptive_geometry_test.exs \
  test/juegamuchachon/games/snake_adaptive_profile_test.exs \
  test/juegamuchachon_web/snake_boost_journey_test.exs \
  test/juegamuchachon_web/snake_duel_journey_test.exs \
  test/juegamuchachon/game_runtime_test.exs \
  test/juegamuchachon_web/game_transport_test.exs \
  test/juegamuchachon_web/game_integration_journey_test.exs \
  test/juegamuchachon/settlements_test.exs \
  test/juegamuchachon_web/settlement_test.exs \
  test/juegamuchachon_web/ranking_test.exs \
  test/juegamuchachon_web/rooms_journey_test.exs \
  test/juegamuchachon_web/rooms_concurrency_test.exs \
  test/juegamuchachon_web/rooms_readiness_concurrency_test.exs \
  test/juegamuchachon_web/settlement_concurrency_test.exs \
  test/juegamuchachon/recovery_test.exs \
  test/juegamuchachon/recovery_concurrency_test.exs --seed 51051
/home/loldlm/.asdf/installs/nodejs/24.16.0/bin/node --test --experimental-test-coverage assets/js/snake/*.test.ts
/home/loldlm/.asdf/installs/nodejs/24.16.0/bin/node --test test/benchmark/protocol.test.mjs
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge51 bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge51 bin/mix-local assets.build
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge51 bin/mix-local format --check-formatted
git diff a3e380c..HEAD --check
git diff --check
```

ExUnit: **125/125 passed**, 119.8s (16.9s async / 102.8s sync), seed `51051`,
database `juegamuchachon_testspec46_merge51`, exit 0. This covers genuine
authenticated boost and legacy-duel food/input/deadline/result journeys,
supplemental geometry/profile boundaries, runtime restart/terminal behavior,
transport authorization/input limits, existing fixture compatibility, exact
settlement/ranking/room behavior and independent PostgreSQL admission,
readiness, settlement and recovery races. One database-client disconnect was
logged; all assertions passed. Log: `/tmp/jm-spec46-merge51-acceptance.log`.

Test/development compilation with warnings as errors, existing Tailwind/esbuild
asset build, formatter and Git whitespace checks all passed, exit 0. Logs:
`/tmp/jm-spec46-merge51-compile-{test,dev}.log`,
`/tmp/jm-spec46-merge51-assets.log`, `/tmp/jm-spec46-merge51-format.log`.
Dependencies and lockfiles are unchanged. Scoped added-source scanning found no
credential/unsafe diagnostic/eval/HTML insertion candidate; manual review found
no new secret exposure or financial authority delegated to the client.

Node **24.16.0**: client **15/15 passed**, **92.48% lines / 90.57% branches /
89.19% functions**; protocol **6/6 passed**. Controls, protocol, renderer and
transport measured 100% lines; mount remains 67.57%, with defensive/client mount
paths uncovered. Logs: `/tmp/jm-spec46-merge51-node.log` and
`/tmp/jm-spec46-merge51-protocol.log`. This is Node coverage, not combined browser
coverage. No standalone TypeScript checker or JavaScript lint command is
configured; bundling is not semantic type checking.
The existing Node module-type warnings remain; they did not fail the suites.

Retained worker evidence corroborates intended ECC RED/GREEN for mechanics,
public boost input and client press/release, separately identifying the initial
missing adaptive UI as broken setup. The full worker run on earlier assembled
`780e1c2` passed **606 tests**, 237.3s, seed `198609`, **89.61% total coverage**
against the existing 80% minimum (`/tmp/jm-spec46-51-full-coverage.log`). Snake
measured 96.34%, SnakeBoost 100%, adaptive profile 93.18%, Session 94.78% and
Contracts 100%. Later composed changes add result/home copy, test-only queue
tolerance and tests; this earlier full result is not mislabeled as a full run of
the latest tree. Worker post-composition focus passed **18 checks**, seed
`51012`, 35.7s (`/tmp/jm-spec46-51-postmerge-final.log`).

Retained actual Chromium boost acceptance passed **1/1**, 37.3s (2.0m including
the owned harness), `/tmp/jm-spec46-51-browser-final.log`: ordinary catalog and
quoted admission, real earned food, desktop Space and native mobile touch
press/hold/release, bounded command vocabulary, authoritative spent mass, finite
saved result, automatic once-only settlement and owned result. This did not use
a fabricated result or manual settlement. No new source finding required
repeating that browser or the whole coverage run for conflict-free integration.

## Disposition and limits

Ticket #51's required local acceptance is satisfied on the integration branch;
no unresolved ticket finding remains. The test-only shared Sandbox
`queue_target: 1000` / `queue_interval: 1000` permits
finite twelve-wallet admission under local coverage contention; production
pool/time budgets are unchanged. Independent PostgreSQL race assertions remain
intact. Neither that tolerance nor private geometry/body/message bounds are
production latency, staging capacity or twelve-active-player measurements.

Its prerequisite for #54 is available. It also satisfies
the #51 dependency of #53 and #55; both still require separately accepted #52.
Ticket #50 remains separately unaccepted by this review. Collisions/comeback,
advanced controls, Práctica, full-roster staging evidence and whole-primitive
acceptance remain their selected work. Target acceptance is **not performed**:
no staging/deployment, promotion or final main merge occurred. Next action:
coordinator records this ticket's verified disposition and continues the
approved dependency frontier.
