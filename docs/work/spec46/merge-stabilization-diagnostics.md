# Independent stabilization diagnostics merge review

Scope: independently review and normally merge C from the [approved same-PR
amendment](stabilization-amendment.md), following [ADR0013](../../adr/0013-bounded-game-incidents-independent-of-gameplay.md).
This supports the coordinator's [spec46 record](../spec-46.md); it does not replace
that record or establish target acceptance. PR60/P1 remain open and draft.

Immutable original review baseline: `fca48744c6aab723843178d94300b40856eb6285`.
Accepted integration base: `c8e77d8015983709f44f5cfc5ade2b4c5f0f9dcd` (A+B+D1).
Primary C: `f53015ce69295a80804c785f68070a1f4efaf212`, already containing that base.
Independent normal merge: `1ec114cc817db158fa9dc3114e50b661cda22f32`.
Current integration status commit `30828f2` was normally merged before handoff
at `e74358e67601b45908ab0a1fa51f5e089506f3f3`; it changes only the coordinator's
record. The reviewer did not edit that canonical record.

## Review result

**No blocking correctness, regression, scope or security finding in C.** ECC
`security-review`, `verification-loop` and `e2e-testing` supplied relevant review
guidance. All 26 changed/new production files were inspected before the primary
commit and SHA256-compared after both merges: all bytes match the reviewed
primary implementation. No production fix was authored by this reviewer.
Primary ECC RED/GREEN evidence remains explicitly source-attributed in
[the implementation record](stabilization-diagnostics.md). The additional
reviewer probes passed on existing code; they are verification, not new RED/GREEN.

The reviewed boundary has these properties:

- Browser capabilities use a dedicated signing purpose, authenticated owner,
  saved match and bounded age. HTTP ingestion rechecks the session and match
  authorization, or current Práctica eligibility, through the normal browser
  CSRF pipeline and exact allowed-origin check. Request parsing is limited to
  4,096 bytes with bounded reads. The assembled gameplay frame cap, strict
  socket parameters, normal authentication assigns and origin/CSRF guards remain.
  Invalid optional join metadata preserves a valid ordinary join.
- The fixed typed envelope excludes raw objects, exception text, URLs, DOM,
  personal/account identifiers and credential/session/CSRF/capability tokens.
  Context parameters are filtered from Phoenix logs. Match labels come from the
  saved server contract; browser records are explicitly client observations.
  `reply_queued` describes server queueing, while receipt, parsing and first draw
  are separate browser observations. Browser elapsed time uses its own local
  clock; no clock subtraction or one-way latency/root-cause claim is made.
- Producers do no filesystem IO or synchronous journal calls. Shared admission
  caps are 250 events/second and 256 queued records, with 2,048-byte encoded
  records. Detailed traces require private operator windows, at most
  30 seconds/120 events, 64 concurrent windows and 10 events/second shared.
  HTTP has global/per-account limits; browser reporting has a queue of 16,
  one request in flight, a two-second deadline and minute/lifetime budgets.
  Reporter failures stop reporting without recursive reporting, and real
  reconnect/recovery can resume within the remaining budgets.
- A single journal writer owns private segments. Reads, appends and removals
  recheck directory/file safety; symlink path components, hardlinked segments,
  foreign owners and nonprivate modes are rejected. The owned 0700 leaf is the
  filesystem trust boundary; hostile same-UID/root mutation or a second writer
  is not a claimed supported operation. Missing, full or unsafe storage disables
  recording without breaking the tested authentication/input/settlement path.
  Read-only release eval starts no application/writer, prunes nothing and bounds
  inspected bytes; expired/corrupt/partial records cannot escape safe export.
- Compose adds only the host-bound incident directory; ordinary read-only root,
  caps, networks, ports and database/signing/MFA/mail boundaries are preserved.
  Host provisioning specifies 10002:10002/0700 and segment files are 0600.
  Persistence across actual container/image replacement and the actual target
  UID/mount still require the separate artifact/operational proof.

The 26-file targeted literal/debug/browser-storage/sink scan found no issue.
Dependency manifests and locks, all migrations and financial implementations
are unchanged from accepted integration. No Sentry delivery, public export/RPC,
new dependency/framework, dashboard, migration or financial authority was added.

## Independent commands and results

The isolated reviewer worktree is `tmp/agent-worktrees/spec46-merge-stabilization-diagnostics`,
branch `worker/spec46-merge-stabilization-diagnostics`. Dependencies and build
outputs were privately copied from accepted mechanics, including locked Ecto
3.14.3; the root's stale dependency tree was not used. The existing local
`.env.dev` was copied privately as 0600 for owned local PostgreSQL only. No raw
`.envrc`, target credentials, SSH, owner/MFA identity or external service was used.

```sh
MIX_ENV=test MIX_TEST_PARTITION=_stab_diag_merge ERL_FLAGS='+S 2:2' bin/mix-local test \
  --cover --export-coverage independent-diagnostics \
  test/juegamuchachon/diagnostics \
  test/juegamuchachon_web/game_diagnostics_test.exs \
  test/juegamuchachon_web/game_transport_test.exs \
  test/juegamuchachon_web/snake_practice_journey_test.exs \
  test/juegamuchachon_web/snake_viewport_rendering_test.exs
node --test --experimental-test-coverage \
  --test-coverage-include='assets/js/{game_diagnostics,snake/transport,snake/index,snake/practice}.ts' \
  assets/js/*.test.ts assets/js/snake/*.test.ts
MIX_ENV=test MIX_TEST_PARTITION=_stab_diag_merge ERL_FLAGS='+S 2:2' bin/mix-local compile --warnings-as-errors
MIX_ENV=test MIX_TEST_PARTITION=_stab_diag_merge ERL_FLAGS='+S 2:2' bin/mix-local format --check-formatted
MIX_ENV=dev ERL_FLAGS='+S 2:2' bin/mix-local assets.build
ERL_FLAGS='+S 2:2' E2E_SNAKE_PREVIEW=1 \
  E2E_DATABASE=juegamuchachon_e2e_stab_diagnostics_merge E2E_PORT=4026 \
  GAME_INCIDENT_DIR=<owned-private-directory> \
  npm run test:e2e -- test/e2e/game_diagnostics.spec.ts
python3 -m unittest discover -s test/operations -p test_public_staging.py
python3 -m unittest discover -s test/operations -p test_staging_release.py
docker compose -f deployment/staging/compose.yml config --no-interpolate --no-env-resolution --quiet
bash -n deployment/staging/provision-host.sh
git diff --check
```

| Check | Observed result |
| --- | --- |
| Focused PostgreSQL ExUnit | **44 passed**, 17.5 seconds, seed 30498, exit 0. Includes HTTP capabilities/schema/origin/CSRF, revoked account, channel guards/correlation, failed storage with input and one-time settlement, Práctica and viewport rendering. |
| New backend source-line coverage | **312/339 = 92.04%**. Diagnostics 30/34 (88.24%), Envelope 59/60 (98.33%), Journal 72/83 (86.75%), Store 107/115 (93.04%), body limiter 7/7 (100%), controller 37/40 (92.50%). Each exceeds the unchanged 80% target. |
| Client suite | **116 passed**, zero failures/skips, exit 0; scoped lines **95.37%**, branches **82.24%**, functions **88.00%**. Reporter and transport have 100% lines. |
| Additional private boundary probes | **7 passed**, 1.7 seconds, seed 208156, exit 0, using `bin/mix-local run --no-start tmp/independent-diagnostics/boundary_probe.exs`. |
| Actual Chromium journey | **1 passed**, 44.7-second journey / 1.4-minute total, exit 0. Real Práctica and competitive drawing, normal browser CSRF/origin, 202 reports, receipt/validation/first draw, server auth/authorization/subscription/reply queueing and no-start private readback. |
| Compile / format / assets | **PASS**, all exit 0 after the local tool setup correction below. App JS and private Práctica worker both built. |
| Existing operation tests | **4 + 38 passed**, exit 0; release suite 41.677 seconds. |
| Compose / shell / whitespace / source scan | **PASS**, exit 0; no targeted source finding. |

Coverage extraction independently imported `cover/independent-diagnostics.coverdata`
and applied the installed Mix source-line normalization: exclude generated line
0, deduplicate module/source lines, and prefer a covered entry. This is scoped
line coverage, not full-backend or backend branch coverage. Defensive catch and
some optional/storage paths remain uncovered. Client `index.ts` branch coverage
is 58.97%, Práctica branches 77.14% and functions 75%; its successful animation
also runs in the browser proof. No standalone semantic TypeScript checker or
separate JS lint command is configured; no such check is claimed.

The seven extra probes verify hardlink rejection without changing linked bytes;
ancestor symlink/relative/noncanonical path rejection; expired read-only export
without a writer or file mutation; 1,000 concurrent producer attempts admitting
250 with a bounded queue; composed match/run filters and a two-byte empty export;
the real default cap deleting the oldest ten 128,000-byte segments from a
51,200,000-byte directory to retain **49,920,000 bytes**; and 12 trace windows
sharing ten events/second. Probe source SHA256 is
`796e93351e365a1d8e04f5de52066e9d06ce6477773939e7d410a1c551353e58`.

Setup evidence is distinct from behavior failures. The first asset command lacked
this worktree's configured `node_modules` CLI path; its fallback standalone
Tailwind exited 132. Copying the existing locked Node tools privately made the
unchanged asset command pass. An initial Python invocation used the wrong module
path and failed import; the real `test/operations` discovery commands above then
passed. Neither failure is intended RED or a passing application test. No timeout,
coverage target, resource cap or assertion was relaxed. The browser test's exact
local DB guard was temporarily changed only to the reviewer's exact owned suffix,
then restored byte-for-byte; no test/production source change remains.

## Handoff and remaining gates

All owned test/build/browser/cleanup commands finished. Port 4026 has no listener.
The browser's scoped actors/room were cleaned by its teardown; both exact owned
databases (`juegamuchachon_test_stab_diag_merge` and
`juegamuchachon_e2e_stab_diagnostics_merge`) were then dropped successfully,
and their exact browser clock file was removed. Private ignored logs, coverage,
probe source and the safe 20-event browser journal remain in this worktree's
`tmp/independent-diagnostics/` for coordinator inspection. Journal readback
confirmed directory 0700, files 0600 and local UID/GID 1000:1000; this does not
substitute for image UID10002 proof. No raw report or credential is committed.

**C local acceptance: PASS. Target acceptance: NOT PERFORMED.** The timeline is
diagnostic support, not evidence that the actual staging failure has been fixed
or its cause established. No whole-backend/performance, new immutable artifact,
current-image-to-new-image preservation, target deployment/confirmation or real
twelve-player 300-second game / 360-second capture is claimed. The coordinator
must perform the combined Standards/Spec review, broad checks and unchanged
artifact/target gates, including failure diagnosis and exact UI/financial
readbacks. No final main merge, production/cash/SMTP action is authorized here.
