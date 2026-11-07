# Ticket 103 — independent participant-result acceptance

Disposition: **accepted for the local participant-financial-standings milestone**. Combined final checks and target acceptance remain later gates. [Approved ticket](../../tickets/backend-alignment/published-bodies/06-participant-financial-standings.md), [worker contract/TDD/browser attribution](issue-103.md), [shared execution record](../spec-97.md).

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | `e3fbde0dcb579cf3cadfff2155c006240542526c`, unchanged. |
| Integration before review | Clean `spec/97-backend-alignment` at `9eb3952335b23dff1e60b6fe4b879a7f4a03b876`. |
| Reviewed worker | `85d8b838602334be479757af0cfe1b4d55f992aa`, contains that integration tip. |
| Local merge | `a1d595b45f9e20a9cde6324062a0903e14124542`, `--no-ff`, no conflicts; executable/config/test/dependency source matches the worker. |

## Independent review

Read the project/hybrid instructions, approved specification/ticket, glossary/relevant ADRs, identity result semantics, worker changes and receipts. Applied ECC security-review/verification-loop. No material source correction was required; worker intended ECC RED/GREEN remains attributed to its receipt.

The new `Settlements.Standings.read/2` checks a fresh persisted session and eligibility, then limits a bounded projection to a participant in the exact saved Partida. Shared gate/account/session/match locks follow existing writer order and recheck identity while held. Outcome/profile/provenance validation preserves saved points separately from money; settled/refunded finality requires exact frozen receipt fields, per-recipient amounts, completed owner-bound commit/child operations, matching ledger legs, exclusive child counts and an empty match pot. The projection reads no wallet, writes no finances, returns no operation IDs/private collections and cannot authorize settlement/refund. Existing private readers remain unchanged.

The LiveView pins the original token owner and canonical UUID, reauthorizes updates/retry and retains truthful same-match stale data on read failure. Nil monetary values remain unknown; zero is known. Net is Premio minus Entrada without a second commission. Full interruption refunds expose no invented points/ranks/Premio. HEEx escapes public names. Saved-outcome and changed-review notifications occur after transactions; identical review retries still record attempts without repeated fanout. No financial policy, dependency, configuration, migration or product client code changed.

## Browser evidence and proportional scope

Worker actual settlement Chrome **3/3 PASS**, 4.2m, and corrected whole-restart probe **PASS**, 4m3.676s, are retained attributed evidence. The latter exercised three actual VM crashes, two refunds/two settlements, a house fee of 300 minor units, an empty pot, no holds and conservation, saved outcomes and waiting-reservation release. The first probe's result assertions were misplaced after wallet navigation; unchanged assertions were reordered before its complete passing replay. Other failed setup/clock/precision/selection attempts remain in the worker receipt; no failed export supplies coverage.

Those browser proofs precede the final repeated-review notification correction and one-literal generic-points wording change. The final real PostgreSQL/PubSub/LiveView case covers the changed fanout behavior. Reviewed captures show truthful unknown money, exact settled rows with 390 px wrapping and full refund with no final standings. The captures retain earlier copy; no final-source Chrome claim is made. Final postmerge persisted acceptance covers the exact current source; no browser/client replay is warranted for these changes.

## Independent verification

Executed at merge `a1d595b`, with the trusted private local `.env.dev` runner, preserved PostgreSQL at 127.0.0.1:55476, `ERL_FLAGS='+S 4:4'` and isolated `MIX_TEST_PARTITION=spec97_merge103`. The approved 16-file selection repeats the 14 affected broad files, canonical UUID identity and only the current 0.4 finite-finance coiling case. Six unchanged coiling-only scenes were intentionally excluded after independent #105 acceptance.

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge103 bin/mix-local test --cover --export-coverage issue103-independent \
  test/juegamuchachon_web/participant_standings_test.exs \
  test/juegamuchachon_web/settlement_test.exs test/juegamuchachon_web/recovery_test.exs \
  test/juegamuchachon_web/game_integration_journey_test.exs \
  test/juegamuchachon_web/snake_adaptive_journey_test.exs \
  test/juegamuchachon_web/snake_steering_journey_test.exs \
  test/juegamuchachon_web/snake_impulso_journey_test.exs \
  test/juegamuchachon_web/snake_recovery_journey_test.exs \
  test/juegamuchachon_web/settlement_concurrency_test.exs \
  test/juegamuchachon_web/snake_recovery_concurrency_test.exs \
  test/juegamuchachon/settlements_test.exs test/juegamuchachon/recovery_test.exs \
  test/juegamuchachon/recovery_concurrency_test.exs \
  test/juegamuchachon_web/versioned_payout_test.exs \
  test/juegamuchachon_web/result_identity_test.exs \
  test/juegamuchachon_web/snake_coiling_journey_test.exs:146
ERL_FLAGS='+S 4:4' MIX_ENV=test bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_ENV=dev bin/mix-local compile --warnings-as-errors
ERL_FLAGS='+S 4:4' MIX_ENV=dev bin/mix-local assets.build
ERL_FLAGS='+S 4:4' bin/mix-local format --check-formatted
```

| Check | Actual result |
| --- | --- |
| Final-source PostgreSQL acceptance | **100/100 executed cases PASS**, 6 intentional exclusions, seed 98022, **200.8s**, exit0. The deliberate `isolated final persistence failure` PostgreSQL exception is expected fault/recovery evidence. |
| Scope | Real participant/outsider/revocation/read-failure and canonical-update journeys; final first/changed-review notification versus identical-retry silence; exact 2–12-player/tie/remainder/zero/partial-loss receipts and ledger, saved 0.2/0.3/v1 and current 0.4, once-only settlement/refund/recovery/concurrency. Final generic points copy was rendered by this exact source. |
| Test/dev compile, assets and global format | PASS; both compiles used warnings-as-errors. |
| Syntax and source checks | PASS: `node --check` on `settlement.spec.ts`, `snake.spec.ts`, `snake_adaptive.spec.ts` and `match-restart.mjs`; `bash -n bin/mix-local`; whitespace; worker executable/config/test/dependency identity; unchanged configuration/migrations/dependencies/lockfiles. |
| Security | PASS: fresh persisted identity, bounded participant scope, exact allowlists, HEEx escaping, financial read-only behavior and post-transaction updates; added-production secret/unsafe-eval/raw-HTML candidate scan found 0 matches. |
| Types/client/browser | No standalone application TypeScript checker/linter is configured. No product client code changed and no client/browser replay was required; actual worker browser proofs remain attributed above. |
| Combined application checks/target | Full application suite/overall coverage and combined Standards/Spec review remain #109/final. Combined staging/physical acceptance NOT PERFORMED and intentionally deferred. |

Passing-only `cover/issue103-independent.coverdata` analysis used `Mix.ensure_application!(:tools)`, `:cover.start/import/analyse`, deduplicated executable source lines, omitted generated line 0 and counted any positive entry as covered. All four application hashes equal the final worker hashes in its receipt, including the post-copy LiveView.

| Module | Covered/source lines | Coverage | Remaining source gaps |
| --- | --- | --- | --- |
| Standings |150/151|99.34%|Defensive invalid-operation fallback. |
| MatchResultLive |67/69|97.10%|Unrelated-message ignore and deliberate-read throttle rejection. |
| Settlements |130/135|96.30%|Missing-match/generic errors and private-reader/refund/missing-owner alternatives. |
| Games |60/68|88.24%|Existing malformed identity/authorization, launch/legacy-finish and disconnect-token alternatives. |

These are focused source-line metrics, not branch/function or overall application coverage. No threshold was weakened, exports combined or failed export imported. Private independent logs are beneath a 0700 `/tmp/jm-spec97-merge103-private`, 0600 files. Test log SHA256 `1c61a19b49e661b6a6cf4f9f1359af6e21628a46a9f60030b55e26537d4bb3b4`; coverage-analysis log `ca3fcb93fdf17dd56f56ce07565b39c36a0a0e7e17ee01b90b1658ed14ce434c`; passing export `1f2bf601c0736025a71fe03448c1275ca0e004ac24bf886ed38760e6d30b2522`.

## Retained limits and next action

No new schema, financial policy, game balance or general financial-history access is introduced. Worker selection/setup/clock/precision/browser failures remain recorded; older passes are not relabeled as current combined acceptance. No history-scale, full application coverage, deployment or physical-device acceptance is claimed.

All owned test/build processes exited and the heavy-resource lease was released after the checks. No application server or browser was started here; 4503/4506 were free. Existing unrelated MCP Chrome helpers and the shared PostgreSQL daemon/volume were preserved. The clean worker worktree remains available for final integration review.

The coordinator publishes #103 acceptance on the existing draft PR#110 and advances #108 while #106 continues, retaining #107 measurement and #109/final gates. All issues remain OPEN. No push, GitHub write, main merge, release, deployment, credentials, SMTP/provider or physical action occurred in this review.
