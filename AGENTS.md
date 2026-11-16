## Shared Codex engineering contract

Follow the global `AGENTS.md` and read `workflow/SOUL.md` and `workflow/IDENTITY.md` from the active Codex home (`$CODEX_HOME`, otherwise `$HOME/.codex`). Resolve shared `workflow/` references there, independently of this checkout.

Inherit the shared engineering character, Matt/ECC responsibilities, ECC-only implementation TDD, research and reuse, measured performance, maintainable system design, verification, recovery, QA and authorization rules. Project-specific scope, source ownership, skill exclusions, validation commands and explicit restrictions remain applicable. Inherit the global subagent capacity and delegate proportionately within the actual native runtime limit.

## Agent skills

Start with [agent setup](docs/agents/setup.md) for toolchain selection, local prerequisites and native activation checks. Preserve the existing tracker, domain and workflow choices below.

For web presentation and artwork, read the [identity router](.agents/skills/juegamuchachon-identity/SKILL.md); for game rendering, input or lifecycle work, read the [Pixi engineering router](.agents/skills/juegamuchachon-pixi-engineering/SKILL.md). The [current integration record](docs/work/spec148/issue-160.md) identifies source owners, exact adopted inputs and compatibility. Orchestrators select available expertise proportionately across all three projects; compulsory branded roles and launch mandates are retired.

The design owner maintains shared identity, pure native player components and fixture previews. The games owner maintains game presentation, local practice and guarded Pixi tooling. Phoenix owns route/data/native-form binding, LiveView/Channels, authentication/CSRF/access, authoritative rules and financial outcomes, administration and exact version adoption. Read the owning source handoff before changing a transferable input; repin deliberately after its checks. Source documentation heads and adopted runtime snapshots are separate.

Do not invoke ECC frontend/design/framework/motion/frontend-accessibility skills in these projects. Preserve accessible controls,44px targets, contrast, focus and reduced motion through project standards and actual checks. ECC testing, security and other non-excluded engineering support remain available. ECC is the sole meaningful implementation TDD provider.

Authorized raster work follows the installed imagegen API/CLI path and the [API production reference](.agents/skills/juegamuchachon-identity/references/image-api-production.md). Preserve the selected concept, inspected references, exact prompt, task budget, actual exposed settings, private subprocess-only credentials and bounded native fallback. No generation, Figma, release or deployment follows from source cleanup. Tool trust/reload remains operator-owned; deleting root configuration does not reload an existing native session.

### Issue tracker

Issues and specs are tracked in GitHub Issues for `loldlm1/juegamuchachon`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the default five triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Use a single-context layout with root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.

### Game integration standard

For every new game or game update, follow `docs/agents/games.md`: independent game versions, preserved match conditions and reuse of the platform's game/financial boundaries. Implement shared support incrementally from actual game needs. For the selected Pixi adaptations, use the [Pixi game integration guide](docs/agents/pixi-games.md) with the exact source manifests and owning handoffs.

The handwritten Culebreo Canvas presentation is retired; Culebreo remains unplayable. The [accepted adaptation discussion](docs/plans/pixi-games-backend-discussion.md) selected that retirement during puzzle-game implementation, superseding active-client retention. Follow [game client boundaries](docs/agents/game-clients.md); preserve the immutable source reference, backend mechanics, renderer-neutral protocols, saved contracts/results and useful pure practice/fixtures. The [current integration record](docs/work/spec148/issue-160.md) supersedes spec97 migration handoffs; larger artwork redesign and a future Culebreo client remain separate work. Use the specification execution record and linked GitHub delivery evidence for actual implementation, integration and validation state.

### Execution records

Three-repository separation execution: `docs/work/spec-148.md`, including the approved full-resource amendment and replacement of compulsory project-role routing. Follow that selected scope when it supersedes older ownership/role instructions.

Keep one committed execution record per specification in `docs/work/spec-<number>.md`, with ticket evidence linked from that record. Reconcile its scope, original review baseline, Git/PR state and validation before resuming work. Pixi puzzle-game execution: `docs/work/spec-117.md`. Project art-director execution: `docs/work/spec-111.md`. Backend alignment execution: `docs/work/spec-97.md`. Design 0.2.0 execution: `docs/work/spec-83.md`. Prior visual identity execution: `docs/work/spec-64.md`. Prior snake primitive execution: `docs/work/spec-46.md`. Prior QA improvement execution: `docs/work/spec-27.md`.

### Local verification

Use [docs/agents/verification.md](docs/agents/verification.md) to select existing functional, browser and sustained-performance checks, identify each execution environment and apply the bounded diagnostic approach. Preserve the approved task's actual acceptance requirements; simulated time and host metadata alone do not prove native performance or a slowdown cause.

For the selected Pixi adaptations, the [forward handoff](docs/work/spec97/next-discussions.md) separates standalone frontend mockups/assets/artwork from later actual Phoenix/frontend/backend integration. No deployment, including staging/production or remotely hosted design previews, until combined frontend/backend integration and reviewed-design binding are finalized with their local checks. Local development/design review remains allowed. Deployment still needs separate authorization after this prerequisite is met.

### Work across machines

Resolve checkout paths, toolchain selection, Codex/plugin locations and private state from the current operator's environment; never treat a historical receipt's absolute paths or runtime evidence as this machine's configuration. Keep dependencies, browser profiles, credentials and inspection leases local and outside Git where required. Follow [agent setup](docs/agents/setup.md#coordinate-work-across-machines) for branch ownership, current execution records, per-machine validation and local verification locks.

Use the same selected specification, PR and execution record for coordinated work. Assign one writer to each branch/shared progress record; concurrent independent work uses separate branches or worktrees. Fetch and reconcile before continuing; preserve dirty edits and never reset, overwrite or force-push another worker's work. A local file lock does not serialize a second machine. Coordinate shared staging access across all machines through one selected operator/browser session and its authoritative private state.

### Operator credential defaults

Use a private, readable local `.envrc` as the allowlisted default source for owner and SMTP provisioning through `deployment/configure-defaults.py`; explicit selected-environment overrides take precedence. Follow `deployment/staging/README.md`. Never execute or deploy the raw file, expose its values, reset an existing owner's password/MFA, or infer permission to enable SMTP or production from credential presence. Missing local defaults preserve protected deployed configuration; malformed partial input fails safely. Database, signing and MFA encryption keys retain their separate provisioning.

### Persistent staging agent

Use the dedicated staging administrator `staging-agent@juegamuchachon.invalid` / `staging_agent` for authorized future staging work. Its password, Authenticator and recovery material belong only in the current operator's private `$CODEX_HOME/credentials/juegamuchachon/staging-agent.json` (fallback `$HOME/.codex/credentials/juegamuchachon/staging-agent.json`), outside Git. Follow [docs/agents/staging-agent.md](docs/agents/staging-agent.md) for provisioning, ordinary MFA login and serialized browser operations. Never expose credentials or use/reset the owner's identity.

If the default credential path is inside a Git repository/worktree, select an explicit private outside-Git `statePath`, such as `${XDG_STATE_HOME:-$HOME/.local/state}/juegamuchachon/staging-agent.json`, after verifying its ownership and location. Its parent must be current-user0700 and its regular file current-user0600. Preserve an existing authorized private state location; do not copy, merge or migrate credential files to synchronize machines. The separate owner-approved `amigo01`–`amigo12` player QA cohort retains its existing private ownership/login material, never administrator credentials. Preserve that human-QA cohort until separately requested cleanup; measured acceptance cohorts are separate.
