# Ticket 99 independent merge review

Disposition: **accepted for the local ticket99 contract**. [Approved ticket](../../tickets/backend-alignment/published-bodies/02-named-waiting-roster.md), [worker receipt/contract](issue-99.md), [shared execution record](../spec-97.md). This is local backend/minimal-interface acceptance, not full design integration or combined staging/physical acceptance.

| Revision | Evidence |
| --- | --- |
| Immutable original review baseline | `e3fbde0dcb579cf3cadfff2155c006240542526c`, original `main`; retained unchanged. |
| Integration before review | `e34b72ed74a752c21c61759f8416a2b1ad38ce16`, clean `spec/97-backend-alignment`. |
| Reviewed worker | `fe7acab6fbc998d11c6ca40f46313d6b10565684`, including feature `8cdb3e3` and the current integration. |
| Local merge | `c843183adc45aeb1eb89a77ff20ebd2db513feef`, `--no-ff`, no conflicts. |

## Independent acceptance review

The reviewer read project/hybrid execution instructions, the published ticket and approved parent decisions/testing seams, the actual worker delta and receipt, ECC security/verification/E2E guidance, and the repository identity guidance and room-family semantics. No application change was needed during review. The change has four application files: the `Rooms.snapshot` facade and reader, the existing LiveView binding, and the room HTTP cache header. It adds no dependency, schema, mechanic, provider or deployment change.

The reader holds the existing Settings gate in shared mode while lifecycle commands/policy take it exclusively. It follows User-before-Token locking, validates the current token/account again, and reads without wallet initialization, reconciliation, admission, lease, start, release or financial commands. Counts derive from the same bounded allowlisted rows; saved conditions/deadline and frozen match membership share that lifecycle scope. Names are escaped text. Raw account/participation/connection/operation identifiers, emails, tokens and private reconciliation signatures are excluded from the serialized roster; its trusted internal wrapper is explicitly not a serialization contract. HTTP room responses are private/no-store.

The LiveView pins the mounted admission in server-private state and treats existing broadcasts as serialized read invalidations. Old preview/admission scopes cannot inherit a new named roster or connection. Legitimate mount/heartbeat commands remain intact. Initial unknown, last-confirmed failed reads, recovered reads and transport-disconnected labels use the approved Spanish semantics. Waiting actions are disabled after an unconfirmed read. PostgreSQL cases cover current eligibility/name-completion discovery, no wallet creation/read effects, foreign/revoked/expired/obsolete access, first-connection retention/expiry, last-connection release, multitab ownership, release/admission/start races, due-start consultation, exact once-only commitment/rejoin, and the fixed starting roster through the existing game Channel journey.

The three persisted examples were independently checked for exact public-row keys, own marker, bounded complete population, counts and names. All three artifact hashes match the worker receipt. Both PNGs are720×96; independent pixel inspection finds two genuine started text rows, and their public-name regions exactly match the waiting image. A misleading preview is not evidence of an application/capture defect. No image correction was made.

## Postmerge verification

Executed on the merged source:

| Check | Actual result |
| --- | --- |
| `ERL_FLAGS='+S 4:4' MIX_TEST_PARTITION=spec97_merge99 bin/mix-local test` with the five affected ExUnit files listed in the worker receipt | **32/32 PASS**, seed340850,45.6seconds, exit0. |
| `MIX_ENV=test` / same partition `bin/mix-local compile --warnings-as-errors` | PASS, exit0. |
| Repository `bin/mix-local format --check-formatted` and explicit replay-script format check, same test environment/partition | PASS, exit0. |
| `node --check test/e2e/rooms.spec.ts` | PASS, exit0. No standalone TypeScript typecheck/lint script is configured for this test-only TS change. |
| The four inherited benchmark Node files listed in the worker receipt | **12/12 PASS**,4.743seconds, no skips/failures. Existing module-type/TypeScript-loader warnings remain. |
| Application/ExUnit/dependency comparison against covered feature `8cdb3e3` | PASS, empty diff for `lib config mix.exs mix.lock 'test/**/*.exs'`. |
| `git diff e34b72e HEAD --check`, scoped security/diff review, artifact hashes and persisted-projection allowlist/count/boundedness checks | PASS. |
| Independent named Chrome replay | **1/1 PASS**,39.3second case/1.3minute command, unchanged assertions/timeouts/source, exit0. Initial pre-roster failure retained below. |
| Target acceptance | Local backend/minimal-interface scope only. Combined staging/physical acceptance NOT PERFORMED and intentionally deferred. |

The existing browser launcher also completed its application/assets build. The independently inspected `/tmp/jm-spec97-99-full-cover.log` records the worker's actual **808/808 PASS**, seed232443,547.0seconds, **90.80% total line coverage** against the unchanged80% project gate; Snapshot93.75%, Rooms94.10%, RoomsLive94.95%, RoomsAccess100%. The merged application/ExUnit sources are identical to that covered revision, so the entire suite was not repeated. The worker also retains its complete room Chrome2/2 and final serialized named1/1 results. These are attributed worker runs, not additional independent passes.

Coverage gaps remain the worker's declared missing/disabled-room paths, specifically timed revocation between precheck/recheck, low-level database exception rescues and residual heartbeat/reconnect/rate/fallback alternatives. Persisted invalid-state and transport failures do not certify a real database outage. BEAM line coverage is measured; branch/function and stock LiveView/browser-code coverage are unmeasured. No authored application JS/TS module changed.

## Retained browser failure and replay

The first independent exact named Chrome attempt used owned `juegamuchachon_e2e_spec97_merge99` on4599 after the PostgreSQL suite finished and while the coordinator/worker100 explicitly paused heavy work. It failed before any roster interaction: the unchanged `registerAndConfirm` helper's5second URL assertion still saw `/users/register` instead of `/users/log-in` (22.2second test). Owned database inspection found one saved synthetic first account with20character public name, complete declarations and a `verify_email` token issued in the same second through `test_protocol`; no actual SMTP action occurred. Registration/helper/account sources are unchanged from the immutable baseline. Inputs and local token issuance were accepted, but those facts do not establish the redirect failure's cause. No timeout, ownership guard or account policy was changed. The owned server stopped and4599 was confirmed free before releasing the quiet window. Private DOM/traffic/credential artifacts were not exported.

The coordinator arranged a second explicit quiet window, after worker100's current heavy process exited, with other workers limited to source work. The exact replay passed **1/1**,39.3second test/1.3minute command, with unchanged application/test/helper source, assertions and timeouts; no automatic retry was configured. It exercised preadmission privacy, both public names, own marker, independent Listo, keeper-tab transport recovery, the frozen started roster and90chapitas after one Entrada. The command was `ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_merge99 E2E_PORT=4599 E2E_INTERNAL_FIXTURE=1 E2E_SNAKE_PREVIEW=0 npm run test:e2e -- test/e2e/rooms.spec.ts --project=chromium --grep 'admitted names' --output=/tmp/jm-spec97-99-merge-browser-replay`; the first attempt differed only in output directory `/tmp/jm-spec97-99-merge-browser`. The owned server stopped,4599 was confirmed free and the window was explicitly released. A passing replay does not establish the first redirect failure's cause or erase it.

The worker's earlier mixed-load reconnect failure also remains an unexplained failed observation, distinct from both independent runs and its passing serialized cases. No overload, durability or physical-device guarantee follows.

All issues remain open. This reviewer made no push, GitHub write, final target-branch merge, SMTP/credential action, release or deployment. The coordinator owns publication, subsequent ticket integration and the combined Standards/Spec review.
