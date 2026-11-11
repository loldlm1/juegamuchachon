# Standalone local practice preview

T01/#133 adds a working entry inside the canonical identity package. It reuses design0.2.0 tokens, local Montserrat and the approved wordmark, plus the existing native Rebulú functional presentation. It introduces no successor identity, new artwork or second resource inventory. Start the next creative slice from [the identity integration index](../INTEGRATION.md), [resource inventory](../assets.json) and [provenance](../PROVENANCE.md).

Use the root `.tool-versions` and npm lockfile. On this machine, select the asdf shims first; other machines should activate their actual version manager. From the checkout root:

```sh
export PATH="${ASDF_DATA_DIR:-$HOME/.asdf}/shims:$PATH"
npm ci --ignore-scripts
npm run design:check
npm run design:build
npm run design:serve
```

Open `http://127.0.0.1:4178`. `DESIGN_PORT=4179 npm run design:serve` selects another unprivileged port. Stop the owned server with Ctrl-C. There is no watcher, Phoenix, database, session or provider dependency. The server binds literal loopback and serves only generated `dist/`, with no directory listing or writes. Do not serve the checkout root, which may contain private operator files. Build output is ignored by Git; rebuild after source changes. The generated directory can be copied elsewhere and served as its own static root. A `file:` URL does not support the lazy module boundary.

`design:check` runs strict TypeScript over the standalone entry and imported existing game modules. `design:build` uses root-locked esbuild0.25.4 (matching the existing Phoenix esbuild pin) and Tailwind4.3.3/daisyUI5.5.20, then copies only the existing wordmark/font/notices. TypeScript7.0.2 is a build-time checker; the standalone browser bundle includes the existing Pixi8.14.1. No runtime CDN is used. The lazy [renderer adapter](renderer.ts) installs Pixi's bundled eval-free polyfills before renderer initialization, keeping the preview server's CSP free of `unsafe-eval`.

## Journey and contracts

Catalog → **Practicar Rebulú** → **Empezar práctica** uses the real existing `assets/js/rebulu/{practice,session,engine,scene}.ts`. Pointer/touch/keyboard, match/cascade/special rules, three minutes, phase changes, restart and exit retain their existing meanings. No score or sensitive value is written to storage, URL, network, room, Entrada, wallet, competitive result or ranking. The inherited application entry retains its random practice seed and real platform gates; this independent preview supplies no authentication.

- [app.ts](app.ts) owns local navigation and one disposable mounted practice root. Hash changes between actual views dispose first; in-page anchors retain focus. Page restoration remounts once. There are no shipped inspection globals.
- [fixtures.ts](fixtures.ts) exposes local fixture records (`id`, Spanish `label`, optional local `seed`, `failFirstStart`). The **Revisar estados** panel is outside player actions and disabled while playing. The default is random local practice; repeatable seed7 yields a24-point cascade×3 by swapping row1/column2 with row2/column2. The failure scenario rejects its first scene load and retries locally. These values are unrelated to competitive private RNG or saved contracts.
- [renderer.ts](renderer.ts) is the lazy renderer boundary. A future second game can add its own existing practice mount, template and renderer through the same navigation/fixture ownership. Reuse the current engine rather than cloning it. Do not introduce a service reducer here.
- The existing `mountRebulu(root, loadScene?, {seed?})` accepts an optional local practice seed source and retains that loader/option on retry. It writes `root.rebuluCleanup` before awaiting imports/initialization. Navigation calls it immediately; late scene initialization is destroyed by the existing mount/session safeguards. Application defaults remain unchanged.
- `index.html` maps the Spanish DOM IDs expected by the existing mount; `style.css` consumes the canonical tokens and existing `assets/css/rebulu.css`. `build.mjs` copies assets from that same inventory. Update the canonical inventory/provenance for later new assets.

Local controls and service examples are presentation contracts, not later Phoenix/LiveView binding, server admission or settlement. This preview does not implement the later account/chapita/room fixtures.

## Focused verification

With the owned loopback server running, use the existing opt-in Playwright harness:

```sh
STANDALONE_REVIEW=1 BASE_URL=http://127.0.0.1:4178 npm run test:e2e -- test/e2e/identity_standalone_practice.spec.ts
node --experimental-test-coverage --test-coverage-include='assets/js/rebulu/practice.ts' --test assets/js/rebulu/*.test.ts
```

Serialize substantial spec132 checks across local worktrees with the private `spec-132/verification.lock` described in [agent setup](../../../docs/agents/setup.md). Use `flock` on that selected lock around the actual command; the lock is outside Git and local to the machine.

Optional `STANDALONE_COVERAGE_DIR=/private/path` on the browser command writes raw actual-browser V8 captures with0600 permissions. Convert from the checkout root with:

```sh
COVERAGE_TOOL_ROOT=/private/pinned/coverage-tools node test/e2e/support/standalone-source-coverage.mjs /private/path
```

That external tool tree must contain v8-to-istanbul9.3.0 and istanbul-lib-coverage3.2.2. The converter verifies served bundle and source-map originals against the current build/checkout, reports each capture independently and preserves absent denominators as null. It does not union different generated function/branch maps or establish native performance. Do not add these evidence-only converters to the application package.

The [ticket receipt](../../../docs/work/spec132/issue-133.md) records actual RED/GREEN, environment, coverage and gaps. Short headless Chromium checks and controlled local clock advancement establish functional/lifecycle behavior, not physical-device ergonomics, full native-duration play, sustained capacity or deployment readiness. No hosted preview or deployment is authorized.
