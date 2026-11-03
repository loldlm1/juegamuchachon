# Independent forward-operator review

Reviewed frozen `/tmp/jm-spec27-issue44` operator source against integration `da0001c`; immutable combined-review baseline remains `b5bc1a71aa07b14b25e27c3c21aa9a723c643c8c`. Applied ECC security-review after reading global/project instructions, hybrid execution guidance, operator evidence and compatibility exploration. No repository changes, GitHub writes, target actions, build/browser/database workloads, or broad backup/load checks.

## Resolved finding: P2 — confirmation did not bind the running immutable image

Follow-up verification: RESOLVED in the current source. `release.py:522` now calls `inspect_running(state)` before health acceptance or recording known-good facts. For the unconfirmed forward selection this executes the real `DockerBackend.verify_running_identity`; ordinary/known-good selections also reach it through `verify_running`. The existing health/full-schema checks remain in place. No concrete regression found in this correction.

Original observation: `deployment/staging/release.py:520-523` checked target evidence against the selected manifest, verified that selected image existed locally, then called `verify_health`. `verify_health` (`:732-741`) checked the running container's scope, reported revision, and database schema, but did not compare the running image with the selected image. Thus a different image rebuilt from the same source revision could be running while confirmation recorded the selected artifact `known_good=true` and `phase=active`. Source-revision equality does not establish exact immutable artifact identity. This was an inherited confirmation-path weakness relevant to the new format-three exact-artifact acceptance boundary, not an old-image execution bypass.

Originally reproduced using the actual `Manager.confirm` and `DockerBackend.verify_health`, with only Docker/SQL boundary responses stubbed: saved an unconfirmed forward selection, supplied correctly bound verification evidence, returned another digest in the scoped running container's `Config.Image`, returned selected-source health and the exact final22 schema, and allowed verification of the selected locally loaded image. Result: `{"wrong_running_identity": true, "known_good": true, "phase": "active", "real_docker_calls": 0}`. The existing `verify_running_identity` would reject this case but was not called by confirmation before the correction.

Regression strength: `test_spec27_forward.py:387-402` uses the actual manager, routing, and backend identity comparison, stubbing only lower Docker/SQL responses. A different running digest is paired with matching revision health and final22 data, and the test demands `running_image_not_selected` plus persisted `known_good=false` / `awaiting_verification`. Independently rerun: **1/1 PASS**. Parent reports the intended RED before the correction; this follow-up verifies current GREEN rather than claiming an independently observed pre-fix test run.

Independently reran the original mocked-boundary reproduction and two controls, with zero Docker calls: mismatched image now raises `running_image_not_selected` and preserves unconfirmed state; correct image with partial schema raises `invalid_drain_snapshot` and preserves unconfirmed state; correct image/full22 succeeds with `known_good=true` / `active`.

## Other reviewed boundaries

No additional concrete blockers found in pinned format-three source/schema/history admission; full supplied artifact/evidence identity binding; retention-only historical exemption; historical import/start/rollback/confirm/restore denial; exact ordered migration-prefix recovery; save-before-migrate ordering; same-target reload/retry and bounded independently admitted repair; retention preservation; strict known-good full-schema restart and guarded abort; restricted-role/closed-admission/terminal-accounting/lock guards; or resolver-first restore startup with lexical stop/status/remove.

Validation performed here: source/diff/test inspection, one lightweight mocked-boundary reproduction above, and scoped `git diff --check` PASS. The reported 76 passing operator tests and 84.56% operations coverage were inspected as worker evidence, not rerun or substituted for application/image acceptance. Real predecessor-to-final-image rehearsal remains pending and blocks full compatibility acceptance; no target acceptance claim is made.

Original reviewed source SHA256:

- `release.py`: `cc369b5f5f591719febdd340c788f26aa286ef875ab7ef166c43cb43bd1ecc08`
- `compatibility.py`: `312232cb272a932558000c185f013180275a6f8763479dde59b58e7f7372e997`
- `test_spec27_forward.py`: `4a3e48472123edeb19f8a50c2bea04e30508ae1e97193e1a94e424d4cb6c9eca`

Current source SHA256 after correction:

- `release.py`: `67edb01a49ba97080235e1cf1747de4b1008a2c0adb3343c2c2765042491b393`
- `compatibility.py`: `312232cb272a932558000c185f013180275a6f8763479dde59b58e7f7372e997`
- `test_spec27_forward.py`: `9c69ee27cce214ce05dc03f7f1edc31a481a5e0a1a2d00d8db82f927ee42b7fe`

Current review status: no unresolved concrete source finding in this focused operator review. Next action: retain real-image rehearsal and subsequent integration/combined Standards/Spec review as separate required evidence. Real-image/target acceptance remains unproved by these tests.
