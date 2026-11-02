## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 54, 75, 76. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Run a reproducible off-host fixture workload against staging and deliver measured platform evidence for two twelve-seat Salas plus 26 lobby users, without claiming real-game capacity.

## Acceptance criteria

- [ ] Prepare controlled staging accounts and the protected internal adapter without mass real-email delivery, public fixture administration or any production test-hook availability.
- [ ] Drive 24 active fixture competitors across two rooms plus 26 lobby connections from another machine; no automatic queues, spectators or 50-active-player capacity claim is introduced.
- [ ] Record fixture input/state/snapshot/update settings and duration alongside measured server tick/update processing time, latency/overruns where applicable, CPU/steal, memory, queue growth, traffic, PostgreSQL timing and user-visible behavior.
- [ ] Include reconnect churn, admission boundaries and simultaneous match endings/settlement, verifying no duplicate financial effects or overcapacity.
- [ ] Use intended production-equivalent resource limits in a scheduled staging test window; do not start production to perform the test or run the load generator on the VPS.
- [ ] Report measured results, headroom, bottlenecks and unavailable checks honestly; do not enable higher admin room capacity merely because its field is editable.
- [ ] Label this platform/internal-fixture evidence only and require rerunning representative capacity acceptance once the separately designed real game exists.

## Blocked by

- T09: Settle a saved result once and explain Premio versus net benefit
- T16: Deploy a protected immutable release to staging only
