# QA1 guidance validation

Scope: the [approved QA1 checklist and artwork budget A](../qa1-art-direction-checklist.md), implemented on `worker/spec111-qa1-guidance` from integration `4558286601c21d22370ccdcccfacbc1623b6a346`. Original review baseline remains `28784a19ae3674bd3dc4279b87941b34ac2dc2f6`; pre-amendment reviewed head remains `8ddbdc3ab48a9e60ae7055b5d98fafc99e9cc5e9`. Routine scoped worker commits/local integration are authorized; main merge, release and deployment remain excluded.

The configured director, identity skill, creative-production reference and root routing now require the director's completed concept, inspected-reference decisions and exact prompt before generation. Producers preserve material decisions; upfront direction, focused revision decisions and retrospective critique have separate evidence. Creative evaluation covers game-specific action/idea, originality, emotional appeal, composition, material/light/depth and final-size usefulness. Purposeful minimalism and context-appropriate boards, launchers, scenery or characters remain valid, without a fixed empty-space percentage. Marks, palette roles, Montserrat, accessibility, canonical approvals and the ECC frontend/design exclusion are preserved.

The discoverable [API production reference](https://github.com/loldlm1/juegamuchachon/blob/73935f299c68518887ecb8fcfe2179e5761c1948/.agents/skills/juegamuchachon-identity/references/image-api-production.md) defines latest-supported detailed-work Images API first, intentional QA1 `high` rendering quality, exact observed controls, private image-child credentials and at most one native fallback per selected failed job. It distinguishes access/technical failure from content/policy refusal, uncertain completion/billing and weak creative output. No new image budget, helper, SDK runner, application dependency or credential artifact was added.

Direct checks executed on 2026-11-09:

| Check | Actual result |
| --- | --- |
| Installed skill-creator `scripts/quick_validate.py` against the identity skill | `Skill is valid!` |
| Python `tomllib` inspection of the configured role | Parsed; only `name`, `description`, `developer_instructions`; no model or reasoning-effort pin. This does not prove a runtime role launch. |
| Local Markdown links in the changed guidance and receipt | All 30 repository targets exist. |
| Actual installed imagegen `generate --help`, validators and single-image call path | Explicit model accepted; quality only `low`/`medium`/`high`/`auto`; no complexity control; non-exact-`gpt-image-2` size restrictions and SDK-managed retry uncertainty documented. No system helper changed. |
| Nonbillable CLI `generate --dry-run`, inherited API key/base URL removed | Payload accepted `gpt-image-2.6-sunburst`, `n=1`, `quality=high`, `1536x1024`, opaque PNG, exact unaugmented diagnostic prompt. No key read, API request or image output. This proves neither live access nor model entitlement. |
| Current official documentation | [Image prompting](https://developers.openai.com/api/docs/guides/image-prompting) confirms Sunburst's detailed-work role and separate quality/complexity capabilities; [authentication](https://learn.chatgpt.com/docs/auth), [SDK setup](https://developers.openai.com/api/docs/libraries) and [Brotli changelog](https://github.com/google/brotli/blob/master/CHANGELOG.md) support the operational reference. |
| Routing/consistency review | Reviewed missing-key/access, technical/decode, timeout, content/policy refusal, creative weakness and exhausted-fallback cases against the approved checklist; no deliberately forced live failure or fallback. Earlier no-implied-API wording is replaced in active guidance, while historical scope/approvals remain attributed. |
| Privacy and diff review | All six changed files have no API-key/private-key/token matches; added text has no personal host/clipboard path. The initial broad host-path scan matched the pre-existing root staging-agent exception; its line remains byte-for-byte unchanged. Exactly six owned files changed; `git diff --cached --check` passed. |

Before handoff, `git merge --no-edit spec/111-project-art-director` reported `Already up to date.` at `4558286601c21d22370ccdcccfacbc1623b6a346`; affected direct checks were rerun successfully. No shared record, checklist, artwork, provenance, app/dependency or global file was edited.

ECC `tdd-workflow` is the sole selected implementation/test-cycle provider, replacing delegated Matt TDD. No executable behavior changed, so intended RED/GREEN and code coverage are **not applicable**, not measured passes. No prose tests, application suites, dependency installs, image generations or extra checkpoint commits were introduced.

Limits: these checks validate configuration, guidance and a payload only. Actual amended-role launch, upfront direction/prompt production, Rebulú generation, paired full/320px/288px inspection, independent visual review and exact owner review follow integration. Native fallback routing was reviewed; live fallback was **not exercised**. Original owner-kept images and approvals are unchanged.

Next action: coordinator integrates this scoped worker tip, then runs the approved amended-director Rebulú job and paired review under budget A. No new ¡Qué Bolas! generation or further visual revision is included before owner review.
