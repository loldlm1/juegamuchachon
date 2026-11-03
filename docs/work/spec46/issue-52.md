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
