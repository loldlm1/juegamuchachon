# #107 ordinary producer actor-index correction

This isolated diagnostic correction starts at reviewed producer source `25d8d74cb175f853b027e82f30f768f04a8751b2` on `worker/spec97-issue107-producer-ordinary-index`. It incorporates coordinator document-only tips `fd59f380585e40547d60e07ad3d48506cab3d86c` and `e6d5e2a165251ece890b208fc070001d254e3a5e` through local merges `9b2ac8527f2922edab91b0a0a0bf56d600aa93a8` and `8bbbe44404d7e77ebbe6511a1bb388d3a42496a9`. The immutable review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`; frozen product `4586e36a4ef6852eae0d994443669f18c11010bf` is unchanged. The coordinator owns the shared execution record, GitHub, pushes and future diagnostic selection.

The ordinary `Benchmarks.Operator.prepare/2` assigns actor indexes `0..11`. The diagnostic validator incorrectly required the first two indexes to be `[1,2]`, and its synthetic fixture repeated the same mistake. Ordinary no-start preparation consequently refused the native configuration before arming or writing capture files. The actual prepared measurement cohort, run, room, manifest and capture namespace were not opened, altered or armed by this worker.

The sole production change requires exactly `[0,1]`. The fixture now also uses zero-based indexes. Ordered main/peer IDs remain independently checked; the binary capture's main/peer slot numbers remain 1/2. No game mechanics, payloads, clocks, release identities, finances, selectors, budgets, accounting, endpoints or bounds changed. ECC TDD alone replaces delegated Matt TDD; no extra checkpoint commits were selected. ECC security review and verification were applied to this slice.

## Regression boundary and actual RED/GREEN

| Behavior | Evidence |
| --- | --- |
| Ordinary zero-based fixture arms | On unchanged `25d8` production source, the existing first arm/storage test returned `nil` after correcting the fixture. The same focused test passes after the one-line correction. |
| Real PostgreSQL operator output arms | New `ProducerOperatorTest` calls actual `Operator.prepare(run, "snake12-display")`, confirms all twelve returned indexes are `0..11`, opens an ordinary `0.5.2` empty offer through `Rooms.open_game_room/1`, and serializes the actual returned actor/profile data with that room exactly as the ordinary operator does. Actor IDs, indexes and profile are never edited to force acceptance. Old source returned `nil`; corrected source arms with the first two actors. It asserts twelve accounts and zero participations/matches. The existing DataCase sandbox rolls back every database effect; capture closes before private fixture files are removed. |
| Shifted indexes stay refused | A synthetic-only fixture shifts `[0,1]` to `[1,2]`. Old source incorrectly armed and wrote files. Corrected source returns `nil` with an empty capture directory. |
| Reversed and foreign roles stay refused | The existing opt-in/environment/selection/cohort/source guard test now includes foreign `[101,103]` alongside reversed `[102,101]`. It passes on both old and corrected sources and leaves the capture directory empty. |

The PostgreSQL test proves the production actor-preparation origin and ordinary offer layout, not the isolated no-start CLI writer itself. It creates no admission, runtime match or measured gameplay, and the selected DataCase sandbox rolls back its database effects. Existing `Operator` command `:snake_cleanup` already routes to `SnakeCohort.cleanup/1`, which accepts `snake12-display` through its explicit profile allowlist, saved-profile validation, exact twelve-actor/run-index-email ownership checks and foreign/waiting/nonterminal/pending/held guards. No production cleanup extension is needed. The fixture helper only extracts creation/cleanup of a fresh UUID-owned namespace so this test can store the real operator result rather than a synthetic clone.

The first RED command selected the ordinary arm, namespace guard and PostgreSQL case: 1/3 passed, with two intended actor-index failures. A corrected focused selection added the shifted-index rejection: 1/4 passed, three intended failures, 2.4 seconds. Setup compiled successfully and the real actor preparation completed; these are behavioral RED results, not setup failures. The identical corrected focused selection then passed 4/4 in 2.3 seconds. Formatting changed only new test layout; the final affected suite ran on formatted source.

## Executed verification

All Mix commands used the existing trusted `bin/mix-local` / private `.env.dev`, `MIX_ENV=test`, fresh `MIX_TEST_PARTITION=_spec97_i107_producer_ordinary_index` and `ERL_FLAGS='+S 2:2'`. The database is `juegamuchachon_test_spec97_i107_producer_ordinary_index` on the existing local PostgreSQL `127.0.0.1:55476`. Its container and volume were untouched. No `.envrc`, owner, staging-agent or amigo credentials were read. No dependencies, lockfile, runner, hooks or framework changed.

| Command/check | Actual result |
| --- | --- |
| `bin/mix-local test` with `producer_capture_test.exs:12`, `:33`, `:63` and the complete new `producer_operator_test.exs` | Old source: 1/4 passed, three intended failures. Corrected source: 4/4 PASS. These line selectors identify the pre-format RED/GREEN commands; the new PostgreSQL case subsequently moved from line37 to line42 during formatting. |
| `bin/mix-local test --cover --export-coverage producer_ordinary_index_final` with `producer_capture_test.exs`, `producer_operator_test.exs`, `producer_channel_test.exs`, `collector_test.exs`, `authorization_read_work_test.exs`, `operator_test.exs` | 39/39 PASS, 12.3 seconds. Includes ordinary PG actors/offer, actual Channel ACK/rejection and authorization, frozen-source exact payload/default-off clock equivalence, native private namespace/bounded export/sealing/restart, whole-VM shutdown, full-buffer populations and the existing cross-language writer/parser fixture. |
| Native `:cover` import/analysis of the passing export | ProducerCapture 226/254 = **88.98%**; Collector 105/129 = 81.40%; Session 140/185 = 75.68%; Channel 70/128 = 54.69%. The new diagnostic module exceeds80%. Exceptional catch/CAS-contention/OS-failure paths remain gaps. This focused export does not establish full application coverage or #109 acceptance. |
| `bin/mix-local compile --warnings-as-errors` | PASS. |
| Scoped `bin/mix-local format --check-formatted` on the four changed executable/test files; `git diff --check` | PASS. |
| Source/security review | Exact ordered IDs, exact profile/source/run/room, test-only double opt-in, current-UID0700 nonsymlink namespace, allowlisted exclusive0600 files, close-once generation, limits, default-off behavior and existing timing/financial boundaries remain. The real operator fixture manifest is chmod0600 before credential-bearing bytes are written; no credentials, raw SQL or payloads are logged. No new endpoint, authorization cache or sensitive output was added. |

Python/browser implementation and tests are unchanged, so their separate29/15-case suites were not rerun. The existing native cross-language fixture did run the actual Node writers/exporters and Python parser. No standalone unconfigured type checker or dependency/security update was introduced. The coordinator's later document-only merge changes no tested executable source and requires no executable rerun.

## Source and private evidence

| Changed executable/test file | SHA256 |
| --- | --- |
| `lib/juegamuchachon/benchmarks/producer_capture.ex` | `70bbd8bec4879f00627b665a77c35a3a7d70d4cc382aae9595ba6fd295f06489` |
| `test/support/producer_capture_fixtures.ex` | `cffc852ce5c955f4bad5ab9ee46e5b2850b2d2cac4e939124ed0c05e44785de0` |
| `test/juegamuchachon/benchmarks/producer_capture_test.exs` | `4539c91740b8ed43fa6d21aeb73349a14f087d55fc6cdf2282fa4bb2feeba2ab` |
| `test/juegamuchachon/benchmarks/producer_operator_test.exs` | `4c5876d76c828d6fef350f579a4970767daa97572190504b90283930b798e631` |

Private0700 `/home/loldlm/.local/state/juegamuchachon/spec97-issue107/producer-ordinary-index-20261107/` retains0600 actual RED/GREEN/coverage/build/format/diff logs, exported coverdata, coverage-analysis source, exact command/results index and process-closure receipt. `umask077` preceded every shell artifact write. Source index SHA256 is `545827b4043cefd8516276254e2c9d7ed87855fdea4533a5a851de8734cbc99e`; the14-file evidence index `artifact-index.json` SHA256 is `2996b425417aa32db929373c2eb14cf1c5dc5c257619ff534b3a15debee64f67`. All preexisting worktrees, private preparation artifacts and capture namespaces remain preserved.

All owned Mix/test/coverage VMs and fixture children have exited; the worktree runtime-process scan found none remaining. The sole heavy-command lease is released at handoff. This is diagnostic configuration correctness only: no actual300-second capture, listening game server, browser, measured cohort admission, staging, SMTP, provider, release or deployment occurred. Enabled diagnostic bookkeeping remains perturbing and supplies no gameplay quality, historical-cause or acceptance proof. #107 remains unaccepted; #109, final combined review and all failed/missing budgets remain pending. Next: fresh independent review of this isolated fix before the preparation worker retries its actual no-start configuration validation; selecting a timed capture remains separate.
