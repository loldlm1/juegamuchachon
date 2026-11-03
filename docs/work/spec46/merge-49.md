# Independent integration evidence — #49

Scope: [ticket #49](https://github.com/loldlm1/juegamuchachon/issues/49),
[approved specification](../../specs/snake-primitive.md),
[game standard](../../agents/games.md), and worker
[backend](issue-49.md) / [client](issue-49-client.md) evidence. Reviewed and
integrated under the authorized 2026-11-03 hybrid execution. Shared execution
record and GitHub updates remain coordinator-owned.

## Review and integration

- Both checkouts were clean. Integration `spec/46-snake-primitive` began at
  `32021d8b4381486833712637aa13c73fcfda1520`. The reviewed assembled source was
  `36d982f5ad9b30eef2855cc3f5ec66001bcfe91e`; worker final evidence initially
  supplied `2104ea0a545344321e624b724e1329607427cfcd`, then the documentation-only
  correction `07d4da2b7af2f2e0e43c5124496fe1b1df10ae44`.
- Independently read the canonical issue, approved parent, glossary, relevant
  ADRs, game standard, both worker records and all 32 changed files against the
  integration fork. Applied focused `ecc:security-review` and
  `ecc:verification-loop` guidance. No blocking correctness, security, regression
  or scope finding remained. The full-run helper loader warning was identified
  during review and accurately retained in final worker evidence.
- Confirmed isolated development/test discovery, descriptive incomplete-preview
  copy, immutable release/offer conditions (100 entrada, 15%, 300 seconds),
  server-owned geometry and genuine one-point food collection/growth/current
  earned mass, bounded work/snapshots, exact 120/50 and 85/85 awards and one
  unchanged platform settlement gate. The nullable room release migration keeps
  historical fixture conditions and receipts readable; no historical value is
  rewritten. New reservations require the runtime boot while accepted operation
  replay and pre-start release retain their existing paths.
- Confirmed game-specific angle/sequence validation, no public score/winner/clock
  selector, authenticated roster access and owner-only receipts. Runtime reads
  cover both the queued-call and authorize-to-registry terminal races through
  one fresh authorization and durable read, without relaunching or settling.
  A genuinely unfinished absent runtime retains the prior interrupted fallback.
  The adjacent registry timing window is statically reviewed, not separately
  forced by a timing hook.
- Confirmed separate TypeScript protocol/render/control/transport modules,
  bounded parsed geometry and roster, coalesced input with one command in flight,
  authoritative sequence recovery, stale acknowledgement protection and terminal
  animation/listener cleanup. Independently viewed the safe Canvas-only client
  screenshot: original simple snakes/food, circular Arena and public usernames.
- `git merge --no-ff worker/spec46-issue49 -m 'merge: integrate isolated snake duel (#49)'`
  created `1ecfec4e121be310ca2feddd6c4607c00ccfc7e2` without conflicts. While
  validation ran, the coordinator supplied the final prose correction;
  `git merge --no-ff worker/spec46-issue49 -m 'merge: include final snake duel evidence (#49)'`
  created `e0dcff00c595189d730222e1fada394a5e0d70c4` without conflicts. Its tree
  exactly matched the latest worker; only `issue-49.md` differs from the tested
  assembled source. The immutable whole-spec review baseline remains
  `fca48744c6aab723843178d94300b40856eb6285`.

## Independent integration validation

In the integration checkout, ran:

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge49 bin/mix-local test \
  test/juegamuchachon/games/snake_geometry_test.exs \
  test/juegamuchachon_web/snake_duel_journey_test.exs \
  test/juegamuchachon/game_runtime_test.exs \
  test/juegamuchachon_web/game_transport_test.exs \
  test/juegamuchachon_web/game_integration_journey_test.exs \
  test/juegamuchachon/settlements_test.exs \
  test/juegamuchachon_web/settlement_test.exs \
  test/juegamuchachon_web/ranking_test.exs \
  test/juegamuchachon_web/rooms_journey_test.exs \
  test/juegamuchachon_web/admin_room_settings_test.exs \
  test/juegamuchachon_web/rooms_concurrency_test.exs \
  test/juegamuchachon_web/rooms_readiness_concurrency_test.exs \
  test/juegamuchachon_web/mode_draining_concurrency_test.exs \
  test/juegamuchachon_web/admin_room_settings_concurrency_test.exs \
  test/juegamuchachon_web/settlement_concurrency_test.exs \
  test/juegamuchachon/recovery_test.exs \
  test/juegamuchachon/recovery_concurrency_test.exs
export PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH
node --test --experimental-test-coverage assets/js/snake/*.test.ts
node --test test/benchmark/protocol.test.mjs
ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec46_merge49 bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge49 bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge49 bin/mix-local assets.build
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_merge49 bin/mix-local format --check-formatted
bash -n bin/e2e-mix
git diff 32021d8..HEAD --check
git diff --check
```

ExUnit: **138 passed**, 101.2 seconds, seed `152435`, database
`juegamuchachon_testspec46_merge49`, exit 0. Log:
`/tmp/jm-spec46-merge49-acceptance.log`. This includes actual authenticated Snake
food-to-result journeys and geometry, saved fixture contracts, runtime restart and
terminal behavior, transport authorization/input bounds, results/ranking, and
independent PostgreSQL admission/readiness/mode/settings/settlement/recovery races.
The run logged one disconnected database client; all tests passed.

Node **24.16.0**: client **10/10 passed**, **80.36% lines / 89.57% branches /
86.36% functions**; protocol **6/6 passed**. Logs:
`/tmp/jm-spec46-merge49-node.log` and `/tmp/jm-spec46-merge49-protocol.log`.
Development/test compilers with warnings as errors, existing Tailwind/esbuild asset
build, format, shell syntax and whitespace checks all passed. Logs:
`/tmp/jm-spec46-merge49-compile-{test,dev}.log`,
`/tmp/jm-spec46-merge49-assets.log`, `/tmp/jm-spec46-merge49-format.log`.
No standalone TypeScript checker or JavaScript lint command is configured;
bundling is not semantic type checking. Dependencies and lockfiles are unchanged;
scoped security review found no new secret, unsafe diagnostic or financial
authority delegated to the client.

The retained worker full run on unchanged assembled source independently
corroborates **596 passed**, 257.0 seconds, seed `409796`, **89.48% total coverage**
against the existing 80% minimum (`/tmp/jm-spec46-issue49-final-coverage.log`).
Snake measured 94.69%, SnakeProfile 90.63%, Contracts/SnakePreview 100%,
GameRuntime 91.94%, Session 94.78%, Rooms 94.22%, Settlements 96.97%. Defensive
branches remain uncovered. Client mount measured 68.49% and renderer 39.62% under
Node; actual DOM/Canvas paths have browser evidence, with no combined coverage
percentage. The full-run unmatched-file warning for explicitly loaded
`test/e2e/support/snake_harness.ex` remains recorded; renaming did not remove it.

Retained final browser logs corroborate **1/1 Snake** and **6/6 fixture** passes:
`/tmp/jm-spec46-issue49-final-snake-browser.log` and
`/tmp/jm-spec46-issue49-final-fixture-browser.log`. The real Snake journey covers
desktop/touch controls, genuine food/score, reload/sequence recovery, the saved
full 300000 ms duration through one private clock advance, automatic terminal
settlement and both owned wallets. Fixture cases preserve replay/reconnect,
fragment bounds, finite saved results, automatic settlement, fractional tie
history and pre-start release. These browsers and full coverage were not repeated
solely for conflict-free integration and prose changes.

## Disposition and limits

Ticket #49's required local acceptance is satisfied on the integration branch;
its prerequisite for #50, #51 and #52 is available. No unresolved ticket finding
remains. The candidate intentionally lacks boost, collisions/comeback, larger
rosters, advanced controls and Práctica; no substitute mechanic was added. These
remain selected later work, not completed primitive behavior.

Local test migration/asset evidence does not establish target schema/image
admission, staging gameplay or operational acceptance (#58/#59). No deployment,
SMTP/cash activation, release, final main merge, twelve-player/performance claim
or whole-spec readiness is included. Final combined Standards/Spec review remains
outstanding. Next action: coordinator records this accepted integration and
continues the approved dependent tickets.
