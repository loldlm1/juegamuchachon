## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 11, 55, 56, 57, 58. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Let the administrator stop new competitive/practice launches or reduce room capacity, releasing cancelled waiting reservations while current Partidas finish under their quoted rules.

## Acceptance criteria

- [ ] Expose independent competitive and Práctica availability controls through the existing role/MFA-protected admin panel.
- [ ] Reject new affected admissions/launches, cancel excess waiting Salas deterministically and release their reservations without changing already committed match conditions.
- [ ] Allow running Partidas to finish and settle under their original roster/settings, with clear draining/disabled status for users and administrator.
- [ ] Respect the configured capacity after draining instead of ejecting current competitors; prevent races between edits, admission, starting and cancellation.
- [ ] Block new platform practice launches when disabled without claiming remote termination of already downloaded local execution.
- [ ] Keep manual joining and no spectator/automatic-queue behavior; do not introduce administrative audit history.
- [ ] Verify mixed waiting/running rooms, independent modes, held funds, completed settlement and unauthorized/racing operations through public workflows.

## Blocked by

- T14: Edit capacity and future-Sala settings through the admin panel
- T09: Settle a saved result once and explain Premio versus net benefit
- T13: Exercise local Práctica without competitive or wallet effects
