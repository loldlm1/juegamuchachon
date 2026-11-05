## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 17, 18, 21, 23, 24, 25, 26, 27, 108, 109. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

A player can deliberately accelerate using boost, see earned mass decrease and stop before an unpaid cost, with the authoritative motion and final score reflecting the same decision.

## Acceptance criteria

- [ ] Provide an actual speed increase through the basic desktop/mobile boost action while retaining equal ordinary movement speed and the selected size/growth rules.
- [ ] Use a documented initial versioned speed/cost profile; boost is present in the primitive and is not deferred to the later optimization story.
- [ ] Spend currently held earned mass, remove the spent value rather than creating food, keep score integral/nonnegative and stop when the next cost cannot be paid.
- [ ] Account for short taps, holds, input sampling and accumulated cost consistently so repeated taps or per-update rounding cannot create free boosts.
- [ ] Update body length, score and simple visual feedback consistently with authoritative spending; the client cannot report a paid cost, fabricate acceleration or choose final mass.
- [ ] Respect bounded valid commands and snapshot work, with terminal input unable to change an already final result.
- [ ] Demonstrate earned food → boost → motion/score change → deadline/result through valid public inputs, including low/zero score, rapid taps and sustained holds; verify basic browser press/release behavior.

## Blocked by

- T03 — Complete an isolated snake duel from catalog to wallet result
