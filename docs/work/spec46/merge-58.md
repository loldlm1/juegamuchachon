# #58 — independent update and recovery integration

Reviewed the [approved ticket](../../tickets/snake-primitive/12-update-recovery-and-history.md),
[specification](../../specs/snake-primitive.md), recovery/release ADRs, [game
standard](../../agents/games.md), full worker diff and [worker evidence](issue-58.md).
Applied `ecc:security-review` and `ecc:verification-loop` under the selected
2026-11-03 hybrid execution, continued 2026-11-04. That grant authorizes this
ordinary local integration and evidence commit; the coordinator alone owns the
shared execution record and GitHub. ECC remains the sole implementation TDD
provider. No implementation changes were needed during this independent review.

## Revisions and review

- Immutable original main baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `dae011f4ab0af81e8efd135e5966467b9a6b774d`.
- Clean pushed worker `worker/spec46-issue58`, worktree
  `tmp/agent-worktrees/spec46-issue58`:
  `6b50302974886bb9a247d060a2682f4363c1cb2c`.
- Conflict-free ordinary `--no-ff` merge:
  `7bf35a97464dc0276b2507d456c06b2da50d67c2`.

Reviewed all 21 unmerged files, including the original implementation, preserved
legacy identifiers, acceptance-helper fixes and final actual-image packet.
No blocking correctness, regression, security or scope finding remains. Before
this evidence file, the only integrated-tree difference from the worker was the
coordinator's newer `docs/work/spec-46.md`, which the merge preserved.

Snake refunds retain their original room's game/release identity. Recovery still
validates the saved authoritative result and shares the existing row1/Match and
wallet locks with settlement; no result override or second financial boundary
was added. Genuine input/earned boost/contact/deadline tests cover saved-result
settlement, invalid/unsaved-result refund, restart, disconnect/return, exact
ledger/child effects, public receipts and settled-net rankings. Separate actual
PostgreSQL backends exercise competing wallet operations and SQL failures before
the final save and during settlement, with transaction rollback and retry.

The fixed staging capability is separately default-off and still requires the
runtime and ordinary master/child admission decisions. Production remains
dormant even with the copied flag. Development initializers remain separate.
Format4 retains the existing operator's bounded state, restricted row1 drain,
prefix recovery, unknown/failure phases and historical execution exclusions,
while admitting only the exact pinned 22-to-27 expansion from final spec27
59023d5. Existing format3 error identifiers remain unchanged. Old binaries cannot
start, roll back, restore or confirm under format4; the exact running predecessor
can drain and stop. Historical conditions, original row identities/columns and
saved receipts remain preserved.

No dependency, lockfile, hook, plaintext credential, credential source or public
financial authorization changed. Added-line secret scanning and source review
found no new credential exposure or production network operation. The external
rehearsal uses owned labelled resources, fake mail and a loopback gateway; its
wallet comparison binds `user_id`, exact row counts and every original column.
Inspected the retained focused helper evidence: **2 intended RED** failures for
the missing preservation function, followed by **2 GREEN**; earlier vanished
`/tmp` logs and historical failures remain explicitly historical in the worker
record.

## Fresh checks on the merged revision

All compiler/public/operator/native checks waited for #56's explicit heavy-window
release. Main checkout/build was exclusive to this reviewer. Commands used Node
**24.16.0**, local PostgreSQL, `ERL_FLAGS='+S 4:4'`, `bin/mix-local` and the fresh
partition `MIX_TEST_PARTITION=spec46_merge58_20261104` where applicable.

| Check | Actual result |
| --- | --- |
| Development/test `compile --warnings-as-errors` | Both passed; 5.515s / 5.502s command time. |
| Focused authenticated Snake recovery, real-PG faults/races, legacy recovery, per-game settings, whole funding and deployment gates | **55/55 passed**, seed **58058**, 38.3s suite / 47.533s command. |
| Operator formats1–4, prior/new forward admission, core release/compatibility and pending-owner expansion | **106/106 passed**, 97.867s suite / 98.661s command. |
| Affected native acceptance helpers | **26/26 passed**, no skips/cancellations, 7.161s command. |
| Repository format and full Tailwind/esbuild assets | Passed; 5.004s / 6.393s command. |
| Rehearsal Node syntax, changed Python AST syntax and integrated diff whitespace | Passed. |

The backend command selected these nine complete suites:

```text
test/juegamuchachon_web/snake_recovery_journey_test.exs
test/juegamuchachon_web/snake_recovery_concurrency_test.exs
test/juegamuchachon/games/snake_execution_test.exs
test/juegamuchachon_web/deployment_configuration_test.exs
test/juegamuchachon/recovery_test.exs
test/juegamuchachon/recovery_concurrency_test.exs
test/juegamuchachon_web/recovery_test.exs
test/juegamuchachon_web/per_game_settings_test.exs
test/juegamuchachon_web/wallet_validation_test.exs
```

Operators ran `python3 -m unittest test_spec46_forward test_spec27_forward
test_staging_release test_release_compatibility test_pending_owner_compatibility`
with `PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=test/operations:.`. Native checks ran
`node --test test/benchmark/acceptance*.test.mjs`. No standalone semantic
TypeScript checker or JavaScript linter is configured; syntax and bundling are
not represented as semantic type checking. The existing unmatched e2e-helper
loader warning remains; deliberate persistence-failure traces are test evidence.

Raw commands/results/logs are retained under
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/merge58/`, particularly
`results.json`, `public-recovery-pg-legacy.log`, `operators.log`,
`native-acceptance.log`, `static-packet.json` and `actual-packet-result.json`.

## Attributed coverage and actual-image proof

Fresh Git comparisons establish identical application/image inputs across frozen
backend source `012b899`, built source `d13c77d`, external helper `17ce35e`, final
worker `6b50302` and merged `7bf35a9`: Dockerfile/ignore, Mix/npm manifests and
locks, config, priv, lib, assets and rel. Operator production/tests and relevant
ExUnit suites also match the covered source; current acceptance helpers match the
executed helper. Committed packet JSON matches the retained raw reports.

Therefore the inspected worker full run remains attributable: **712/712 passed**,
seed **232443**, 392.5s suite, **90.44% measured backend coverage**; unchanged N12
five-minute public catch-up **3.709932s** under the original five-second caller.
Worker operators passed **163/163**, **1161/1400 = 82.93% line coverage**;
release **90.97%**, compatibility **92.47%**. Unchanged configure-defaults **66%**
and verify **46%** remain gaps; branch coverage was not measured. Worker full
native acceptance passed **45/45**. These are attributed worker measurements,
separate from the fresh focused checks above. No redundant whole backend,
rebuild or actual gameplay rehearsal was run during this merge.

Independently inspected the actual predecessor-to-image rehearsal receipt:
**259.597s**, run `7e0cb605-695d-4a2a-828d-541b8dd2a3da`, helper `17ce35e`.
It preserves original rows/keys, global/copied settings, password/MFA ciphertext,
three signed sessions plus fresh password/TOTP access, fractional fixture history
and successful whole/12.34 identity retries without new financial effects. It
executes actual 30-second real-clock/public-input Snake, ordinary owner draining,
settlement, same-image restart and scoped cleanup. The [artifact](issue-58-artifact.json),
[rehearsal](issue-58-actual-rehearsal.json), [policy](issue-58-actual-policy.json),
[forward evidence](issue-58-forward-evidence.json) and
[format4 contract](issue-58-compatibility.json) remain source-specific.

Fresh read-only loaded-image/local-policy verification passed and reproduced the
committed policy receipt. It revalidated the actual candidate archive
`ca4c7958504059d2273fa50a37d25bf782cceb319c7d8167bfdbd6c9f98ab329`,
**47,095,842 bytes**, image `sha256:1ecf54c36b3a00f37e919953f4b68f6dacc8a9fc961e1c2562c781fee20d9c3d`,
and the separate actual old re-export `9bb6d1f0…`, **46,992,810 bytes**. It also
rechecked source/scope/config identities, specific start/rollback/restore/confirm
and defensive-backend denials, selection-byte preservation and new-image
resolution. Those operator selections are local fixtures, not deployed history.

Clean-source `compatibility.prepare(..., spec46_forward=True)` on `7bf35a9`
reproduced the committed contract exactly, including the actual 59023/1c2/ca74/
d13c77d tuple, all 27 migration hashes and evidence SHA256
`21eaeb44bf1bda80fc6e0be1eba674da32912e37eb048e651a55fd1a1a1ddace`.
The original historical old archive `92c4…`, **46,989,225 bytes**, is missing
after `/tmp` loss and was not revalidated or relabelled as the new export.

## Acceptance limits

Local **#58 integration acceptance passes**. The read-only target inventory is
unchanged. Its retired22ad record still needs the old operator's ordinary scoped
cleanup in a separately authorized future target window before installing the
four-artifact contract; no target state or history was erased here.

Target acceptance: **NOT PERFORMED**. No deployment, final main merge, release,
SMTP, production or cash activation occurred. This local #58 candidate is not
the final assembled artifact or FPS/latency evidence. After #56 integration,
#59 still needs its own immutable image, combined review/checks and actual
twelve-active-player staging acceptance. The coordinator owns shared-status
updates and those next dependency decisions.
