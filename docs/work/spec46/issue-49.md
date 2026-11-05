# Ticket #49 — isolated real snake duel

Scope: [approved #49](https://github.com/loldlm1/juegamuchachon/issues/49),
[parent specification](../../specs/snake-primitive.md), [execution record](../spec-46.md).
Worker `worker/spec46-issue49` in `/tmp/jm-spec46-issue49`; immutable review baseline
`fca48744c6aab723843178d94300b40856eb6285`. The explicit 2026-11-03 hybrid
execution authorizes ordinary task commits and local integration; the coordinator
owns GitHub. No deployment, release or main merge is authorized.

## Behavior and implementation

A fixed `snake-primitive` candidate identifies release `0.1.0`, saved
`snake-preview-rules-v1` / `snake-duel-v1` conditions and a separate runtime adapter.
It is opt-in only in development/test; production and staging cannot discover or
admit it. Discovery explicitly calls it incomplete. Its immutable offer is two
players, Entrada 100, fee 15%, 180-second waiting countdown and 300 seconds of play.
No snake economic setting is read from the fixture singleton. The existing gate
still owns aggregate room capacity and preserves the existing ordered admission,
wallet, Match and settlement locks. Fixture availability cancels fixture waiting
rooms; it does not cancel this independent candidate. Mutable per-game controls
remain #57's work.

The migration adds nullable room release metadata, preserves historical fixture
rows and their original quote range, and narrowly permits the fixed candidate.
Rooms, saved match contracts and financial receipts retain game/release identity;
outcomes are interpreted through that saved contract. Only the
adapter issues earned mass from genuine food contact; the existing platform
validates and saves the outcome and settles the ordinary ledger once. Exact fixed
duel awards are 120/50, or 85/85 for equal scores including zero; fee is 30 once.
No client-supplied score, winner or payout selector was added.

Initial saved tuning is radius 400, spawn radius 150, starter length 48, length
4 per earned point, normal speed 90 world units/s, turn limit 3 rad/s, 50-ms fixed
steps, 100-ms snapshots, head radius 8, food radius 3 and an arena-fit camera.
Bodies retain distance-spaced paths with an interpolated tail. Natural food starts
at 40 one-point items; replacement credit starts at zero and each authoritative
whole second issues at most two replacements up to target. Unused issuance is
discarded. Initial plus replacement supply is at most 640 over five minutes.
Swept head/food contact awards each item once; coincident pickup uses nearest
contact then stable account order. Initialization randomness is private and
server-owned; the test-only seam accepts only bounded food geometry and a random
seed, never mass or outcomes.

This slice intentionally has no boost, collision/boundary consequence, comeback,
large roster, advanced controls or Práctica. The visible rules say crossing the
boundary currently has no consequence. No replacement collision mechanic was
invented. These omissions block complete primitive readiness and belong to the
remaining approved tickets.

## ECC TDD and local evidence (backend stage)

`ecc:tdd-workflow` is the sole implementation cycle, replacing delegated Matt TDD;
no extra RED/GREEN checkpoint series was selected. Existing Elixir/Phoenix,
PostgreSQL, esbuild and npm/Playwright patterns are reused without dependencies.
Focused security/e2e guidance was read.

| Guarantee | Target | Actual RED / GREEN |
| --- | --- | --- |
| Authenticated discovery → quote → idempotent reservation/locked roster → Channel steering → actual food/growth → finite saved outcome → normal settlement/results/wallet | `snake_duel_journey_test.exs` | Seed `49001`: **0/4 passed**, absent Serpientes catalog and missing private opener (intended RED). Initial import collision was fixed before that valid run and is not RED evidence. After implementation: **4 passed**, 9.7s, same seed. Genuine scores 1/0 pay 120/50; 1/1 and 0/0 pay 85/85; fee 30 once. Foreign result access and production/staging denial covered. |
| Fixture mode edits cannot cancel/reprice candidate waiting offers | Same file | Seed `49002`: **4/5 passed**, expected `waiting`, actual `cancelled`. Narrow gate policy fix: seed `49003`, **15 passed**, 24.8s, with existing integration and admin draining journeys. |
| Candidate runtime availability is enforced on a direct authenticated reservation, leaving wallet/participation untouched | Same journey | Seed `49007`: **0/1 passed**, valid HTTP request incorrectly redirected to owned room (admitted) instead of lobby (denied). Narrow snake-only runtime/boot guard: seed `49008`, **13 passed** with room journey; final catalog/button denial affordance: seed `49009`, **1 passed**, 7 excluded, 4.1s. Accepted operation replay/release remains before this new-admission guard. |
| Automatic scheduled terminal delivery survives a read queued behind the final simulation tick | Same journey, scheduled server tick case | Seeds `49010` (**8/9 passed**) and `49011` (**0/1 passed**, 8 excluded) reproduce a normal Session stop and valid saved pending outcome but no Channel terminal message. This uses the private Agent clock and no manual runtime advance, ruling out file-clock writes. `GameRuntime` now reauthorizes once and reads the saved terminal decision when a waiting runtime read disappears; it never relaunches or fabricates an outcome. Seed `49012`: **35 passed**, 31.7s, including the candidate plus existing fixture transport/runtime. |
| Initial zero replacement credit, once-only 40-point pickup, bounded supply, pre-start release/replay and shared capacity; valid finite geometry/contracts/inputs | Same journey plus `snake_geometry_test.exs` | Seed `49004`: **11 passed**, 19.2s. Geometry supplements use synthetic maximal-body state only for speed/work/message bounds; they are not gameplay or settlement acceptance evidence. |

Two-player finite motion has at most 6,000 steps, 40 active natural food items,
640 introduced points, body length at most 2,608 units and conservatively 582
path points per body (1,164 for two), with travel at most 27,000 units plus spawn.
Per step, food pickup checks at most 80 swept segments; body trimming is bounded
by those path points. A delayed full catch-up is still bounded by 6,000 steps.
The maximal-body test checks the encoded snapshot remains below 100,000 bytes.
This is a correctness/resource bound, not a performance or staging measurement.

Development/test compilation with `--warnings-as-errors`, formatting, shell syntax
and Git whitespace passed at the backend stage. The browser-only private harness
loads its controlled clock and initialization only through explicitly selected
`E2E_SNAKE_PREVIEW=1` on an owned local E2E database. It retains the saved 300-second
duration; advancing a private clock offset cannot choose scores or settlement.

The first full backend run completed before #48/client assembly:
`ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_49 bin/mix-local test --cover`,
**589 passed**, seed `731904`, **89.33%** total coverage (80% minimum), exit 0.
Log: `/tmp/jm-spec46-issue49-coverage.log`; local generated HTML: `cover/`.
It reported an unmatched helper suffix warning; the private browser helper was
renamed from `.exs` to `.ex` and the harness references updated. Final combined
results after integration/client assembly are recorded below.

Root independently reviewed backend commit `2051553` (Snake/Profile, migration,
private initialization and clock seam) and found no blocking correctness/security
finding for this bounded slice. Coordinator integration acceptance remains required.

Current integration `32021d8` (including accepted #48 whole-input policy) was
merged without conflicts as `a234d69`. Postmerge candidate/rooms/admin-mode focus:
**20 passed**, 20.2s, seed `49005`. Candidate-only lobby copy now describes the
incomplete candidate and its actual availability. The private browser's spare
food row moved to y=-300 to keep delayed southward input from accidentally
intercepting its separate lane; this changes only bounded test geometry, never
mass or outcomes.

The scheduled-terminal regression exposed a shared read race: a Channel authorization
read can see `running`, queue behind the finite tick, then receive the Session's
normal exit before reading its already-saved outcome. Runtime snapshot/subscribe
reads now perform one fresh authorization and durable terminal read after that
specific unavailable call. A failed queued read whose fresh row is still running stays unavailable. A genuinely
absent runtime retains its previous interrupted view only after the fresh read
confirms no durable terminal decision. Revoked/foreign sessions do not receive a result. There is no retry loop, relaunch, settlement
trigger or manufactured outcome. The browser independently observed the same
missing terminal despite an ordinarily settled genuine score1/0 match.

Root review found the adjacent authorize→PID-lookup window: a normal Session can
stop after a cached `running` read but before the registry lookup. That branch now
uses the same one-time fresh authorized durable read. An initial change returned
unavailable for genuine unfinished supervisor restarts and correctly failed the
existing preservation test (**34/35**, seed `49013`); its original interrupted
fallback is retained after the fresh row is confirmed still running. Final focus:
**35 passed**, 28.0s, seed `49014`. The exact second nanosecond interleaving is a
static-review fix, not separately forced at the public seam; no timing hook or
manufactured result was added to claim otherwise.

## Final assembled local acceptance

Merged client `969d4add75e53cf3019c1c4ae5a63be616d5a876` without conflicts as
`36d982f5ad9b30eef2855cc3f5ec66001bcfe91e`; [client evidence](issue-49-client.md).
Current integration `32021d8` was already included. The following final checks ran
on that stable assembled code revision, with no production-file edits during the
browser servers:

- `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec46_49 bin/mix-local compile --warnings-as-errors`
  followed by `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_49 bin/mix-local test --cover`:
  **596 passed**, 257.0s, seed `409796`, exit 0, **89.48%** total coverage against
  the existing 80% minimum. Log `/tmp/jm-spec46-issue49-final-coverage.log`; local
  HTML `cover/`. Snake 94.69%, SnakeProfile 90.63%, SnakePreview/Contracts 100%,
  GameRuntime 91.94%, Session 94.78%, Rooms 94.22%, Settlements 96.97%.
- Native Node 24.16.0, `node --test --experimental-test-coverage assets/js/snake/*.test.ts`:
  **10 passed**, measured **80.36% lines / 89.57% branches / 86.36% functions**.
  `node --test test/benchmark/protocol.test.mjs`: **6 passed**. Logs
  `/tmp/jm-spec46-issue49-final-node.log` and
  `/tmp/jm-spec46-issue49-final-protocol.log`.
- Guarded Playwright candidate `test/e2e/snake.spec.ts`: **1 passed**, 53.8s
  (2.1m with harness). Log `/tmp/jm-spec46-issue49-final-snake-browser.log`.
  Authenticated desktop and 390×844 touch contexts discover the preview, fund
  whole 200, reserve quoted 100, start two real players, draw the original Canvas,
  send native bounded steering, collect genuine mass, reload/resume sequence,
  advance the private atomic clock once by the full 300000 ms, and observe ordinary
  automatic saved terminal/settlement, 120/50 prizes, fee 30, net 20/-50, wallet 220/150
  and one settlement movement each. No manual outcome or settlement call is used
  by this browser. The safe Canvas-only client artifact was independently viewed;
  no credential-bearing page screenshot or frame-rate measurement is claimed.
- Guarded existing fixture `game.spec.ts` plus `settlement.spec.ts`: **6 passed**,
  4.3m. Log `/tmp/jm-spec46-issue49-final-fixture-browser.log`. Covers replay and
  reconnect without another charge, finite saved outcome reload, bounded fragmented
  messages, normal automatic once-only settlement/results/wallet, exact historical
  fractional tie conditions and pre-start cancellation/release.
- Final development and test `compile --warnings-as-errors`,
  `format --check-formatted`, `bash -n bin/e2e-mix`, task-diff and working-tree
  `git diff --check`: **passed**, log `/tmp/jm-spec46-issue49-final-checks.log`.
  Existing esbuild assets were built by both guarded browser harness runs. No
  dependency, standalone TypeScript checker or JavaScript lint runner was added;
  bundling is not represented as semantic type checking.

ExUnit still emits its unmatched-file loader warning for the intentionally
explicitly loaded `test/e2e/support/snake_harness.ex`. Renaming `.exs` to `.ex`
did **not** remove that warning. It is runner noise, distinct from the successful
compiler warnings-as-errors checks; no test-loader configuration or additional
machinery was added merely to suppress it. Expected negative ledger/email/recovery
cases also log their exercised failures; the full run exits 0 with 596 passes.

Coverage remains incomplete: defensive/error branches are uncovered; client mount
has 68.49% lines and renderer 39.62% under Node, with actual DOM/Canvas drawing covered
by the browser journey without a combined browser/Node coverage percentage. The
second authorize→registry timing window is reviewed but not independently forced.
No unsupported collision, boost, advanced controls, Práctica, large-roster,
production/staging, twelve-player workload, FPS/latency or target release acceptance
is claimed.

The ExUnit database partition is `spec46_49`; both assembled browser runs use owned
`juegamuchachon_e2e_spec46_49` on 4149 with fake mail and no external base URL. The
candidate run selects only `E2E_SNAKE_PREVIEW=1`; the preserved fixture run selects
only `E2E_INTERNAL_FIXTURE=1`. Private clock replacement uses atomic rename, never
a shortened saved duration. No deployment, SMTP or real cash was enabled.

Root's independent pre-review at assembled `36d982f` found no blocking code,
security or scope finding; its evidence-warning correction is included above.
Local worker acceptance is satisfied. **Fresh coordinator integration/merger
acceptance remains the next action** before #49 unlocks its dependents. The parent
primitive and later staging acceptance are still incomplete; publication/main
merge require their separate authorization.
