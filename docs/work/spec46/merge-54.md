# #54 — independent device-controls integration

Reviewed the [approved controls ticket](../../tickets/snake-primitive/08-device-local-controls.md),
[specification](../../specs/snake-primitive.md), glossary, relevant rendering,
lifecycle, Práctica and independent-release ADRs, [game standard](../../agents/games.md),
[original worker evidence](issue-54.md) and [native ownership fix](controls-review-fix.md).
Applied `ecc:security-review` and `ecc:verification-loop`; retained the actual
browser journey under the existing ECC browser guidance. The owner's selected
2026-11-03 hybrid execution, continued 2026-11-04, authorizes this ordinary task
integration and evidence commit. The coordinator alone owns the shared execution
record and GitHub. No final main merge, release, deployment or target mutation
was performed.

## Revisions and independent review

- Immutable original main baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Clean integration before merge: `c2c11794a6e9bed593b9f52b38cfd40dc6568ed0`.
- Clean reviewed worker `worker/spec46-controls-fix`:
  `2338d5363ee1a01d28337a472985cb62b64ddac3`, including original unmerged
  controls feature `79fddd41efc4049e11400ab40be51f8e2e640501` and current integration.
- Conflict-free ordinary `--no-ff` merge:
  `0d7ab8f6339aff124e7eee91334a5629244e222e`.

Reviewed the entire 20-file unmerged diff, including the original feature and
follow-up rather than only the latest fix commit. No material correctness,
regression, security or scope finding remains. Before this evidence file,
`git diff 2338d53 0d7ab8f` was empty: the integrated tree exactly matches the
worker's validated tree.

Preferences accept only the bounded versioned input/layout object, with distinct
physical bindings and fixed touch choices. Missing/invalid/unavailable storage
recovers fresh defaults. A failed write rereads the actual persisted mapping, so
the displayed and next-game bindings remain truthful. The guarded LiveView
storage adapter uses the installed dependency's documented get/set/remove seam;
its page-memory fallback carries framework bookkeeping, not control persistence
or credentials. Native labelled lobby controls are reusable by browser-local
Práctica; no live-match editor or account synchronization was introduced.

The native boost button prevents Space/Enter keydown from becoming mapped
document steering. Desktop, native physical Space/main Enter/numpad Enter,
mouse and owned pointer holds are independent. Keyup still reaches the document
to clear a hold begun before focus moved onto the button. Blur, reset,
reconfiguration, disposal and existing disconnect cleanup release held sources.
The pointer-owned joystick and opposite-side upper/lower boost layouts retain
genuine touch actions. The prize table's contained horizontal scrolling prevents
the phone viewport from expanding.

Input still enters the existing bounded transport as normalized angle/held boost;
preferences add no authority over costs, speed, financial conditions, sequence
validation or another actor. No dependency, lockfile, timeout, gameplay rule,
release identity, credential or deployment configuration changed. Source/diff
inspection and the focused added-line scan found no new secret, dynamic HTML,
eval, credential handling or production network operation. Private deterministic
food support remains confined to explicitly owned browser databases, preserving
20N total food and the ordinary public opponent steering setup.

Inspected the persistent ECC RED/GREEN logs. Native ownership/propagation had
the intended **4/7 RED**, then **7/7 GREEN**; numpad activation had **0/1 RED**,
then **1/1 GREEN**. These are behavioral assertion failures, distinct from setup
failure. No implementation was edited during this independent review.

## Fresh checks on the integrated revision

Main checkout/build was exclusive. To preserve the sibling runtime's timed N12
coverage window, all CPU-heavy checks waited for its explicit release. Commands
used Node **24.16.0** first on PATH, `ERL_FLAGS='+S 4:4'`, local PostgreSQL and
fresh `MIX_TEST_PARTITION=spec46_merge54_20261104` where applicable.

```sh
node --test --experimental-test-coverage assets/js/browser_storage.test.ts assets/js/snake/*.test.ts
MIX_ENV=dev bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge54_20261104 bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=spec46_merge54_20261104 bin/mix-local test test/juegamuchachon_web/snake_boost_journey_test.exs test/juegamuchachon_web/game_transport_test.exs test/juegamuchachon_web/snake_reconnect_journey_test.exs --seed 54054
bin/mix-local format --check-formatted
MIX_ENV=dev bin/mix-local assets.build
git diff --check c2c11794a6e9bed593b9f52b38cfd40dc6568ed0 HEAD
```

- Native client and storage suite: **59/59 passed**, no failures/skips,
  **95.19% lines / 93.13% branches / 88.43% functions**, 6.7s.
  Controls: **98.56% lines**; preferences, settings and framework-storage adapter:
  **100% lines**. Log: `/home/loldlm/.codex/tmp/juegamuchachon-spec46/merge54-node.log`.
- Authenticated boost/Channel/reconnect public suites: **22/22 passed**, seed
  **54054**, **31.7s**. Log: `merge54-public22.log` in that same directory.
- Development/test warnings-as-errors compilation, repository formatter and
  complete Tailwind/esbuild asset build: **passed**. Logs:
  `merge54-compile-dev.log`, `merge54-compile-test.log`, `merge54-format.log`,
  `merge54-assets.log` in that directory.
- `node --check` passed for all **12 changed JS/TS source/test files**, including
  the genuine browser journey. Integrated diff whitespace check passed.
  No standalone semantic TypeScript checker or JavaScript linter is configured;
  syntax and bundling are not represented as semantic type checking.

The existing Node typeless-package loader warning remains. Measured client gaps
include inherited mount DOM/error paths (**67.57% lines**), the native joystick
arrow callback and some branch/function paths. Browser execution is not combined
into an invented coverage percentage.

## Attributed browser evidence and acceptance limits

Inspected `controls-review-browser-final.log` under the same persistent directory:
the final numpad-inclusive genuine Chromium journey passed **1/1**, **1.9m** body /
**2.7m** including its owned harness, exit 0, on worker `2338d53`'s unchanged source.
This is attributed worker evidence, not a second merger browser run. The actual
desktop and 390×844 touch journey retains paid authoritative boost after earned
food, both layouts, remapping/persistence/conflicts, native W/Space/Enter/numpad
overlap and focus-moved release, blur/resize/reload/storage cancellation,
storage denial, readable prior mapping after quota failure, bounded commands
and ordinary deadline/settlement. The final tree identity check preserves all
of that evidence. Earlier failed/interrupted browser attempts remain disclosed
in the worker records.

Local **#54 integration acceptance passes**. Whole unchanged backend coverage and
the unrelated five-minute N12 case were not rerun for this client/presentation
slice. The separate runtime follow-up requires its own independent review and
integration; these controls checks do not resolve that work. Final assembled
whole-spec checks, combined Standards/Spec review and real twelve-player target
acceptance remain required. Target acceptance: **NOT PERFORMED**; no target
operation was authorized or attempted. The coordinator owns the next dependency
and shared-status updates. This is not whole-primitive readiness or completion.
