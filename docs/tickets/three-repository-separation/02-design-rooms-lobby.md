## Parent

Part of [#148 — Separate Phoenix, web design and Pixi games into three private versioned repositories](https://github.com/loldlm1/juegamuchachon/issues/148).

## What to build

Let a reviewer move from selected game information through room conditions and a named lobby in the private design preview. Supply transferable room/lobby presentation and its source handoff using fixtures that retain the existing Partida meanings. This ticket changes design only; it does not implement admission or touch Phoenix.

## Acceptance criteria

- [ ] The source project's actual shared shell and HEEx components support room selection, condition inspection, reservation examples and a named lobby without another UI framework or duplicated editable primitives.
- [ ] Fixtures distinguish available/full/closed offers, waiting/started participation, connection/readiness, countdown, stale/error recovery and relevant leave/rejoin states. Reading conditions remains distinct from Reservar and Listo; demonstrations do not claim actual admission or real participants.
- [ ] Entrada, commission, duration, capacity, saved conditions and reserved/committed/released balances retain current backend meanings. No new room policy, capacity, payout rule or synthetic admission engine is introduced.
- [ ] Any game area is an inert placeholder or selected presentation reference. Actual game scenes, in-game HUDs, authoritative state and administrator controls remain outside design.
- [ ] Long public names and Spanish conditions remain usable in narrow/wide layouts, with keyboard/focus and applicable reduced motion. Navigation and component mount/disposal work in the fixture preview.
- [ ] The source handoff records the exact revision, expected current data/events and missing or mismatched interfaces honestly. Old synthetic design proposals do not become new backend requirements; correct source presentation or record necessary counterpart work.
- [ ] Compilation/build, applicable type checks and a short affected room/lobby browser smoke pass. Actual services, financial mutations and Phoenix code are not exercised or changed by this design-only ticket.

## Blocked by

- T01 — Establish private design source, discovery and account previews.
