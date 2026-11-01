## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 20, 31, 46, 48, 49, 74. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Keep delayed or timed-out simulated payment operations pending until reconciliation resolves them, handling late/duplicate completion while room entries and other withdrawals compete for funds.

## Acceptance criteria

- [ ] Exercise delayed success, timeout/unknown completion, late completion, duplicates and retry behavior for simulated recharge and withdrawal through the same constrained adapter contracts.
- [ ] Keep uncertain withdrawal funds reserved until an authoritative reconciliation result; do not automatically release or resend under a fresh operation identity.
- [ ] Apply success/failure effects once despite worker restart, reordered callbacks or repeated reconciliation; expose understandable pending/resolved status to the owner.
- [ ] Verify concurrent join/start/withdrawal/reconciliation requests cannot overspend available funds, duplicate commitments or release funds still reserved by another operation.
- [ ] Keep mock outcomes controllable only through isolated test/staging support, never as a production public/admin winner or arbitrary balance override.
- [ ] Test final invariants and owner-visible movements with deterministic adapters/clock and real PostgreSQL; do not contact a real payment service.

## Blocked by

- T11: Complete or definitively fail a simulated withdrawal
- T07: Start a Partida using Listo and the 180-second countdown
