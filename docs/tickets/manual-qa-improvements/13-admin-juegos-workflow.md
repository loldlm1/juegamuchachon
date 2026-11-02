## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 61, 71, 72, 73. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Make Juegos and the existing room/mode settings easy to find and use without changing the platform's operating rules.

## Acceptance criteria

- [ ] Provide a clear Juegos section and discoverable existing controls for room capacity, entry, configured fee/rules and competition/practice availability.
- [ ] Preserve existing validated capacity bounds, future-offer settings, quoted waiting conditions and published start rules; no new capacity or game-code publishing is introduced.
- [ ] Retain normal mode disablement/draining, waiting-room cancellation/reservation release where required, and protection of active commitments.
- [ ] Require existing administrator role/MFA protection and connected-event rechecks, including rejected malformed or revoked requests.
- [ ] Do not add winner/award overrides, arbitrary balance edits or a dedicated administrative action-history system.
- [ ] Demonstrate settings navigation and safe changes through authorized public/browser journeys, with focused future-offer, draining and negative authorization regressions.

## Blocked by

None (can start immediately).

