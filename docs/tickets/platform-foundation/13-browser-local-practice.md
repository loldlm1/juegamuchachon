## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 11, 12, 13, 14, 36, 71, 72, 73. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Provide and verify the browser-local practice integration through a protected fixture, so an eligible player can start/reset/exit a practice run without creating server-side gameplay or financial activity.

## Acceptance criteria

- [ ] Require the normal confirmed account and published-mode eligibility for platform-launched practice; keep the actual first game's public card unavailable until its separate integration exists.
- [ ] Define a small start/input/view-state/completion/error/reset/dispose contract and use a browser-local fixture, with all bots/simulation on the player's device.
- [ ] Verify no competitive room/process/game subscription, reservation, balance movement, ranking or authoritative result is created by practice, including forged local completion/winner messages.
- [ ] Contain ordinary errors and clean up bounded work/listeners on exit/reset, using a worker or suitable technique without promising immunity from every browser/device failure.
- [ ] Allow expected page/authentication/static-asset traffic; avoid describing practice as literally zero infrastructure use.
- [ ] Render Spanish controls/errors, validate integration-message identity/shape/size and leave actual game mechanics out of the fixture.
- [ ] Keep fixtures unavailable in production for all roles; test browser start/reset/failure/cleanup and compare existing wallet/participation state before and after practice.

## Blocked by

- T06: Join and leave a quoted Sala with an atomic Entrada reservation
