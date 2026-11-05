## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 28, 29, 30, 31, 33, 34, 35, 36, 40, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 62, 63, 108. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

Crossing the Arena boundary produces the complete selected loss, collision food and protected Reaparición cycle, allowing the same player to continue and finish with the correct remaining mass.

## Acceptance criteria

- [ ] Fix circular Arena dimensions from the locked starting count and retain them through the match; preserve the 20N natural target, maximum N replacement points/second, zero-start supply budget and value accounting.
- [ ] Apply the parent's exact elapsed-fraction retention curve to immediately preceding earned mass, rounded down; zero mass stays zero, repeated deaths compound losses and starter size is excluded.
- [ ] Convert floor(half of actually lost earned mass) into collectible collision food, remove the rest and add no kill points. Bundles preserve exact integer value, remain in bounds and do not expire or erase overflow silently.
- [ ] Restore starter body plus retained mass at a suitable bounded safe spawn, with size corresponding to score and two seconds of protection without an extra inactive stage.
- [ ] Allow steering while protected but prevent collection, blocking and harm in both directions; use a finite safe transition out of protection without granting permanent immunity.
- [ ] Show understandable loss, food value, protection and return feedback with simple primitive graphics; no additional Entrada or room-wide pause is introduced.
- [ ] Respect the match deadline: a resolved loss counts even if return cannot finish, no return extends play and no post-deadline food changes final ranking.
- [ ] Derive practical limits for mass, body geometry, bundles, per-update work and snapshot size from the supply/geometry; do not clamp legitimate score or duplicate food to satisfy a cap.
- [ ] Demonstrate early/mid/late and repeated boundary collisions, odd/zero mass, protected interactions and deadline endings through real public game journeys with controlled private time/initialization and focused browser feedback.

## Blocked by

- T03 — Complete an isolated snake duel from catalog to wallet result
