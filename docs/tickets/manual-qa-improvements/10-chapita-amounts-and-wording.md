## Parent

[Manual QA improvement specification #27](https://github.com/loldlm1/juegamuchachon/issues/27).

Source user stories: 74, 75, 76, 77, 78, 79, 80. Inherits the full parent scope, glossary, accepted ADRs and approved testing boundaries. Draft for breakdown approval; no GitHub ticket has been created.

## What to build

Use chapitas consistently for balances, entries, prizes and movement history, preserving exact amounts and clear simulated-transfer status.

## Acceptance criteria

- [ ] Present game-credit amounts as chapitas consistently across relevant account, wallet, room, result and administration surfaces, using exact two-decimal minor-unit arithmetic.
- [ ] Show whole amounts compactly where suitable and retain understandable Spanish amount input/output without rounding or resetting historical values.
- [ ] Keep staging chapitas free, simulated, non-purchasable and nonredeemable, with the accepted one-for-one simulated Bs reference.
- [ ] Never convert test credit to future purchased credit or hide simulation status merely because a configuration is called production while transfers are mocked.
- [ ] Preserve stored financial identities, amounts, balances, reservations and operation history; this ticket is not a stored-currency rewrite or real payment integration.
- [ ] Treat future one-Bs-per-chapita purchase/redemption as recorded separate scope, with no bank/provider or production activation.
- [ ] Verify displayed amounts and unchanged durable accounting across wallet/recharge/withdrawal/room/result journeys, including fractions, whole amounts and historical records.

## Blocked by

None (can start immediately).

