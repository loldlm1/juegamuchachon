## Parent

Part of [#117 — Pixi puzzle-game adaptations](https://github.com/loldlm1/juegamuchachon/issues/117).

## What to build

Complete ¡Qué Bolas!'s selected finite Práctica rules: predictable three-minute pressure, source powers and logical scoring, visible danger/loss and one fixed ending. Establish focused rule examples for its authoritative adaptation while retaining local financial isolation. All accepted constraints of the parent apply.

## Acceptance criteria

- [ ] The visible round runs 3:00 to 0:00 with minute phases at 60 and 120 seconds. Ordinary row descent uses three, 2.5 and two seconds respectively, replacing rather than stacking with the source per-added-row acceleration; existing board, score and powers survive transitions and delayed time advances select the correct phase.
- [ ] Source aiming/shooting, color matching, support detachment and separately triggered sparse-board urgency refill are preserved. Bomb, row-clearer and freeze retain their source generation/use semantics rather than being assumed combo-earned.
- [ ] Freeze pauses only that board's pressure while the common round and phase clocks continue. Each accepted shot or scheduled row captures its applicable phase; every continuation belonging to it retains those conditions across a minute boundary, while newly accepted actions/rows use the new phase.
- [ ] Scoring preserves logical source drop-group assignment and successive ordinary-ball bonuses of ten, twenty and thirty points, so three successive ordinary balls in a fresh group total sixty. Do not flatten the award, assume each shot starts a fresh group or award every destroyed special as an ordinary ball. Confirm awards at logical detachment rather than device-dependent falling/bounce timing.
- [ ] A static/attached ball's lower edge strictly crossing the danger line above the cannon ends the active run. Equality alone and detached falling scoring balls do not trigger loss; the danger line and loss feedback remain clearly visible.
- [ ] Early loss freezes earned points without automatic respawn inside the current run; continuing that run preserves its fixed deadline even when every run has ended. Explicit local Restart or Exit may abandon it at any time, with proper cleanup, and Restart begins a distinct free Práctica. Neither control charges an entry or mutates a competitive clock; an individual loss is not automatically last place or a particular monetary result.
- [ ] At the deadline reject new input and further row advance, but finish only the bounded logical effects of a pre-deadline accepted shot against the final board under its captured conditions. Visual falls/effects may finish without extending time, changing logical group awards or authorizing another shot; work and fallback bounds are finite.
- [ ] Independent deterministic fixtures cover stage intervals, urgency, powers/freeze, captured-phase continuation, source group continuity and special exclusions, attached-versus-falling/equality danger cases, early/all-run loss and immediately-before/at/after expiry. They provide parity expectations for the authoritative game rather than mirroring one reducer.
- [ ] A short actual Pixi/browser check verifies aiming, phase/clock/freeze/danger/loss/ending feedback and local restart/exit, including accessible controls and appropriate reduced motion. Applicable existing focused/build/format checks prove continued no-room/no-money/no-ranking isolation, with actual RED/GREEN, environment, measured affected-module coverage and gaps recorded; no broad native workload or deployment acceptance is claimed.

## Blocked by

- T08 — Play ¡Qué Bolas! solo Práctica.
