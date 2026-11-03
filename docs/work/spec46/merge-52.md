# #52 — independent boundary comeback integration

Reviewed [issue #52](https://github.com/loldlm1/juegamuchachon/issues/52), the
[approved specification](../../specs/snake-primitive.md), glossary, ADRs
0001/0002/0005/0009/0010/0011, [game standard](../../agents/games.md), canonical
issue snapshot, [worker evidence](issue-52.md), and the independent draft spawn
geometry notes. Applied `ecc:security-review` and `ecc:verification-loop`.
Routine integration and this evidence commit are authorized by the selected
2026-11-03 hybrid execution. The coordinator retains shared GitHub and execution
record ownership. No target deployment, release, main merge or money activation
was performed.

## Revisions and independent review

- Immutable original main baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `05b58120082155314b06d7c5ad03ba87a8cdd794`.
- Clean worker `/tmp/jm-spec46-issue52`, branch `worker/spec46-issue52`, final
  `4cdb0d113734e03d485806a9e5df29701cc7cbaa`, already containing that integration
  tip. Reviewed all 18 changed files against that fork.
- Conflict-free ordinary `--no-ff` integration:
  `b260054174cfe8db7ce1f6cc5984a154c4568696`. No implementation edits were needed.

No blocking correctness, security, regression or scope finding. Exact integer
retention matches the relative-time checkpoints and interpolation, applies to
current mass after prepaid boost expenditure, and compounds repeated losses.
Boundary detection uses the shared moved state before pickup; colliding actors
cannot collect at that instant. Drops preserve `floor(actual_loss/2)` as one
in-bounds integer bundle, delete the remainder, and add neither kill points nor
financial transfers. Natural replacement counts only natural items and preserves
the locked Arena, zero-start credit, 20N target and 320N five-minute supply.

Returns restore exact `48+4*retained` polyline length. Steering continues during
two-second protection; collection/loss are skipped without resetting time,
input sequence, supply or paid boost credit. Expiry considers current mutual
placements, relocates unsafe overlaps without extending immunity, and does not
start another return at the deadline. Head/body contacts remain the explicit
later #53 slice; this review does not claim those mechanics already exist.

Reviewed the lattice proof against the actual four-neighbor free components,
eight-neighbor separating blocked cells, expanded head discs, grid boundaries,
body-tube exclusions and DFS implementation. Cluster boxes count both forbidden
head cells and disconnected pockets; no supported cluster spans opposite sides.
Every count 2–12 leaves a body-clear starting cell in a component with ample
route capacity. Each DFS edge is used at most twice, sampled into exact 4.5-unit
segments with at most one partial tail. Body/body crossing remains harmless.
This is geometry/capacity reasoning, not timing acceptance.

The stronger conservation invariant `natural + held_mass + 2*collision <= issued`
bounds collision bundles by half the issued mass. Maximum combined food count
is 170N (2,040 at N12), aggregate body points are at most 3,582, and the worker's
conservative JSON bound is below 400KiB. No score clamp, overflow erasure or food
expiry is used. Server and client retain the existing bounded command/sequence
and snapshot boundaries. Immutable comeback rules select the existing validated
boost adapter and platform settlement path; saved duel, boost and fixture
contracts/readers remain intact. No dependencies, dynamic input dispatch,
credential path, user SQL or second mutable configuration store were added.

The additive PostgreSQL migration explicitly rejects a NULL release for all
Snake branches while preserving the fixture's historical NULL. Its previous
constraint expression is trusted schema data, not request input. The optional
duration guard preserves the historical variant when #57's column already
exists. Fresh tests below exercise the actual 030000 migration; #57's combined
040000 composition is still that worker's responsibility.

One nonblocking inherited sentence in `GameComponents.instructions/1` still
says collision/return work is pending after the new detailed boundary-return
paragraph. The coordinator accepted a scoped #53 composition follow-up to name
the remaining head/body contacts. It does not change the delivered mechanics or
the explicitly incomplete candidate status.

## Fresh integration verification

Main checkout/build was exclusive to this reviewer. Environment:
`ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec46_merge52`, local PostgreSQL;
Node/assets commands prepend `/home/loldlm/.asdf/installs/nodejs/24.16.0/bin` to
PATH. Every command below exited 0:

```sh
ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge52 ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_TEST_PARTITION=spec46_merge52 ERL_FLAGS='+S 4:4' bin/mix-local test test/juegamuchachon/games/snake_comeback_test.exs test/juegamuchachon/games/snake_offer_constraints_test.exs test/juegamuchachon/games/snake_adaptive_profile_test.exs test/juegamuchachon/games/snake_adaptive_geometry_test.exs test/juegamuchachon/games/snake_boost_test.exs test/juegamuchachon_web/snake_comeback_journey_test.exs test/juegamuchachon_web/snake_adaptive_journey_test.exs test/juegamuchachon_web/snake_duel_journey_test.exs test/juegamuchachon_web/snake_boost_journey_test.exs test/juegamuchachon_web/versioned_payout_test.exs test/juegamuchachon_web/settlement_test.exs test/juegamuchachon_web/settlement_concurrency_test.exs test/juegamuchachon/recovery_concurrency_test.exs test/juegamuchachon_web/rooms_readiness_concurrency_test.exs test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon_web/ranking_test.exs --seed 52052
node --check assets/js/game.js
node --check assets/js/snake/protocol.ts
node --check assets/js/snake/render.ts
node --check assets/js/snake/index.ts
node --test --experimental-test-coverage assets/js/snake/*.test.ts
node --test test/benchmark/protocol.test.mjs
ERL_FLAGS='+S 4:4' bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
bash -n bin/mix-local bin/e2e-mix bin/e2e-server
git diff --check 05b5812 HEAD
```

ExUnit: **118 passed, 162.6s**, seed 52052. This covers actual PostgreSQL release
rejection and fixture compatibility, public comeback loss/steering/reconnect/
deadline/settlement, all adaptive roster counts, old duel/boost/history,
transport ownership/validation/terminal handling, results/Ranking, and genuine
settlement/recovery/readiness races. The concurrency suites retain independent
unboxed connections, backend IDs and observed PostgreSQL blocking; the shared
Sandbox gameplay journeys are not themselves race evidence. One expected
Postgrex client-exit diagnostic occurred in lifecycle/race testing; no test
failed. Fresh public boundary update samples were 432–716 microseconds, with
24–29 body points and 38–42 food items; these local timings are not a workload
baseline.

Node **24.16.0**: client **18 passed**, **92.73% lines / 91.67% branches / 89.61%
functions**; existing benchmark protocol **6 passed**. Build, dev/test compiler,
formatter, shell syntax and whitespace pass. No separate semantic TypeScript or
lint task is configured; native Node checks/runs the erasable TypeScript and the
production asset build succeeds. Scoped security inspection found no new
credential exposure, unsafe query/input path or bypass of financial authority.
Fresh logs: `/tmp/jm-merge52-{compile-dev,compile-test,exunit,node,protocol,assets,format}.log`.

## Retained evidence and acceptance limits

Inspected executed worker RED evidence: four missing public comeback-factory
failures, the unsafe simultaneous-expiry case, and actual PostgreSQL NULL
release insertion (two failures while fixture compatibility passed). Their
corresponding GREEN runs are recorded in [worker evidence](issue-52.md). The
worker's complete runtime suite passed **644 tests, 89.99% coverage**, 530.3s,
at `0cad012`, before the final SQL-only guard. Snake coverage was 96.88%,
SnakeComeback 97.79%, and SnakeComebackProfile 78.57%; defensive profile fallbacks
remain a measured module gap while the project 80% global threshold passes.
The subsequent fresh owned-database worker run passed 50 affected tests after
the guard; this review additionally reran the 118-test integrated suite above.
No full-suite coverage percentage is invented for the SQL-guard revision.

Inspected the final focused browser log: **one Chromium journey passed, 2.2m**,
with actual catalog/admission, desktop/mobile clients, nine earned points,
loss nine/drop four, steerable protection, continued play and ordinary terminal
result/fee. That browser was not rerun during integration because no functional
source changed after its pass; the later change was SQL-only. Node mount remains
67.57% lines; browser execution is not numerically combined with Node coverage.

The disclosed synthetic maximum return (98,444 microseconds) and twelve heads
inside all candidate boxes (77,184 microseconds) exceed the 50ms cadence.
The over-budget preservation stress is not reachable-play evidence. The separate
budget-conserving 2,040-item workload and public journeys establish accounting
and bounds, not twelve-player usability or staging performance. These transient
extreme costs remain an explicit operational limitation.

Local #52 acceptance **PASS**. Target/staging acceptance **NOT PERFORMED here**;
#59 still owns the identifiable active twelve-player real-game workload and
primitive acceptance. #53, #57 composition, the remaining selected slices,
whole-spec Standards/Spec review, user QA and an authorized final main merge
remain separate. Next: coordinator records acceptance and continues those
approved dependent/composition tasks from the clean integration tip.
