# Private diagnostic fixture umask correction

This narrow review fix supports [spec46](../spec-46.md), all selected tickets
#47–#59 and the existing draft PR60. It starts at exact frozen helper
`f9bc51830eb9616f050e5becc4d138157e4a14db`; the immutable review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`. Branch
`worker/spec46-private-writer-fixture-fix` uses its own worktree at
`tmp/agent-worktrees/spec46-private-writer-fixture-fix`. The Nov3 hybrid execution
and Nov4 continuation authorize the ordinary task commit/push. The coordinator
retains the canonical execution record and shared GitHub updates.

The last [filesystem/attachment case](../../../test/benchmark/private_diagnostic.test.mjs)
requested an occupied file with mode 0644, but file creation applies the inherited
umask. Under 077 the fixture was 0600, so its final hardcoded 0644 preservation
assertion failed even though the writer correctly refused the occupied path and
preserved the original rejection and bytes. The fixture now explicitly applies
0644 before invoking the writer. This keeps the meaningful nonprivate-file
preservation assertion independent of the invoking process's umask. All existing
mode, bytes, inode, symlink, first/late-error and original-error assertions remain.

ECC `tdd-workflow` was the sole test cycle, explicitly replacing delegated Matt
TDD; no nested orchestration or extra checkpoint series was used. This cycle's
RED is a **test-fixture portability/setup assumption**, not a production writer
defect. No production source changed and no refactor was needed after GREEN.

## Actual focused evidence

Runtime: Node `v24.16.0` at
`/home/loldlm/.asdf/installs/nodejs/24.16.0/bin/node`. The installed ECC detector
selected npm from `package.json`; these files use native `node:test`. Existing
ancestor `node_modules` resolved the existing dependencies; no install, dependency
change or shared dependency write occurred. Private raw logs and command receipts
are under the 0700 directory
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/private-writer-fixture-fix/`.

Before the edit, the exact f9 source ran under inherited 077:

```text
/home/loldlm/.asdf/installs/nodejs/24.16.0/bin/node --test test/benchmark/private_diagnostic.test.mjs test/benchmark/snake_attach.test.mjs
```

`focused-red-umask077.log` and its result receipt record actual exit 1 in 2.134s:
11 executed, 10 PASS/1 FAIL, no skips. The only failure is the final occupied-file
assertion at line 59: actual 384 (0600) versus expected 420 (0644). The original
attachment-error and bytes assertions had already passed.

After the one-line fixture correction, both inherited 077 and 022 ran:

```text
/home/loldlm/.asdf/installs/nodejs/24.16.0/bin/node --test --experimental-test-coverage --test-coverage-include=deployment/acceptance/private-diagnostic.mjs --test-coverage-lines=80 --test-coverage-functions=80 --test-coverage-branches=80 test/benchmark/private_diagnostic.test.mjs test/benchmark/snake_attach.test.mjs
```

Both commands actually exited 0, **11/11 PASS**, no skips. The 077 receipt records
5.494s; the 022 receipt records 5.327s. Both report the unchanged writer at
**100% lines, branches and functions**, exceeding each 80% threshold. Raw files are
`focused-green-umask077.log`, `focused-green-umask022.log` and their corresponding
`-result.json` receipts. The corrected test blob is
`5403f26a0723a924d06b3abf3700b55e6167f35a`.

## Verification and handoff

`verification.json` records actual exit 0 for both affected test files' Node
syntax checks, `git diff --check`, exact unchanged `deployment/` comparison
against f9, and exact application/build-input equality against immutable image
source `990b8b202c27c5f95e7f3ff081d757fe41a610d8`. Build inputs compared are
Dockerfile, .dockerignore, mix.exs/mix.lock, package.json/package-lock.json,
config, lib, priv, assets and rel. Writer blob remains
`b587c2d707577a9e75a43dd7483c9f1a0bddce17`; workload blob remains
`d0f5a161f403eb809150f93a88876e9fa555459b`. Manual diff review confirms the only
executable edit is the fixture chmod; no secret/output or dependency surface was
introduced. No configured lint/type task applies to this native test-only slice.

The primary confirmed its latest clean tip is still f9 and its pending changes
are documentation/public evidence only. It will normally merge this clean task
commit, merge the latest root documentation tip and finalize the proof packet.
The existing actual same990 N12/300s/360s-capture proof remains attributed to its
real helper source f9; this test-only correction does not relabel or rerun it.

Coverage is limited to the private writer. The affected 11 cases were rerun; the
unaffected native/browser/backend/game/operator suites were not repeated. Local
fixture portability correction: PASS. Target acceptance remains NOT PERFORMED
for the overall specification. No image build, browser/game run, target, release,
SMTP, production or cash action occurred in this task. No owned command remains
running. Next action: primary integrates the clean task commit and the independent
merger completes its remaining proof reconciliation.
