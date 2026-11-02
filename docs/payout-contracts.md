# Private fixture payout contracts

These rules apply only to the guarded staging/test simulation. They do not activate a public game, purchases or cash payouts. The server freezes the payout version when a Partida starts and validates the authoritative outcome against that saved contract.

For both supported versions, the Bote is the sum of committed Entradas. The house commission is `floor(Bote × fee_basis_points / 10000)`, calculated once over the whole Bote. The remaining pool is distributed in integer hundredths, without floating-point arithmetic.

`fixture-highest-score-v1` awards that pool only to participants sharing the highest saved score. Divide the pool by the winner count; each winner receives the integer quotient. Award one additional hundredth to each of the first remainder-count winners in ascending numeric account-ID order. This uses the frozen roster, never client-supplied rank, input arrival order or a later username change. Display ranks remain unique; equal highest scores qualify together regardless of their display rank. An all-zero score is a tie among the whole roster.

New settlement receipts use version 2. Each player's Premio and Beneficio neto (`Premio − Entrada`) are separate from `house_fee_minor`, an accounting allocation of the actual commission. Allocate that commission among all participants with the same quotient/remainder rule and ascending account-ID order. This allocation is nonnegative and sums exactly to the once-calculated commission; it is not the player's loss or a second deduction from their prize.

Each original entry keeps exactly one settlement child operation, with the positive nominal entry amount. Its ledger legs debit the shared pot by `prize + house_fee`, credit the player's available balance by the prize, and credit the house by its allocated fee. Omit zero legs. A participant with neither a prize nor allocated commission still has a durable completion operation and zero financial movement at settlement; their entry was already committed to the shared pot. All operations balance independently, the pot ends at zero, and prizes plus commission equal the original Bote.

`fixture-equal-v1` remains supported for existing running and pending matches. It divides the pool across every participant in ascending account-ID order, using the original quotient/remainder allocation. It preserves receipt version 1, the original `fee_share_minor = entry − prize` representation, operation identities and ledger legs. Existing terminal receipts and outcomes are never rewritten into the new version.

Cancellation returns every committed Entrada in full with zero commission. The original match lock, entry-child uniqueness, wallet locks and reserved incoming payout capacity continue to govern settlement and recovery. Reading a result cannot settle a match or select an award.

Reader compatibility is forward from the old contract to this release. An earlier application image that only understands `fixture-equal-v1` cannot be assumed to read or recover the new version, even though no database migration is needed. Image rollback therefore requires payout-compatible code and the approved draining/compatibility checks; unchanged schema alone is insufficient.
