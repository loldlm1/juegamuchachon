# Boundary comeback (#52 / T06)

Implements [ticket #52](https://github.com/loldlm1/juegamuchachon/issues/52) under
[spec #46](../../specs/snake-primitive.md). Review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`; worker starts at `416a7a4`.
Game release stays **0.1.0**. New immutable `snake-comeback-rules-v1` /
`snake-comeback-v1` conditions preserve the fixed duel and adaptive-boost readers,
runtime, payout and snapshots. No mutable settings path, external publication,
deployment, release or money activation is introduced.

The public journey uses ordinary HTTP funding/admission, readiness LiveView,
authenticated Channel ingress, public runtime steering/time, saved outcome and
ordinary settlement/result. Accelerated controlled-time loops call the same
public authenticated `GameRuntime.input`, retaining the 20/game-second limit;
the real Channel's independent 60/wall-second ingress limit stays intact.
Private initialization selects natural-food geometry/RNG only, never mass,
time, winners or outcomes. A separate real desktop/mobile browser checks actual
Channel commands and feedback. Sandbox journeys are not PostgreSQL race evidence.

The saved defaults add two-second steerable protection, an 18-unit return lattice
and 4.5-unit body samples. Exact integer retention is `floor(M*A/(10D))`, where
`A=0` through `5t<=D`, `A=10t-2D` through `5t<=4D`, and `A=5t+2D` thereafter.
`M` is current earned mass after already prepaid boost expenditure. Loss is
`M-retained`; one exact-value bundle receives `floor(loss/2)` and the remainder
is deleted. Starter size and kill points never enter this accounting. Already
paid boost credit survives; the held action releases on collision and protection
uses ordinary motion. Supply, input sequence, start and deadline never reset.

Boundary loss resolves before food in that update, including at the deadline.
Protected actors cannot collect or lose; boundary containment and expiry placement
cost no mass and never extend immunity. Return bodies have exact polyline length
`48+4*retained`. Ordinary short straight safe paths are tried first; the bounded
lattice fallback avoids rival heads and places its own head clear of rival bodies.
Body/body crossings are harmless. Expiring actors use updated mutual placements;
no extra inactive stage or permanent protection exists. Real head/body contacts
remain #53, which can reuse these safe/protected predicates.

Actual ECC RED/GREEN evidence:

- `/tmp/jm52-red.log`: four new public tests execute and fail on the missing
  `Rooms.open_snake_comeback_room/1`, the intended absent behavior.
- `/tmp/jm52-green3.log`: the same four public tests pass, 18.6s.
- `/tmp/jm52-client-red.log`: three intended client failures (new rule parsing,
  return discontinuity, exact bundle/protection drawing). Same three pass in
  `/tmp/jm52-client-green.log`.
- `/tmp/jm52-expiry-red.log`: simultaneous protected expiry is unsafe, **6/7**.
  The corrected placement observes current mutually expiring positions; same
  target GREEN in `/tmp/jm52-expiry-green.log` **7 passed**, 1.8s.
- `/tmp/jm52-node-final.log`: **18 tests passed**, **92.73% lines / 91.67% branches /
  89.61% functions**. Protocol, controls, renderer and transport have 100% lines;
  mount remains 67.57%. Browser execution is not combined into a fabricated
  coverage percentage.
- `/tmp/jm52-browser-final.log`: **one browser passed**, 2.2m including the harness.
  Actual catalog/quoted entry, desktop/mobile clients, nine natural points,
  loss nine, collision food four, steerable two-second protection, continued
  play and the existing unchunked five-minute terminal/result transition.
  No page errors. Owned DB `juegamuchachon_e2e_spec46_52`, port 4152, fake mail.

Refactoring while green adds one component scan before a single bounded DFS and
short straight placements before the lattice fallback. Every lattice edge is
18 units, sampled into four exact 4.5-unit segments; only the final tail segment
is partial. Corners therefore do not shorten the body or invalidate the existing
point bound. No extra TDD checkpoint series was selected.

Final verification is complete for independent local review. Implementation
commits `7522643` and `0cad012` include a clean merge of integration `05b5812`
at `b055e2f`. The coordinator still owns ticket acceptance; real twelve-player
staging and complete primitive acceptance remain #59.

- `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_52 bin/mix-local test --cover`:
  **644 passed, 89.99%**, 530.3s, exit 0; `/tmp/jm52-full-cover-final.log`.
  Snake **96.88%**, SnakeComeback **97.79%**, SnakeComebackProfile **78.57%**.
  The configured global 80% threshold passes; the new profile's defensive
  malformed/unsupported fallbacks remain a measured module-level gap. This full
  run covers runtime revision `0cad012`, before the final SQL-only guard below.
- Independent SQL review found nullable `CHECK` equality admitting NULL releases.
  Actual PostgreSQL RED: **1/3**, both adaptive/comeback NULL rows inserted;
  the historical fixture NULL release passed (`/tmp/jm52-null-release-red.log`).
  Migration 030000 now reapplies a shared outer Snake release nonnull invariant
  around the previous/new OR branches, and its new branch is explicitly nonnull.
  #57 applies the same outer guard, so either development migration order retains
  it. The optional future duration column is inspected before enforcing NULL for
  this immutable historical variant; older exact conditions remain preserved.
- After dropping/recreating only the owned test DB, the corrected migration and
  **50 affected tests passed**, 152.3s, exit 0 (`/tmp/jm52-postguard-final.log`):
  real PostgreSQL NULL rejection/fixture compatibility plus every adaptive count,
  fees/ties, duel, boost, public comeback and geometry/accounting cases. No claim
  is made that the earlier full run included this newly found SQL case.
- Development/test warnings-as-errors compilation, assets build, formatter,
  Git whitespace and shell syntax pass. Existing Node coverage and the focused
  browser pass are recorded above; no separate semantic TS/lint runner exists.
  Scoped security review found no new unsafe input dispatch, credential exposure,
  raw user SQL, private account snapshot data or direct financial path. Expected
  negative mail/ledger diagnostics and the existing private harness-loader warning
  remain distinct from failures. Browser/Node timings are not server latency.
- One earlier full run and a focus process were stopped before final validation
  after the pickup refinement; the focus was still compiling. Their interrupted
  output is not PASS evidence. The final complete full and postguard suites ran
  serially. No extra TDD checkpoint series was selected.

Resource derivation (default 300 seconds; later configured durations are bounded
30–300 by #57): for locked N, `R=400*sqrt(N/2)` and natural issuance
`I<=20N+floor(N*t/1000)<=320N`. If current natural food is F, held mass M,
collision food C and boost expenditure B, conservation gives
`F+M+C+B+deleted=I`. Each collision deletes at least as much mass as it drops,
so `F+M+2C+B<=I`. Thus collision value and bundle count are at most `floor(I/2)`;
with the 20N natural target, total food objects are at most **170N** (2,040 for
N=12). One collision creates one bundle; cumulative created bundles are at most
deleted mass, so IDs remain below `2*320N`. No cap erases food or clamps scores.
The client checks kinds, exact values and the stronger conservation inequality.
`/tmp/jm52-conservation-red.log` confirms a snapshot satisfying only the weaker
sum check was initially accepted; the final Node suite rejects it.

For ordinary or returned geometry, each full segment is at least 4.5 units,
with one partial final tail. Player point count is at most
`ceil((48+4M)/4.5)+2`; total is at most `14N+ceil(4*320N/4.5)` (3,582 at N=12).
Normal pickups can grow towards that length; return restores its full exact
length immediately. Maximum returned length is 1,840 for N=2 and 10,800 for
N=12. A loose JSON bound using 40 bytes/body point, 112 bytes/food and 16KiB
player/envelope allowance is below 400KiB, including worst conservative combined
bounds. Snapshots omit private account data. The existing transport caps,
subscriber mailbox bound, sequence limit and finite 6,000 ticks remain intact.

Lattice feasibility includes both blocked cells and disconnected pockets.
Let `h=18`, `b=floor((R/sqrt(2)-9)/h)` and `G=(2b+1)^2`. Each head-blocked
cell's whole square lies inside its head's expanded disc of radius
`rh=34+h/sqrt(2)`. A blocked eight-neighbor separating chain therefore belongs
to one connected expanded-disc cluster, even at touching corners. Its diameter
is at most `2rh*(N-1)`, less than the square side for every supported N, so it
cannot join opposite borders. Interior holes and same/adjacent-border pockets
lie inside that cluster's bounding box (the latter box contains the corner).
For k discs, a center spanning tree has length at most `2rh*(k-1)`; attach four
extreme disc points for at most `4rh` more. Coordinate projection spans obey
`W^2+H^2<=tree_length^2`, giving box area at most `2rh^2*(k+1)^2`. Summing
clusters is bounded by `2rh^2*N^2`. Excluding these complete boxes leaves only
the main free component. This deliberately counts head discs and pockets,
correcting the earlier draft that bounded pockets alone.

An opponent body's forbidden starting cells fit a tube of radius
`rb=18+h/sqrt(2)`. Other total length is at most `48(N-1)+1280N`; its expanded
tube area is at most `2rb*length+pi*rb^2*(N-1)`. Round excluded cell counts up.
The following conservative counts leave a clear starting cell in the main
component. Body routes may cross other bodies, so route capacity uses the main
component *before* subtracting body tubes.

| N | G | Clear main starts | Main route cells | Max return edges |
|---|---:|---:|---:|---:|
| 2 | 961 | 403 | 907 | 103 |
| 3 | 1369 | 482 | 1247 | 152 |
| 4 | 1849 | 607 | 1633 | 202 |
| 5 | 2401 | 777 | 2064 | 252 |
| 6 | 2809 | 774 | 2323 | 302 |
| 7 | 3249 | 778 | 2588 | 352 |
| 8 | 3721 | 787 | 2858 | 401 |
| 9 | 4225 | 801 | 3133 | 451 |
| 10 | 4761 | 820 | 3413 | 501 |
| 11 | 5329 | 844 | 3698 | 551 |
| 12 | 5625 | 569 | 3684 | 600 |

One component scan and a single DFS generate up to `2(V-1)` edges, ample in
all counts. Each edge is used at most twice, preserving visible geometry rather
than repeatedly winding one point. Grid filtering costs `O(NG)`, component work
`O(G)`, candidate sorting `O(G log G)`, and body indexing/querying `O(S+G)`
for admitted body points S. Every segment is at most 7.5 units and indexed in
at most four 36-unit cells; start queries inspect nine cells. Worst per-tick food
work is at most `12*2040` candidate checks, now with swept item/head bounding
boxes before exact segment distance. Delayed catch-up remains at most 6,000
steps. These are finite work bounds, not a formal latency or staging claim.

The initial 3,600-unit-collision-object synthetic workload deliberately exceeds
the reachable collision budget; it remains an over-budget preservation/work
stress, never acceptance evidence of attainable gameplay. It took 80,610µs
before the swept-box refinement, concurrently with coverage. A maximum retained
12-player lattice return took 134,407µs (2,401 body points); the over-budget
snapshot was 217,913 bytes. A separate budget-conserving combined workload uses
1,800 collision points and 228 natural points before the last replacement,
ending with 240 natural points and `F+2C=3840`. Public journeys also record actual
reachable update costs/counts/bytes without identifiers. Final local samples
(`/tmp/jm52-resource-final.log`, `ERL_FLAGS='+S 4:4'`, concurrent focused checks)
were **98,444µs** for the maximum retained return, **5,091µs** for the over-budget
food update, and **3,918µs / 124,712 bytes** for the budget-conserving 2,040-item
snapshot. A separate synthetic case putting all twelve heads inside every food
candidate box performed 24,336 comparisons in **77,184µs**
(`/tmp/jm52-resource-candidates.log`). That is not a twelve-player public journey
or staging baseline; both it and maximum lattice placement exceed the 50ms
simulation cadence. These transient extreme costs are an explicit limitation,
not a formal latency pass or an undisclosed clock pause. Actual two-player public
boundary updates in the full run measured **430–519µs**, with 38–42 food items,
24–29 body points and 3,294–3,628-byte snapshots. Those timings include local
`GameRuntime.advance` processing, not browser frames or network RTT.

Next: the coordinator's fresh independent merger verifies this branch and the
shared migration composition with #57. #53 owns real head/body contact; #59 owns
the identifiable real twelve-player staging workload and acceptance. No release,
deployment, main merge, SMTP, cash activation or full primitive readiness is claimed.
