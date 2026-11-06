# Ticket 103 — participant financial standings

Scope: [ticket103](https://github.com/loldlm1/juegamuchachon/issues/103), stories81–95 of [spec97](../../specs/backend-alignment-and-culebreo-tuning.md). Worker `worker/spec97-issue103` starts at integration `32bf91ad64f152c77ebb7b7d84c0f5fe4b02c82b`; immutable review baseline remains `main` `e3fbde0dcb579cf3cadfff2155c006240542526c`. The coordinator owns the shared record, issue progress and PR110. Routine scoped commit authorized by the selected implement-spec invocation. No deployment, external release, SMTP, production, physical acceptance or extra TDD checkpoint commits.

ECC `tdd-workflow` replaces delegated Matt TDD. `security-review`, `e2e-testing`, `verification-loop` and repository identity guidance apply. Reuse the persisted HTTP/LiveView/Channel/runtime seams and existing PostgreSQL; no new dependencies or financial authority.

## Frontend contract

`Settlements.Standings.read(persisted_session_token, match_id)` is the only new projection. `/partidas/:id/resultado` binds it through the existing authenticated LiveView. It returns `{:ok, projection}`, `{:error, :ineligible}`, `{:error, :not_found}` or `{:error, :unavailable}`. No endpoint accepts awards, outcome edits, settlement or refunds. The old `Settlements.result(scope, id)`, `owner_receipt` and private wallet/history readers retain their original use; they are not serialized as the new standings. The former own operation-ID line is removed from this result page. Private wallet movement identities remain private and unchanged.

| Field | Unit/meaning and availability |
| --- | --- |
| `owner_id`, `match_id` | Requesting account metadata and the exact authorized durable Partida identity. No opponent account IDs, operation IDs, connection IDs or private structs are returned. |
| `status` | Persisted lifecycle: running, interrupted, pending_settlement, settled or refunded. This alone never certifies displayed money. |
| `finality` | `running`, `pending`, `review`, `settled` or `refunded`. Only `settled` exposes all-player monetary results; only independently validated `refunded` certifies the full refund. |
| `points_state` | `saved` only after supported frozen profile/outcome and authoritative saved-instance evidence validate. Otherwise `unavailable`. |
| `players` | At most12 entries, in saved outcome order; empty for running or unfinished/refunded results. Each entry contains exactly `username`, integer nonmonetary `score`, saved integer `rank`, `prize_minor`, `net_minor`, and Boolean `own`. Tied saved ranks remain tied. There is no invented refund rank or score. |
| `prize_minor`, `net_minor` | Exact integer hundredths of simulated chapitas, nullable until validated settlement. Net is persisted Premio minus frozen Entrada, with no second commission subtraction. Zero is a known value, never a substitute for unknown. |
| `entry_minor`, `fee_basis_points` | Saved room terms;100minor units equal1chapita,100basis points equal1%. A proved refund reports applied fee basis points0. New settings never reinterpret the saved contract. |
| `gross_minor`, `fee_minor` | Exact persisted and independently checked Bote/fee; unknown until settlement/refund is proved. Refund fee is0. |
| `own`, `refund_minor` | Own saved player row, or nil if there is no valid outcome; own full refund amount only after a validated refund. The refunded summary shows net0 and “No corresponde” for Premio, without inventing an all-player result. |
| `payout_version`, `rules_version`, `fee_version` | Saved interpretation/provenance. Existing compatible profile readers remain authoritative. A metadata-only historical refund can be read without treating its unsupported gameplay contract as executable. |
| `read_at` | UTC read time. Shared gate/account/session/match locks preserve one coherent committed read against normal writers; no wallet read or reconciliation is performed. |

Fresh persisted session, verification/consent eligibility and match participation are checked at every read, update and deliberate retry. The LiveView pins the original token owner and match in private socket data. Outsiders/foreign IDs do not receive a projection; revoked/ineligible sessions lose the page. Username text uses normal HEEx escaping, with no email fallback. The roster query reads at most13 rows to reject an oversized result; operation and ledger validation are bounded by the twelve-player contract and expose no private collections.

Valid saved points stay known during pending/review while prizes/net remain nil and visibly “Sin confirmar”. Confirmation requires exact saved contract distribution, receipt header/recipient fields, participant amounts, completed owner-bound parent/child operations, matching ledger legs and an empty match pot. Refund validation independently proves full original entries, no fee, exclusive refund children and zero net; it supplies no final standings. A corrupt/inconsistent settled receipt becomes review rather than a monetary promise.

Existing `match:<id>` `:match_updated` notifications drive ordinary updates. Successful outcome persistence now notifies only after `Repo.transact` returns; rejected settlement likewise notifies after its review fact commits. Existing settlement/refund notifications remain unchanged. The result refresh/retry invokes only this reader, rejects foreign event parameters, rate-limits deliberate reads and keeps the same match after failure. `data-read-state` is `confirmed`, `stale` or `unavailable`: a failed update retains explicitly last-confirmed data, while an initial failure displays unknown without a fabricated empty/final result. A later retry restores that same authorized match.

The modest Spanish view preserves simulation labels, exact Entrada/Premio/net/fee distinctions, partial-recovery loss wording, saved tie/remainder explanations and responsive wrapping. Full design/artwork integration remains deferred.

## Reproducible examples

The committed acceptance tests generate fresh synthetic public usernames and ordinary durable matches; no example account or operation identity is a public API contract. Minor-unit numbers below come from those executable cases, rather than a promised/estimated payout.

| Executed journey | Saved points/position | Financial result, in minor units |
| --- | --- | --- |
| Finite fixture, one moving participant, Entrada1000 each | Saved score/rank mapped to each public name; pending/review retain these fields | Before settlement both prize/net are nil. After normal settlement the mover receives1700/net700; the other receives0/net−1000. Fee300 from gross2000. |
| Three idle fixture participants, historical fractional Entrada1001 and1502bps | Original fixture saved ranks preserved; the result reader never invents a Culebreo ranking rule | Gross3003, fee451, prizes851/851/850 in saved ascending-account remainder order; nets−150/−150/−151. Tests map each exact cent to the corresponding public name, private receipt and ledger credit. This guarded fractional fixture is not a new player entry-input policy. |
| Adaptive Culebreo six-player earned-food tie, scores4/6/4/4/1/0 | Saved ranks2/1/2/2/5/6 by input/participant order | Frozen Entrada10000 each; prizes9534/12400/9533/9533/6000/4000, nets−466/+2400/−467/−467/−4000/−6000. Only the occupied tied block shares its cents. |
| Zero-fee equal fixture | Known zero points retained | Prize1001 equals Entrada1001; net0 is known, not pending. |
| Genuine unfinished runtime restart | No valid saved outcome, no final player rows/points/ranks | Full own refund1000, fee0, net0, no Premio. Repeated reading/recovery and a settlement attempt cannot add an award or second refund. |

The adaptive actual-food/deadline journeys additionally exercise every supported roster2–12, all-zero ties, disjoint ties, high-fee tiny prizes and named exact recipient association. Actual saved0.2 steering and0.3 Impulso completion journeys retain their own reader interpretation. The browser examples below use the guarded public finite fixture and actual owned application restarts; they are behavior/recovery evidence, not Culebreo performance or physical-device acceptance.

## Execution evidence

- Startup inspection: original checkout clean; worker worktree created at the exact integration tip. Existing game/rules/recovery/financial boundaries and approved ticket graph inspected. Source-only preparation respected ticket105's exclusive heavy/browser window.
- Runner discovery: the installed ECC detector selected npm from the root `package.json`/lockfile; backend runner is `bin/mix-local test` with the existing PostgreSQL and `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i103`. Existing private `.env.dev`, dependency sources and root node_modules are symlinked; dependency-only dev/test build libraries are copied, excluding the application. The first application compile built155 files successfully. No `deps.get`, dependency or lockfile change.
- First location selection `... test participant_standings_test.exs:20` selected setup and excluded all9 tests (seed587159,3.7s); it is neither RED nor GREEN.
- Intended RED: `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i103 bin/mix-local test test/juegamuchachon_web/participant_standings_test.exs:23` ran the ordinary running→saved-result journey and failed on missing participant result rows after actual runtime completion: **0/1passed**,8excluded, seed860905,5.8s. PostgreSQL, authentication, runtime and LiveView setup succeeded. Undefined new reader warnings were expected before implementation; the assertion failure is the intended RED. No application edit preceded it.
- First implementation run of the whole new file: **8/9passed**, seed53887,11.4s. The original failing journey passed. The sole failure was the new eligibility fixture nulling only one member of the existing three-field email-proof constraint; this was corrected by revoking all three proof fields together. The same target then passed **9/9**, seed715514,12.4s.
- Expanded affected covered run: **81/92passed**,11failed, seed698553,192.5s. All eleven failures occurred after the new standings/name/receipt/ledger checks in existing adaptive2–12-player ranking assertions: that test froze wall time before its simulated finite finish, violating the accepted ranking's saved-time eligibility. The test WallClock now follows the existing simulated runtime clock, preserving all actual collected-food/deadline/payout/ranking assertions. The failed export is retained as `cover/issue103-failed-clock.coverdata` and is excluded from reported coverage. No ranking policy changed. The legacy fixture Chrome journey also now expects the accepted weekly Culebreo default and fixture exclusion rather than claiming fixture awards qualify.
- First clock-amendment rerun (adding the existing versioned-payout file): **76/97passed**,21failed, seed437968,94.7s. The amendment used millisecond DateTime precision, which existing second-precision account/schema fields rejected during adaptive fixture startup. The test clock now converts its monotonic offset to integer seconds, matching the established recovery-journey clock pattern. This is an honestly retained setup failure, not intended RED or product failure; `cover/issue103-failed-clock-precision.coverdata` is excluded from coverage metrics.
- Corrected expanded run passed **97/97**, seed398906,190.1s. Its14 existing/new target files cover the new result reader/view, fixture money/zero/remainders, actual adaptive2–12/earned-food ties, saved0.2/0.3, historical v1, ordinary settlement/recovery and exclusive once-only concurrent financial decisions. Export: `cover/issue103-broad.coverdata`. Deliberately injected final-persistence PostgreSQL errors in recovery tests are expected fault evidence; the final test result is PASS.
- Review found a narrow introduced route edge: a valid upper-case UUID authorized correctly but pinned/subscribed to a noncanonical topic. `bin/mix-local test test/juegamuchachon_web/result_identity_test.exs` failed **0/1**, seed119126,2.4s, on the wrong pinned match identity. Normalize the accepted UUID before subscription/pinning; the same real LiveView running→pending→settled updates and malformed-route denial then passed with the new9-case file, **10/10**, seed148868,11.1s.
- Global formatting found one helper-clause line wrap after the prior formatter pass. This formatting-only correction was followed by global format PASS and final focused covered **10/10**, seed140308,11.3s, export `cover/issue103-final.coverdata`. Warning-free test/dev compilation and owned `assets.build` then passed together under `set -e`; all dev dependencies/application/assets are prewarmed. The earlier batch's format failure is retained rather than hidden by its later successful build.
- Browser evidence and latest-integration/new-current0.4 reconciliation: pending the coordinator's serialized quiet window after independent105 acceptance.

Actual broad command (all paths below are existing approved persisted seams):

```sh
ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i103 bin/mix-local test --cover --export-coverage issue103 \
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
  test/juegamuchachon_web/versioned_payout_test.exs
```

Final focused command: `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_i103 bin/mix-local test --cover --export-coverage issue103-final test/juegamuchachon_web/participant_standings_test.exs test/juegamuchachon_web/result_identity_test.exs`.

## Coverage, security and verification

Only PASS exports were imported with `Mix.ensure_application!(:tools)`, `:cover.start`, `:cover.import` and `:cover.analyse(module, :coverage, :line)`. The installed Mix convention excludes generated line0, deduplicates source lines and counts any positive entry as covered. Actual analysis command: `ERL_FLAGS='+S 4:4' MIX_ENV=test MIX_TEST_PARTITION=spec97_i103 ISSUE103_COVER_EXPORT=cover/issue103-final.coverdata bin/mix-local run --no-start /tmp/jm-spec97-i103-coverage.exs` (the same helper analyzed the broad export).

| Module / exact source attribution | Covered lines | Gaps |
| --- | --- | --- |
| Final Standings, SHA256 `d79f5a2279fbed61962247f58219ce81b6b5d1e0e9ab33076cac5ee8e8a110dc`, final10-case export |149/151, **98.68%** | Snake provenance merge is executed in the unchanged-logic broad actual-game run, but outside the final fixture-focused denominator. Defensive invalid-operation fallback is unexecuted. Broad pre-format reader measured150/151,99.34%; no failing export supplies either metric. |
| Final MatchResultLive, SHA256 `1f99898ff0cf43620f369c65262d8b30f56dbad8a502682ce3aba134ba5bd8ed`, final10-case export |66/69, **95.65%** | Unrelated-message ignore, deliberate-read throttle rejection and known-zero net copy. Reader zero values are covered; no rendered-zero percentage is invented. |
| Unchanged Settlements, SHA256 `f2eb2b5c5dca8798626cba68955e4cf337bc01b1d336b9e2e293f3762fc3ae5b`, PASS97 broad export |127/132, **96.21%** | Not-found/disabled/generic error and defensive owner-receipt/reader alternatives. |
| Unchanged Games, SHA256 `f5161974b806033a80c3645e6e72d057a5a9178f985d9fe354165199ba7b04dc`, PASS97 broad export |60/68, **88.24%** | Existing malformed authorization/claim/runtime and fallback alternatives. |

These are focused BEAM source-line metrics, not branch/function or overall application coverage. The final10-only denominator for existing Games is70.59%; the unchanged source's applicable broader PASS97 coverage is88.24%. No threshold is lowered or failed exports combined. No authored product client JS/TS changes, so no client percentage is invented. Current combined full-suite/overall coverage belongs to109/final integration.

ECC security review checked parameterized queries, fresh persisted sessions/eligibility, participant-only scope, token/match pinning, canonical topics, exact allowlists, HEEx escaping, zero/unknown distinctions, financial-read-only behavior and post-commit notifications. The projection never reads balances or returns movements/internal operations, and its only mutation is none. HTTP award/refund routes remain absent. Persisted denial/revocation/read-failure fixtures, per-recipient receipt/ledger assertions and existing concurrency/recovery tests provide executable evidence. Dependencies, lockfile, financial policies and credential sources remain unchanged. No raw `.envrc`, staging/owner credential or mail service is used.

Direct checks passed: global `bin/mix-local format --check-formatted`; test/dev `bin/mix-local compile --warnings-as-errors`; `MIX_ENV=dev bin/mix-local assets.build`; `git diff --check`; Node syntax for the selected browser/probe scripts before their final browser execution. No standalone application TypeScript checker is configured. Independent coordinator review/merge acceptance remains separate from this worker's checks.

## Limits

This ticket supplies local result behavior and frontend handoff. Combined application coverage belongs to109; physical-device and combined staging acceptance remain later separately authorized work. No game balance, duration, payout or commission policy changes are selected here.
