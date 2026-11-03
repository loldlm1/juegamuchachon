# Ticket #42 — independent integration review

Reviewed [ticket #42](https://github.com/loldlm1/juegamuchachon/issues/42), the [approved local ticket](../../tickets/manual-qa-improvements/15-discoverable-staging-game.md), specification, relevant ADRs and [worker evidence](issue-42.md). The immutable specification baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Worker `92918c91de70d74ce103f753c6bb336683bb429a` contained its completion-time integration `e8636c7f50021dc069fcfb87bc874302a3f8947a`. Subsequent #36 QR/dependency changes through `87b17d2` were disjoint; an ordinary merge preserved both sets of changes without conflicts as `36428d1e051e6963f6d2cda5db394a5f2d6c1b87`.

## Independent review

No blocking correctness, security or scope findings. Applied ECC security-review and verification-loop guidance. No implementation fix or new TDD cycle was required; the worker's intended RED/GREEN and compatibility-fixture evidence remain in its record. ECC remains the sole selected implementation/TDD provider.

- The staging example is a virtual catalog entry. Its environment/fixture gate excludes production and development; persisted game flags cannot enable it. Competition additionally checks runtime and current competition availability, while practice remains independent of the competitive runtime. Fixed known slug/mode forms use the existing CSRF-protected POST route and fixed local redirects.
- Catalog rendering and launch redirects perform reads without creating wallets, rooms or financial operations. The own-participation query selects only the signed-in account and retains the return link when new modalities are closed. Existing room, practice, game, session and direct operation authorization remain authoritative; unverified accounts can practice but cannot compete or perform financial actions.
- Quote text uses the persisted room's entry, fee, population and start conditions. Instructions validate and prefer a saved match contract, preserving old equal-share explanations; supported waiting offers describe the new highest-score/tied-winner rules, actual duration, deterministic residual allocation and full cancellation refund. Unsupported metadata disables the visible reservation control and is rejected at the context boundary before a new reservation. Existing operation replay precedes that new check, so a held legacy reservation can still replay and release.
- Public player labels come from the existing username-only roster. HEEx escaping and DOM `textContent` remain in place. Client time/score feedback comes from bounded server snapshots; controls still send only sequenced movement actions. No score, winner or award selector, production fixture control, competitive bot, queue, capacity increase or automatic room replenishment was added.
- Reviewed the changed compatibility tests: the old unsupported snapshot is modeled with the original real paid entries retained, and refund, zero-fee and zero-net assertions remain. Legacy frozen payout readback and once-only result/history assertions are preserved. Runtime, settlement, recovery, ledger and practice engines are unchanged. No dependency, schema, credential or deployment change belongs to this ticket; #36's locked dependencies and independent audit evidence are retained.

## Merged validation

Commands ran at merge `36428d1e051e6963f6d2cda5db394a5f2d6c1b87` in the integration checkout, using `ERL_FLAGS='+S 4:4'`, `MIX_TEST_PARTITION=spec27_merge42` and pinned Node 24.16.0. Heavy checks were serialized with the coordinator; #34 used a brief intervening slot only after the initial compile/format process exited.

```sh
bin/mix-local compile --warnings-as-errors
MIX_ENV=test bin/mix-local compile --warnings-as-errors
bin/mix-local format --check-formatted
MIX_ENV=test bin/mix-local run --no-start /tmp/jm-spec27-merge42-coverage.exs
bin/mix-local assets.build
node --check assets/js/game.js
node --check test/e2e/catalog.spec.ts
node --check test/e2e/settlement.spec.ts
node --check test/e2e/staging-example.spec.ts
git diff --check 87b17d2..HEAD
```

The temporary coverage driver invokes the ordinary `Mix.Task.run("test", targets)` with these 23 affected files, while instrumenting the seven modules listed below:

```text
test/juegamuchachon_web/staging_catalog_test.exs
test/juegamuchachon_web/game_transport_test.exs
test/juegamuchachon_web/controllers/page_controller_test.exs
test/juegamuchachon_web/practice_journey_test.exs
test/juegamuchachon_web/rooms_journey_test.exs
test/juegamuchachon_web/versioned_payout_test.exs
test/juegamuchachon/rooms_test.exs
test/juegamuchachon/rooms_readiness_test.exs
test/juegamuchachon/rooms_runtime_test.exs
test/juegamuchachon_web/rooms_concurrency_test.exs
test/juegamuchachon_web/rooms_readiness_concurrency_test.exs
test/juegamuchachon_web/rooms_readiness_live_test.exs
test/juegamuchachon_web/admin_mode_draining_test.exs
test/juegamuchachon_web/mode_draining_concurrency_test.exs
test/juegamuchachon_web/admin_inspection_test.exs
test/juegamuchachon_web/admin_room_settings_test.exs
test/juegamuchachon_web/admin_room_settings_concurrency_test.exs
test/juegamuchachon/settlements_test.exs
test/juegamuchachon_web/settlement_test.exs
test/juegamuchachon_web/settlement_concurrency_test.exs
test/juegamuchachon/recovery_test.exs
test/juegamuchachon/recovery_concurrency_test.exs
test/juegamuchachon_web/recovery_test.exs
```

Result: **182/182 PostgreSQL tests passed**, zero failures, 138.6 seconds, seed 186086. Development/test compilation, whole-project formatter, asset build, four syntax checks and diff checks passed. No standalone TypeScript typechecker is configured or claimed. An initial invocation without `--no-start` started Repo before the new partition existed and produced setup connection errors; it was stopped before test results and corrected so the normal test alias owns database creation/migration and startup. This was setup failure, not intended behavioral RED. Separate local logs are `/tmp/jm-spec27-merge42-setup.log` and `/tmp/jm-spec27-merge42-regression.log`.

The worker's driver printed source coverage without exporting raw data. This single required merged regression therefore also collected independent coverage using OTP `:cover.compile_beam/1` and `:cover.analyse/3`, exporting `/tmp/jm-spec27-merge42.coverdata`. Source counts exclude generated line zero and deduplicate executable source lines; raw module counts are also recorded to distinguish them:

| Module | Source coverage | Raw module coverage |
| --- | --- | --- |
| Catalog | 12/12, 100% | 12/21 |
| Rooms | 316/335, 94.33% | 317/349 |
| PageController | 25/27, 92.59% | 28/40 |
| RoomsLive | 125/142, 88.03% | 125/155 |
| GameController | 10/10, 100% | 13/23 |
| GameComponents | 9/9, 100% | 9/20 |
| MatchResultLive | 42/46, 91.30% | 42/59 |

These reproduce the worker's source totals. Scoped gaps include PageController's terms action and onboarding redirect, RoomsLive clock/heartbeat and error paths, several Rooms defensive/connection/release paths, and MatchResultLive's revoked-session and pending-error states. They are not a whole-application measurement; the configured 80% application gate remains unchanged and is still required at #44.

The merged ticket files exactly match the reviewed worker, and the later QR changes are retained. Inspected the worker's browser assertions and raw restart summary: its **13/13** browser journeys cover discovery, readiness, authoritative winner/loser play, reconnect without another charge, idle ties, reservation cancellation, mobile unverified practice and transport guards. The existing actual three-VM-crash probe passed with preserved saved outcome, two full refunds, once-only terminal decisions, house fee 300 and zero pot/reserved/incoming balances. The clean disjoint merge and passing affected checks did not justify repeating those unchanged long runs. Those browser/probe results are worker evidence, not a newly executed merger run.

Local ticket acceptance is satisfied. Existing guarded operator preparation of supported offers remains a prerequisite for manual staging competition; no new public room-creation path was introduced. Final combined Standards/Spec review, assembled application coverage and separately authorized target acceptance remain coordinator/#44 work. No target deployment, actual mail, owner reset, production activation or final target-branch merge was performed.
