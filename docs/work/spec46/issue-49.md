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
Its saved contract, outcome and receipt retain game/release identity. Only the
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
| Authenticated discovery → quote → idempotent reservation/locked roster → Channel steering → actual food/growth → finite saved outcome → normal settlement/results/wallet | `snake_duel_journey_test.exs` | Seed `49001`: **0/4 passed**, absent Serpientes catalog and missing private opener (intended RED). Initial import collision was fixed before that valid run and is not RED evidence. After implementation: **4 passed**, 9.7s, same seed. Genuine scores 1/0 pay 120/50; 1/1 and 0/0 pay 85/85; fee30 once. Foreign result access and production/staging denial covered. |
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
**589 passed**, seed `731904`, **89.33%** total coverage (80% minimum), exit0.
Log: `/tmp/jm-spec46-issue49-coverage.log`; local generated HTML: `cover/`.
It reported an unmatched helper suffix warning; the private browser helper was
renamed from `.exs` to `.ex` and the harness references updated. The final combined
run after integration/client assembly remains pending.

Root independently reviewed backend commit `2051553` (Snake/Profile, migration,
private initialization and clock seam) and found no blocking correctness/security
finding for this bounded slice. Fresh assembled merger review remains required.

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

## Pending assembled acceptance

Backend stage is locally green. The isolated TypeScript Canvas client, focused
browser journey, final affected suite, full measured coverage, independent review
and merge of current integration remain pending. No browser, full-coverage,
staging, performance, release or whole-spec acceptance is claimed here yet.
