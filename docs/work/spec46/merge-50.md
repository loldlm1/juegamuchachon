# #50 — independent adaptive roster/payout integration

Approved sources: [issue #50](https://github.com/loldlm1/juegamuchachon/issues/50), [ticket 04](../../tickets/snake-primitive/04-all-rosters-adaptive-prizes-and-ties.md), [parent specification](../../specs/snake-primitive.md), ADRs 0010/0011 and the [game standard](../../agents/games.md). Review used ECC security-review and verification-loop; the worker used ECC TDD. Routine local integration and this evidence commit are authorized by the selected hybrid execution. No main merge, release, deployment or shared GitHub update was performed by this reviewer.

## Reconciled revisions and review

- Immutable original main baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `spec/46-snake-primitive` at `416a7a4f4b621fc16fe1b9a0399acf043c928495`.
- Clean worker: `/tmp/jm-spec46-issue50`, `worker/spec46-issue50`, `1f61e4736eb8bf0b361cf2fa798c42f3128d28a0`, already containing that integration tip.
- Ordinary conflict-free `--no-ff` merge: `46dc4729c614222d20fdc3b4f6f25705d795a323`.
- Substantive adaptive implementation was already composed through accepted #51. Reviewed its complete source and diff from the requested accepted reference `a3e380c`, as well as the five-file incremental diff from `416a7a4`. The latter contains final evidence, safe browser-clock isolation, deterministic public-test corrections and ordinary-rounding wording; it does not change the adaptive arithmetic/runtime.

No blocking correctness, security, regression or scope finding. Independent arithmetic preparation `/tmp/juegamuchachon-spec46-adaptive-notes.md` was an oracle only. Application acceptance comes from the source review and actual tests below.

Reviewed W/B against the approved shares of the actual post-fee pool, whole/cent selection across every count 2–12, joint first/minimum reservation, exact common-denominator anchor weights, largest remainders with better-position precedence, positivity, monotonicity, conservation and rejection before offer creation. Published/intervening schedules and adversarial fee/entry cases match the oracle. Fee flooring remains once on gross in the existing settlement path. Ties pool only occupied positions, skip their ranks and retain outside awards; saved ascending participant IDs receive remainder cents independently of score order. Existing immutable participation ordering supplies that saved order.

Reviewed actual roster initialization, fixed proportional Arena area, 20N initial natural food, zero-start N-per-second replacement and five-minute 320N supply bounds. Body length is not score-clamped; finite geometry/message tests supplement real gameplay. Client roster, food IDs, supply, scores, body and boosted-coordinate bounds cover N=2–12. Camera drawing and pointer conversion share the same 880-unit following viewport. All-count public journeys use authenticated HTTP/LiveView/room connections and a real game Channel per actor, with valid inputs, natural food and authoritative time; they do not install scores or outcomes.

Quote tables disclose possible counts before commitment and only the locked row afterward. Owned results distinguish points, Premio and net, show shared places and one fee, and explain ordinary rounding separately from tied cents. Wallet and Ranking paths are reused. The first unreleased game candidate stays `0.1.0`; new adapter/rules/payout IDs preserve the old immutable duel contract, exact legacy spawns, angle-only commands, receipts and fixture/fractional history. An additive migration admits the new offer variant. No dependency, mutable settings store, admin winner control, dynamic adapter dispatch, client financial authority or credential path was added. #57 retains sole ownership of mutable per-game setup/statistics.

## Independent integration verification

Environment: `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec46_merge50`, repository isolated Elixir runner with local PostgreSQL; client/assets commands use `/home/loldlm/.asdf/installs/nodejs/24.16.0/bin` first in PATH. Main checkout/build was exclusive to this reviewer.

Executed commands (exit 0 unless an individual result is stated otherwise):

```sh
ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge50 ERL_FLAGS='+S 4:4' bin/mix-local compile --warnings-as-errors
MIX_TEST_PARTITION=spec46_merge50 ERL_FLAGS='+S 4:4' bin/mix-local test test/juegamuchachon/games/snake_adaptive_profile_test.exs test/juegamuchachon/games/snake_adaptive_geometry_test.exs test/juegamuchachon_web/snake_adaptive_journey_test.exs test/juegamuchachon_web/snake_duel_journey_test.exs test/juegamuchachon_web/snake_boost_journey_test.exs test/juegamuchachon_web/versioned_payout_test.exs test/juegamuchachon_web/settlement_test.exs test/juegamuchachon_web/settlement_concurrency_test.exs test/juegamuchachon/recovery_concurrency_test.exs test/juegamuchachon_web/rooms_readiness_concurrency_test.exs test/juegamuchachon_web/ranking_test.exs --seed 50050
MIX_TEST_PARTITION=spec46_merge50 ERL_FLAGS='+S 4:4' bin/mix-local test test/juegamuchachon_web/game_transport_test.exs --seed 50051
PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH node --check assets/js/game.js
PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH node --check assets/js/snake/protocol.ts
PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH node --check assets/js/snake/render.ts
PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH node --test --experimental-test-coverage assets/js/snake/*.test.ts
PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH ERL_FLAGS='+S 4:4' bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
bash -n bin/mix-local bin/e2e-mix bin/e2e-server
git diff --check a3e380c HEAD
```

Integration ExUnit: **81 passed, 147.7s**, exit 0; all 21 adaptive public journeys, complete pure prize/tie matrix, roster geometry, preserved duel/boost, fixture/fractional version history, owned results/wallet/Ranking and genuine PostgreSQL settlement/recovery/readiness races passed. Two connection-exit diagnostics occurred in lifecycle/recovery tests; the run completed without failures. Node: **15 passed, 92.48% lines / 90.57% branches / 89.19% functions**. Dev/test compilation, assets, formatting, syntax and whitespace checks passed. Scoped security source/diff inspection found no new secret, unvalidated monetary input, SQL interpolation or dynamic code/module execution. No dependency/lockfile changes. Separate TypeScript/lint tasks are not configured; Node runs and syntax checks the erasable TypeScript modules, and the production asset build succeeds.

Existing transport authorization/protocol suite: **15 passed, 13.6s**, exit 0, seed 50051. It covers frozen-roster/session ownership, bounded sequence/commands, forged and forbidden access, revocation/reconnect, terminal delivery and cleanup. Fresh local output is retained in `/tmp/jm-merge50-exunit.log`, `/tmp/jm-merge50-transport.log`, `/tmp/jm-merge50-node.log` and `/tmp/jm-merge50-assets.log`. This record summarizes durable outcomes; raw logs are not committed.

The PostgreSQL concurrency suites retain independent unboxed connections, distinct backend-ID assertions and real `pg_blocking_pids` lock observations. Their assertions are unchanged against `a3e380c`. Test-only Sandbox queue target/interval remain 1,000ms for twelve-wallet admission plus observers on one owned connection; no production pool/timeout change or performance claim follows. Roster-specific private RNG seeds avoid extra legitimate replacement pickups in controlled scenarios; current-date noon wall time isolates Ranking period boundaries. These controls preserve gameplay/ledger assertions and supply correctness evidence only.

## Retained evidence and limits

Inspected the worker's actual RED logs: four executed missing-profile failures, unsupported adaptive public instructions (`div(nil,1000)`) and two client parser/camera assertion failures. These are feature failures, distinct from later sandbox/geometry setup corrections. GREEN and full evidence are recorded in [worker evidence](issue-50.md). Independently inspected `/tmp/jm50-full-coverage.log`: **629 passed, 345.6s, 89.70% backend coverage**, above the 80% project minimum. Adaptive profile 95.45%, Snake 96.34%, SnakeBoost 100%, legacy SnakeProfile 90.63%, GameComponents 100%, MatchResultLive 92%. This full run was retained rather than rerun; integration checks above are fresh.

Inspected `/tmp/jm50-browser-assembled.log`: **two Chromium journeys passed**, legacy duel and adaptive N3 with desktop/mobile actors, together 2.4m. Reviewed owned Canvas/result screenshots under `/tmp/jm-spec46-issue50/test-results/`; they show real food scoring, shared second place and 121/67/67 awards with fee 45. Browser assertions cover the full precommit quote table, locked actual count, correct net values and unchanged settlement operation after reload. The retained result screenshot precedes the final ordinary-unit wording correction; source review, compilation and fresh result journeys cover that correction. Browsers were not rerun absent a new functional concern.

Backend gaps remain defensive invalid-input/outcome/private-initializer/degenerate-geometry fallbacks. Node mount coverage is 67.57%; browser DOM/Canvas coverage is exercised but is not combined numerically with Node coverage. The 3,840-mass geometry/message test is synthetic supplemental stress, not public gameplay or real performance evidence. Expected negative mail/ledger diagnostics and the existing harness-loader warning in retained full output are not reported as new failures.

Local #50 ticket acceptance **PASS**: independent review found no material issue and fresh integration verification passed. Target/staging acceptance and twelve-active-player operational measurements are **NOT PERFORMED here**, assigned to #58/#59. Whole-spec combined Standards/Spec review, user QA and authorized final merge remain separate. Canonical #57 dependencies are #48 and #50; #48 is already accepted, so this integrated #50 acceptance **unlocks #57** for the coordinator. This reviewer does not update dependency labels/issues or the shared spec execution record.
