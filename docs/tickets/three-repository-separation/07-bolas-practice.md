## Parent

Part of [#148 — Separate Phoenix, web design and Pixi games into three private versioned repositories](https://github.com/loldlm1/juegamuchachon/issues/148).

## What to build

Let a player run ¡Qué Bolas! solo Práctica locally from the private games project using its upstream presentation and all bundled resources as the initial development starting point, while preserving the existing selected practice mechanics. Deliver the actual playable source, complete imported resource set, finite restart/exit lifecycle and versioned handoff. This games-only slice needs no completed Rebulú adaptation and does not replace the active Phoenix client yet.

The owner explicitly amended this ticket to match Rebulú: clone all resources and defer redesign. This replaces the earlier proposed per-asset clearance/replacement blocker for the private local baseline; it does not assert blanket asset permission or authorize deployment.

## Acceptance criteria

- [ ] Clone and retain all bundled Bolas source/resources from the pinned upstream baseline, including artwork, textures, animations, fonts, audio and pipeline inputs. Use the original presentation/resources as the initial private local starting point; do not require selective asset removal, custom replacement artwork or redesign before this ticket can pass. Preserve source lineage, required notices and actual terms/uncertainties without inventing clearance, paid production or outreach authorization.
- [ ] The recognizable upstream scene/loading/animation and original audio foundations display ¡Qué Bolas!, aiming, shots, matching, detachment and powers with usable input and feedback. Later visual/resource redesign is recorded as follow-up work, not implemented as a prerequisite here.
- [ ] Existing finite three-minute practice rules, pressure stages, urgency/freeze, queue/generation, logical group scoring, bounded shot resolution, danger-line loss and accepted-shot/deadline behavior retain independent current expectations. Upstream survival progression or bounce-driven credit does not silently replace them.
- [ ] Local practice needs no live platform services and creates no competitive admission, room use, entries, prizes, saved competitive results or ranking effects. Restart, exit and recoverable startup failure remain usable.
- [ ] Explicit host/mount/dispose behavior isolates presentation from platform auth/routes. Navigation, restart, late shots/effects and exit cannot leak input, ticker, rendering or audio activity; current Spanish feedback, focus and applicable reduced motion remain supported.
- [ ] Runtime exports and the source handoff identify exact collection revision, the complete copied resource baseline and actual runtime inputs, source notices/terms/questions, retained rule identities, entry/assets/lifecycle expectations, actual checks, pending Phoenix adoption and later redesign without sibling-checkout assumptions.
- [ ] Focused existing fixture/client/session/lifecycle checks, the actual source build/type/lint checks and a short local practice browser smoke pass. Record actual coverage/limits without native-capacity claims.
- [ ] Phoenix source, current game availability and active custom Bolas presentation remain unchanged by this games-only ticket. Shared games helpers are integrated through clear ownership, without a false dependency on Rebulú completion.

## Blocked by

- T04 — Establish the private games source and guarded Pixi tooling.
