# Ticket #47 — explicit game integration boundary

Source: [approved ticket #47](https://github.com/loldlm1/juegamuchachon/issues/47),
[parent specification](../../specs/snake-primitive.md),
[execution record](../spec-46.md). Worker: `worker/spec46-issue47` in
`/tmp/jm-spec46-issue47`; immutable review baseline `fca48744c6aab723843178d94300b40856eb6285`.
The 2026-11-03 explicit hybrid execution authorizes this task commit and local
integration; the coordinator owns GitHub. Deployment, release and final main merge
remain unauthorized.

## Behavior and implementation

`Games.Integration` makes fixed game, catalog, saved profile and runtime adapter
decisions. The fixture remains the sole integration, subject to its existing
test/staging opt-in; persisted catalog flags and administrator access cannot enable
it in production. Contract readers remain independent of execution switches.

`FixtureProfile` owns the existing saved contract, outcome validation and pure payout
arithmetic. `Contracts` selects that supported profile before interpreting an
outcome or financial policy. The runtime selects a fixed adapter and delegates input
validation, simulation, snapshots and completion. It retains platform sequence,
rate, roster, terminal persistence and subscriber bounds. The platform retains all
wallet/ledger writes and the singleton aggregate gate with the existing lock order.

No migration, game publication, runtime registry, dependencies, new payout policy
or score/award selector was added. Metadata-only quotes and historical reservation
replay/release remain supported; recognized legacy equal-payout contracts and
fractional historical amounts retain their original interpretation.

## TDD evidence

Used `ecc:tdd-workflow` as the sole implementation cycle, replacing delegated Matt
TDD; no additional checkpoint commits were selected.

| Guarantee | Target | Actual evidence |
| --- | --- | --- |
| Unknown adapter/payout labels cannot independently select outcome interpretation | `game_integration_journey_test.exs`, selection test | Before production changes: seed `946501`, **1 passed / 1 failed**; expected `{:error, :invalid_outcome}`, actual `:ok` for an unknown adapter paired with a real time-generated result. After implementation: seed `48932`, **2 passed / 0 failed**. |
| Owner MFA configuration → catalog → quoted reservation/readiness → authenticated Channel input → finite saved outcome → once-only settlement → owned result and wallet history survives changed future settings | Same file, complete journey | Characterization was already GREEN before the refactor. Valid steering and controlled elapsed time produce scores 10/0, original entry 10, fee 3, prizes 17/0 and final balances 107/90; duplicate admission/input and foreign result access are checked. |

Initial test import/route errors and a rejected unknown-room DB setup were corrected
before the valid RED run; they are setup failures, not TDD evidence. The rejected
approach did not change the intentional metadata-only quote contract. Refactoring
moved fixture-specific decisions into the selected profile/adapter while keeping
the public journey GREEN.

## Verification and remaining evidence

Completed local checks:

- Focused ExUnit: **90 passed**, 109.1 seconds, seed `173880`; new public journey,
  game transport, staging catalog (including metadata-only quotes/release), room
  journey/readiness, authoritative runtime, settlement/results, versioned payouts
  and recovery.
- Development and test `compile --warnings-as-errors`,
  `format --check-formatted` and `git diff --check`: passed.
- `node --test test/benchmark/protocol.test.mjs`: **6 passed**, including sequence,
  reconnect and terminal read-back protocol checks. This uses local/fake sockets,
  not a staging workload or performance measurement.
- Guarded Playwright `game.spec.ts` and `settlement.spec.ts`: **6 passed**, 6.5
  minutes. Covers authoritative replay/reconnect, saved-result reload, bounded
  fragmented messages, live play through automatic once-only settlement/wallet/
  ranking, exact fractional historical tie conditions and waiting cancellation.
  The existing isolated harness also completed its asset build.
- The coordinator independently reviewed the Integration, FixtureProfile, Contracts,
  Session, Games, Catalog, Rooms and Settlements diff: no actionable correctness or
  security finding; fixed selection, legacy math and aggregate lock order preserved.

- `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec46_47 bin/mix-local test --cover`:
  **578 passed**, 314.5 seconds, seed `476931`, **89.04%** measured coverage
  (minimum 80%). Includes the existing actual PostgreSQL admission/readiness,
  settings, settlement and recovery concurrency suites. Log:
  `/tmp/jm-spec46-issue47-coverage.log`; generated local HTML: `cover/`.
  Selected modules: Integration 91.67%, Contracts 100%, FixtureProfile 97.96%,
  FiniteFixture 97.37%, Session 93.04%, Rooms 94.08%, Settlements 96.83%.

Coverage is not complete; existing defensive/error paths remain uncovered. No
snake gameplay, staging capacity/performance, release or target acceptance is
claimed by this fixture preservation slice. No dependency, TypeScript or lint
configuration changed, and no separate typecheck/lint runner was invented.

The isolated database partition is `spec46_47`; browser database/port are
`juegamuchachon_e2e_spec46_47` / `4147`, with fake mail and no external base URL.

## Integration handoff

Merged current local integration `5ce3a2a` by fast-forward, with no conflicts; its
changes were documentation only. Postmerge affected journey: **2 passed**, 5.6
seconds, seed `117571`; repeated format/diff checks passed. The coordinator has the independent review;
fresh merger review and shared integration checks remain coordinator work.

Next action: return the task commit for coordinator integration. Staging acceptance
is not performed by this task; parent real-game acceptance is still required in the
later selected tickets.
