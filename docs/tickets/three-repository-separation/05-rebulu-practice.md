## Parent

Part of [#148 — Separate Phoenix, web design and Pixi games into three private versioned repositories](https://github.com/loldlm1/juegamuchachon/issues/148).

## What to build

Let a player run Rebulú solo Práctica locally from the private games project using the upstream presentation and all its bundled resources as the initial development starting point, while preserving the existing selected practice mechanics. Deliver the actual playable source, complete imported resource set, finite restart/exit lifecycle and versioned handoff. This games-only slice does not replace the active Phoenix client yet.

The owner explicitly amended this ticket to clone all resources and defer redesign. This replaces the earlier proposed per-asset clearance/replacement blocker for the private local baseline; it does not assert blanket asset permission or authorize deployment.

## Acceptance criteria

- [ ] Clone and retain all bundled Rebulú source/resources from the pinned upstream baseline, including artwork, textures, animations, fonts, audio and pipeline inputs. Use the original presentation/resources as the initial private local starting point; do not require selective asset removal, custom replacement artwork or redesign before this ticket can pass. Preserve source lineage, required notices and actual terms/uncertainties without inventing clearance, paid production or outreach authorization.
- [ ] The recognizable upstream scene/loading/animation and original sound foundations present the public Rebulú identity, controls and understandable feedback while retaining the existing selected practice rules rather than restoring upstream defaults. Later visual/resource redesign is recorded as follow-up work, not implemented as a prerequisite here.
- [ ] The existing three-minute, minute-stage, scoring, powers, accepted-action continuation and bounded deadboard/deadline behavior remain equivalent to independent current rule expectations. No new mechanics or browser-local copy of platform accounting is introduced.
- [ ] Practice runs without live platform services, competitive admission, room usage, entries, rewards, saved competitive results or ranking effects. Restart and exit remain usable, and failures cannot fall through to a competitive path.
- [ ] An explicit host/mount/dispose interface isolates source presentation from Phoenix session/routes. Async startup, restart, late animation and exit cannot leak or remount input, ticker, rendering or audio resources. Actual input, Spanish feedback, focus and applicable reduced-motion behavior work.
- [ ] Exported source/runtime inputs are reproducible from the recorded collection release/revision and need no sibling checkout. The concise handoff records the complete copied resource baseline and actual runtime inputs, source notices/terms/questions, retained rules identities, entry/assets/lifecycle expectations, actual checks, pending Phoenix adoption and later redesign.
- [ ] Focused existing fixture/client/session/lifecycle checks and a short actual local practice browser smoke pass with applicable source build/type/lint checks. Report actual coverage and gaps; no full-duration/native-capacity claim is made.
- [ ] Phoenix source, its existing game availability and active custom presentation remain unchanged by this games-only ticket. Per-game source correction and authority guidance have one clear owner.

## Blocked by

- T04 — Establish the private games source and guarded Pixi tooling.
