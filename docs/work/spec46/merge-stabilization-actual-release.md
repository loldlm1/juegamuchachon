# Independent actual stabilization artifact and admission acceptance

No findings in this D2 review. The independently inspected local actual-image
preservation/control proof and exact forward admission are accepted. This does
not establish the staging failure cause, target acceptance or PR readiness.

The reviewer created `worker/spec46-merge-stabilization-actual-release` from
frozen integration `902b5e03727bb0234175dc70b6aa96349161af81`, then normally
merged primary `48aa501332f33f68e26627f85310a3416383e8aa` as
`e096d2202182052c4c5e4aa121f458360f257dd0`. The original review baseline stays
`fca48744c6aab723843178d94300b40856eb6285`, with the same approved
[amendment](stabilization-amendment.md), specification46 and draft PR60.
The primary adds only four public JSON proofs and its
[D2 record](stabilization-release.md). Runtime, helper, configuration, build,
dependency and migration bytes are unchanged from the actual frozen source.
This reviewer authored only this acceptance record; no implementation fix or
additional TDD checkpoint was needed. Root retains canonical/GitHub/target and
credential ownership under the existing scoped execution authorization.

## Actual artifact and proof binding

| Identity | Independently verified value |
| --- | --- |
| Frozen source/helper | `902b5e03727bb0234175dc70b6aa96349161af81` |
| Image | `sha256:4f0be6277e4f906f8188ffb09d0eb371fd75911b2ff710995d12f311ad0c7705` |
| Image configuration | `sha256:2eea6ff7eb6d6169a9858ef436b7f17a44e4da28a527f5f967f70c0f97d87f89` |
| Archive | `dbe238f445071f8d3647e2b3ab43fb6cd7fe967613f378029d8332d87e8ae17a`, 47,180,175 bytes |
| Private manifest bytes | `4dac617458fd3c0c83e550ec2ea96aa2197f33f9834d16f3c57a0de936942187` |
| Schema29 | `95e0515fb8dd28959b7247a907623cdbec59c68051fd896893f8f92837a5107e` |
| [Actual rehearsal](stabilization-actual-rehearsal.json) | `e7f954aaa7a7237f88d338e9f88b1fddb6619592d9afe68973187cc8863a12ba` |
| [Actual policy](stabilization-actual-policy.json) | `d8ef86a1ea1a8aff9d174875dd32cb851541d4b807c006cb1f22eabecf6b5356` |
| [Forward evidence](stabilization-forward-evidence.json) | `62c1795964a4e7d0a89820733db25945eda58a88fa9e20cc1b6143d535a70895` |
| [Canonical compatibility](stabilization-compatibility.json) | `8aa4543a43fd8f3a372482f8a304bfec97cbb8fabcefe1dd4d1fb7f52cbe6e70` |

Fresh source/archive/loaded-image assertions exited0. The compressed archive
passed `validate_archive`, including its config/descriptor/source/scope and
distribution bindings. Actual loaded identities for7a,590 and902 passed
`DockerBackend.verify_image`; the candidate's user is10002:10002. An owned,
networkless, read-only, automatically removed shell container read the packaged
migration hashes without starting the application: all29 match the committed
manifest, with `.formatter.exs` correctly excluded as metadata. All28 predecessor
migration bytes remain exact; the sole addition is the reviewed steering-offer
migration. Existing family objects and historical prefix equal accepted2b8b52b.
The immutable fca baseline is an ancestor, and application/build inputs remain
byte-identical to the already verified60c4 source.

Every public JSON file is byte-identical to its independently inspected private
counterpart. The forward evidence binds both actual receipt hashes, all six
helper source hashes and exact measurement objects. A fresh explicit
`compatibility.py --spec46-steering-forward` invocation from the clean merged
worktree, using private0600 copies of the public JSON inputs, exited0 in2.193s
and regenerated the canonical contract byte for byte. A prior private-input
regeneration also passed in2.291s. The local checkout's0664 evidence copy was
correctly refused as `unsafe_operator_file`; copying identical bytes into the
owned private input directory resolved that setup condition without changing
source or policy.

The canonical artifact list remains exactly `[7a,590,1c2,902]`, with the original
fca floor, all five historical tuples and the four-artifact limit. Retiredca74
remains in transition history but is absent from the retained artifact list.
Its actual ordinary cleanup under the old policy remains a root prerequisite
before installing the new contract. The original590/92c archive and prior local
9bb6 reexport keep their separate identities; the historical seed was executed
only before expansion and is not the current preservation predecessor.

## Independently inspected actual behavior

The original actual command receipt reports attempt1 exit0 in440.814s. This
reviewer inspected its complete results and the fixed helper programs, then
reasserted the following boundaries without rerunning the seven-minute journey:

- Genuine whole/fractional operations originate on actual590/schema22. A guarded
  stop precedes migration/start of actual7a/schema28, where normal independent
  agent terms/password/TOTP and a real saved0.1 match complete before the
  preservation snapshot. Guarded stop versions are exactly22,28,29,29.
- Actual28→29 preserves original account/password/MFA/session and financial
  columns, rooms/global settings and saved contracts. Whole/fractional replay
  succeeds without duplicate effects; historical0.1 results remain readable.
  Only future Snake settings advance.
- The real30-second new0.2 steering match uses the saved movement/camera identity
  and ordinary public sequence1, drain and settlement. The private no-start
  release eval runs as UID10002 with distributionnone, private0700 directory and
  published0600 files, and absent Supervisor/Repo/Journal before and after.
  Matching sequence1 reaches `applied` while the match remains running. The
  post-settlement read qualifies exactly two actual server/runtime
  `snapshot_queued` events for that match/source/rules within the requested
  window. The storage sentinel is separately identified; it does not fabricate
  these runtime observations or diagnose a target cause.
- The single-writer synthetic storage sentinel retains the same count/hash
  after same-container restart and container replacement, using read-only live
  reads. Financial state and owner/agent sessions survive; fresh normal agent
  password/MFA and actual packaged Práctica start/exit pass without financial
  mutation.
- Normal owned cleanup removes one technical admin and three fixture accounts;
  users/waiting/nonterminal/pending/held are typed integer0. A fresh label/path
  scan finds no owned actual-run containers, networks or private temporary run
  directory. Persistent staging agent/friends were not accessed.

Fresh actual-manifest local state probes passed13 historical/unconfirmed
start/restore/rollback/confirm/backend denials with identical selection bytes.
The actual loaded candidate resolves in the explicitly synthetic selected-state
model; retired7a remains honestly false. Five additional snapshot fixtures reject
wrong role,29-on-28 schema, unrestricted role and either open admission gate.
These are policy fixtures with real artifact identities, separate from the
actual application journey and any target database. Temporary fixtures were
automatically removed; no Docker image load/removal or global pruning occurred.

## Proportional verification and remaining gates

Fresh checks on unchanged helper/admission source:

```sh
PYTHONPATH=test/operations:. python3 -m unittest test_spec46_steering_forward test_spec46_admin_forward test_spec46_forward test_release_compatibility
node --test --experimental-test-coverage --test-coverage-include='**/deployment/acceptance/snake-trace-control.mjs' test/benchmark/snake_trace_control.test.mjs test/benchmark/spec46_mode.test.mjs test/benchmark/snake_restart.test.mjs
```

Python: exit0,70 tests,95.196s. Node: exit0,15 tests, no skips,4.221s;
trace-control helper coverage100% lines/branches/functions. JS syntax for both
actual helpers, Python byte compilation, diff whitespace, source/input hashes
and scoped credential-value review passed. The actual proofs contain safe
identities, hashes, flags and measurements; no credentials/control nonce/token
were published. The initial ancillary checkers needed the existing metadata
exclusion/private state directory; those setup corrections are not product
failures or intended TDD RED. No source was changed.

Full790-test/90.75% backend coverage, compile/assets, dependency audits and
unchunkedN12/5s results remain attributed to root's linked prior verification of
byte-identical application/build inputs. This docs/evidence-only integration
does not justify another broad backend/build/browser run. Fresh coverage here
is limited to the helper; the prior measured Operator private-IO coverage gap
remains disclosed in the primary record.

Root additionally requested read-only review of its private stopped-policy
installer. Reviewed SHA256
`1b954197c45775be216f2022e28e4eed4bd894335fdfa3554f03283a0de5c21b`:
`--syntax-only` exited0 with `executed:false`. No concrete operational mistake
was found in its exact stopped/unconfirmed7a, old-file hashes/permissions,
scoped stopped services, canonical membership, verified archive, empty private
incident leaf and unchanged-state gates. The compose change adds only the
incident environment/bind. Replacement is atomic per file; interruption requires
the documented reinventory before normal import. No execute/SSH was invoked.

All reviewer jobs/resources are closed. Root can integrate this accepted head,
reconcile the canonical record and perform the separately authorized guarded
staging route. Actual staging P1 diagnosis, unchanged N12/5s attachment,
300-second game/360-second capture, desktop/mobile causal response and exact
UI/financial/ranking/replay readbacks with scoped target cleanup remain required.
Earlier failed attempts and old proofs retain their identities. No physical
device,60-FPS, full localN12, managed target confirmation, readiness, main merge,
production/cash or SMTP claim is made.
