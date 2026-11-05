# Independent trace-control security and verification

Same open draft PR60, approved [stabilization amendment](stabilization-amendment.md)
and [ADR0013](../../adr/0013-bounded-game-incidents-independent-of-gameplay.md).
Immutable original review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`. This is the narrow correction of the
[final review](stabilization-final-review.md)'s live trace-control P2 and affected
backend regressions, not a new whole-spec review or target acceptance.

The independent reviewer started branch `worker/spec46-merge-trace-control` in
`tmp/agent-worktrees/spec46-merge-trace-control` at accepted integration
`31382c8ae0e870239af1a81254c65168778fd28a`. Frozen primary
`ef95307fd6a506f6dc887fa3a992e489af16cc6e` was normally merged at
`30de52f06da42cc056812808455d2abf54f56ea5` before final checks. No reviewer product
patch was made. Only this independent evidence is added to the tracked tree.

## Review result

**Accepted locally; no new security or correctness finding.** The typed helper
provides the missing no-start transport to the existing live Journal. Only that
writer applies requests; no app/Repo/second Journal startup, code evaluation,
network listener, public route, dashboard, dependency or privilege is added.
The unsupported deployed RPC claim is replaced with queued/applied instructions.

The owned 0700 directory and published 0600 regular single-link files, ancestor
symlink rejection, fixed filenames/schema, 1025-byte bounded read, 1024-byte JSON
limit, single atomic publication slot, per-boot nonce, strict sequence,5-second
TTL, one-second polling and four-request/minute cap were inspected. Replay,
stale boot, abandoned publication and active renewal cannot extend a window.
Existing 30-second/120-event/64-window/shared 10-event trace limits, 250-event
journal admission, 256 pending messages, 50 MB/seven-day persisted reports and
1000-record/1 MB export maxima remain in place. Unsafe input or IO disables only
control; source inspection and executable probes preserve the recording writer.

Channel joins retain server correlation for every valid join. Only an explicitly
valid user/match-bound signed diagnostic request receives the two-field transient
client extension; malformed optional metadata still permits valid gameplay.
Raw `{}` replies preserve every authoritative field. The original five reconnect
journeys and their exact whole-state equality assertions have no diff from 31382.
No credential/session/CSRF/context token, raw traffic, URL, DOM, exception text or
unneeded personal identifier is introduced in control or report output. Financial
authority, admission, wallets, settlement and saved game conditions are unchanged.

All four final production SHA256 values exactly match preliminary source review:

| File | SHA256 |
| --- | --- |
| `config/runtime.exs` | `6ac748f475ec8747cfbeab2760310b5073161f06f05038fce6f989461311c62f` |
| `lib/juegamuchachon/diagnostics/control.ex` | `58c71fd61d3df8a63dfa72b9c1849ce3e061baac6aac0615780fafb675d659ac` |
| `lib/juegamuchachon/diagnostics/journal.ex` | `08c1714818f8f7f546b174c01a72910b1875b9ad37db803b2d2279943b6084a6` |
| `lib/juegamuchachon_web/channels/game_channel.ex` | `7ee88ade6976fd54f5d9e46e34057ced811634ba2f6d876a394176b755072ab0` |

## Independent executed checks

Private copied dependencies/build outputs use locked Ecto 3.14.3 from accepted
mechanics; the root's stale 3.14.2 tree is not used or mutated. The approved local
`.env.dev` copy is 0600, with owned PostgreSQL partition `_trace_control_merge`.
No raw `.envrc`, target credential, target SSH session, owner/MFA identity or
mail service was read or used. The authorized repository branch push uses its
ordinary Git transport. ECC security-review and verification-loop guided this
check.

Commands below ran with `MIX_ENV=test MIX_TEST_PARTITION=_trace_control_merge
ERL_FLAGS='+S 4:4'` in the isolated worktree:

```sh
bin/mix-local compile --force --warnings-as-errors
bin/mix-local format --check-formatted config/runtime.exs \
  lib/juegamuchachon/diagnostics/control.ex \
  lib/juegamuchachon/diagnostics/journal.ex \
  lib/juegamuchachon_web/channels/game_channel.ex \
  test/juegamuchachon/diagnostics/control_test.exs \
  test/juegamuchachon/diagnostics/journal_test.exs
bin/mix-local test --cover --export-coverage independent-trace-control \
  --seed 529211 --max-cases 8 test/juegamuchachon/diagnostics \
  test/juegamuchachon_web/game_diagnostics_test.exs \
  test/juegamuchachon_web/game_transport_test.exs \
  test/juegamuchachon_web/snake_reconnect_journey_test.exs
bin/mix-local run --no-start tmp/independent-trace-control/boundary_probe.exs
bin/mix-local run --no-start tmp/independent-trace-control/coverage.exs
git diff --check 31382c8ae0e870239af1a81254c65168778fd28a..HEAD
```

| Check | Actual result |
| --- | --- |
| Forced compile, format, whitespace | PASS, exit 0. No separate type checker exists for this Elixir change. |
| Focused PostgreSQL ExUnit | **50/50 passed**, seed 529211/max 8, 23.0s tests/47.39s command, exit 0. Includes original reconnect equality, bounded queue/export, ingestion authorization/CSRF/schema/failure isolation and transport. |
| Actual separate OS process | PASS in the independently executed control test: different PID, no app Supervisor/Repo/Journal before or after helper calls, parent live automatic poll applied the request, exactly two trace events admitted and the third dropped. Local UID 1000, with 0700/0600 checks. |
| Additional private probes | **7/7 passed**, seed 857916, 0.6s tests/4.25s command, exit 0. Eight concurrent publishers reserved exactly one request; hardlink, populated 0644 file, unknown namespace entry and FIFO failed closed while recording remained live; empty abandoned `.next` was reclaimed; synthetic wrong-UID control state failed closed. |
| Affected source-line coverage | Control **144/160=90.00%**, Journal **92/99=92.93%**, GameChannel **74/88=84.09%**; combined **310/347=89.34%**, extraction exit 0. Each exceeds 80%. |
| Static/runtime contract | PASS: no dependency/lockfile/assets/router/Dockerfile/Compose/release-validator diff in this correction; existing image UID 10002, private `/tmp` tmpfs and enforced `RELEASE_DISTRIBUTION=none` retained. |

Coverage was independently imported from `cover/independent-trace-control.coverdata`
with Mix-compatible line counting: discard line 0, deduplicate source lines and
prefer covered entries. This is focused executable-source-line coverage, not
branch or whole-backend coverage. Defensive IO/race branches remain uncovered;
the wrong-owner executable seam uses a synthetic UID state, not a foreign-owned
fixture. Private probes/logs/coverage remain ignored. No client implementation
changed; primary 116/116 Node results remain attributable to its identical client
inputs, and no browser rerun is claimed for this correction.

The primary's [RED/GREEN evidence](stabilization-diagnostics.md) is retained rather
than represented as an independent RED rerun. The original f530 whole-backend
run remains RED 779/782. Its masked journal exit cause is unresolved, not proven
to be a timeout. The fixture's bounded asynchronous drain-completion wait retains
the exact 256 queue assertion, process-alive assertion and production 5-second
export API; this focused GREEN does not replace the coordinator's mandatory
whole-backend repeat with coverage.

## Remaining gates and handoff

This review closes the local C source/security correction and focused regression
gate. It does not establish actual release/D2 or staging/P1 acceptance. D2 must
exercise the new immutable release's no-start helper as UID 10002 against its live
writer during the real 30-second game, observe a typed runtime trace, and retain
distribution disabled. Local two-VM unit proof does not substitute for that
artifact receipt, current 7a→new 29 preservation or deployment persistence.

The original P1 still needs diagnosed staging attachment cause and matching
correction, identifiable real N12/300-second play/360-second capture, desktop and
touch causal response, exact financial/UI/ranking/replay readbacks and scoped
cleanup. Existing 7a/schema 28 `awaiting_verification`/`known_good:false` state and
historical receipts are not relabeled. No target action occurred here. PR60
remains draft; no main merge, production/cash or SMTP authorization is inferred.

All reviewer-owned commands, test VMs, helper child process and Journal fixtures
completed; no server, watcher, background job or second writer remains. Clean
worktree and private local test artifacts are retained for the coordinator.
Next: integrate this branch, close the focused Spec/Standards review, then repeat
the failed whole-backend gate before freezing/building the new artifact.

## Second bulk-fixture acceptance

The coordinator's subsequent whole-backend run39768 completed **RED 789/790**,
exit 2, 465.235s, with only the 250-record suspended Journal fixture returning
`:unavailable` at export. Its unchanged unchunked N12 caller passed in 3.670570s.
These are coordinator-provided results, not new independent executions; the
masked export exit still does not prove a timeout or crash cause.

Frozen primary `60c4f8c0be48d40e7088af6ea908938b2f23f77c` is accepted without a
new finding. The reviewer normally merged current integration
`3177f65b151363cd4494f71391e22307f986098b`, then the exact primary at
`e8146006604532d20d4fed4d1fafcb2ecdf151f9`. The primary diff contains only its
evidence append and two assertions after resuming the 250-record fixture:
the existing `await_empty_queue(journal, 30_000)` precondition and process liveness,
matching the already accepted 256-record case. Exactly 250 admissions and all
250 exported records, the <=256 mailbox check, post-stop drop assertion and
production five-second export API remain unchanged.

Independent read-only checks passed with exit 0: exact diff inspection,
`git diff --check 3177f65..HEAD`, whole-tree equality to primary60c4f8c before this
note, and `git diff --exit-code 3177f65..HEAD -- lib assets config deployment
Dockerfile mix.exs mix.lock package.json package-lock.json rel priv`. All runtime,
client, configuration and build/deployment inputs are byte-identical to3177f65.
The primary reports **9/9 Journal tests passed**, 2.3s, plus formatting/whitespace
PASS; those results retain primary attribution. No reviewer test, build,
performance job, credential or target operation was started for this fixture-only
review, leaving the coordinator's required whole-790 repeat exclusive.

No new coverage or timing guarantee is claimed. The two actual whole-suite RED
receipts remain preserved; current full-suite/coverage GREEN and the existing
actual-release D2/staging P1 gates remain required. The next action is the
coordinator's normal integration and completion of its unchanged-seed/four-scheduler
whole-backend run. This note does not claim an immutable image exists.
