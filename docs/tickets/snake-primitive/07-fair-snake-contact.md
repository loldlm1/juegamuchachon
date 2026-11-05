## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 35, 37, 38, 39, 40, 41, 42, 48, 49, 50, 51, 54, 55, 57, 62, 63, 108, 109. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

Players can contest one another's bodies using ordinary motion and boost, with simultaneous contacts producing consistent losses, drops and returns instead of processing-order advantages.

## Acceptance criteria

- [ ] Allow crossing one's own body, apply vulnerable head-versus-other-body collisions and have simultaneous head-to-head contact affect both participants once without size priority.
- [ ] Use authoritative geometry and consistent simultaneous resolution; a snake colliding at an instant does not first collect food from that same instant, and no account iteration order chooses a survivor.
- [ ] Use the completed boundary loss/retention/food/return flow for all contact types, including multiple deaths and collisions near the deadline; no duplicate death, food or pickup value.
- [ ] Prevent ordinary and boosted motion from tunneling through bodies or the Arena boundary while respecting the same accepted command and scoring rules.
- [ ] Treat protected snakes as harmless/nonblocking and unable to collect or be harmed; retain safe placement, retained-size correspondence and bounded protection expiry.
- [ ] Keep food/drop accounting exact, avoid extra kill rewards and preserve state/work/message bounds under repeated dense contact.
- [ ] Prove self-crossing, hostile body contact, mutual/multiple simultaneous contacts, boost tunneling, protected overlaps and contact-at-deadline through valid game inputs; include focused visual feedback without adding polished assets.

## Blocked by

- T05 — Use boost as a visible earned-mass tradeoff
- T06 — Recover from boundary collisions with timed retention and protected return
