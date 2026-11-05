# #59 preserved browser heading regression

Narrow ECC review fix for [ticket #59](https://github.com/loldlm1/juegamuchachon/issues/59)
and [approved ticket 13](../../tickets/snake-primitive/13-real-game-staging-acceptance.md).
Worker `worker/spec46-59-browser-fix` starts at primary pin
`f8e52c7db6a3c28e1f4057b97cead0da1335b930`, including the accepted rendering
component. Whole-spec immutable review baseline remains
`fca48744c6aab723843178d94300b40856eb6285`. Root owns shared execution/GitHub state.
Routine task commit/local integration is authorized by the existing hybrid
execution; no deployment, target operation, SMTP, production, cash or main merge.

Applied `ecc:tdd-workflow` as the sole RED/GREEN cycle, replacing delegated Matt
TDD, plus `ecc:e2e-testing`. No extra checkpoint commit series or refactor needed.
The independent source review identified that the preserved exact `Serpientes`
heading locator contradicts GameHTML's `Serpientes · candidata 0.1.0`.

## Change and guarantee

Only `test/e2e/snake.spec.ts` changes: assert the actual full heading, describe the
saved `snake-preview-v1` harness accurately in its skip reason, and add the exact
owned database `juegamuchachon_e2e_spec46_59_browser` to both existing guards.
No harness, application, dependency, configuration or financial behavior changes.

The existing real desktop and 390×844 touch journey remains intact: two genuine
signup/verification/funding/admission flows, saved `snake-preview-v1`, Canvas
steering and earned food, bounded native input timing/payloads, reconnection,
saved 300000ms duration, terminal controls, exact 120/50 prizes and 220/150 final
balances, zero reserved balances and one settlement operation per player.
The owned private clock advances time; it does not select mass, score or winners.

## Actual RED and GREEN — 2026-11-04

Primary explicitly lent the bounded compile/browser window; no competing primary
compiler/image/capture was running. Own copied `deps`/`_build`, private copied
`.env.dev`, read-only use of the root `node_modules` link, Node24.16.0,
`ERL_FLAGS='+S 4:4'`, port4079, fake mail and `BASE_URL` unset were used.
The installed ECC package-manager detector resolved npm from `package.json` and
the lockfile. The actual runner is the existing npm Playwright script.

```sh
env -u BASE_URL PATH=/home/loldlm/.asdf/installs/nodejs/24.16.0/bin:$PATH \
  ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec46_59_browser \
  E2E_PORT=4079 E2E_SNAKE_PREVIEW=1 MAIL_DELIVERY_MODE=fake \
  npm run test:e2e -- test/e2e/snake.spec.ts
```

- **RED:** enabled test executed, **1 failed**, 48.8s test. It reached the live
  game then failed only at line97: exact `Serpientes` heading not found within the
  unchanged 5000ms assertion timeout. This is the intended heading failure,
  not a setup failure. Only exact DB guard/skip wording setup edits preceded RED.
- **GREEN:** changed only that exact heading name, reran the identical command:
  **1 passed**, 48.2s test / reported 1.5m invocation, exit0. No assertion, timeout,
  outcome, clock limit, authority or private diagnostic guard was weakened.

## Direct checks, privacy and limits

- Dev warm `bin/e2e-mix compile --warnings-as-errors` under the same isolated
  environment: exit0, 136 files compiled, application generated. It preceded the
  actual browser runs; no editing/formatting/compilation during the live journey.
- Playwright `--list`: one test in one file; actual GREEN also parsed/executed
  the final TypeScript. No standalone semantic TS checker/linter is configured.
- Direct final guard validation: both guards accepted the five exact allowed
  names and rejected six non-owned/nearby names each, including `_59`,
  `_59_browser_extra`, `_49_other`, `_52` and ordinary dev/default E2E databases.
- `git diff --check`: exit0. Diff against the start pin for application, assets,
  dependencies, configuration, runner and harness inputs: empty.
- Existing private fixture suppresses page screenshots/traces/videos and ARIA
  credential snapshots; the only explicit image is the game Canvas. Private
  logs and Canvas image remain in
  `/home/loldlm/.codex/tmp/juegamuchachon-spec46/issue59-browser-fix/`.
- After server shutdown, port4079 was free and only the exact owned browser
  database was dropped successfully. CPU/browser window returned to primary.

This test-only fix adds no application lines needing a new coverage run.
The primary's prior full **732 tests / 90.61%** applies to its previously frozen
application/ExUnit inputs; the later rendering component has separate **3+51**
public checks. Neither is relabelled as a new full run here. This worker ran no
whole backend/client/operator suite. The passing saved two-player browser is
focused compatibility/usability evidence; it does not prove actual twelve-player
staging acceptance, target performance or deploy readiness. Root/primary still
own final combined review, immutable artifact/local proof and required target
authorization/evidence.
