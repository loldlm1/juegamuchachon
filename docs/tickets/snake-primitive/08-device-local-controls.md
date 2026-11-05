## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 13, 15, 16, 91, 92, 93, 94, 95. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

Desktop and phone players can steer and boost comfortably, configure the agreed controls from the lobby, and retain usable preferences on their own device.

## Acceptance criteria

- [ ] Provide usable desktop steering/boost and representative touch steering/boost with readable primitive control feedback.
- [ ] Allow desktop key/button rebinding and mobile joystick handedness plus boost-button placement; do not add cross-device synchronization or a general layout editor.
- [ ] Persist preferences per browser/device and recover usable defaults for missing, invalid, conflicting or unavailable local storage.
- [ ] Offer editing from the lobby and reusable control configuration suitable for Práctica, without adding a live-match settings editor or pausing a shared Partida.
- [ ] Changing a binding, losing focus or cancelling a touch releases the previous held action; resizing/reloading must not leave boost stuck.
- [ ] Keep local preferences unable to change authoritative costs, ordinary speed, financial conditions or another player's controls.
- [ ] Demonstrate default play, remapping, handedness/placement, persistence, fallback and input cancellation through the actual desktop/mobile browser game, with the existing public-boundary checks retained.

## Blocked by

- T05 — Use boost as a visible earned-mass tradeoff
