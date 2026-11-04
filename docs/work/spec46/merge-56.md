# Issue 56 — independent local practice acceptance

Reviewed [ticket T10](../../tickets/snake-primitive/10-browser-local-practice.md),
the [approved specification](../../specs/snake-primitive.md),
[practice contract](../../architecture/practice-contract.md), ADR 0004,
[game standard](../../agents/games.md), [worker evidence](issue-56.md), and the
current [parent execution record](../spec-46.md). ECC security, verification and
browser guidance supplied the review/checks; no implementation fix was needed.
The parent's existing entire-spec authorization covers this local integration and
evidence commit. No target/main merge, release, deployment or SMTP action occurred.

## Reviewed revision and scope

- Immutable original review baseline: `fca48744c6aab723843178d94300b40856eb6285`.
- Prior accepted integration: `878c7743a09eecfa2600299e430cedfed1af4065`.
- Clean pushed worker: `worker/spec46-issue56` at
  `905ec8ae500878d3abbfa03da9585504e0a651b7`; feature `8a3e643` and final evidence
  `5fb72e0`, with accepted integration merged without conflict.
- Independent no-ff integration: `3e749dccc4b0ff21fbe4b0475571b217c6a17909`.
  Its complete tracked tree equals the worker tree, hash
  `7a56a96e5da95400180089cde22f57c914ac7108`; the coordinator's shared execution
  record remains byte-identical to `878c774`.

The actual 28-path task diff adds the browser-local engine/worker/protocol/host,
guarded HTTP page/source and catalog launch, existing-esbuild worker build, tests
and scoped documentation. It adds no dependency, lockfile, framework, alternate
configuration store, competitive runtime, financial endpoint or target configuration
change. The existing asset build now bundles the dedicated private worker.
The small shared-controls correction preserves native Space on ordinary action
buttons and existing independent boost-button Space/Enter/numpad ownership and
focus-moved release. Existing competitive controls and private fixture behavior
were included in the regression review.

## Correctness and security review

The page reads selected `GameSettings` through the existing quote/freeze seam.
Existing authentication accepts unverified accounts; environment capability plus
master and selected-game practice gates guard both page and private source.
Practice remains independent of competitive runtime availability. Disabled modes
reject new downloads without promising revocation of an already local run.

One local player and one fixed bot use local IDs 1/2, zero initial score and the
selected finite mechanics: equal speed/turning, swept food collection, prepaid
boost and stale-hold release, continuous head/body contact with clipped trail
time domains, collision-before-food, integral retention and half-loss drops,
protected return and exact retained body length with bounded lattice fallback.
The forty saved Elixir-frame comparisons supplement native boundary/resource
tests; they normalize food order/signed zero, disable bot decisions and do not
claim identical independent random streams.

The sole host fetch uses the fixed server-rendered same-origin authenticated XHR
source route; Plug's JavaScript GET/CSRF guard and private/no-store response remain.
Source, start-message, state, input rate/sequence and catch-up work have explicit
bounds. Current malformed messages fail locally; stale identities cannot overwrite
a newer run. Reset, completion, exit, ordinary failure and pagehide dispose owned
workers, Blob URLs, animation, watchdogs and listeners. Device-local controls,
storage fallback, settings and rendering are reused. Completion only updates local
text: there is no game socket, seat/admission, wallet/receipt, backend completion
or ranking write path. Source review/scan found no secret literal, account identity
payload, dynamic SQL/HTML, debug logging or arbitrary code URL.

Inspected actual worker RED logs: the new public journey failed on absent discovery/
routes; the native action regression observed prevented activation (`false !== true`).
Their GREEN evidence and setup/refactor failures remain distinctly recorded in the
worker report. Tests/assertions/timeouts and the 80% policy were not weakened.

## Fresh independent verification

Executed on the merged main checkout with Node **24.16.0**, `ERL_FLAGS='+S 4:4'`,
the private local `.env.dev` runner and PostgreSQL partition
`spec46_merge56_20261104`. The raw `.envrc` was never executed. Logs persist under
`/home/loldlm/.codex/tmp/juegamuchachon-spec46/merge56/`.

| Check | Actual result |
| --- | --- |
| `node --test --experimental-test-coverage assets/js/browser_storage.test.ts assets/js/snake/*.test.ts` | **82/82**, no failures/skips, 7.739s; **95.44% lines / 91.01% branches / 87.85% functions** (`client-cover.log`). Includes nine shared-controls cases and forty-frame numerical parity. |
| `bin/mix-local test` on snake practice, existing fixture practice, staging catalog, snake boost, game transport and snake reconnect journey files; seed 560560 | **42/42**, 21.3s (`public.log`): selected profile, unverified/auth gates, independent availability, real GET guard, forged completion/no durable effects, fixture compatibility and competitive regressions. The normal test alias built the private worker in 20ms. |
| `node --test test/benchmark/protocol.test.mjs` | **6/6**, no failures/skips (`benchmark-protocol.log`). |
| Development and test `compile --warnings-as-errors` | **PASS**, eight changed development modules and 141 test modules compiled (`compile-dev.log`, `compile-test.log`). |
| `bin/mix-local format --check-formatted` | **PASS** (`format.log`). |
| `assets.build` and `assets.deploy` | **PASS**; private worker 19.4KB normal / 10.5KB minified (`assets-build.log`, `assets-deploy.log`). Minified worker syntax also passed. |
| `node --check` on all 13 changed JS/TS files | **PASS** (`syntax.log`). No semantic TypeScript checker or standalone JavaScript linter is configured; syntax/bundling do not prove semantic typing. |
| Scoped security scan/review and integrated whitespace/source equality | **PASS** (`security.log` and Git checks). Only scan hit was the reviewed fixed worker fetch. |

Fresh genuine Chromium check:

```sh
E2E_SNAKE_PREVIEW=1 E2E_DATABASE=juegamuchachon_e2e_spec46_merge56_20261104 \
E2E_PORT=4066 npm run test:e2e -- test/e2e/snake_practice.spec.ts \
  --grep 'keeps usable defaults'
```

**1/1 passed**, 48.9s including the owned harness (`browser-native.log`). Blocked
storage retained truthful default/save feedback; failed worker download remained
resettable; native Space Reset created a new worker, Space Exit disposed it, and
Enter Start/Exit remained native. No broad browser rerun was needed after the
inspected worker desktop/phone/fixture evidence and this fresh affected check.
Only the exact seven untracked digest/gzip outputs created by this merger's
`assets.deploy` were removed before committing evidence; tracked assets were preserved.

## Attributed evidence and remaining limits

Inspected worker raw logs retain **718/718 backend / 90.42% coverage**, seed 232443,
387.8s suite/409.79s command, and unchanged N12 covered catch-up **3.743074s** under
the original five-second caller. This is attributed combined #56+#58 backend
evidence from before the later TS-only native action correction, as documented by
the worker/parent; it is not a second merger whole-backend run. The actual full log
includes the known helper-loader warning and intentional mail/ledger/fault logs.

Worker genuine practice browsers **3/3** and prior fixture **1/1** were inspected.
They cover desktop input/preferences/reset/error/stale/forged/no game HTTP or
WebSocket/no financial traffic, native phone touch/placement/boost and complete local
simulation; the later action correction also had its own worker browser **1/1**.
These are explicitly attributed results, separate from this merger's new browser.

Fresh native coverage gaps remain inherited competitive mount paths (67.57% lines),
browser-only worker entry/animation (worker 85.11%, host 91.03% lines), parser failure
paths (89.80%) and impossible admitted return-geometry failures (engine 98.91%).
Actual browser execution is not combined into an invented coverage percentage.
The existing Node typeless-package loader warning remains. Branch coverage can
vary with local random runs; the fresh measured 91.01% is reported above.

Local **#56 integration acceptance passes**. The accepted #58 image predates this
practice implementation: its image proof does not establish packaging of the new
private worker. Final #59 assembly must build/prove the actual final immutable
artifact, complete combined review/verification and obtain separate authorized
twelve-active-player staging evidence. Target acceptance: **NOT PERFORMED**.
No FPS/latency, whole-spec readiness, main merge or issue closure is claimed.
Next action: coordinator records this accepted prerequisite and starts #59 from
this integration, preserving the original baseline and operational authorization
boundary.
