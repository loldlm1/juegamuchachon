## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 73, 74. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Turn a waiting Sala into a started Partida under the agreed readiness/timer policy, freezing the roster and committing reserved Entradas once with observable player feedback.

## Acceptance criteria

- [ ] Start a 180-second countdown only once at least two participants are connected; a lone ready participant never starts a match.
- [ ] Every waiting-Sala admission/re-admission begins unready; later joins do not extend the deadline and falling below two resets it.
- [ ] With at least two participants, start immediately when everyone is Listo or the room is full, otherwise at expiry including unready participants.
- [ ] Make joining/start conditions clear in Spanish; Ready accelerates the start and is not a separate payment-consent requirement.
- [ ] Freeze the roster and commit each Entrada once under racing ready/timer/join/leave events; a racing request receives one consistent admitted/rejected/released outcome.
- [ ] Release seat/reservation on a before-start disconnect; reject new entrants or replacements after start.
- [ ] Use a controllable clock and the protected fixture to verify all transitions, minimum/full boundaries, UI countdown/status and duplicate start/commit attempts without slow real-time sleeps.

## Blocked by

- T06: Join and leave a quoted Sala with an atomic Entrada reservation
