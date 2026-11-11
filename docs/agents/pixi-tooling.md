# Project Pixi engineering and inspection

Relevant Pixi scene/input/render-lifecycle/game-client work automatically selects the [project skill](../../.agents/skills/juegamuchachon-pixi-engineering/SKILL.md) and native [Pixi engineer](../../.codex/agents/juegamuchachon-pixi-engineer.toml). The [game guide](pixi-games.md), [identity skill](../../.agents/skills/juegamuchachon-identity/SKILL.md), actual project art director and [verification policy](verification.md) remain authoritative. Backend-only work keeps its ordinary engineering workflow. This tooling grants no game, wallet, production or deployment authority.

## Native selection and effort

Codex CLI **0.167.0** discovers standalone project `.codex/agents/*.toml` roles; this uses the same supported mechanism as the existing art director. The skill is repository-scoped under `.agents/skills/`, with `policy.allow_implicit_invocation: true`. Project MCP configuration is [`.codex/config.toml`](../../.codex/config.toml); it adds one named server without replacing global tools, authentication, permissions, trust or hooks.

The orchestrator uses the actual native `spawn_agent` role selector `agent_type="juegamuchachon-pixi-engineer"`, `fork_turns="none"` and explicit `reasoning_effort="xhigh"`, omitting `model` when it inherits the same current model. Verify effective caller/default settings first; if an agent model default would change it, explicitly pass the current model through the supported fresh-launch control. Supply the task's ownership, instructions, canonical sources and existing authorization. A difficult unresolved case gets a **fresh** launch of the same named role with `reasoning_effort="max"`; a follow-up message does not switch effort. Respect the client's actual concurrency limit. The role intentionally pins neither model nor effort: in the qualified client, role-file settings override explicit spawn settings. No project-wide agent effort default is added. The qualified T12 model catalog advertised literal `xhigh` and `max` for `gpt-6.1-sol`; verify the active model/client catalog on each machine, without silently changing model or mapping efforts. [Official native-role controls](https://developers.openai.com/codex/subagents) document this precedence.

New configuration does not alter an old thread's tool catalog. Use a fresh session rooted in the checkout containing these files (and complete any ordinary native trust/reload step the client actually presents). Do not bypass project/hook trust or claim a generic worker ran the custom role. Keep five facts separate: files configured; native discovery/selectability; actual named-role/current-model/effective-effort launch; actual MCP scene use; owner acceptance. `codex app-server --strict-config --print-startup-config`, `config/read`, `skills/list` and `codex debug prompt-input` validate parsing/discovery without model work; they do not establish launch/effort or automatic routing. Record actual evidence in the current execution receipt before accepting a runtime gate.

## Reviewed external tool setup

The qualified [sessa/pixijs-mcp source](https://github.com/sessa/pixijs-mcp/tree/b85340fd652788a9d4b98e6b10e3e5a9f7e228ec) is MIT, package1.0.0, commit **`b85340fd652788a9d4b98e6b10e3e5a9f7e228ec`**. Its own `package-lock.json` SHA256 is **`3d6d6fdb7bfe2181be395017124ea25e4d91540dd9daa0da4bfdd277b507eee6`**. Preserve that lock; do not select `latest`, refresh dependencies, or run audit repair as setup. The [original qualified trial](../work/spec117/issue-118.md#one-bounded-pixi-mcp-trial) remains evidence of game inspection; the T12 demonstration only checks this persistent setup.

Use Node24 and npm11 from the existing project toolchain. The external cache defaults to `$XDG_DATA_HOME/juegamuchachon/pixi-mcp/<commit>` (fallback `$HOME/.local/share/...`), outside every Git checkout. Setup is explicit, once per operator on each machine; do not clone over an existing directory. Inspect an existing cache before reusing it. A machine without that reviewed cache can obtain the exact source as follows:

```sh
umask 077
pixi_tool_revision=b85340fd652788a9d4b98e6b10e3e5a9f7e228ec
pixi_tool_parent="${XDG_DATA_HOME:-$HOME/.local/share}/juegamuchachon/pixi-mcp"
pixi_tool_source="$pixi_tool_parent/$pixi_tool_revision"
mkdir -p "$pixi_tool_parent"
chmod 700 "$pixi_tool_parent"
git clone --no-checkout https://github.com/sessa/pixijs-mcp.git "$pixi_tool_source"
chmod 700 "$pixi_tool_source"
git -C "$pixi_tool_source" checkout --detach "$pixi_tool_revision"
cd "$pixi_tool_source"
sha256sum package-lock.json
npm ci --ignore-scripts
npm run build
```

Compare the lock hash above before installation. `npm ci --ignore-scripts` preserves the lock and does not run dependency lifecycle scripts; the inspected project's explicit build runs its locked TypeScript compiler. [The guard](../../scripts/pixi-tooling/guard.mjs) checks the exact Git revision, clean tracked source, lock hash and all three generated JavaScript hashes before loading the SDK or starting upstream. Installed dependencies come from that locked install; this is reproducibility evidence, not a complete local tamper-resistance guarantee. No application dependency, framework, service or global MCP registration is added. Deliberate pin updates need a new source/dependency review and qualified focused check.

The unchanged lock currently reports **10 audit advisories: 1 critical, 6 high, 2 moderate, 1 low**. The critical `proxy-addr`2.0.7 [GHSA-jqcg-44mw-7w3h](https://github.com/advisories/GHSA-jqcg-44mw-7w3h) concerns HTTP trust-proxy handling through SDK/Express. The selected server uses stdio only; that Express HTTP listener/trust-proxy path is not instantiated. Retaining the pin preserves the qualified dependency history; it does not resolve the other advisories or declare the tree safe. The wrapper uses the same locked SDK. See the task receipt for the actual audit date/output and static review limits.

## Start one owned inspection when useful

The configured MCP starts a small read-only stdio proxy, **no browser**. It advertises seven inspection tools and refuses calls until an explicit private lease exists. It never exposes upstream `eval`, input, scene mutation, screenshot or ticker-control tools. Existing global tools retain their native settings. MCP startup needs the reviewed cache; after first setup, use the client's ordinary MCP restart/reload or a fresh session if startup previously failed.

After filtering to those exact seven tools, the proxy advertises `readOnlyHint: true`, `destructiveHint: false` and `openWorldHint: false`, preserving their input schemas and descriptions. It makes no `idempotentHint` guarantee for changing scene/ticker snapshots. These annotations describe the guarded observation surface; they are metadata, not security enforcement. The allowlist, per-call ownership/lease/target checks, serialization and deadlines enforce the boundary.

This server alone selects `default_tools_approval_mode = "writes"`. The [official MCP documentation](https://learn.chatgpt.com/docs/extend/mcp?surface=cli) states that `writes` prompts for tools not marked read-only; the [configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) and [official schema](https://learn.chatgpt.com/docs/config-schema.json) support this server-scoped setting. The explicit seven-tool allowlist remains in place. This changes no global approval policy or native trust/reviewer setting. A fresh native session must still demonstrate actual scene use; complete any ordinary trust/reload review it presents. Do not substitute blanket `approve` or edit trust to resolve a refusal. Omitted/`auto` behavior is not inferred from this explicit policy.

Choose an already owned local practice application (no paid match), or the isolated tooling fixture. Start the browser helper from this checkout only when a scene question needs inspection:

```sh
node scripts/pixi-tooling/browser.mjs http://127.0.0.1:4118/practica/rebulu /absolute/path/to/installed/chromium
```

The explicit executable can be the Chromium already installed by the existing Playwright setup. The helper accepts only canonical `http://127.0.0.1:<port>/practica/rebulu`, `/practica/que-bolas` or `/__pixi_tooling__/`, without credentials/query/hash. It opens its own headless browser, fixed literal-loopback CDP9418 and fresh private profile. An occupied endpoint or inspection lock is refused; another browser is left untouched. No app, database, login or saved identity is started/copied. If practice requires sign-in, use a separately authorized disposable local test account through the existing test harness; credentials never enter the lease or logs. Never use owner, staging-agent or amigo identities.

State defaults to `$XDG_STATE_HOME/juegamuchachon/pixi` (fallback `$HOME/.local/state/...`), outside Git. Directories/profile are0700 and lease0600. Each machine/operator owns its own cache, browser, lease and local inspection lock; never copy a lease/profile or point one machine at another's CDP endpoint. Before CDP connection the helper verifies the spawned UID/PID/start/profile/debug flags and actual literal-loopback listener ownership, then selects its single `about:blank` tab. It rechecks that ownership and exact tab after connection before any Page command. The Linux ownership guard subsequently binds the approved URL, ten-minute expiry and exactly one page; every tool call rechecks it. Navigation, extra tabs, expired/foreign/public profiles and forbidden routes are refused. This helper requires Linux `/proc` for process identity; it intentionally fails closed on other systems. Use a supported Linux execution environment when inspection is required; do not weaken the ownership guard, substitute a remote CDP endpoint or borrow a browser/profile.

The helper supplies Pixi v8's `__PIXI_APP_INIT__` discovery hook only through that disposable page's CDP init script. Upstream's `__PIXI_MCP__` introspection agent is likewise page-only. Neither hook is added to shipped application source. Closing the owned browser removes them. The allowed tools inspect only this local practice/fixture presentation; ticker samples are diagnostic observations, not sustained performance proof. They cannot grant time, points, results or money. The exact-page guard reduces accidental retargeting; it is not an isolation boundary against a malicious same-user local application changing its own page between checks.

Use native `juegamuchachon_pixi.check_connection` first, then a useful `get_app_info`, `find_nodes` and `get_node`/bounded tree query. Reports may have a null Pixi version and null optional fields; use the actual app lock/version and retain those limitations. Avoid unrestricted depth/large scene dumps; inspect the smallest labelled subtree. The proxy starts one upstream child per call, scrubs its environment to the fixed local target, serializes calls, closes each child and applies a five-second upstream deadline. This bounds upstream's recursive reconnect behavior; the native tool timeout is ten seconds. No automatic correction/retry loop is added.

Stop after **ten minutes or one setup correction**, preserving the existing project diagnostic stop rule. The two startup phases each retain a ten-second deadline. Timeout, cancellation or a signal-terminated child abort polling and pending delays. The helper owns one native Node Worker running the pinned CRI transport; the worker connects first, then accepts only one fixed navigation action after the main helper rechecks process/listener ownership and the exact initial tab. Cleanup awaits public `Worker.terminate()`, which also cancels unresolved protocol HTTP requests and WebSocket handshakes, then terminates only the spawned browser and removes the lease, lock and disposable profile. The worker uses a scrubbed environment; only PATH/HOME and an explicitly enabled native V8 coverage destination are forwarded. `Ctrl-C`/`SIGTERM`, browser exit or expiry performs that cleanup. If the helper itself is killed ungracefully, verify the recorded PID/start/profile and terminate only that owned browser before removing its exact stale state. Do not delete a live lock, borrow another endpoint or keep retrying. Keep private logs0600 outside Git. No background watcher, application probe, competitive manipulation, hosted preview or deployment is authorized.

## Focused checks

Directly validate native schema/discovery, the skill validator and links. Executable guards use the existing Node native test runner:

```sh
node --test --experimental-test-coverage --test-coverage-include=scripts/pixi-tooling/browser.mjs --test-coverage-include=scripts/pixi-tooling/browser-worker.mjs --test-coverage-include=scripts/pixi-tooling/guard.mjs --test-coverage-include=scripts/pixi-tooling/mcp.mjs scripts/pixi-tooling/browser.test.mjs scripts/pixi-tooling/guard.test.mjs scripts/pixi-tooling/mcp.test.mjs
```

The descriptor check uses the actual MCP `listTools` response without a browser: exactly seven truthful read-only descriptors, unchanged upstream schemas/descriptions, forbidden mutation rejection and no-lease refusal. An MCP SDK result establishes this contract, not native model/tool consumption.

The startup tests use Node's module-mock facility only inside isolated child/worker fixtures, with real owned Node lifecycles and short test-only deadlines. They prove ownership refusal before Page commands, both polling phases stopping on timeout/signal, termination before a late client can appear, and successful exact-tab startup/cleanup synchronized to the actual readiness message. Three additional controlled-listener cases use real Linux process/listener ownership and pinned CRI: an owned stalled handshake, and handovers to a distinct foreign process during protocol HTTP and WebSocket setup. They require natural helper exit, foreign peer/socket shutdown, an untouched foreign process and empty owned state. They neither change production guards/deadlines nor connect to an existing browser.

The single tiny real-Pixi fixture verifies lazy refusal, read-only exposure, useful labelled-node bounds and cleanup. It needs the reviewed external cache, an already installed Chromium and the project's existing Pixi bundle. It runs no gameplay, PostgreSQL or performance campaign. Serialize its browser with the specification's current-machine shared `verification.lock`; follow [multi-machine coordination](setup.md#coordinate-work-across-machines) rather than a historical receipt's absolute lock path:

```sh
PIXI_CHROMIUM_EXECUTABLE=/absolute/path/to/installed/chromium node --test scripts/pixi-tooling/runtime.test.mjs
```

`PIXI_FIXTURE_MODULE` may explicitly point to an already installed checkout's `node_modules/pixi.js/dist/pixi.mjs` to reuse the exact locked app dependency without installing another tree. `PIXI_TOOLING_COVERAGE` may select a private external directory for native child-process V8 maps. Report source-bound coverage and uncovered paths honestly; these checks alone do not prove automatic named-role selection, effective `xhigh`/`max` or owner acceptance. The current [T12 receipt](../work/spec117/issue-130.md) records actual ordinary automatic named-role/current-model/`xhigh`, fresh `max` and six successful native model-MCP scene calls, plus independent-review/owner-acceptance state. These qualified runs do not make a changed installation or old thread active; follow the native activation checks above.
