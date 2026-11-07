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

## Independent holdout regression and correction

The initial **13/13 local PASS and independent complete verdict were false positives for repair completeness**: they omitted arena-origin ownership. Coordinator's later independent holdout found that pressing outside the arena, then moving into it with the configured mouse button held, acquired boost. A reset/configure also allowed that old held gesture to reacquire on movement. B1 introduced this regression; the original first-report defect was fixed, but compatibility was incomplete. The coordinator preserves the initial868.084-second review verdict as incorrect; it is not the final resolution time. Timing continues from the original start through this correction, re-review and cleanup. No prior artifact is discarded.

Native holdouts were added to the existing scaffold before changing `825ce66` production code. All three new scenarios failed with outgoing boost:true/aria:true instead of false: **RED12PASS/4FAIL including parent**,2.940034s. Focused source checks independently gave **RED10PASS/2FAIL**,0.360783s. These are product failures, separate from the earlier setup failures.

The correction requires a mouse gesture acquired by a canvas mouse down before chord masks may update boost. Reset/configure, cancellation, capture loss, final release and a zero-buttons observation invalidate ownership. Held movement/chord events cannot recreate it; a fresh arena press can. The existing exact0.5.2 guard remains; historical interpretation, keyboard/native-button ownership and server authority are unchanged.

Actual serial verification using the same commands/selections above:

| Check | Corrected result |
| --- | --- |
| Native component target, including outside-start, post-reset/configure held movement/chords and fresh-press recovery | **16/16PASS**,3.145293s; trusted native events and immediate callback/aria values retained. |
| Focused controls source | **12/12PASS**,0.402562s. |
| Full sorted client selection with production-source coverage | **164/164PASS**,13.228869s; aggregate97.37%lines/92.48%branches/91.73%functions; controls98.89/92.00/86.84. |
| Same targeted esbuild controls build; diff check | **PASS7ms**; diff check PASS. |

Distinct private `correction-red-native.json`, `correction-green-native.json`, command logs and `correction-cleanup.json` retain the evidence. Environment remains Node24.16.0/default headless Chromium156.0.8078.4,1280×1000/DPR1. Browsers closed through awaitedfinally; runners completed; restored dependency symlink removed. No fixtures or credentials were touched. Current coordinator controls were deliberately not merged or inspected; the coordinator owns canonical integration and independent re-review. The initial miss prevents a successful first-pass B1 verdict or Q9 speed/acceptance claim. Next: review this follow-up and verify the canonical integrated implementation against all holdouts.

Coordinator integration retains the A1 pointer-ID ownership implementation and combines the independently authored B1 tests, including the corrected origin/reset cases. Initial868.084s is an invalid repair endpoint; corrected branch review completed with known total1618.563s and limited phase attribution. The initial miss, correction and all earlier evidence remain retained; Q9 improvement is not demonstrated.
