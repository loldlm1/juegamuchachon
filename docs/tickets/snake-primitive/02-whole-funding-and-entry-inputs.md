## Parent

[Snake primitive specification #46](https://github.com/loldlm1/juegamuchachon/issues/46).

Source user stories: 80, 81, 82, 83, 84. Inherits the parent specification, glossary, accepted ADRs and confirmed testing boundaries. Draft for breakdown approval; no child issue has been created.

## What to build

A player can fund with whole chapitas and withdraw whole or fractional amounts, while an owner configures whole Entradas. Existing fractional value, operations and already offered conditions remain intact.

## Acceptance criteria

- [ ] New Recargas and newly configured Entradas accept positive whole-chapita values and reject nonzero fractional amounts without truncating or silently rounding them; visible forms explain valid inputs.
- [ ] Keep balances, premios, fees, refunds and Retiros exact to hundredths; whole and up-to-two-decimal withdrawals remain subject to existing eligibility, balance and reservation checks.
- [ ] Preserve historical fractional operations and already offered fractional room conditions; identity-preserving retries/reconciliation of pre-policy operations keep their original amount and one financial effect.
- [ ] Do not allow a new operation or another account to claim a historical exception, reuse an identity with changed amounts or bypass existing request/security controls.
- [ ] Do not replace the shared exact-money parser with a whole-only parser or round existing wallet values; keep compact whole-number display and truthful simulated-credit wording.
- [ ] Make the existing owner Entrada form obey the shared policy so later per-game forms can reuse it; changing form ownership alone is not an extra dependency.
- [ ] Verify accepted/rejected HTTP and browser inputs, concurrent/idempotent operations, historical retries, quoted conditions and fractional withdrawal/balance preservation through the existing public wallet/admin journeys.

## Blocked by

None (can start immediately).
