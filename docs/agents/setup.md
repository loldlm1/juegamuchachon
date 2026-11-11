# Agent setup

Read [AGENTS.md](../../AGENTS.md), the [domain guide](domain.md) and the selected specification's execution record before changing this checkout. The project already defines GitHub tracking and triage, domain vocabulary/ADRs, two project skills and native art-director/Pixi-engineer roles. Preserve these choices. Installed Matt skills support discussion and coordination; ECC supplies implementation TDD, testing, security and verification, subject to the root routing rules. A clone does not install those operator-level skills or transfer credentials.

## Select the local toolchain

Use the versions pinned in [`.tool-versions`](../../.tool-versions), [package.json](../../package.json) and [mix.lock](../../mix.lock): Erlang/OTP28.5.0.8, Elixir1.20.5-otp-28, Node24.16.0 and npm11.13.0. Use the machine's selected version manager and check the commands actually selected by this session. A version file does not prove that PATH selects it:

```sh
command -v elixir mix node npm
elixir --version
node --version
npm --version
```

For asdf, compare `asdf current` with those runtime versions and locate that installation's shims. An earlier PATH entry can bypass them. The standard shim directory is `${ASDF_DATA_DIR:-$HOME/.asdf}/shims`; if this installation uses another location, use its actual directory instead. Select the shims before starting Codex so its MCP processes inherit the same runtime. For a standard asdf layout, the session-only adjustment is `export PATH="${ASDF_DATA_DIR:-$HOME/.asdf}/shims:$PATH"`. Other version managers keep their own activation procedure; do not install or assume asdf solely for this guide.

Restore the existing npm dependency tree with `npm ci --ignore-scripts`; preserve the lockfile. Follow [local development](../../README.md#desarrollo-local) for private `.env.dev`, Docker/PostgreSQL and `bin/mix-local setup`. Never print credentials, reuse staging/owner credentials or create a replacement for an existing private configuration. Install the existing Playwright Chromium only when needed with `npm run test:e2e:install`.

## Start and verify scoped work

Use [verification.md](verification.md) to choose the smallest relevant checks: Node's native runner for the selected client modules, real PostgreSQL ExUnit journeys through `bin/mix-local`, and the existing Playwright harness for short browser journeys. Meaningful behavior follows ECC's intended RED → GREEN → refactor cycle; documentation/configuration receives direct validation. Preserve the selected execution record, isolated database/port, workload serialization, coverage evidence and unresolved acceptance limits. Resolve new local state on the current machine; historical receipts retain their original host paths.

Project [roles](../../.codex/agents/) and [skills](../../.agents/skills/) are checked in. Start a fresh native Codex session rooted in this checkout after configuration changes and complete any ordinary trust/reload review it presents. Confirm the actual role selectors and tools exposed in that session. Configured files, successful discovery, an actual named-role/current-model/effective-effort launch and actual MCP use are separate evidence; none implies owner acceptance.

The configured Pixi MCP needs one-time operator setup of its external inspection cache at the exact reviewed pin; follow [Pixi tooling](pixi-tooling.md#reviewed-external-tool-setup). The project MCP requires that cache even to start, and useful scene inspection additionally needs its explicit owned local browser/lease. Follow the same document's activation and cleanup checks; configuration alone does not show that this session has the MCP tools. No global MCP registration, new hook, plugin, hosted preview or deployment is needed for ordinary local agent work.

## Coordinate work across machines

Git carries source, instructions and committed evidence between the desktop, VPS and other checkouts. Installed toolchains/plugins, dependency caches, `.env.dev`, credentials, browser profiles, inspection leases and lock files remain local. Discover the current checkout and `${CODEX_HOME:-$HOME/.codex}` on each machine; do not reuse an absolute path from another operator's receipt. Verify local prerequisites after a move rather than assuming a source checkout transferred them. The Pixi inspection helper currently requires Linux `/proc`; use a supported Linux execution environment when that inspection is needed, preserving its ownership guards.

Before continuing a selected task, fetch the relevant remote refs, read its existing specification/PR/execution record and reconcile the branch, source revision, dirty edits and validation evidence. One coordinator owns shared progress and one writer owns each branch. A clean sequential handoff can fast-forward its branch after inspection; divergent or dirty work must be reconciled explicitly. Concurrent independent workers use separate branches or worktrees and integrate through the selected coordinator. Do not reset, overwrite or force-push another worker's changes. Keep the same selected task record instead of creating a competing machine-specific execution record.

On each machine, serialize substantial checks for the same specification across all its worktrees through one private outside-Git lock, conventionally `${XDG_STATE_HOME:-$HOME/.local/state}/juegamuchachon/spec-<number>/verification.lock`. Reuse an already agreed lock on that machine; record a non-secret resolved location if necessary. Do not create a separate lock per worktree for the same workload. A local file lock coordinates only processes using that file; it does not serialize another host or another operator's private state directory. Agree workload ownership when checks share any external resource, and use owned local database partitions and ports.

Record the actual executing machine/environment, source revision, command and result for each validation claim in the same task evidence. A result from one machine remains evidence for that environment; it does not establish native browser/performance behavior on another. Historical absolute paths are evidence pointers, not portable setup instructions.

The dedicated staging identity is a shared remote resource. Select one operator/browser session across machines and follow [staging-agent access](staging-agent.md#coordinate-access-across-machines); separate local locks do not protect its remote sessions or TOTP history. Do not synchronize credentials through Git or copy/merge private state files as a handoff shortcut.
