# T11 / #128 — two harness bounds corrections

**Two P2 findings corrected locally; T11 remains unaccepted.** This receipt follows the independent review of `bfe92264d3dfb2212046d922e680c1764f4273eb` and the [Start inspection](issue-128-start-inspection.md). No combined/browser/Phoenix/PostgreSQL/MCP run occurred here. AC7 and the complete native return/result/ranking proof remain absent; the [earlier receipt](issue-128-return.md) retains the ten-criterion matrix and historical failures.

Root owns integration, the shared execution record/manifest, GitHub and acceptance. Work is isolated on `worker/spec117-issue128-bounds`, starting at `dfa5a8f590b665d7aa35163bb638670470826463` (reviewed candidate plus root metadata `6cb8ca534b55759850b265107f5b09fd9ae51e5d`). Original review baseline remains `fd99041df35790d87107f0240b1e9cd1f1a6a899`. Existing hybrid authorization covers the scoped task commit/push; no final main merge, release, deployment or hosted preview is authorized by this correction.

## Corrected behavior

- Each actual synchronous fixture runs through the 14-line test-only [helper](../../../test/e2e/support/combined_fixture.mjs), with an OS-enforced timeout of the smaller of 30 seconds and its remaining monotonic case budget. A `beforeAll` hook starts that conservative 180-second budget before test-scoped setup. Seven seconds remain reserved for the existing 3-second diagnostic and 3-second secondary-context close. `SIGKILL` terminates the owned child even if it ignores `SIGTERM`; the existing launcher uses `exec` to run Mix. No other process is targeted. Exhausted budgets refuse to launch a child.
- Seed, before/after practice account proofs, frozen/before-return/returned/settled proofs receive distinct safe phase markers. Child errors retain only the phase and `deadline exceeded`, `case budget exhausted` or `child failed`; they attach no original command, code, output or cause.
- The secondary page receives the same 5-second action and 10-second navigation defaults as the primary page before login. Login, room navigation, reservation and readiness receive phase markers. Existing caught/bounded diagnostics and close preserve the original exception.

Direct diff review retains every existing oracle, enabled native Start focus/Enter flow, the whole-case 180-second timeout, 15-second return allowance, exact new-connection/rendered-revision/board/freeze proof and all account/entry/settlement/ranking expectations. The new helper is included in the final runtime source-hash list. No production module, fixture semantics, stylesheet, dependency or lockfile changed; prior receipts and root-owned records remain untouched.

## Focused TDD and direct checks

ECC `tdd-workflow` was the sole meaningful implementation cycle, explicitly replacing delegated Matt TDD. The [regression](../../../test/e2e/support/combined_fixture.test.mjs) first exercised a literal extraction of the existing unbounded call. This is a harness regression, not a newly reproduced product defect. Additional checkpoint commits were not selected.

| Actual check | Result and scope |
| --- | --- |
| `node --test test/e2e/support/combined_fixture.test.mjs`, RED | 1/4 PASS, 3 intended failures, 2.429 s: private child failure was exposed, a child ignored the remaining deadline, and an expired budget still launched. The child self-exited after 1.5 s to keep RED finite. |
| Same target, GREEN | 4/4 PASS, 1.171 s: successful receipt preserved, failure sanitized, actual SIGTERM-ignoring child killed/reaped (`ESRCH`), expired budget launched nothing. No database. |
| Node native coverage report | UNMEASURED: explicit include attempts produced an empty file table. Its default aggregate 100% is excluded. Raw capture retained; the final capture run passed 4/4 in 1.329 s. |
| Existing pinned offline converter | `v8-to-istanbul` 9.3.0 / `istanbul-lib-coverage` 3.2.2, reused outside the app without installation. One exact helper capture: lines/statements 14/14, functions 1/1, branches 6/6; no uncovered lines or union. These are direct-source V8 range metrics, not AST instrumentation or browser coverage. |
| Playwright `test test/e2e/combined_games.spec.ts --list` | PASS: exactly the existing one Chromium case. No browser or server launched. |
| Node helper/regression syntax, diff, local links, source/dependency boundary and private modes | PASS. No strict standalone TypeScript or app build was selected for this small test-only correction. |

Private 0700/0600 evidence: `/home/loldlm/.local/state/juegamuchachon/spec117/issue128/harness-bounds/`, including environment, RED/GREEN/status logs, coverage attempts/raw capture, exact helper source, source-qualified Istanbul summary and collection/direct-check receipts. Previous evidence is preserved separately. The temporary dependency symlink used only for collection was removed; the tiny children self-exited or were reaped, with no browser/profile/server/database resources created or changed.

| Exact source | SHA256 |
| --- | --- |
| `test/e2e/combined_games.spec.ts` | `975b4059583994aaa2e1b8ac94a1939f58ab076f8e6ed52c2288edd7d0f94d61` |
| `test/e2e/support/combined_fixture.mjs` | `fc14c0f7ae5705624bb52967275f8198901de8b98a7ebdb143cc8d65fb916a89` |
| `test/e2e/support/combined_fixture.test.mjs` | `35af55865ba6c8cc0466ad5d9d7984dd45e631e26cb3e8966c3aa0f67b37b1cf` |
| Unchanged `assets/js/bolas/competitive.ts` | `ed5d7507000237875f216136d77350a939d8a5ea9e0e22f64308f371c6ee08e4` |

Prior production coverage is inherited unchanged, not rerun or enlarged: Rankings 136/137 (99.27%, missing 28), RankingLive 100/101 (99.01%, missing 227), competitive 139/151 (92.05%, missing 15–23/149–151), shared standings 77/77. Helper coverage supplies no native or full-application coverage. Strict TypeScript and complete AC7 evidence remain missing.

Actual runtime proof retained by root at `issue128/harness-bounds-runtime.json`: native `juegamuchachon-pixi-engineer`, `gpt-6.1-sol`, effective `xhigh`, child `01a1c79c-f56d-7143-a5ce-30c9666dd93b`. Project Pixi/identity guidance was applied directly, without recursive delegation, an excluded ECC skill, new visual direction or MCP use. Maintained [Pixi index](https://pixijs.com/llms.txt)/[Application guidance](https://pixijs.com/8.x/guides/components/application) and [Node 24 child-process guidance](https://nodejs.org/docs/latest-v24.x/api/child_process.html#child_processexecfilesyncfile-args-options) were consulted. No Pixi API changed. Role/configuration evidence does not establish owner acceptance.

Execution used Node 24.16.0/npm 11.13.0 on the existing Linux AMD A8 four-CPU test-driver host. Its cgroup ancestor constraints remain incomplete; no browser/server/database environment was measured. Controlled deadlines and these tiny child checks establish no native game performance, capacity or historical slowdown cause.

**Next action:** root has the same independent reviewer check the two P2 resolutions on the frozen pushed candidate before assigning the one required combined acceptance attempt. AC7, complete native return/result/ranking proof, all-twelve Standards/Spec review and later owner acceptance remain required.
