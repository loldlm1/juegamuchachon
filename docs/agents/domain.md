# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

This repo uses a single-context layout:

- **`GLOSSARY.md`** at the repo root: read the shared domain vocabulary.
- **`docs/adr/`**: read architectural decision records that touch the area you are about to work in.

If these files do not exist, proceed silently. Do not flag their absence or suggest creating them upfront. The `domain-modeling` skill creates them lazily when terms or decisions actually get resolved.

## File structure

```text
/
├── GLOSSARY.md
└── docs/adr/
    └── <number>-<decision>.md
```

## Use the glossary's vocabulary

When your output names a domain concept in an issue title, a refactor proposal, a hypothesis, or a test name, use the term as defined in `GLOSSARY.md`. Do not drift to synonyms the glossary explicitly avoids.

If the concept you need is not in the glossary yet, reconsider whether it belongs to the project's vocabulary, or note the gap for `domain-modeling`.

## Flag ADR conflicts

If your output contradicts an existing ADR, surface the conflict explicitly rather than silently overriding it. Name the ADR and explain why the decision may need to be reopened.
