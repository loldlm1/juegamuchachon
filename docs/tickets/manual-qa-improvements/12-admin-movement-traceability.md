## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 65, 66, 67, 68, 69, 70, 73. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Extend the player support view with readable bounded financial history that explains where chapitas came from and how they were used.

## Acceptance criteria

- [ ] Show recharge, withdrawal, reservation, commitment, prize, refund and fee operations with relevant status/time and source operation or Partida links.
- [ ] Distinguish available/reserved balance, operation stages and actual completed effects; pending or failed stages are not summed as unrelated completed spending.
- [ ] Display Entrada, Premio and Beneficio neto separately from actual ledger/participation/receipt facts; a settlement operation's nominal amount is not necessarily the prize.
- [ ] Do not present incoming capacity as funds or entry-minus-prize as an individual house commission; support historical payout contracts without rewriting them.
- [ ] Keep user history bounded, searchable/navigable as appropriate, private and completely read-only, including absent-wallet/result paths.
- [ ] Preserve administrator MFA/role revocation on connected interactions; no balance edits, financial replay or winner override is added.
- [ ] Verify provenance and aggregates against known committed/pending/failed/refunded records, preserved old receipts and controlled versioned result records through public workflows. T17 owns integration coverage using actual T14 winner/tie results; this ticket does not depend on T14's implementation.

## Blocked by

- T11: Inspect user summaries and search accounts privately

