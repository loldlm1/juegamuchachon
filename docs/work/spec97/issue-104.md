# Ticket 104 — first Impulso candidate and own availability

Scope: the approved first experiment, **1 earned point / 500 ms**, unchanged **90→150 world units/s**, under independent game release **0.3.0**, rules `snake-configured-impulso-rules-v1`, adapter `snake-configured-impulso-v1`. This is a candidate for #107's joint selection, not a final balance or capacity claim. Original review baseline remains `e3fbde0dcb579cf3cadfff2155c006240542526c`; worker began clean at integration `5ce57ab` after the accepted #98/#99 prerequisites.

The fixed 0.2.0 steering/contact contract is inherited unchanged except release, rules, adapter and prepaid quantum. New offers and browser-local Práctica select 0.3.0; saved 0.2.0 and all earlier readers remain registered and immutable. The forward migration admits only the new exact release/rules pair and advances future settings; existing rooms/matches are untouched. No turning, food, loss/drop, protection, payout, fee, duration or capacity policy changes. Práctica retains its private authenticated worker and cannot admit or settle a competitive participant.

## Frontend contract

Every authorized candidate join, snapshot reply and streamed state carries exactly one root `impulso` object. Its actor is the authenticated requesting participant. The shared `Snake.snapshot/1` and internal `GameRuntime.advance/1` do not carry private credit. Runtime broadcasts personalize each subscriber from the same simulation state, without creating or serializing an opponents' credit map. The public players list retains only existing visible motion/score/protection fields.

| Field | Unit / meaning |
| --- | --- |
| `user_id` | Requesting participant ID; browser validates it against its authenticated mount, never a requested payload actor. Local Práctica uses actor 1. |
| `credit_ms` | Exact unused prepaid acceleration milliseconds, in50ms tick increments, bounded 0–500 for this immutable reader. No chapitas, fractional score or future credit. |
| `available` | True iff unprotected and there is at least one accelerated tick of prepaid credit or an earned point to prepay. Independent of holding a control. |
| `reason` | `protected`, then `prepaid`, then `earned_mass`, otherwise `no_resource`; this precedence is evaluated against the same accepted snapshot. |
| `boosting` | Authoritative acceleration state, equal to the existing own player signal; not held-key intent. The last paid tick can be boosting while next-tick availability is already false. |

Freshness is the enclosing accepted `elapsed_ms`, sequence and existing Channel/transport epoch. The own projection is never combined with a different geometry/score/protection sample. Browser transport checks the own actor; candidate parser rejects missing/malformed/inconsistent resource fields, extra internal maps and private fields in player rows. Existing elapsed/epoch/ACK guards reject stale read responses. Reconnection disables controls and labels availability unconfirmed until an authorized accepted state arrives; no missing value becomes zero or resets credit. Historical readers keep their original optional-free wire behavior.

Spanish UI distinguishes active/stopped acceleration, available prepaid milliseconds at score zero, earned mass with the first whole-point cost, no resource and protected suppression. Instructions say a first short tap also prepays one entire point; unused time survives release/repress/reconnect, only accelerated ticks consume it, and no chapitas are spent.

## Reproducible behavior and compatibility

The HTTP/LiveView/Channel journey admits two funded accounts, collects actual natural food, sends validated sequenced inputs, advances the real finite runtime, reconnects normally and reads durable results through HTTP. One earned point at 50 ms; initial paid tick at 100 ms leaves score 0 / credit 450 ms; a released ordinary tick at 150 ms preserves 450 ms; nine subsequent accelerated ticks consume that credit, then ordinary movement resumes without negative score or spent-mass food. Another journey expires held input after its bounded 300 ms lease, retains 200 ms and reaches actual protected return through ordinary movement; held input during protection cannot consume that credit. Foreign/revoked sessions and actor-selecting snapshot payloads cannot access the projection.

Persisted old/new offers prove that every nonidentity condition except quantum is equal, old contracts retain250ms, forged quantum/version pairs are rejected, and PostgreSQL rejects mismatched release/rules pairs. The unchanged historical boost and explicitly saved0.2.0 steering journeys still execute and settle. Supplementary saved authoritative frames cover movement/contact/protection/medium and capped turning; they supplement actual browser/worker behavior rather than replace it.

## TDD and local verification

ECC TDD is the sole cycle, explicitly replacing delegated Matt TDD. Extra RED/GREEN checkpoint commits were not opted in.

- Initial PostgreSQL RED: candidate journey0/2, seed30161; actual new offer was0.2.0 and own credit was absent. First implementation replay1/2 exposed an incorrect expected test distance (corrected from-66 to-61.5); GREEN2/2, seed382063,6.4s.
- Initial Node RED:0/2 because 0.3.0 practice was unsupported; GREEN2/2 after reader/resource/parser implementation.
- Keyboard compatibility RED: historical0.2.0 directions2/2 passed, candidate0.3.0 directions0/2 failed by reversing a held turn. Expanding the existing bounded-keyboard release guard yielded4/4 GREEN.
- Privacy parser RED:1/2 after an extra private-map assertion; the parser incorrectly accepted a credit map. Candidate exact-key/actor validation restored2/2 GREEN.
- Affected persisted GREEN:26/26, seed751349,24.8s. Candidate+historical boost/steering/offers, practice, per-game settings and concurrency.

Browser/check/coverage completion and final integration receipt are recorded below after execution. Local evidence does not establish combined staging or physical-device acceptance. #98's fixed budgets and limitations remain unchanged: the measured shared N12 host was overloaded, five requests were unattributed and ten aborted; original long-body samples cover8–37 points. #107 owns the mandatory matched300s quality/tactical comparison and final joint choice after104–106 are integrated.

## Browser evidence and retained failures

Actual isolated Chrome command: `ERL_FLAGS='+S 4:4' E2E_DATABASE=juegamuchachon_e2e_spec97_i104 E2E_PORT=4504 E2E_SNAKE_PREVIEW=1 npm run test:e2e -- test/e2e/snake_impulso.spec.ts test/e2e/snake_practice.spec.ts --project=chromium --grep candidate --output=/tmp/jm-spec97-104-browser-green`: **2/2 PASS, 2.0 minutes**; competitive test1.1 minutes, worker test11.4 seconds. The owned4504 server stopped and its port was verified free. Public steps use desktop keyboard and emulated390×844 touch (not a physical phone). Competition reaches its natural30-second deadline with the ordinary harness clock; no clock offset is written. Maximum offer3 with actual roster2 deliberately permits both Listo commands, preserving ordinary full-room auto-start policy. Its owned initializer supplies real collectible food. Practice selects only the owned worker's initial RNG layout; its actual clock, validated input, simulation, private download, resource state and reset/disposal execute normally.

Two initial browser failures were **test setup failures**, not RED: the test originally offered max2, admitted two and then incorrectly expected Listo. Full-room auto-start legitimately removed that control. An extra room revisit did not fix this contradiction and was removed; max3/actual2 plus the normal reservation redirect resolves it without changing admission or timeout policy. Their private outputs remain under `/tmp/jm-spec97-104-browser-red` and `...-mount-red`. The third run obtained intended actual browser RED after valid admission/Listo: the0.3.0 adapter reached the page but remained connecting because `assets/js/game.js` omitted its entry allowlist. Adding only that adapter produced the passing replay above. Signed diagnostic context in private failed DOM output was not copied into this record; owned raw logs/directories are0600/0700.

The passing journey proves tap prepayment, release, prepaid availability at score zero, the same credit on a normal reload/rejoin, held exhaustion, touch press/release, actual protected return, separate private own actors and natural terminal85-chapita prize/−15 net. Practice proves actual earned pickup, the first whole-point UI cost, zero-score prepaid time, exhaustion, fresh zero-credit reset, one live worker then zero after exit, and unchanged wallet/no competitive or financial traffic. These short functional observations and the matching250/500ms persisted/saved-frame contracts evaluate the first candidate; they do not supply #107's matched300-second quality, chase/escape, fairness or long-body selection evidence.

## Resource accounting and retained benchmark boundary

A focused persisted metric test found another intended RED: the original runtime metric still reported the shared payload3255 bytes while an actual authorized private recipient packet was3352 bytes. The correction reports the largest sent recipient packet by adding the small disjoint own projection size to the once-encoded shared geometry. It never serializes a whole private-credit map or repeatedly encodes the arena for every recipient. GREEN candidate+historical-cohort checks: **9/9**, seed867221,26.7 seconds.

The original #98 baseline operator intentionally remains fixed to its original0.2.0 policy. Its historical reader tests now create an explicitly saved0.2.0 offer rather than treating the new current offer as historical. A persisted regression verifies that candidate settings cause policy mismatch before any actors/rooms are provisioned. Candidate measurement-policy and workload expansion belongs to #107; a current0.3.0 attempt through the original launcher must not be called a successful matched baseline/candidate run.

Client suite: `node --experimental-test-coverage --test --test-concurrency=1 assets/js/snake/*.test.ts`: **114/114 PASS**,18.84 seconds; **95.23% lines /89.00% branches /89.56% functions**. Candidate protocol100% lines; practice engine98.94%; own-text helper84.62% lines/28.57% branches in this Node denominator. Actual Chrome covers earned/prepaid/exhausted/protected wording separately; no invented combined V8 coverage is claimed. Remaining Node gaps include branch alternatives in mount/recovery and worker-start/error plumbing; inherited suites exercise worker replay/rate/error/lifecycle and stale transport epochs. Supplementary candidate+historical saved-frame check4/4 passed, with both historical JSON files unchanged.

The first broad backend export passed **73/73**, seed621139,131.4 seconds (including expected injected runtime/persistence-failure logs). Final formatting/integration validation follows before handoff. Global backend coverage remains #109's combined gate; no test threshold or dependency/lockfile is changed here.
