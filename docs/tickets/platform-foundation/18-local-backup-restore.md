## Parent

[Platform foundation specification #1](https://github.com/loldlm1/juegamuchachon/issues/1).

Source user stories: 66, 67, 68, 69, 70. Inherits the parent specification, glossary and accepted ADRs.

## What to build

Prove the intended production backup mechanism using staging/isolated data: one private compressed local copy, safe daily replacement and a complete isolated restore, without cloud storage or retained history.

## Acceptance criteria

- [ ] Prepare the eventual production daily-backup definition but keep its job inactive until production approval; run initial backup/failure/restore checks only on staging or an isolated fixture database.
- [ ] Store one retained backup in a private persistent host directory outside the database volume/data directory, app image/writable layer and public web paths; use a separate bind mount if the backup job is containerized.
- [ ] Generate and check a temporary candidate on the same backup filesystem, replacing the retained file atomically only after success; test generation, validation, space and replacement/rename failures all preserve the previous good copy.
- [ ] Prevent overlapping jobs, bound temporary old-plus-candidate storage and surface last success/failure; do not retain daily history or require cloud accounts, external disks or off-site recovery material.
- [ ] Restore into an isolated database and verify roles/extensions, representative account/financial data and application compatibility; archive listing/checksum alone is not restoration proof.
- [ ] Never read, replace or restore production data/backups to satisfy preapproval checks.
- [ ] Document that loss of VPS/storage loses the local backup and that old recovery points disappear on replacement; do not claim a guaranteed 24-hour loss bound, four-hour restore SLA or host-loss recovery.

## Blocked by

- T03: Recharge and inspect an exact Saldo de prueba
- T16: Deploy a protected immutable release to staging only
