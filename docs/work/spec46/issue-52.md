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
- `/tmp/jm52-green4.log`: six public journeys and six mathematical/geometry
  supplements pass, 24.6s: early/middle/late/repeated/odd/zero, exact collectible
  collision value, steering, food ordering, unfinished late return through final
  settlement, retention checkpoints/neighbors, all-count maximum return geometry,
  deadline spent-boost loss, preservation and natural-only replenishment.
- `/tmp/jm52-client-red.log`: three intended client failures (new rule parsing,
  return discontinuity, exact bundle/protection drawing). Same three pass in
  `/tmp/jm52-client-green.log`.
- `/tmp/jm52-expiry-red.log`: simultaneous protected expiry is unsafe, **6/7**.
  The corrected placement observes current mutually expiring positions; same
  target GREEN in `/tmp/jm52-expiry-green.log` **7 passed**, 1.8s.
- `/tmp/jm52-node.log`: **18 tests passed**, **92.73% lines / 91.59% branches /
  89.61% functions**. Protocol, controls, renderer and transport have 100% lines;
  mount remains 67.57%. Browser execution is not combined into a fabricated
  coverage percentage.
- `/tmp/jm52-browser1.log`: **one browser passed**, 40.4s (1.7m with harness).
  Actual catalog/quoted entry, desktop/mobile clients, nine natural points,
  loss nine, collision food four, steerable two-second protection, continued
  play and the existing unchunked five-minute terminal/result transition.
  No page errors. Owned DB `juegamuchachon_e2e_spec46_52`, port 4152, fake mail.

Refactoring while green adds one component scan before a single bounded DFS and
short straight placements before the lattice fallback. Every lattice edge is
18 units, sampled into four exact 4.5-unit segments; only the final tail segment
is partial. Corners therefore do not shorten the body or invalidate the existing
point bound. No extra TDD checkpoint series was selected.

`/tmp/jm52-green5.log` verifies the refactored whole focused target: **13 passed**, 27.1s.

Final full coverage, fresh migration validation, latest integration merge and
verification are in progress. Local ticket acceptance remains with the coordinator;
real twelve-player staging evidence remains #59 and is not claimed here.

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
reachable update costs/counts/bytes without identifiers. Final measurements and
full verification follow below; no formal performance pass is inferred.
