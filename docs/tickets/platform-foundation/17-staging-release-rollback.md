## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 61, 62, 63, 64, 65, 77. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Demonstrate a normal release change on staging: drain current fixture play, deploy an identified image and perform a compatible rollback while preserving data and bounded disk use.

## Acceptance criteria

- [ ] Close new admissions and let existing finite fixture Partidas finish before app shutdown; verify player-visible maintenance/drain behavior rather than relying on socket/process shutdown grace to preserve play.
- [ ] Deploy a specific built image digest and verify startup/data compatibility; rollback to a known-good image only when schema/data compatibility is established.
- [ ] Retain the current deployed image and up to two previous known-good images as they exist, with bounded candidates, build cache, stopped containers and rotating logs.
- [ ] Protect database, certificate and local-backup volumes/directories during image/container cleanup.
- [ ] Run these drills on staging only with isolated data and record downtime/limitations; do not activate production, run production migrations or treat tests as production approval.
- [ ] Use an off-host driver for any load involved and production-equivalent limits during scheduled tests; if production is later authorized, require its own shared-host maintenance/drain procedure.
- [ ] Verify release identity, once-only completed fixture effects, rollback compatibility and cleanup safety through the operator workflow.

## Blocked by

- T15: Disable modes or reduce capacity without ejecting active players
- T16: Deploy a protected immutable release to staging only
