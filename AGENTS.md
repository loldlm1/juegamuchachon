## Agent skills

For relevant web sections, frontend work and game presentation, use the discoverable repository [Juegamuchachón identity skill](.agents/skills/juegamuchachon-identity/SKILL.md). Project-owned guidance is the creative authority for direct work and delegated work. Pass this rule and the relevant canonical sources to visual implementation/review workers.

Invoke the one project-local [Juegamuchachón art director](.codex/agents/juegamuchachon-art-director.toml) for new visual directions, substantial artwork or interface changes, coherent asset families, and unresolved visual critique. Before generation, the director completes the distinctive concept, inspected-reference decisions and exact production prompt; production workers preserve that direction and return material changes for the director's decision. It also owns focused revision decisions and an implementation handoff; implementation workers own code and technical verification. A later critique alone does not establish director-led production. Small changes that simply reuse approved treatment can use the identity skill directly. Backend-only and unrelated tasks need no art-director pass or visual ceremony.

For authorized raster generation/editing, use the latest officially supported detailed-work Images API model first through the installed imagegen skill's API/CLI path, with the bounded native fallback described in the skill's [API production reference](.agents/skills/juegamuchachon-identity/references/image-api-production.md). This is the owner's explicit route selection; preserve the selected task's generation budget, private subprocess-only credentials and actual exposed settings. Rendering quality and director reasoning are separate controls.

Do not invoke any ECC frontend/design skill in this repository, including through delegation. This covers ECC guidance for frontend implementation, visual design, styling, decorative motion and frontend-specific accessibility, such as `frontend-design-direction`, `frontend-patterns`, `frontend-a11y`, `design-system`, `make-interfaces-feel-better`, `inherit-legacy-style`, framework frontend patterns and motion skills. Other skills remain available: ECC testing, security, backend and other non-excluded engineering support still apply when relevant. Preserve functional and accessibility requirements through project standards, actual checks and non-excluded technical support, including accessible controls, contrast, focus and reduced motion. This is an active local routing rule; historical records of earlier skill use remain evidence of their original work.

The orchestrator selects art-director reasoning at launch: `xhigh` normally; `max` for difficult identity decisions, competing directions or unresolved visual problems. Preserve the current model. The role deliberately pins neither model nor reasoning effort, so a fixed role setting cannot override the caller. The director may identify an escalation need; the orchestrator applies it through a supported subsequent launch, without promising a mid-run switch. Discover the current client's named-role and effort controls and retain actual launch evidence; a copied prompt or parsed configuration alone does not prove that the configured role ran. Missing runtime evidence remains pending. Reasoning effort is separate from image-generator settings and proves no image-quality result.

For relevant Pixi scene, input, rendering-lifecycle and game-client engineering, automatically use the discoverable [project Pixi engineering skill](.agents/skills/juegamuchachon-pixi-engineering/SKILL.md) and invoke the native [Juegamuchachón Pixi engineer](.codex/agents/juegamuchachon-pixi-engineer.toml). Preserve the current model; use a fresh named-role `xhigh` launch normally and a supported fresh `max` launch for difficult unresolved engineering. The role leaves model/effort unpinned so caller selection remains effective; use the actual native controls and retain launch evidence. An engineer already running in that role applies the skill directly without recursive delegation. Respect concurrency limits and preserve other workers' edits. The art director retains substantial creative direction and production-handoff authority. ECC remains the sole implementation TDD provider, and excluded frontend/design skills stay excluded. Backend-only or unrelated work keeps its appropriate engineering workflow. See [Pixi tooling](docs/agents/pixi-tooling.md) for the reviewed project MCP, explicit owned local inspection, activation requirements and evidence boundaries. Configuration alone proves neither current-session activation nor owner acceptance.

### Issue tracker

Issues and specs are tracked in GitHub Issues for `loldlm1/juegamuchachon`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the default five triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Use a single-context layout with root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.

### Game integration standard

For every new game or game update, follow `docs/agents/games.md`: independent game versions, preserved match conditions and reuse of the platform's game/financial boundaries. Implement shared support incrementally from actual game needs. For the selected Pixi adaptations, use the concise [Pixi game integration guide](docs/agents/pixi-games.md) with official framework guidance and the actual project identity sources.

The handwritten Culebreo Canvas client is deprecated. The [accepted adaptation discussion](docs/plans/pixi-games-backend-discussion.md) selects keeping Culebreo unplayable and retiring its active Canvas presentation during the future puzzle-game implementation, superseding active-client retention. Follow [game client boundaries](docs/agents/game-clients.md); preserve the immutable source reference, backend mechanics, renderer-neutral protocols, saved contracts/results and useful pure practice/fixtures. The [current handoff priorities](docs/work/spec97/next-discussions.md) put Rebulú then ¡Qué Bolas! with minimum working platform integration before the larger standalone artwork upgrade, final reviewed-design binding and a future Culebreo client. Use the specification execution record for actual implementation, integration and validation state.

### Execution records

Keep one committed execution record per specification in `docs/work/spec-<number>.md`, with ticket evidence linked from that record. Reconcile its scope, original review baseline, Git/PR state and validation before resuming work. Pixi puzzle-game execution: `docs/work/spec-117.md`. Project art-director execution: `docs/work/spec-111.md`. Backend alignment execution: `docs/work/spec-97.md`. Design 0.2.0 execution: `docs/work/spec-83.md`. Prior visual identity execution: `docs/work/spec-64.md`. Prior snake primitive execution: `docs/work/spec-46.md`. Prior QA improvement execution: `docs/work/spec-27.md`.

### Local verification

Use [docs/agents/verification.md](docs/agents/verification.md) to select existing functional, browser and sustained-performance checks, identify each execution environment and apply the bounded diagnostic approach. Preserve the approved task's actual acceptance requirements; simulated time and host metadata alone do not prove native performance or a slowdown cause.

For the selected Pixi adaptations, the [forward handoff](docs/work/spec97/next-discussions.md) separates standalone frontend mockups/assets/artwork from later actual Phoenix/frontend/backend integration. No deployment, including staging/production or remotely hosted design previews, until combined frontend/backend integration and reviewed-design binding are finalized with their local checks. Local development/design review remains allowed. Deployment still needs separate authorization after this prerequisite is met.

### Operator credential defaults

Use a private, readable local `.envrc` as the allowlisted default source for owner and SMTP provisioning through `deployment/configure-defaults.py`; explicit selected-environment overrides take precedence. Follow `deployment/staging/README.md`. Never execute or deploy the raw file, expose its values, reset an existing owner's password/MFA, or infer permission to enable SMTP or production from credential presence. Missing local defaults preserve protected deployed configuration; malformed partial input fails safely. Database, signing and MFA encryption keys retain their separate provisioning.

### Persistent staging agent

Use the dedicated staging administrator `staging-agent@juegamuchachon.invalid` / `staging_agent` for authorized future staging work. Its password, Authenticator and recovery material belong only in the current operator's private `$CODEX_HOME/credentials/juegamuchachon/staging-agent.json` (fallback `$HOME/.codex/credentials/juegamuchachon/staging-agent.json`), outside Git. Follow [docs/agents/staging-agent.md](docs/agents/staging-agent.md) for provisioning, ordinary MFA login and serialized browser operations. Never expose credentials or use/reset the owner's identity.

On this operator host, `/home/loldlm/.codex` is itself Git tracked. Use the explicit existing helper `statePath` `/home/loldlm/.local/state/juegamuchachon/staging-agent.json` instead; its parent is current-user0700 outside every Git checkout and the profile remains0600. The separate owner-approved `amigo01`–`amigo12` player QA cohort has private ownership/login material beside it, never administrator credentials. Preserve that human-QA cohort until separately requested cleanup; measured acceptance cohorts are separate.
