# Ticket 37 — Exact chapita presentation

Scope: [issue #37](https://github.com/loldlm1/juegamuchachon/issues/37), [approved ticket](../../tickets/manual-qa-improvements/10-chapita-amounts-and-wording.md), [specification #27](../../specs/manual-qa-improvements.md), glossary and ADR 0007. Worker started at `18f355a` and incorporates recovery integration `c4132f5` and its coordinator/review evidence through `fdc7d18`; immutable original review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`.

## Behavior

- The shared `Money.format/1` displays Spanish chapitas with exact integer hundredths: `0 chapitas`, `1 chapita`, `10 chapitas`, `12,34 chapitas`, `1.250,55 chapitas`, and signed negative net amounts. Whole values omit only their zero fraction; fractional values retain both digits. Parsing, maximum amounts and numeric form inputs are unchanged.
- Catalog, registration, navigation, wallet, recharge/withdrawal labels, room quotes, game/result and administrator settings consistently identify chapitas. Catalog, terms and wallet explain the one-for-one simulated Bs reference. Credits remain free, simulated, non-purchasable, nonredeemable and incapable of conversion into real-value credits. Transfer labels do not depend on an environment flag.
- Stored `VES_TEST` identity, account/wallet/operation IDs, ledger amounts, reservations, receipts and old/new payout contracts are untouched. The production-flag regression only reads a synthetic existing SMTP-provenance fixture; it sends no mail and asserts unchanged wallet/operation/ledger rows.
- Browser amount fields use complete text comparisons so `0 chapitas` cannot accidentally match `100 chapitas`. Existing benchmark, acceptance and restart drivers retain their exact economic expectations, including new winner/loser and older equal-contract results. The wallet restart input is scoped to the recharge form because both forms have the same unit label.

## TDD evidence

ECC `tdd-workflow` is the sole implementation cycle, replacing delegated Matt TDD; optional checkpoint commits were not selected. Runtime: own worktree/dependencies/build cache, PostgreSQL partition `spec27_37`, isolated browser DB `juegamuchachon_e2e_spec27_37`, port 4037, `ERL_FLAGS='+S 4:4'`, Node 24.16.0. Heavy runs are serialized with the coordinator.

- RED: `bin/mix-local test test/juegamuchachon_web/wallet_journey_test.exs` ran 8 tests: 1 passed and 7 failed on the intended old `Bs` amounts/`Saldo de prueba` presentation, exit 2. Application compilation and database setup succeeded; no setup failure was treated as RED.
- GREEN: the 14-file focused selection passed **96/96** tests, covering money formatting/parsing, wallet/recharge/withdrawal and integrity, rooms, settlements and both payout versions, recovery, admin settings/draining/MFA, account/terms and catalog. This includes the original 8-test RED target.
- Focused coverage measured during that run with `MIX_ENV=test bin/mix-local run --no-start -e 'Mix.ensure_application!(:tools); :cover.start(); :cover.compile_beam(Juegamuchachon.Money); Mix.Task.run("test", System.argv()); ...' -- <the focused paths>`, using `:cover.analyse/3`, excluding line zero and deduplicating executable lines: **15/15 source lines, 100%** for `Juegamuchachon.Money`. No global coverage threshold or test configuration changed.
- Node benchmark/acceptance support: `node --test test/benchmark/*.test.mjs`, **39/39 pass**. `python3 -m unittest discover -s test/operations -p test_public_staging.py -q`, **4/4 pass**. Node syntax checks for all 15 changed JavaScript/TypeScript files, staging-verifier Python syntax and `git diff --check`: **PASS**.
- After fast-forwarding the recovery integration without conflict, `bin/mix-local assets.build` compiled the application and built Tailwind/esbuild assets successfully. Final merged-source `bin/mix-local compile --warnings-as-errors` in both test and dev environments, `bin/mix-local format --check-formatted`, the corrected browser file syntax check and `git diff --check`: **PASS**.
- Browser run on the integrated source: `npm run test:e2e -- test/e2e/{catalog,wallet,email-verification,payment_reconciliation,rooms,settlement,practice,admin_room_settings,admin_mode_draining,game}.spec.ts`, with `BASE_URL` unset and the isolated environment above: **14/15 pass** in 8.8 minutes. The only failure was a stale earlier-ticket expectation in administrator draining: that scenario moves player zero ahead, so the new highest-score contract correctly awarded 17 chapitas, while the test still expected the legacy equal split of 8,50. This was distinct from the intended amount-presentation RED and was not a setup/resource failure.
- That draining expectation now asserts the actual winner's 17 prize / 7 net / 107 balance and loser's 0 prize / -10 net / 90 balance, the 3-chapita house fee, the new prize rule and each once-only settlement/history. Older equal-contract fixtures remain unchanged. The corrected `npm run test:e2e -- test/e2e/admin_mode_draining.spec.ts` rerun **passed 1/1** in 2.8 minutes including managed startup. The 14 other passing cases were not repeated because only this test expectation changed. All 15 selected browser journeys therefore pass across those two runs.

Final merged-source regression repeated the same focused selection: **96/96 pass**. The reproducible selection is:

```sh
bin/mix-local test test/juegamuchachon/money_test.exs \
  test/juegamuchachon_web/{wallet_journey,wallet_integrity,withdrawal_journey,rooms_journey,settlement,versioned_payout,recovery,admin_room_settings,admin_mode_draining,admin_mfa,account_journey,terms_journey}_test.exs \
  test/juegamuchachon_web/controllers/page_controller_test.exs
```

## Review and limits

Scoped security review: no changes to eligibility, role/MFA/CSRF checks, financial operation boundaries, integer parser, maximum, currency, database schema, payment adapters, dependency locks or deployment configuration. Dynamic amounts remain HEEx escaped. Test input remains a decimal value, never a formatted display string. Free/simulated/nonredeemable warnings remain visible regardless of the production flag; there is no cash integration, provider activation or test-credit conversion.

No deployed environment, real mail, broad load/backup drill or production action was used. The staging verifier and acceptance/restart driver expectations are source updates, not claims that those operational procedures ran. Assembled application coverage and target acceptance remain #44's gate.

Delivery: source and evidence incorporate integration `fdc7d18`; all scoped local checks pass. Next action is independent ticket review/integration. The focused module coverage does not substitute for #44's assembled 80% application coverage gate or separately authorized target acceptance.
