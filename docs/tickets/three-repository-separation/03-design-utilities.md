## Parent

Part of [#148 — Separate Phoenix, web design and Pixi games into three private versioned repositories](https://github.com/loldlm1/juegamuchachon/issues/148).

## What to build

Let a reviewer inspect chapitas/activity, a Partida result and game-scoped rankings through the private design preview. Deliver reusable utility presentation and an exact source handoff while retaining existing account, amount, result and ranking meanings. This ticket changes design only and creates no accounting, settlement or ranking implementation.

## Acceptance criteria

- [ ] Chapitas/activity, result/receipt and ranking examples use the shared native HEEx presentation and connected local navigation, with no copied platform service implementation.
- [ ] Relevant fixtures cover loading, unknown/empty, error, stale/recovered and populated states; distinguish pending, settled and refunded results; and represent ties, losses and partial recovery without describing every prize as positive net gain.
- [ ] Available/reserved/committed balances, whole Entrada/recarga inputs, fractional permitted amounts, simulated nonredeemable funds and bounded history retain current meanings. Visible rows do not imply complete history or derived account totals.
- [ ] Ranking examples preserve game/period/identity scope, signed totals before positive filtering and private own-result behavior. Live provisional Neto is distinct from settled results and accumulated rankings.
- [ ] Existing authorized data shapes inform the presentation. Any historical proposed interface that current Phoenix does not provide is handled truthfully or recorded as counterpart work; this migration does not commission new financial or aggregation behavior.
- [ ] Spanish amount/status copy, realistic long content, narrow/wide layout, keyboard/focus and applicable reduced motion remain usable. No game engine or administrator interface is added.
- [ ] The versioned source handoff identifies components/assets, state/action/data expectations, compatibility, actual checks and pending application adoption. Provenance and source ownership remain intact.
- [ ] Compilation/build, applicable type checks and a short affected utility-page smoke pass without a live database, account mutations, competitive results or Phoenix changes.

## Blocked by

- T01 — Establish private design source, discovery and account previews.
