## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 53, 54, 56, 58. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Let the MFA-authenticated owner change validated capacity and room-offer settings for future Salas while existing waiting participants retain their quoted conditions.

## Acceptance criteria

- [ ] Provide a small Spanish admin form/view for room-count configuration starting at two and supported 2–12 participant bounds, fixed entry and quoted fee/rule settings.
- [ ] Enforce role/MFA and backend input validation on every action; ordinary accounts and manipulated public requests cannot edit configuration.
- [ ] Apply entry/fee/rule changes only to newly created room offers, preserving existing waiting reservations and running-match conditions.
- [ ] Treat a room-count increase as an operationally validated change rather than proven capacity; reject enabling an unvalidated greater load and do not hardcode two rooms into the engine.
- [ ] Reject publishing an unimplemented game or invalid rule/payout integration; test fixture settings remain private and do not select a real prize policy.
- [ ] Do not add dedicated actor/old/new/reason change history or an audit UI; existing room quotes and financial records remain functional data.
- [ ] Verify future offers, invalid edits, role boundaries and unchanged prior reservations through the admin/public workflows backed by PostgreSQL.

## Blocked by

- T04: Provision the owner and require admin Authenticator codes
- T07: Start a Partida using Listo and the 180-second countdown
