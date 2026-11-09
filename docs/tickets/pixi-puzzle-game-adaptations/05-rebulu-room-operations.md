## Parent

Part of [#117 — Pixi puzzle-game adaptations](https://github.com/loldlm1/juegamuchachon/issues/117).

## What to build

Make Rebulú's actual two-to-six-player waiting rooms, automatic starts, administrator allocation and replacement offers work coherently through the existing platform boundaries. Keep saved terms and exact participant-count finances intact as players arrive, leave and race a start. All accepted constraints of the parent apply.

## Acceptance criteria

- [ ] Every new game-room offer enforces two connected participants to start and a maximum of six admitted accounts. A seventh is rejected, duplicate tabs do not add a seat and one account cannot hold competitive participation elsewhere; browsing and local Práctica do not consume places. Historical twelve-player contracts/readers retain their original meaning.
- [ ] The actual Rebulú lobby handles rosters of two, three, four, five and six: the second connected player begins one visible 60-second countdown, later joins/Listo changes do not extend it, dropping below two clears it and returning to two begins a fresh 60 seconds.
- [ ] Early readiness starts only when every retained admission is connected and Listo; six connected players start regardless of Listo. Six reservations alone are insufficient. At the deadline, two-to-six currently connected players start regardless of Listo; an unconnected reservation cannot prolong the deadline.
- [ ] Join, leave, connection, readiness, deadline and start races are resolved atomically. Start releases unconnected holds, commits only the connected frozen roster once and rejects late entry; waiting leave releases its reservation, while started disconnection preserves participation rather than replacing a player or refunding automatically.
- [ ] Administration exposes independent per-game allocations initially two and an aggregate allowance initially four, constrained by a separately configured server/operator ceiling. Invalid or conflicting changes are rejected or explained clearly; an increase is not silently advertised as available behind a lower aggregate gate, and no room-count expansion bypasses six seats per room.
- [ ] New settings apply to future offers without repricing offered, running or historical conditions. Incompatible older waiting offers drain or cancel with reservations released; supported saved contracts/results remain readable. Four rooms/twenty-four places are the initial allocation rather than a permanent ceiling on accounts or all online visitors.
- [ ] A bounded automatic responsibility replenishes offers only after settlement or cancellation actually releases capacity. Pending settlement still occupies capacity; replacements obey enabled modes, disabled/draining state, per-game allocation, aggregate locks and the operator ceiling, with no overlapping replacement, waiting queue or permanent-world room.
- [ ] Actual Rebulú roster-count checks confirm committed entries, pot, once-only fee, adaptive positive prizes and exact signed nets for two through six participants under saved terms. Include six distinct-score prizes 124, 109, 96, 81, 60 and 40 from entries of 100, plus tie/rounding preservation and settings-change isolation.
- [ ] Focused existing readiness/concurrency/admin seams exercise real Rebulú, including one six-player admission boundary, rejection of a seventh, pending-seat release and replenishment races. Existing guarded fixtures remain prior art rather than proof of the new game. Include short actual lobby feedback and targeted authorization/financial regressions, applicable checks, actual RED/GREEN, measured affected coverage and bounded local evidence; do not claim a sustained twenty-four-player workload.

## Blocked by

- T04 — Play and settle an authoritative Rebulú match.
