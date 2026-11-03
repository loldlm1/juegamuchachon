# One daily local backup and an isolated staging restore

T18 implements ADR0006: retain **one** compressed database copy on the same VPS, replace it daily only after a candidate succeeds, and retain no history/cloud copy. This shares the VPS/storage failure risk. Replacing the file removes the older recovery point. No guaranteed 24-hour loss bound, four-hour restore SLA or host-loss recovery is promised.

Production remains dormant. The production service/timer files in this directory are **templates only**: do not install, enable, start, provision production storage/secrets, create the approval marker or access production before explicit release approval and promotion authorization. The timer describes 03:30 UTC daily, catches a missed run after restart, and the service additionally requires `/etc/juegamuchachon/production/backup-approved`. The same Python mechanism selects exact, separate staging/production container, role, database and private directory names. Preapproval checks use only staging/isolated fixtures.

## Storage, consistency and bounds

Staging keeps `/var/lib/juegamuchachon/staging/backups/latest.backup` in a persistent root-owned **0700** directory, outside `/var/lib/juegamuchachon/staging/postgres`, database volumes, app writable layers/images and public paths. The host process uses `docker exec` against the exact scoped database container; no backup is written inside a container and no database/app port is published. Files and lock/status files are root-owned **0600**. Never serve or copy backups to an app/public directory.

The single retained ZIP envelope contains `database.dump` and a small `manifest.json`. The database member is PostgreSQL's custom archive, compressed with gzip level 6. It contains the complete database schema/data, ownership, grants, functions, triggers, constraints and extensions. PostgreSQL supplies a consistent database snapshot while ordinary writes continue. The manifest records UTC creation time, dump SHA256/size, exact database owner/encoding/locale, the restricted application role attributes and required extension names/versions; it contains no passwords or environment files.

The canonical staging role/database are rebuilt by `deployment/staging/init-db.sh` from the existing private staging database configuration. The app role remains LOGIN/NOSUPERUSER/NOCREATEDB/NOCREATEROLE/NOREPLICATION/NOBYPASSRLS. The pinned PostgreSQL image provides the bootstrap role; application objects retain their original owners during `pg_restore`. Do not introduce new owner/grantee roles without extending/retesting this scoped bootstrap. Global unrelated cluster roles/passwords are not dumped. Keep private database/app configuration, especially the environment MFA encryption key, available outside the DB volume; a database dump alone cannot recreate those secrets. The isolated drill mounts only the existing staging configuration, never production configuration. Do not perform role/extension operator changes during a backup.

A kernel `flock` rejects overlapping jobs. A stale `.candidate` from an interrupted process is removed under that lock before retry; only a regular private owned file is eligible. The candidate is created in the same directory/filesystem as the retained copy. The entire candidate package is capped at **D=256 MiB**, including its manifest/container overhead. The prior retained file must also fit D. Temporary database-backup storage is therefore at most **2D=512 MiB**, plus small lock/status metadata; extraction never creates a third full copy. At least D plus **256 MiB** spare headroom must be free before generation. If growth reaches the cap or disk headroom is unavailable, the attempt fails and preserves the retained copy; review capacity before changing this explicit bound.

Validation streams through every byte/ZIP CRC, verifies the dump SHA256 and asks matching `pg_restore` to parse/decompress the entire dump to `/dev/null`. A successful listing/checksum is not restore acceptance. After validation, file and directory synchronization precede same-filesystem atomic `os.replace`, followed by directory synchronization. Generation, validation, size/space or rename failure preserves the prior file and removes the candidate. A failure after a successful rename cannot undo that already valid replacement: status explicitly reports `durability_unknown` rather than claiming the previous copy remains current.

Each blocking dump/validation/restore stream has a **300-second process-group watchdog**. PostgreSQL statements have a 240-second timeout and lock waits a 10-second timeout. Direct CLI execution has an overall 840-second alarm; the dormant service adds `TimeoutStartSec=900`. Normal interruption/timeout cleans the candidate. SIGKILL/host failure cannot run cleanup: the retained copy stays untouched until atomic replacement; a `running` status without completion and a stale bounded candidate identify interruption and are handled on retry. The lock is released by the kernel. These bounds do not turn this same-disk copy into host/disk-loss recovery.

`status.json` records the latest attempt timestamp/result/reason and the last successful UTC timestamp, dump hash and package size; failure never erases the last-success record. The CLI emits a small non-sensitive JSON summary/nonzero exit on failure and suppresses database output/error values. Overlap is reported to the caller without overwriting the active job's status. Inspect missed/failed jobs; scheduling alone is not backup success.

## Staging-only operator procedure

Install the reviewed committed `backup.py`, `staging-restore.sh` and `restore.compose.yml` in `/opt/juegamuchachon/backup` (root-owned; Python/Compose 0644, shell 0755). Keep `latest.backup` on the private data path, separately from those tools. Do **not** install the production service/timer.

Start only the selected staging release, then run manually:

```sh
/opt/juegamuchachon/staging/manage.sh start
python3 /opt/juegamuchachon/backup/backup.py --environment staging
python3 /opt/juegamuchachon/backup/backup.py --environment staging --status
/opt/juegamuchachon/staging/manage.sh stop
```

No staging timer is needed for the initial drill. Do not alter unrelated SSH, desktop services, workloads, images, volumes or networks. Build the combined application image off-VPS using `deployment/build-release.sh` from committed source; verify archive/OCI config/image/source identities after strict-known-host SSH transfer. Store the tested artifact source/digests in the task report. Keep the current and up to two previous known-good images only as they become available; never use blanket pruning. Keep app/DB stopped when unused; the protected TLS gateway can remain active.

## Full isolated restore

The restore project is fixed to `juegamuchachon-staging-restore`, with distinct containers, an internal-only network, no gateway or host ports, and persistent DB data under `/var/lib/juegamuchachon/staging-restore/postgres`. It uses the **same logical staging database/role** so the application keeps its strict runtime environment guards. It cannot connect to the original staging DB through its isolated network. Resource caps match staging; do not run unnecessary stacks concurrently on the shared VPS.

```sh
/opt/juegamuchachon/backup/staging-restore.sh prepare
/opt/juegamuchachon/backup/staging-restore.sh restore
/opt/juegamuchachon/backup/staging-restore.sh start
/opt/juegamuchachon/backup/staging-restore.sh status
# Perform the full data/auth/ledger and application checks, then:
/opt/juegamuchachon/backup/staging-restore.sh stop
/opt/juegamuchachon/backup/staging-restore.sh remove
```

Preparation refuses existing restored storage. The restore holds a shared lock on the source backup so replacement cannot change the file between validation and consumption; rejects source/target project/container reuse, wrong labels/data mounts, public ports/noninternal networks, role/locale mismatch, incorrect archive environment and a nonempty target; and restores the entire dump in one PostgreSQL transaction with stop-on-error. Verify extensions/role attributes afterward, then launch the exact tested app image and verify migrations, DB-backed health, representative account/password/session/consent state, exact wallet balances and balanced/idempotent ledger records. Demonstrate a second successful backup replacing the first and convergence to that latest snapshot, including data written between backups. Preserve no old recovery-point history to perform that test.

With T17 installed, `prepare` obtains the exact verified current image from `staging/release.py image`, pins it in root-owned 0600 clone `selection.env`, and `start` revalidates that immutable ID against retained known-good releases that the installed compatibility contract still permits to execute. Installing the spec27 forward-only contract denies an older pinned clone before migration/application startup; historical known-good status is not an execution grant. Review such a clone explicitly instead of bypassing the resolver. Caller `APP_IMAGE`, remote Docker context and legacy `release.env` cannot select an older application. A source-stage switch does not change an already prepared clone's image. Stop/status/remove retain the pinned identity without starting another app. See [the release procedure](../staging/RELEASES.md); never run a second full application VM as an operator against the live source database.

Only known trusted app/database dumps are eligible; PostgreSQL archives contain executable SQL. Never accept an uploaded/user-provided archive. `remove` deletes only the restore project's containers/network and deliberately leaves its persistent data for explicit operator review. After inspection, remove **only** `/var/lib/juegamuchachon/staging-restore` if the drill is complete; preserve the staging database, certificate/config directories and the one retained staging backup. No production restore command/drill is authorized by this procedure.

## Executable verification

```sh
PYTHONDONTWRITEBYTECODE=1 COVERAGE_FILE=/tmp/juegamuchachon-backup.coverage python3 -m coverage run --source=deployment/backup -m unittest discover -s test/operations -v
COVERAGE_FILE=/tmp/juegamuchachon-backup.coverage python3 -m coverage report -m
```

These tests start separate local PostgreSQL18 containers/networks, exercise a real full compressed restore with exact integer/role/extension verification, and inject generation/validation/space/rename/size failures at their I/O boundaries. Kernel lock, concurrent archive readers and stalled streaming children are executed, not inferred from shell syntax. They remove only their own fixture containers/anonymous volumes/networks. Actual staging target restore evidence is separate in the T18 task report.

Primary references: [PostgreSQL pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html), [pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html), [global roles are separate from pg_dump](https://www.postgresql.org/docs/18/app-pg-dumpall.html), [atomic os.replace](https://docs.python.org/3/library/os.html#os.replace).
