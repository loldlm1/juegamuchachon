## Parent

[Visual identity package specification #64](https://github.com/loldlm1/juegamuchachon/issues/64).

Source user stories: 51–52, 57, 61, 68–72, 89–101. Inherits the parent specification, glossary, current ADRs and confirmed standalone-browser testing seam. Draft for breakdown approval; no child issue has been created.

## What to build

Let a reviewer navigate from the approved catalog into room selection, inspect conditions before a reservation, and follow the proposed lobby through waiting, readiness, rejoin or cancellation. Deliver the room artwork/components, accurate Spanish copy and observable state transitions together inside the local bundle, using synthetic data only.

## Acceptance criteria

- [ ] Reuse the approved shared identity and catalog entry point; complete available, full, unavailable and no-rooms specimens with clear feedback and next actions.
- [ ] Show entrada, commission and relevant offered match conditions before the simulated reservation action. Keep selecting a room distinct from reserving an entrada and place; the actual reservation label/explanation must make its effect understandable.
- [ ] Represent available versus reserved chapitas separately using internally consistent synthetic examples. No demonstration changes a real balance, participation or offered condition.
- [ ] Demonstrate before-reservation, reserved/waiting, ready/countdown, started/rejoin, cancellation and released-reservation states through usable local controls. Preserve the distinction between releasing a reservation, refunding a committed entrada and receiving a premio.
- [ ] Give each meaningful loading, empty, error, unavailable, partial and success state a clear explanation and supported next action, or record why it does not apply. Do not create new room behavior to make a mockup transition convenient.
- [ ] Extend the canonical copy, family/state, component and asset inventories. Use warm Spanish while preserving that competitive time continues and disconnecting does not automatically pause/refund a match.
- [ ] Show portrait, landscape, desktop and narrow-width rendered evidence with long room/participant content, keyboard/focus flow, accessible condition/status labels, usable touch targets and readable contrast/non-color signals.
- [ ] Verify navigation and state demonstrations through the confirmed Playwright/Chromium local-bundle seam, with local asset delivery and no unexpected browser errors. The gameplay destination may remain a clearly identified not-yet-completed local specimen until the competition slice is integrated.
- [ ] Leave application routes, room admission, mail, accounts, financial rules and game releases untouched. Shared component overlap with other tickets is coordination, not an additional prerequisite.

## Blocked by

- T01 — Approve the platform identity through a working welcome/catalog.
