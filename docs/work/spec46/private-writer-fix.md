# Private attachment diagnostic writer correction

Scope: the final-review private-file finding for [spec46](../spec-46.md),
following frozen helper source `889f3f4f48f5ea0afd3d098c51347ea1a36c50f6`.
Original review baseline remains `fca48744c6aab723843178d94300b40856eb6285`.
Worktree `tmp/agent-worktrees/spec46-private-writer-fix`, branch
`worker/spec46-private-writer-fix`. The Nov3 hybrid execution / Nov4 continuation
authorizes the ordinary task commit and branch push. No checkpoint commit series,
canonical record/GitHub write, application change or target action is included.

The local `onPrivateFailure` callback now calls
[`writePrivateDiagnostic`](../../../deployment/acceptance/private-diagnostic.mjs).
It requires a real parent directory owned by the current UID with permissions
0700, exclusively creates the destination (`wx`), sets permissions 0600 through
the new descriptor regardless of umask, writes JSON and closes the descriptor.
Occupied files and symlinks are refused without changing prior evidence. The
existing public index/stage/name versus bounded private message/stack handling,
first-error rejection, late-error suppression and target callback are unchanged.

ECC `tdd-workflow` was the sole implementation/test cycle, explicitly replacing
the delegated Matt TDD step. ECC security and verification guidance was applied
to this off-host sink. The coordinator independently read the helper and focused
GREEN log and reported no material source finding before commit.

## Actual RED and GREEN

Runtime: Node `v24.16.0`, executable
`/home/loldlm/.asdf/installs/nodejs/24.16.0/bin/node`; package-manager detector
selected npm from `package.json`. Tests use the repository's native `node:test`
runner, with the existing root `node_modules` linked read-only in use; no install
or dependency change occurred. Raw logs are outside the repository in the private
0700 directory `/home/loldlm/.codex/tmp/juegamuchachon-spec46/private-writer-fix/`.

1. Added [real filesystem tests](../../../test/benchmark/private_diagnostic.test.mjs).
   The initial missing-seam import failure in `missing-seam-red.log` is setup
   evidence only. It is not counted as the defect's RED.
2. Extracted the existing callback's unchanged unsafe `writeFileSync` operation
   into the seam, then ran the filesystem reproducer: exit1, 9 executed,
   **8 intended failures / 1 pass** (`filesystem-red.log`). Observed permissions
   000 under umask0777; existing file/symlink writes and shared/symlink parents
   were wrongly accepted. The real attachment integration test retained the
   original rejection but detected overwritten earlier evidence.
3. Implemented the narrow guard/exclusive descriptor writer and reran:

   ```text
   /home/loldlm/.asdf/installs/nodejs/24.16.0/bin/node --test test/benchmark/private_diagnostic.test.mjs test/benchmark/snake_attach.test.mjs
   ```

   Exit0, **11/11 PASS**, no skips (`focused-green.log`). The nine filesystem
   cases cover exact0600, occupied regular file, occupied symlink/target,
   parent0755/0750/0770, symlink parent, missing parent, and preservation of the
   original attachment rejection when the real sink refuses a write. The existing
   two correlation/late-error/storage-failure tests ran unchanged.
4. Coverage command:

   ```text
   /home/loldlm/.asdf/installs/nodejs/24.16.0/bin/node --test --experimental-test-coverage --test-coverage-include=deployment/acceptance/private-diagnostic.mjs --test-coverage-lines=80 --test-coverage-functions=80 --test-coverage-branches=80 test/benchmark/private_diagnostic.test.mjs test/benchmark/snake_attach.test.mjs
   ```

   Exit0, **11/11 PASS; helper lines/branches/functions 100%/100%/100%**
   (`coverage.log`). No refactor followed GREEN. Coverage applies only to this
   helper; it does not claim application or full acceptance-run coverage.

## Focused verification and limits

`verification.json` records exact commands/exits: Node syntax checks for helper,
local caller and test; `git diff --check`; changed-code secret/output scan (no
matches, expected rg exit1); unchanged workload/target/attachment-test comparison
against frozen889; and exact application build-input equality against immutable
image source `990b8b202c27c5f95e7f3ff081d757fe41a610d8`. All passed. The compared
build inputs are Dockerfile, .dockerignore, mix.exs/mix.lock,
package.json/package-lock.json, config, lib, priv, assets and rel. No new image is
required. No configured lint or typecheck applies to this native JavaScript slice.

The source is in the same task commit as this record. Exact Git blob pins are
`b587c2d707577a9e75a43dd7483c9f1a0bddce17` (writer),
`aff9b206ae26e8b9aee165a1a3649dfb2e10ffb4` (local caller), and
`23979067f4fe41d91c510aa234f53e2c4ddd5463` (new tests).

Filesystem behavior is measured on the local POSIX filesystem. Tests do not
simulate malicious same-UID concurrent parent replacement, a different-UID
directory, filesystem write/close hardware failures, or rerun the full
backend/game/operator proof. The private parent is an existing caller-owned run
directory; no permissions of pre-existing paths are repaired or widened. Existing
attachment logic preserves its original rejection when diagnostic storage fails.

Local correction: PASS. Actual twelve-player proof remains the primary worker's
next step after integrating/reviewing this clean task source; staging target
acceptance remains NOT PERFORMED and separately authorized.
