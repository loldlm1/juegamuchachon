## Parent

[Specification #97 — Complete backend support for design 0.2.0 and refine Culebreo gameplay](https://github.com/loldlm1/juegamuchachon/issues/97). Primary stories: 81–95.

## What to build

A participant can open their own completed Partida in the ordinary application and see every participant's public name, saved points/position and exact settled Premio/net. Pending or reviewed monetary settlement remains unknown while valid saved points can stay known, and an unfinished refunded match has no fabricated final standings.

Deliver an explicitly authorized bounded projection, minimal Spanish result view and persisted/browser proof together. Reuse saved outcomes/conditions, settlement receipts and match updates rather than serializing the existing private financial collection or adding another settlement path.

## Acceptance criteria

- [ ] Only a participant in the requested completed Partida can read its agreed financial standings; outsider, foreign and revoked-session cases are denied. Scope never becomes general public financial-history access.
- [ ] The allowlisted result contains the required public names, points/ranks and exact match prize/net, excluding balances, movement histories, internal operation IDs and wholesale private collections.
- [ ] Settled values match actual persisted receipts/ledger and frozen entry/fee/payout rules, including ties, remainders, zero and partial-recovery losses. Net equals Premio minus Entrada without a second commission subtraction.
- [ ] A valid saved result with pending/reviewed money preserves known points and unknown financial values; no displayed estimate certifies an award. Existing match updates produce a real pending-to-settled transition.
- [ ] Valid-result recovery settles once. Unfinished platform interruption refunds the full Entrada without house fee or invented final points/rank. Conflicting/duplicate saves cannot create both a Premio and refund.
- [ ] Consultation/retry is read-only and returns to the same authorized Partida. Repeated reads create no credit, fee, refund, hold change or separate settlement.
- [ ] PostgreSQL-backed result/settlement/recovery journeys prove values and authorization, with a Chrome journey showing real result-state changes and truthful recovery.
- [ ] Supply the frontend field/unit/permission/finality/update contract and actual examples, RED/GREEN, relevant coverage/security evidence. Local verification does not claim deployment or physical-device acceptance.

## Blocked by

None (can start immediately).
