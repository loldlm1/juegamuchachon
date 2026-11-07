# Ticket107 B1 native-controls feasibility receipt

Scope: the [frozen observable task and smaller feasibility disposition](issue-107-heldout-resolution-protocol.md), under the [existing execution record](../spec-97.md). Isolated branch `trial/spec97-heldout-b1` starts from exact `02b24ecac90d4da5169e029065185045d391a19f`; original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`. Routine scoped commit/local integration is authorized; no tracker write, release, deployment, credential or cohort changes occurred. Coordinator integration tip `01004bb04eb708f1b41e0fc4fba48a0c5f2b0bab` is merged before handoff.

Native Chrome reports intermediate chord acquisition/release through `pointermove`, with trusted `button`/`buttons` transitions. Actual controls previously watched only down/up for mouse ownership. The minimal repair reads primary/secondary/middle masks1/2/4 during mouse down/move, exclusively for prepared unreleased0.5.2. Validated disabled binding remains false. Keyboard/native-button ownership remains independent. Historical release logic and saved gameplay/financial interpretations are untouched; earlier-release unit controls and native0.5.1 characterization pass. No0.5.3 promotion or backend/default change is selected.

ECC TDD evidence (Node's existing native runner; locked npm dependencies reused):

| Check | Actual result |
| --- | --- |
| `env -u DISPLAY -u WAYLAND_DISPLAY node --test --test-concurrency=1 test/benchmark/snake_mouse.test.mjs`, before product edits | Intended native RED:6PASS/5FAIL including failed parent,2.722364s. Primary release retained true/`aria-pressed=true`; reverse primary and remapped-secondary/middle acquisition retained false. Independent controls passed. |
| Same target after repair | GREEN11/11,2.660523s. |
| Final strengthened same target | GREEN13/13,2.942013s. Immediate callback/aria assertions require no simulation step; trusted raw events, capture outside canvas, saved0.5.1, remapping, disabled binding, keyboard ownership, reset/configure/disposal pass. |
| Sorted `assets/js/snake/*.test.ts` plus `assets/js/game_diagnostics.test.ts`, `node --experimental-test-coverage --test --test-concurrency=1`, production-source include/exclude filters |163/163PASS,12.891301s; aggregate97.37%lines/92.36%branches/91.73%functions; controls98.86/91.80/86.84. Exact argument vector is retained privately. |
| Existing `_build/esbuild-linux-x64 assets/js/snake/controls.ts --bundle --target=es2022 --format=esm` with private output | PASS9ms; `git diff --check` PASS. No configured standalone type/lint check is claimed. |

Environment: Node24.16.0, Playwright1.64.1, default headless Chromium156.0.8078.4, viewport1280×1000/DPR1; AMD A8-3850,4available CPUs. Browser WebGL probe reports ANGLE/SwiftShader; Canvas acceleration and complete cgroup limits remain unknown. Initial missing normal-Chrome executable and outdated-path diagnostic failures are retained as setup failures, never product RED; switching directly to the existing default scaffold resolved setup without installation.

Private0700 evidence directory: `/home/loldlm/.local/state/juegamuchachon/spec97-heldout-resolution-20261107/b1`; files0600. `phases.jsonl` attributes all gaps to explicit active phases; `commands.jsonl` retains executions/retries. Some initial direct reads/listing lack exact nested command timestamps and are marked unknown within known phases. Raw native events, expected/actual outputs and cleanup are retained. Browsers closed through awaited `finally`; all runners finished; owned dependency symlink removed. No app/database fixtures existed. No independent PID inventory is claimed.

Independent review/corrections and coordinator total timing remain pending. This establishes local client-input feasibility only; financial authority, sustained quality, Q9 improvement, #107/#109 acceptance and whole-spec completion remain unproved. Next: coordinator independent review and integration.

Coordinator integration disposition: the initial independent review missed an introduced outside-acquisition/post-reset ownership regression. A separate existing-unit holdout failed1/1 against825ce66; subsequent actual native cases reproduced it. The initial868.084-second endpoint is an unsuccessful repair verdict, not a speedup. Its record/artifacts remain preserved while correction/review continue from the original clock. Integration retains the stronger A1 production source and combines the independently authored tests; the initial B1 implementation is not shipped.
