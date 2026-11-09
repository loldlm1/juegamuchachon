# QA1 foundation — independent review and integration

Reviewed on 2026-11-09 against the [approved QA1 checklist, budget A](../qa1-art-direction-checklist.md). This pass covers guidance/configuration and reuse of the existing ¡Qué Bolas! preview only. It has **no material findings** within that foundation scope; QA1 production and owner review remain pending.

The immutable original review baseline remains `28784a19ae3674bd3dc4279b87941b34ac2dc2f6`; pre-QA reviewed head remains `8ddbdc3ab48a9e60ae7055b5d98fafc99e9cc5e9`. Integration started clean on `spec/111-project-art-director` at `4558286601c21d22370ccdcccfacbc1623b6a346`. Both exact worker tips were clean and contained that integration base. Normal, conflict-free merges integrated:

| Worker tip | Integration merge | Evidence |
| --- | --- | --- |
| Guidance `6fbc360e0afcda374b8b97ef5bcfad2c86227548` | `9a1c40d6400af3dd8ca622e57e8d869832b490d1` | [Guidance validation](guidance-validation.md) |
| Reused art `55bb8142d4de2adcdc0f7f2b10379ec163428e3a` | `e768eace5ecc46b59d9dc69b0beb6d2d4be1ee78` | [Reuse receipt](reuse-receipt.md) and [direct validation](evidence/que-bolas/validation.json) |

The active role/skill/reference require the actual director's completed concept, inspected-reference decisions and exact prompt before generation. Review criteria include specificity, recognizable action, originality, emotional appeal and craft, with purposeful composition choices rather than blanket board/character bans or a fixed empty-space percentage. API-first/high-quality production, current helper limits, private child-process credentials and preserved ChatGPT authentication are explicit. The bounded routing cases distinguish technical/access failure, active/ambiguous completion, content refusal, creative weakness and exhausted fallback; they preserve uncertainty and forbid blind paid retries, silent downgrades and refusal bypass. This is reviewed routing, **not a live fallback exercise**. No model or reasoning effort is pinned in the role.

Independent direct checks passed:

- Installed skill-creator `scripts/quick_validate.py`: `Skill is valid!`; Python `tomllib`: only `name`, `description` and `developer_instructions` keys.
- All 48 inventory paths, byte counts and SHA-256 values; 28 local source paths/hashes. Three unchanged HTTPS source pointers remain historical provenance, outside filesystem validation. The first one-off check treated such a pointer as a local path; correcting that check required no repository change.
- Exact preservation of all 47 prior inventory records and other inventory fields, all 17 tracked existing masters, and the entire prior provenance byte prefix. Both exact owner-kept original approvals remain unchanged. The one additive concept has pending owner reference approval and `productionUse:false`.
- New master decode: opaque RGB PNG, 1536×1024 (3:2), 2,468,062 bytes, SHA-256 `2c05633d2d7d46cd3fb41bd9dd491371e31e39be0c1ddf92d530b15a9af5af04`. The prompt matches its recorded hash; receipts preserve zero new ¡Qué Bolas! calls and the historical decoder failure's unknown server completion/billing.
- All four changed JSON documents decode; 117 local Markdown target occurrences across changed documents and six JSON evidence targets resolve. Fifteen changed public text files contain no scanned credential/private-key/bearer-token patterns. Worker diffs pass `git diff --check` and contain only the 16 scoped guidance/art/evidence files.

The reviewer viewed the actual additive PNG at original detail. A populated sphere board, grounded launcher and diagonal cyan projectile/impact make firing/matching recognizable; rooftop reflections, metal framing and receding city/mountains give it depth. The left cabinets contain pseudo-lettering. Fine background detail and the dense board require the later small-size comparison. This inspection grants no creative acceptance, runtime approval or inherited approval from the original concepts. The exact copied master remains distinct from amended-director production.

Integrated files were compared byte-for-byte with their reviewed worker tips; the final receipt received focused link/privacy/whitespace checks. Existing worker evidence is retained. Documentation/configuration/art-copy scope changes no executable behavior: ECC is the sole selected implementation/test-cycle provider, while RED/GREEN, code coverage and application suites are not applicable. No browser, generation/model invocation, dependency change, global edit or extra checkpoint commit was performed in this review.

Next action: launch the actual amended configured director with supported caller-selected effort and retain its concept/reference/exact-prompt handoff before the authorized Rebulú job. Then inspect the pair at full size and actual 320/288px presentation, complete independent visual review and obtain fresh owner review for the exact pending concepts. No further ¡Qué Bolas! generation, extra revision, final-main merge, release or deployment is authorized by this foundation pass.
