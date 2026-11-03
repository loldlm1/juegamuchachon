# Ticket #37 independent integration review

Reviewed [ticket #37](https://github.com/loldlm1/juegamuchachon/issues/37), its [acceptance criteria](../../tickets/manual-qa-improvements/10-chapita-amounts-and-wording.md), [worker evidence](issue-37.md), the approved specification, glossary and ADR 0007. Immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. The reviewed delta is integration `fdc7d183402be9d8ba2801c05c8be11000caf732` to worker `839ac291ca5ab943ca41cbdc483af2a95d0ee83f`.

Independent ECC security-review and verification-loop found no blocking correctness, security, regression or scope finding across the 42 changed files. No implementation fix or new RED/GREEN cycle was needed; the worker's actual ECC TDD evidence remains linked above. The clean integration branch received a conflict-free non-fast-forward merge at `07f973dfe8edb335c15c97fc5fbd966399db0a12`. Its tree exactly matches the reviewed worker.

## Reviewed guarantees

- `Money.format/1` uses integer division/remainders throughout. Zero and whole values omit the zero fraction; nonzero fractions retain both hundredths, negative net amounts retain their sign, and Spanish grouping remains exact through the maximum. Singular one chapita is handled for either sign. Parsing, numeric input values, input bounds and maximum amounts are unchanged.
- Account/navigation, catalog, wallet/movements, room quotes, game/result and existing administration surfaces use chapitas. Catalog, terms and wallet disclose the one-for-one simulated Bs reference and prohibit purchase, redemption and conversion of test credit. Simulated recharge/withdrawal labels and free/nonredeemable wording are unconditional; the production-flag regression reads a synthetic historical SMTP-provenance fixture without sending mail and verifies unchanged wallet, operation and ledger rows.
- There is no stored-currency, schema, dependency, payment adapter, financial write, eligibility or authorization change. `VES_TEST`, financial identities, reservations and saved payout contracts/receipts retain their semantics. Existing administrator/MFA and private readback boundaries remain intact; dynamic amounts remain HEEx escaped. The changed application lines contain no added credential, environment access or debug output.
- Reviewed the actual draining browser scenario: player zero submits the only movement before competition closes. The corrected expectations assert winner prize/net/balance of 17/7/107 chapitas, loser values of 0/-10/90, total house fee of 3, the highest-score rule and one settlement history per player. The waiting player's full balance and released reservation remain asserted. Old equal-contract tests retain their 8,50 prize and -1,50 net expectations.
- Browser balance/reservation checks use complete text comparisons, preventing zero from matching a larger amount. Acceptance, benchmark and restart scripts retain their economic/once-only checks. The wallet-restart amount selector now identifies the recharge form explicitly because both transfer forms share the chapita label.

## Integration verification

Executed on merged `07f973d` in the main checkout with `MIX_TEST_PARTITION=spec27_merge37 ERL_FLAGS='+S 4:4'`, the existing real PostgreSQL service, and pinned Node 24.16.0. The coordinator released the heavy slot before validation; other worker builds/tests/browsers remained paused.

- `MIX_ENV=test bin/mix-local compile --warnings-as-errors` and `MIX_ENV=dev bin/mix-local compile --warnings-as-errors`: passed.
- The following focused selection passed **96 tests, 0 failures**, seed `524620`, in 30.9 seconds. The logged rejected unbalanced ledger operation is the expected integrity-test constraint rejection.

  ```sh
  bin/mix-local test test/juegamuchachon/money_test.exs \
    test/juegamuchachon_web/{wallet_journey,wallet_integrity,withdrawal_journey,rooms_journey,settlement,versioned_payout,recovery,admin_room_settings,admin_mode_draining,admin_mfa,account_journey,terms_journey}_test.exs \
    test/juegamuchachon_web/controllers/page_controller_test.exs
  ```

- `MIX_ENV=test bin/mix-local format --check-formatted`: passed.
- `node --test test/benchmark/*.test.mjs`: **39 passed, 0 failures**.
- `python3 -m unittest discover -s test/operations -p test_public_staging.py -q`: **4 passed, 0 failures**.
- Pinned `node --check` on all 15 changed JavaScript/TypeScript files and Python AST parsing of `deployment/staging/verify.py`: passed. No standalone TypeScript checker or JavaScript lint script is configured.
- `git diff --check fdc7d18..HEAD` and comparison of merged tree to reviewed worker: passed. Main checkout remained clean through validation.

## Evidence limits

The worker records **96/96** focused tests and **15/15 executable source lines covered for Money**, not overall application or JavaScript coverage. Its selected browser evidence is **14/15** on the initial run, followed by **1/1** for the corrected draining scenario; the other fourteen cases were unchanged. Worker asset build and final compiler/formatter checks passed. This merger did not repeat browser journeys, asset builds, full application coverage, dependency audits or operational restart/load/backup procedures because the review found no new concern requiring them.

The earlier **535/535 tests, 87.62% coverage** result belongs to the #32 checkpoint, not this assembled revision. Final application coverage and target receipt remain #44 requirements. Updated operational script expectations do not establish execution of those target procedures. No deployment, real mail, SMTP activation, owner credential reset or final main merge was performed.

The coordinator owns shared record/GitHub updates and subsequent scheduling. The main checkout and heavy validation slot are released after this evidence commit.
